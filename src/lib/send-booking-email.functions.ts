import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  clientName: z.string().min(1).max(200),
  clientContact: z.string().max(200),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bookingTime: z.string().max(20),
  services: z.array(z.string().max(200)).max(30),
  totalPrice: z.number().min(0).max(100000),
  playlistUrl: z.string().url().max(1000).optional(),
  isFreeCut: z.boolean().optional(),
});

/** Emails the shop about a new booking. Signed-in customers only, so the endpoint is not an open mail relay. */
export const sendBookingEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const { emailShopAboutBooking } = await import("./booking-email.server");
    await emailShopAboutBooking(data);
    return { success: true };
  });
