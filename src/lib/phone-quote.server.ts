// Prices a phone booking for one customer: catalog prices, membership discount on extras, optional coupon.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { couponDiscount, priceSelection } from "./booking-rules";
import { loadAddonDiscount, loadCatalog } from "./phone-booking.server";

type CouponResult = { valid: boolean; error?: string; coupon_id?: string; code?: string; discount_type?: string; discount_value?: number };

export async function quoteSelection(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: { packId?: string | null | undefined; serviceIds: string[]; addonIds: string[]; couponCode?: string | undefined; freeCut?: boolean | undefined },
) {
  const [catalog, membership] = await Promise.all([loadCatalog(supabase), loadAddonDiscount(supabase, userId)]);
  const priced = priceSelection(
    catalog,
    { packId: input.packId ?? null, serviceIds: input.serviceIds, addonIds: input.addonIds },
    membership?.percent ?? 0,
    input.freeCut === true,
  );
  if (!priced) return null;

  let coupon: { valid: boolean; code: string; message: string; id: string | null } | null = null;
  let discount = 0;
  // A free cut takes no coupon, as on the website.
  if (input.couponCode && !input.freeCut) {
    const { data, error } = await supabase.rpc("validate_coupon", {
      p_code: input.couponCode,
      p_user_id: userId,
      p_total: priced.subtotal,
    });
    const result = (error ? { valid: false } : data) as CouponResult;
    if (result.valid && result.coupon_id && result.discount_type && result.discount_value !== undefined) {
      discount = couponDiscount(priced.subtotal, { type: result.discount_type, value: Number(result.discount_value) });
      const amount = result.discount_type === "percentage" ? `${result.discount_value}%` : `${result.discount_value}€`;
      coupon = { valid: true, code: result.code ?? input.couponCode, message: `Descuento de ${amount} aplicado`, id: result.coupon_id };
    } else {
      coupon = { valid: false, code: input.couponCode, message: result.error || "Cupón no válido", id: null };
    }
  }
  return {
    priced,
    discount,
    total: Math.max(0, Math.round((priced.subtotal - discount) * 100) / 100),
    membershipName: membership?.name ?? null,
    coupon,
  };
}
