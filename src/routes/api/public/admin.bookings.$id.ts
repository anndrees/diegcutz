import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { DateKey, SlotTime } from "@/lib/api-schemas/booking";
import { apiDelete, apiError, apiHandlers, apiPatch } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/bookings/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "adminRescheduleBooking",
        summary: "For the shop's admins: moves any appointment to another day and hour, with no notice period.",
        input: z.object({ id: z.uuid(), date: DateKey, time: SlotTime }),
        output: z.object({ date: DateKey, time: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { data: taken } = await supabase.rpc("booked_slots", { p_from: input.date, p_to: input.date });
          if ((taken ?? []).some((b) => b.booking_time.slice(0, 5) === input.time)) throw apiError(409, "Esa hora ya está ocupada.");
          const { error } = await supabase
            .from("bookings")
            .update({ booking_date: input.date, booking_time: `${input.time}:00`, is_cancelled: false, cancelled_at: null, cancelled_by: null })
            .eq("id", input.id);
          if (error) {
            if (error.code === "23505") throw apiError(409, "Esa hora ya está ocupada.");
            throw error;
          }
          return { date: input.date, time: input.time };
        },
      }),
      apiDelete({
        name: "adminCancelBooking",
        summary: "For the shop's admins: cancels any appointment and frees its slot.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ cancelled: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { error } = await supabase
            .from("bookings")
            .update({ is_cancelled: true, cancelled_at: new Date().toISOString(), cancelled_by: "admin" })
            .eq("id", input.id);
          if (error) throw error;
          return { cancelled: true as const };
        },
      }),
    ),
  },
});
