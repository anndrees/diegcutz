import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { isUpcomingBooking, shopNow } from "@/lib/booking-rules";

export const Route = createFileRoute("/api/public/ratings")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "rateBooking",
        summary: "Rates one of the signed-in customer's past appointments, once.",
        input: z.object({ bookingId: z.uuid(), rating: z.number().int().min(1).max(5), comment: z.string().trim().max(500).optional() }),
        output: z.object({ rating: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: booking } = await supabase
            .from("bookings")
            .select("booking_date, booking_time, is_cancelled")
            .eq("id", input.bookingId)
            .eq("user_id", userId)
            .maybeSingle();
          if (!booking || booking.is_cancelled) throw apiError(404, "Cita no encontrada");
          if (isUpcomingBooking(booking, shopNow())) throw apiError(400, "Podrás valorar la cita cuando haya pasado.");
          const { count } = await supabase.from("ratings").select("id", { count: "exact", head: true }).eq("booking_id", input.bookingId);
          if (count) throw apiError(409, "Ya valoraste esta cita.");
          const { error } = await supabase
            .from("ratings")
            .insert({ booking_id: input.bookingId, user_id: userId, rating: input.rating, comment: input.comment || null });
          if (error) throw error;
          return { rating: input.rating };
        },
      }),
    ),
  },
});
