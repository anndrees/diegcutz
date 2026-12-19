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
            z.object({
              id: z.uuid(),
              name: z.string(),
              price: z.number(),
              benefits: z.array(z.string()),
              comingSoon: z.boolean(),
              // What the plans are compared on. Beards: -1 is unlimited.
              freeServicesPerMonth: z.number().optional(),
              beardsIncluded: z.number().optional(),
              productDiscountPercent: z.number().optional(),
              freeProducts: z.object({ count: z.number(), everyMonths: z.number() }).optional(),
              imageConsulting: z.boolean().optional(),
            }),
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
              freeServicesPerMonth: Number(m.free_services_per_month) || 0,
              beardsIncluded: Number(m.includes_beard_count) || 0,
              productDiscountPercent: Number(m.product_discount_percent) || 0,
              freeProducts: { count: Number(m.free_products_per_period) || 0, everyMonths: Number(m.free_product_period_months) || 0 },
              imageConsulting: !!m.image_consulting,
            })),
            activePlanId: mine.data?.membership_id ?? null,
          };
        },
      }),
    ),
  },
});
