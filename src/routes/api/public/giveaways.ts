import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";

const isOpen = (g: { is_finished: boolean | null; has_winner: boolean | null; start_date: string; end_date: string }, now: number) =>
  !g.is_finished && !g.has_winner && new Date(g.start_date).getTime() <= now && new Date(g.end_date).getTime() >= now;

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
          // The table itself is private: this reads the public columns, the count and the caller's own entry.
          const { data, error } = await supabase.rpc("public_giveaways");
          if (error) throw error;
          const rows = data ?? [];
          const now = Date.now();
          return {
            giveaways: rows.map((g) => ({
              id: g.id,
              title: g.title,
              description: g.description,
              requirements: g.requirements,
              prize: g.prize,
              startDate: g.start_date,
              endDate: g.end_date,
              state: isOpen(g, now) ? ("active" as const) : !g.is_finished && !g.has_winner && new Date(g.start_date).getTime() > now ? ("upcoming" as const) : ("finished" as const),
              winnerUsername: g.winner_username,
              instagramUrl: g.instagram_url,
              participants: Number(g.participants) || 0,
              joined: !!userId && g.joined,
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
          const { data: all } = await supabase.rpc("public_giveaways");
          const g = (all ?? []).find((row) => row.id === input.giveawayId);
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
