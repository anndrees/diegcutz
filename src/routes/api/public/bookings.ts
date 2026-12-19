import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Booking, DateKey, SelectionInput, SlotTime, toBooking } from "@/lib/api-schemas/booking";
import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { isUpcomingBooking, shopNow } from "@/lib/booking-rules";
import { loadAvailability } from "@/lib/phone-booking.server";
import { quoteSelection } from "@/lib/phone-quote.server";

const playlistUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => /^https?:\/\/\S+$/i.test(value), "URL no válida")
  .optional();

export const Route = createFileRoute("/api/public/bookings")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listMyBookings",
        summary: "The signed-in customer's appointments from today on, soonest first.",
        output: z.object({ upcoming: z.array(Booking) }),
        handler: async ({ supabase, userId }) => {
          const now = shopNow();
          const { data, error } = await supabase
            .from("bookings")
            .select("id, booking_date, booking_time, services, total_price, is_cancelled")
            .eq("user_id", userId)
            .gte("booking_date", now.date)
            .order("booking_date")
            .order("booking_time");
          if (error) throw error;
          return { upcoming: data.filter((b) => !b.is_cancelled && isUpcomingBooking(b, now)).map(toBooking) };
        },
      }),
      apiPost({
        name: "createBooking",
        summary: "Books a free slot for the signed-in customer; payment is at the shop.",
        input: z.object({
          date: DateKey,
          time: SlotTime,
          ...SelectionInput,
          couponCode: z.string().trim().max(60).optional(),
          playlistUrl,
        }),
        output: Booking,
        handler: async ({ input, supabase, userId }) => {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("full_name, contact_value, is_banned, ban_reason, is_restricted, restriction_ends_at")
            .eq("id", userId)
            .maybeSingle();
          if (profileError) throw profileError;
          if (!profile) throw apiError(404, "Perfil no encontrado");
          if (profile.is_banned) throw apiError(403, profile.ban_reason || "Tu cuenta ha sido suspendida.");
          if (profile.is_restricted && profile.restriction_ends_at && new Date(profile.restriction_ends_at) > new Date()) {
            throw apiError(403, "Tu cuenta está temporalmente restringida y no puede reservar todavía.");
          }

          const quote = await quoteSelection(supabase, userId, input);
          if (!quote) throw apiError(400, "Esa selección no se puede reservar");
          if (quote.coupon && !quote.coupon.valid) throw apiError(400, quote.coupon.message);

          const days = await loadAvailability(supabase);
          const slot = days.find((d) => d.date === input.date)?.slots.find((s) => s.time === input.time);
          if (!slot) throw apiError(400, "Ese día u hora no se puede reservar");
          if (!slot.free) throw apiError(409, "Esa hora acaba de ocuparse");

          const { data, error } = await supabase
            .from("bookings")
            .insert({
              booking_date: input.date,
              booking_time: `${input.time}:00`,
              client_name: profile.full_name,
              client_contact: profile.contact_value,
              services: quote.priced.lines,
              total_price: quote.total,
              original_price: quote.priced.subtotal,
              discount_amount: quote.discount,
              coupon_id: quote.coupon?.id ?? null,
              user_id: userId,
              playlist_url: input.playlistUrl || null,
              service_ids: quote.priced.serviceIds,
            })
            .select("id, booking_date, booking_time, services, total_price")
            .single();
          if (error) {
            // The database enforces the temporary closure and guards each slot.
            if (error.hint === "temporary_closure" || error.message.includes("DIEGCUTZ_TEMPORARY_CLOSURE")) {
              throw apiError(423, /Motivo: ([\s\S]*)$/.exec(error.message)?.[1] ?? "");
            }
            if (error.code === "23505") throw apiError(409, "Esa hora acaba de ocuparse");
            throw error;
          }

          if (quote.coupon?.id) {
            await supabase.from("coupon_uses").insert({
              coupon_id: quote.coupon.id,
              user_id: userId,
              booking_id: data.id,
              discount_applied: quote.discount,
            });
          }

          // Telling the shop and the customer must never undo a confirmed booking.
          try {
            const { emailShopAboutBooking } = await import("@/lib/booking-email.server");
            await emailShopAboutBooking({
              clientName: profile.full_name,
              clientContact: profile.contact_value,
              bookingDate: input.date,
              bookingTime: input.time,
              services: quote.priced.lines,
              totalPrice: quote.total,
              playlistUrl: input.playlistUrl,
            });
          } catch (emailError) {
            console.error("[api] createBooking: shop email failed", emailError);
          }
          try {
            const day = new Date(input.date).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
            await supabase.functions.invoke("send-push-notification", {
              body: {
                userId,
                notification: {
                  title: "Reserva confirmada",
                  body: `Tu cita para ${quote.priced.lines.join(", ")} es el ${day} a las ${input.time}`,
                  tag: "booking-confirmation",
                  data: { type: "booking-confirmation", url: "/user" },
                },
                notificationType: "booking_confirmation",
              },
            });
          } catch (pushError) {
            console.error("[api] createBooking: push failed", pushError);
          }

          return toBooking(data);
        },
      }),
    ),
  },
});
