import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

const Coupon = z.object({
  id: z.uuid(),
  code: z.string(),
  description: z.string(),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number(),
  minPurchase: z.number(),
  maxUses: z.number().nullable(),
  uses: z.number(),
  endDate: z.string().nullable(),
  active: z.boolean(),
});
const COLUMNS = "id, code, description, discount_type, discount_value, min_purchase, max_uses, current_uses, end_date, is_active";
type Row = { id: string; code: string; description: string | null; discount_type: string; discount_value: number; min_purchase: number | null; max_uses: number | null; current_uses: number; end_date: string | null; is_active: boolean };
const toCoupon = (r: Row) => ({
  id: r.id,
  code: r.code,
  description: r.description ?? "",
  discountType: r.discount_type === "fixed" ? ("fixed" as const) : ("percentage" as const),
  discountValue: Number(r.discount_value),
  minPurchase: Number(r.min_purchase ?? 0),
  maxUses: r.max_uses,
  uses: r.current_uses,
  endDate: r.end_date,
  active: r.is_active,
});

export const Route = createFileRoute("/api/public/admin/coupons")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminCoupons",
        summary: "For the shop's admins: every discount code with how many times it has been used.",
        output: z.object({ coupons: z.array(Coupon) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const { data, error } = await supabase.from("coupons").select(COLUMNS).order("created_at", { ascending: false });
          if (error) throw error;
          return { coupons: data.map(toCoupon) };
        },
      }),
      apiPost({
        name: "saveAdminCoupon",
        summary: "For the shop's admins: creates a discount code, or changes one when an id is sent.",
        input: z.object({
          id: z.uuid().optional(),
          code: z.string().trim().min(3).max(24).regex(/^[A-Za-z0-9_-]+$/),
          description: z.string().trim().max(200).default(""),
          discountType: z.enum(["percentage", "fixed"]),
          discountValue: z.number().positive().max(1000),
          minPurchase: z.number().min(0).max(1000).default(0),
          maxUses: z.number().int().positive().max(100000).nullable().default(null),
          endDate: z.iso.datetime({ offset: true }).nullable().default(null),
          active: z.boolean().default(true),
        }),
        output: Coupon,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.discountType === "percentage" && input.discountValue > 100) throw apiError(400, "Un descuento en porcentaje no puede pasar de 100.");
          const values = {
            code: input.code.toUpperCase(),
            description: input.description || null,
            discount_type: input.discountType,
            discount_value: input.discountValue,
            min_purchase: input.minPurchase,
            max_uses: input.maxUses,
            end_date: input.endDate,
            is_active: input.active,
          };
          const query = input.id ? supabase.from("coupons").update(values).eq("id", input.id) : supabase.from("coupons").insert(values);
          const { data, error } = await query.select(COLUMNS).single();
          if (error) {
            if (error.code === "23505") throw apiError(409, "Ya existe un cupón con ese código.");
            throw error;
          }
          return toCoupon(data);
        },
      }),
      apiDelete({
        name: "deleteAdminCoupon",
        summary: "For the shop's admins: removes a discount code.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { error } = await supabase.from("coupons").delete().eq("id", input.id);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
