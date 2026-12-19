import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

const Plan = z.object({ id: z.uuid(), name: z.string(), price: z.number(), active: z.boolean(), comingSoon: z.boolean(), members: z.number() });
const COLUMNS = "id, name, price, is_active, is_coming_soon";

export const Route = createFileRoute("/api/public/admin/plans")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminPlans",
        summary: "For the shop's admins: every club plan, on sale or not, with how many members it has now.",
        output: z.object({ plans: z.array(Plan) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const [plans, members] = await Promise.all([
            supabase.from("memberships").select(COLUMNS).order("sort_order"),
            supabase.from("user_memberships").select("membership_id").eq("status", "active"),
          ]);
          if (plans.error) throw plans.error;
          return {
            plans: plans.data.map((p) => ({
              id: p.id,
              name: p.name,
              price: Number(p.price),
              active: p.is_active,
              comingSoon: p.is_coming_soon,
              members: (members.data ?? []).filter((m) => m.membership_id === p.id).length,
            })),
          };
        },
      }),
      apiPost({
        name: "saveAdminPlan",
        summary: "For the shop's admins: changes a club plan's name or monthly price, or whether it is on sale.",
        input: z.object({ id: z.uuid(), name: z.string().trim().min(1).max(60), price: z.number().min(0).max(1000), active: z.boolean(), comingSoon: z.boolean() }),
        output: Plan.omit({ members: true }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { data, error } = await supabase
            .from("memberships")
            .update({ name: input.name, price: input.price, is_active: input.active, is_coming_soon: input.comingSoon })
            .eq("id", input.id)
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return { id: data.id, name: data.name, price: Number(data.price), active: data.is_active, comingSoon: data.is_coming_soon };
        },
      }),
    ),
  },
});
