import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const isOpen = (g: { is_finished: boolean | null; winner_id: string | null; start_date: string; end_date: string }, now: number) =>
  !g.is_finished && !g.winner_id && new Date(g.start_date).getTime() <= now && new Date(g.end_date).getTime() >= now;

export const Route = createFileRoute("/api/public/giveaways")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listGiveaways",
        summary: "Every giveaway, newest first, with how many people joined and whether the caller did.",
        public: true,
        output: z.object({
          giveaways: z.array(
            z.object({
              id: z.uuid(),
              title: z.string(),
              description: z.string().nullable(),
              requirements: z.string().nullable(),
              prize: z.string(),
              startDate: z.string(),
              endDate: z.string(),
              state: z.enum(["active", "upcoming", "finished"]),
              winnerUsername: z.string().nullable(),
              instagramUrl: z.string().nullable(),
              participants: z.number(),
              joined: z.boolean(),
            }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          const { data } = await supabase.from("giveaways").select("*").order("start_date", { ascending: false });
          const rows = data ?? [];
          const now = Date.now();
          const [counts, mine] = await Promise.all([
            Promise.all(
              rows.map((g) =>
                supabase.from("giveaway_participants").select("id", { count: "exact", head: true }).eq("giveaway_id", g.id),
              ),
            ),
            userId
              ? supabase.from("giveaway_participants").select("giveaway_id").eq("user_id", userId)
              : Promise.resolve({ data: [] as { giveaway_id: string }[] }),
          ]);
          const joined = new Set((mine.data ?? []).map((p) => p.giveaway_id));
          return {
            giveaways: rows.map((g, i) => ({
              id: g.id,
              title: g.title,
              description: g.description,
              requirements: g.requirements,
              prize: g.prize,
              startDate: g.start_date,
              endDate: g.end_date,
              state: isOpen(g, now) ? ("active" as const) : !g.is_finished && !g.winner_id && new Date(g.start_date).getTime() > now ? ("upcoming" as const) : ("finished" as const),
              winnerUsername: g.winner_username,
              instagramUrl: g.instagram_url,
              participants: counts[i]?.count ?? 0,
              joined: joined.has(g.id),
            })),
          };
        },
      }),
      apiPost({
        name: "joinGiveaway",
        summary: "Enters the signed-in person in a giveaway that is running now.",
        input: z.object({ giveawayId: z.uuid() }),
        output: z.object({ joined: z.literal(true) }),
        handler: async ({ supabase, userId, input }) => {
          const { data: g } = await supabase.from("giveaways").select("is_finished,winner_id,start_date,end_date").eq("id", input.giveawayId).maybeSingle();
          if (!g || !isOpen(g, Date.now())) throw apiError(400, "Este sorteo no está abierto.");
          const { error } = await supabase.from("giveaway_participants").insert({ giveaway_id: input.giveawayId, user_id: userId });
          // Already in: the same answer as joining.
          if (error && error.code !== "23505") throw apiError(400, "No se pudo registrar tu participación.");
          return { joined: true as const };
        },
      }),
    ),
  },
});
