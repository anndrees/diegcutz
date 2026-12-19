import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/memberships")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMemberships",
        summary: "The club's plans in order, and which one the caller has.",
        public: true,
        output: z.object({
          plans: z.array(
            z.object({ id: z.uuid(), name: z.string(), price: z.number(), benefits: z.array(z.string()), comingSoon: z.boolean() }),
          ),
          activePlanId: z.uuid().nullable(),
        }),
        handler: async ({ supabase, userId }) => {
          const [plans, mine] = await Promise.all([
            supabase.from("memberships").select("*").eq("is_active", true).order("sort_order"),
            userId
              ? supabase.from("user_memberships").select("membership_id").eq("user_id", userId).eq("status", "active").maybeSingle()
              : Promise.resolve({ data: null }),
          ]);
          return {
            plans: (plans.data ?? []).map((m) => ({
              id: m.id,
              name: m.name,
              price: Number(m.price) || 0,
              benefits: Array.isArray(m.benefits) ? m.benefits.map(String) : [],
              comingSoon: !!m.is_coming_soon,
            })),
            activePlanId: mine.data?.membership_id ?? null,
          };
        },
      }),
    ),
  },
});
