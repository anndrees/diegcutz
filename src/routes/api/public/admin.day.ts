import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { DateKey } from "@/lib/api-schemas/booking";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { shopNow } from "@/lib/booking-rules";
import { requireAdmin } from "@/lib/phone-admin.server";
import { loadClosure } from "@/lib/phone-booking.server";

export const Route = createFileRoute("/api/public/admin/day")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminDay",
        summary: "For the shop's admins: one day's appointments with who booked them, and the day's figures.",
        input: z.object({ date: DateKey.optional() }),
        output: z.object({
          date: DateKey,
          today: DateKey,
          closure: z.object({ active: z.boolean(), reason: z.string() }),
          unreadChats: z.number(),
          count: z.number(),
          revenue: z.number(),
          bookings: z.array(
            z.object({
              id: z.uuid(),
              time: z.string(),
              clientName: z.string(),
              clientContact: z.string(),
              userId: z.uuid().nullable(),
              services: z.array(z.string()),
              total: z.number(),
              cancelled: z.boolean(),
              playlistUrl: z.string().nullable(),
            }),
          ),
        }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const today = shopNow().date;
          const date = input.date ?? today;
          const [rows, closure, chats] = await Promise.all([
            supabase
              .from("bookings")
              .select("id, booking_time, client_name, client_contact, user_id, services, total_price, is_cancelled, playlist_url")
              .eq("booking_date", date)
              .order("booking_time"),
            loadClosure(supabase),
            supabase.from("chat_conversations").select("id", { count: "exact", head: true }).eq("unread_by_admin", true),
          ]);
          if (rows.error) throw rows.error;
          const live = rows.data.filter((b) => !b.is_cancelled);
          return {
            date,
            today,
            closure,
            unreadChats: chats.count ?? 0,
            count: live.length,
            revenue: Math.round(live.reduce((sum, b) => sum + Number(b.total_price), 0) * 100) / 100,
            bookings: rows.data.map((b) => ({
              id: b.id,
              time: b.booking_time.slice(0, 5),
              clientName: b.client_name,
              clientContact: b.client_contact,
              userId: b.user_id,
              services: Array.isArray(b.services) ? b.services.map(String) : [],
              total: Number(b.total_price),
              cancelled: !!b.is_cancelled,
              playlistUrl: b.playlist_url,
            })),
          };
        },
      }),
    ),
  },
});
