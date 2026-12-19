import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { shopNow } from "@/lib/booking-rules";
import { summariseBookings } from "@/lib/shop-stats";
import { requireAdmin } from "@/lib/phone-admin.server";

const Month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const Figures = z.object({ bookings: z.number(), cancelled: z.number(), revenue: z.number(), averageTicket: z.number() });

export const Route = createFileRoute("/api/public/admin/stats")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminStats",
        summary: "For the shop's admins: one month's appointments and income against the month before, with the busiest services and weekdays.",
        input: z.object({ month: Month.optional() }),
        output: z.object({
          month: Month,
          current: Figures,
          previous: Figures,
          topServices: z.array(z.object({ name: z.string(), count: z.number() })),
          byWeekday: z.array(z.number()),
          newClients: z.number(),
          totalClients: z.number(),
          activeMembers: z.number(),
          averageRating: z.number().nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const month = input.month ?? shopNow().date.slice(0, 7);
          const [year = 1970, m = 1] = month.split("-").map(Number);
          const key = (y: number, mo: number) => new Date(Date.UTC(y, mo - 1, 1)).toISOString().slice(0, 10);
          const from = key(year, m);
          const to = key(year, m + 1);
          const before = key(year, m - 1);
          const [bookings, fresh, clients, members, ratings] = await Promise.all([
            supabase.from("bookings").select("booking_date, services, total_price, is_cancelled").gte("booking_date", before).lt("booking_date", to).limit(5000),
            supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", `${from}T00:00:00Z`).lt("created_at", `${to}T00:00:00Z`),
            supabase.from("profiles").select("id", { count: "exact", head: true }),
            supabase.from("user_memberships").select("id", { count: "exact", head: true }).eq("status", "active"),
            supabase.from("ratings").select("rating").limit(2000),
          ]);
          if (bookings.error) throw bookings.error;
          const current = summariseBookings(bookings.data.filter((b) => b.booking_date >= from));
          const previous = summariseBookings(bookings.data.filter((b) => b.booking_date < from));
          const stars = (ratings.data ?? []).map((r) => Number(r.rating)).filter((n) => n > 0);
          return {
            month,
            current: current.figures,
            previous: previous.figures,
            topServices: current.topServices,
            byWeekday: current.byWeekday,
            newClients: fresh.count ?? 0,
            totalClients: clients.count ?? 0,
            activeMembers: members.count ?? 0,
            averageRating: stars.length ? Math.round((stars.reduce((a, b) => a + b, 0) / stars.length) * 10) / 10 : null,
          };
        },
      }),
    ),
  },
});
