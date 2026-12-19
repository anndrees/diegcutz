// What the phone app's home screen shows, read the same way the website's mobile home reads it.
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { shopNow } from "@/lib/booking-rules";
import { openingWeek, type HoursRow, type SpecialRow } from "@/lib/opening-week";

type Client = SupabaseClient<Database>;
type Loose = { from: (table: string) => any };

const site = () => (process.env["LOVABLE_SITE_URL"] || "https://diegcutz.es").replace(/\/$/, "");
const absolute = (url: string) => (url.startsWith("/") ? `${site()}${url}` : url);
const ranges = (value: unknown) => (Array.isArray(value) ? (value as { start: string; end: string }[]) : []);

export async function loadHome(supabase: Client) {
  const now = shopNow();
  const loose = supabase as unknown as Loose;
  const [hours, specials, giveaway, marquee, settings, stories, ratings] = await Promise.all([
    supabase.from("business_hours").select("day_of_week,is_closed,is_24h,time_ranges").order("day_of_week"),
    supabase.from("special_hours").select("date,is_closed,time_ranges").gte("date", now.date).order("date").limit(40),
    supabase.rpc("public_giveaways"),
    supabase.from("marquee_items").select("id,text").eq("is_active", true).order("sort_order"),
    supabase.from("app_settings").select("key,value").in("key", ["home_hero_slides", "instagram_feed_enabled"]),
    loose.from("home_stories").select("*").order("created_at", { ascending: true }),
    supabase.rpc("public_reviews", { p_limit: 30 }),
  ]);

  let igEnabled = true;
  let slides: { id: string; url: string; type: string; order?: number; active?: boolean }[] = [];
  for (const s of settings.data ?? []) {
    if (s.key === "instagram_feed_enabled") igEnabled = s.value === true;
    if (s.key === "home_hero_slides" && Array.isArray(s.value)) slides = s.value as unknown as typeof slides;
  }
  const studio = slides
    .filter((s) => s.active !== false && typeof s.url === "string" && s.url)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((s) => ({ id: String(s.id), url: absolute(s.url), video: s.type === "video", linkUrl: null, linkLabel: null }));
  const news = ((stories.data as any[] | null) ?? [])
    .filter((s) => !s.expires_at || new Date(s.expires_at).getTime() > Date.now())
    .map((s) => ({
      id: String(s.id),
      url: absolute(String(s.media_url ?? "")),
      video: s.media_type === "video",
      linkUrl: typeof s.link_url === "string" && s.link_url ? absolute(s.link_url) : null,
      linkLabel: typeof s.link_label === "string" && s.link_label ? s.link_label : null,
    }))
    .filter((s) => s.url);

  if (ratings.error) throw ratings.error;
  const running = (giveaway.data ?? [])
    .filter((g) => !g.is_finished && new Date(g.start_date).getTime() <= Date.now() && new Date(g.end_date).getTime() >= Date.now())
    .sort((a, b) => a.end_date.localeCompare(b.end_date))[0];
  const list = (ratings.data ?? []).map((r) => {
    return {
      id: String(r.id),
      rating: Number(r.rating) || 0,
      comment: r.comment?.trim() || null,
      username: r.username ?? null,
      date: String(r.created_at).slice(0, 10),
    };
  });
  const total = Number(ratings.data?.[0]?.total) || list.length;

  return {
    igEnabled,
    stories: [
      { key: "estudio", name: "Estudio", items: studio },
      { key: "novedades", name: "Novedades", items: news },
    ].filter((g) => g.items.length > 0),
    marquee: (marquee.data ?? []).map((m) => m.text).filter(Boolean),
    giveaway: running ? { title: running.title, prize: running.prize } : null,
    week: openingWeek(
      (hours.data ?? []).map<HoursRow>((h) => ({ dow: h.day_of_week, closed: h.is_closed, allDay: !!h.is_24h, ranges: ranges(h.time_ranges) })),
      (specials.data ?? []).map<SpecialRow>((s) => ({ date: s.date, closed: s.is_closed, ranges: ranges(s.time_ranges) })),
      now.date,
    ),
    reviews: {
      average: list.length ? Math.round((list.reduce((sum, r) => sum + r.rating, 0) / list.length) * 10) / 10 : 0,
      count: total,
      items: list,
    },
  };
}
