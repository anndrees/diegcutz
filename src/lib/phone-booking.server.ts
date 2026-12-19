// Loads what the phone app's booking operations share. Server only.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import {
  addDays,
  buildAvailability,
  lastBookableDate,
  shopNow,
  type CatalogAddon,
  type CatalogService,
  type DayHours,
  type TimeRange,
} from "./booking-rules";

type Db = SupabaseClient<Database>;

export type CustomExtra = { name: string; price: number };

export async function loadCatalog(supabase: Db) {
  const [services, addons] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, price, description, service_type, coming_soon, included_service_ids, custom_extras")
      .order("name"),
    supabase.from("optional_addons").select("id, name, price, coming_soon").order("name"),
  ]);
  if (services.error) throw services.error;
  if (addons.error) throw addons.error;
  return {
    services: services.data.map((s) => ({
      ...s,
      price: Number(s.price),
      extras: (Array.isArray(s.custom_extras) ? s.custom_extras : []) as CustomExtra[],
    })) satisfies CatalogService[],
    addons: addons.data.map((a) => ({ ...a, price: Number(a.price) })) satisfies CatalogAddon[],
  };
}

export async function loadClosure(supabase: Db): Promise<{ active: boolean; reason: string }> {
  const { data, error } = await supabase.from("app_settings").select("value").eq("key", "temporary_closure").maybeSingle();
  if (error) throw error;
  const value = (data?.value ?? {}) as { active?: unknown; reason?: unknown };
  return { active: value.active === true, reason: typeof value.reason === "string" ? value.reason : "" };
}

export async function loadAvailability(supabase: Db, now = shopNow()) {
  const [hours, settings, booked] = await Promise.all([
    supabase.from("business_hours").select("day_of_week, is_closed, is_24h, time_ranges").order("day_of_week"),
    supabase.from("app_settings").select("key, value").in("key", ["block_same_day_enabled", "block_same_day_from_hour"]),
    supabase.rpc("booked_slots", { p_from: now.date, p_to: addDays(lastBookableDate(now.date), 1) }),
  ]);
  if (hours.error) throw hours.error;
  if (booked.error) throw booked.error;
  const setting = (key: string) => settings.data?.find((s) => s.key === key)?.value;
  const fromHour = setting("block_same_day_from_hour");
  return buildAvailability({
    hours: hours.data.map((h) => ({
      ...h,
      time_ranges: (Array.isArray(h.time_ranges) ? h.time_ranges : []) as TimeRange[],
    })) satisfies DayHours[],
    booked: booked.data ?? [],
    now,
    sameDay: { enabled: setting("block_same_day_enabled") === true, fromHour: typeof fromHour === "number" ? fromHour : 13 },
  });
}

/** The percentage an active membership takes off extras; 0 without one. */
export async function loadAddonDiscount(supabase: Db, userId: string): Promise<{ name: string; percent: number } | null> {
  const { data } = await supabase
    .from("user_memberships")
    .select("membership:memberships!user_memberships_membership_id_fkey(name, product_discount_percent)")
    .eq("user_id", userId)
    .eq("status", "active")
    .maybeSingle();
  const membership = Array.isArray(data?.membership) ? data?.membership[0] : data?.membership;
  if (!membership) return null;
  return { name: membership.name, percent: Number(membership.product_discount_percent) || 0 };
}
