import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/membership-survey")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "submitMembershipSurvey",
        summary: "A club member's rating of their plan, with an optional comment.",
        input: z.object({ rating: z.number().int().min(1).max(5), comment: z.string().trim().max(600).default("") }),
        output: z.object({ done: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          const { data: sub } = await supabase.from("user_memberships").select("membership_id").eq("user_id", userId).eq("status", "active").maybeSingle();
          if (!sub) throw apiError(400, "La encuesta es para miembros del club.");
          const { error } = await supabase
            .from("membership_surveys")
            .insert({ user_id: userId, membership_id: sub.membership_id, rating: input.rating, comment: input.comment || null });
          if (error) throw error;
          return { done: true as const };
        },
      }),
    ),
  },
});
