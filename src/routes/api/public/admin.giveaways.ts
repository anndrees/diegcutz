import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { eligibleParticipants } from "@/lib/membership-rules";
import { requireAdmin } from "@/lib/phone-admin.server";

const Giveaway = z.object({
  id: z.uuid(),
  title: z.string(),
  prize: z.string(),
  description: z.string(),
  requirements: z.string(),
  endDate: z.string(),
  finished: z.boolean(),
  winnerName: z.string().nullable(),
  winnerUsername: z.string().nullable(),
  instagramUrl: z.string().nullable(),
  participants: z.number(),
});
const COLUMNS = "id, title, prize, description, requirements, end_date, is_finished, winner_name, winner_username, instagram_url, excluded_user_ids";
type Row = { id: string; title: string; prize: string; description: string | null; requirements: string | null; end_date: string; is_finished: boolean; winner_name: string | null; winner_username: string | null; instagram_url: string | null };
const toGiveaway = (g: Row, participants: number) => ({
  id: g.id,
  title: g.title,
  prize: g.prize,
  description: g.description ?? "",
  requirements: g.requirements ?? "",
  endDate: g.end_date,
  finished: g.is_finished,
  winnerName: g.winner_name,
  winnerUsername: g.winner_username,
  instagramUrl: g.instagram_url,
  participants,
});

export const Route = createFileRoute("/api/public/admin/giveaways")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminGiveaways",
        summary: "For the shop's admins: every giveaway with how many people joined and who won.",
        output: z.object({ giveaways: z.array(Giveaway) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const [giveaways, joined] = await Promise.all([
            supabase.from("giveaways").select(COLUMNS).order("created_at", { ascending: false }),
            supabase.from("giveaway_participants").select("giveaway_id"),
          ]);
          if (giveaways.error) throw giveaways.error;
          const count = (id: string) => (joined.data ?? []).filter((p) => p.giveaway_id === id).length;
          return { giveaways: giveaways.data.map((g) => toGiveaway(g, count(g.id))) };
        },
      }),
      apiPost({
        name: "saveAdminGiveaway",
        summary: "For the shop's admins: opens a giveaway and tells every customer, or changes one when an id is sent.",
        input: z.object({
          id: z.uuid().optional(),
          title: z.string().trim().min(1).max(120),
          prize: z.string().trim().min(1).max(200),
          description: z.string().trim().max(600).default(""),
          requirements: z.string().trim().max(600).default(""),
          endDate: z.iso.datetime({ offset: true }),
          instagramUrl: z.url().max(400).nullable().default(null),
        }),
        output: Giveaway,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const values = {
            title: input.title,
            prize: input.prize,
            description: input.description || null,
            requirements: input.requirements || null,
            end_date: input.endDate,
            instagram_url: input.instagramUrl,
          };
          if (input.id) {
            const { data, error } = await supabase.from("giveaways").update(values).eq("id", input.id).select(COLUMNS).single();
            if (error) throw error;
            const { count } = await supabase.from("giveaway_participants").select("id", { count: "exact", head: true }).eq("giveaway_id", input.id);
            return toGiveaway(data, count ?? 0);
          }
          if (new Date(input.endDate).getTime() <= Date.now()) throw apiError(400, "El sorteo debe terminar en el futuro.");
          const { data, error } = await supabase.from("giveaways").insert({ ...values, start_date: new Date().toISOString() }).select(COLUMNS).single();
          if (error) throw error;
          await supabase.from("admin_action_logs").insert({ action_type: "CREATE_GIVEAWAY", description: `Creó el sorteo "${input.title}"` });
          // Announcing it must never undo a giveaway that is already open.
          try {
            const until = new Date(input.endDate).toLocaleDateString("es-ES", { day: "numeric", month: "long", timeZone: "Europe/Madrid" });
            await supabase.functions.invoke("send-push-notification-all", {
              body: {
                notification: { title: "Nuevo sorteo", body: `Participa en "${input.title}" y gana: ${input.prize}. Hasta el ${until}`, tag: "new-giveaway", data: { type: "new-giveaway", url: "/giveaways" } },
                notificationType: "new_giveaway",
                metadata: { giveawayTitle: input.title, prize: input.prize },
              },
            });
          } catch (pushError) {
            console.error("[api] saveAdminGiveaway: announcement failed", pushError);
          }
          return toGiveaway(data, 0);
        },
      }),
      apiPut({
        name: "drawAdminGiveawayWinner",
        summary: "For the shop's admins: picks a winner at random among the people who joined and closes the giveaway.",
        input: z.object({ id: z.uuid() }),
        output: Giveaway,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const [giveaway, joined] = await Promise.all([
            supabase.from("giveaways").select(COLUMNS).eq("id", input.id).maybeSingle(),
            supabase.from("giveaway_participants").select("user_id").eq("giveaway_id", input.id),
          ]);
          if (!giveaway.data) throw apiError(404, "Sorteo no encontrado");
          if (giveaway.data.winner_name) throw apiError(409, "Este sorteo ya tiene ganador.");
          const eligible = eligibleParticipants(joined.data ?? [], giveaway.data.excluded_user_ids ?? []);
          if (!eligible.length) throw apiError(400, joined.data?.length ? "No hay participantes elegibles." : "Nadie se ha apuntado a este sorteo todavía.");
          const pick = new Uint32Array(1);
          crypto.getRandomValues(pick);
          const winner = eligible[(pick[0] ?? 0) % eligible.length];
          if (!winner) throw apiError(400, "No hay participantes elegibles.");
          const { data: profile } = await supabase.from("profiles").select("full_name, username").eq("id", winner.user_id).maybeSingle();
          const { data, error } = await supabase
            .from("giveaways")
            .update({ winner_id: winner.user_id, winner_name: profile?.full_name ?? "Usuario", winner_username: profile?.username ?? null, is_finished: true })
            .eq("id", input.id)
            .select(COLUMNS)
            .single();
          if (error) throw error;
          await supabase.from("admin_action_logs").insert({
            action_type: "SELECT_GIVEAWAY_WINNER",
            description: `Seleccionó a ${profile?.full_name ?? "Usuario"} (@${profile?.username ?? "usuario"}) como ganador del sorteo "${data.title}"`,
            target_user_id: winner.user_id,
            target_user_name: profile?.full_name ?? null,
          });
          try {
            await supabase.functions.invoke("send-push-notification", {
              body: {
                userId: winner.user_id,
                notification: { title: "Felicidades", body: `¡Has ganado el sorteo "${data.title}"! Tu premio: ${data.prize}`, tag: "giveaway-winner", data: { type: "giveaway-winner", url: "/giveaways" } },
                notificationType: "giveaway_winner",
              },
            });
          } catch (pushError) {
            console.error("[api] drawAdminGiveawayWinner: push failed", pushError);
          }
          return toGiveaway(data, joined.data?.length ?? 0);
        },
      }),
      apiDelete({
        name: "deleteAdminGiveaway",
        summary: "For the shop's admins: removes a giveaway and its entries.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { error } = await supabase.from("giveaways").delete().eq("id", input.id);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
