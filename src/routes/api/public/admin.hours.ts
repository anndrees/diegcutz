import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { DateKey } from "@/lib/api-schemas/booking";
import { apiDelete, apiError, apiGet, apiHandlers, apiPost, apiPut } from "@/lib/api-route";
import { shopNow } from "@/lib/booking-rules";
import { requireAdmin } from "@/lib/phone-admin.server";

const Clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Range = z.object({ start: Clock, end: Clock });
const Ranges = z.array(Range).max(4);
const toRanges = (value: unknown) => {
  const parsed = z.array(z.object({ start: z.string(), end: z.string() })).safeParse(value);
  return parsed.success ? parsed.data.map((r) => ({ start: r.start.slice(0, 5), end: r.end.slice(0, 5) })) : [];
};
/** Open hours must run forwards and not overlap, or the slot list would repeat or skip hours. */
function checkRanges(ranges: { start: string; end: string }[]) {
  const sorted = [...ranges].sort((a, b) => a.start.localeCompare(b.start));
  sorted.forEach((range, i) => {
    if (range.start >= range.end) throw apiError(400, "Cada tramo debe terminar después de empezar.");
    const before = sorted[i - 1];
    if (before && before.end > range.start) throw apiError(400, "Los tramos no pueden solaparse.");
  });
  return sorted;
}
const Weekday = z.object({ day: z.number().int().min(0).max(6), closed: z.boolean(), ranges: Ranges });
const Special = z.object({ id: z.uuid(), date: DateKey, closed: z.boolean(), ranges: Ranges, note: z.string() });

export const Route = createFileRoute("/api/public/admin/hours")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminHours",
        summary: "For the shop's admins: the weekly opening hours and the dated exceptions still to come.",
        output: z.object({ week: z.array(Weekday), special: z.array(Special) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const [week, special] = await Promise.all([
            supabase.from("business_hours").select("day_of_week, is_closed, time_ranges").order("day_of_week"),
            supabase.from("special_hours").select("id, date, is_closed, time_ranges, note").gte("date", shopNow().date).order("date"),
          ]);
          if (week.error) throw week.error;
          return {
            week: week.data.map((d) => ({ day: d.day_of_week, closed: d.is_closed, ranges: toRanges(d.time_ranges) })),
            special: (special.data ?? []).map((s) => ({ id: s.id, date: s.date, closed: s.is_closed, ranges: toRanges(s.time_ranges), note: s.note ?? "" })),
          };
        },
      }),
      apiPut({
        name: "setAdminWeekday",
        summary: "For the shop's admins: sets one weekday's opening hours, or closes it.",
        input: Weekday,
        output: Weekday,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const ranges = input.closed ? [] : checkRanges(input.ranges);
          if (!input.closed && !ranges.length) throw apiError(400, "Añade al menos un tramo o marca el día como cerrado.");
          const { error } = await supabase
            .from("business_hours")
            .upsert({ day_of_week: input.day, is_closed: input.closed, is_24h: false, time_ranges: ranges, updated_at: new Date().toISOString() }, { onConflict: "day_of_week" });
          if (error) throw error;
          return { day: input.day, closed: input.closed, ranges };
        },
      }),
      apiPost({
        name: "saveAdminSpecialDay",
        summary: "For the shop's admins: gives one date its own hours or closes it, replacing what that date had.",
        input: z.object({ date: DateKey, closed: z.boolean(), ranges: Ranges, note: z.string().trim().max(200).default("") }),
        output: Special,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.date < shopNow().date) throw apiError(400, "Esa fecha ya ha pasado.");
          const ranges = input.closed ? [] : checkRanges(input.ranges);
          if (!input.closed && !ranges.length) throw apiError(400, "Añade al menos un tramo o marca el día como cerrado.");
          const { data, error } = await supabase
            .from("special_hours")
            .upsert({ date: input.date, is_closed: input.closed, time_ranges: ranges, note: input.note || null, updated_at: new Date().toISOString() }, { onConflict: "date" })
            .select("id, date, is_closed, time_ranges, note")
            .single();
          if (error) throw error;
          return { id: data.id, date: data.date, closed: data.is_closed, ranges: toRanges(data.time_ranges), note: data.note ?? "" };
        },
      }),
      apiDelete({
        name: "deleteAdminSpecialDay",
        summary: "For the shop's admins: removes a dated exception, so that date follows the weekly hours again.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { error } = await supabase.from("special_hours").delete().eq("id", input.id);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
