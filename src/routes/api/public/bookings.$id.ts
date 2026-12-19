import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Booking, DateKey, SlotTime, toBooking } from "@/lib/api-schemas/booking";
import { apiDelete, apiError, apiHandlers, apiPatch, type ApiContext } from "@/lib/api-route";
import { CHANGE_NOTICE_HOURS, canChangeBooking, shopNow } from "@/lib/booking-rules";
import { loadAvailability, loadClosure } from "@/lib/phone-booking.server";

const LATE = `Solo puedes cambiar o cancelar una cita con al menos ${CHANGE_NOTICE_HOURS} horas de antelación. Escríbenos y lo vemos.`;

/** The caller's own live appointment, still far enough away to change. */
async function changeable({ supabase, userId }: Pick<ApiContext<unknown, string>, "supabase" | "userId">, id: string) {
  const { data, error } = await supabase
    .from("bookings")
    .select("id, booking_date, booking_time, services, total_price, is_cancelled")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data || data.is_cancelled) throw apiError(404, "Cita no encontrada");
  if (!canChangeBooking(data, shopNow())) throw apiError(400, LATE);
  return data;
}

export const Route = createFileRoute("/api/public/bookings/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "rescheduleBooking",
        summary: "Moves the signed-in customer's appointment to another free slot, with 48 hours' notice.",
        input: z.object({ id: z.uuid(), date: DateKey, time: SlotTime }),
        output: Booking,
        handler: async ({ input, supabase, userId }) => {
          await changeable({ supabase, userId }, input.id);
          const closure = await loadClosure(supabase);
          if (closure.active) throw apiError(423, closure.reason);
          const days = await loadAvailability(supabase);
          const slot = days.find((d) => d.date === input.date)?.slots.find((s) => s.time === input.time);
          if (!slot) throw apiError(400, "Ese día u hora no se puede reservar");
          if (!slot.free) throw apiError(409, "Esa hora acaba de ocuparse");
          const { data, error } = await supabase
            .from("bookings")
            .update({ booking_date: input.date, booking_time: `${input.time}:00` })
            .eq("id", input.id)
            .eq("user_id", userId)
            .select("id, booking_date, booking_time, services, total_price")
            .single();
          if (error) {
            if (error.code === "23505") throw apiError(409, "Esa hora acaba de ocuparse");
            throw error;
          }
          return toBooking(data);
        },
      }),
      apiDelete({
        name: "cancelBooking",
        summary: "Cancels the signed-in customer's appointment, with 48 hours' notice; the slot is free again.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ cancelled: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          await changeable({ supabase, userId }, input.id);
          const { error } = await supabase
            .from("bookings")
            .update({ is_cancelled: true, cancelled_at: new Date().toISOString(), cancelled_by: "client" })
            .eq("id", input.id)
            .eq("user_id", userId);
          if (error) throw error;
          return { cancelled: true as const };
        },
      }),
    ),
  },
});
