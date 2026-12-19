import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { SelectionInput } from "@/lib/api-schemas/booking";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { quoteSelection } from "@/lib/phone-quote.server";

export const Route = createFileRoute("/api/public/booking-quote")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "quoteBooking",
        summary: "The price of a selection for the signed-in customer, with an optional coupon.",
        input: z.object({ ...SelectionInput, couponCode: z.string().trim().max(60).optional() }),
        output: z.object({
          items: z.array(z.object({ label: z.string(), price: z.number() })),
          subtotal: z.number(),
          discount: z.number(),
          total: z.number(),
          membershipName: z.string().nullable(),
          coupon: z.object({ valid: z.boolean(), code: z.string(), message: z.string() }).nullable(),
        }),
        handler: async ({ input, supabase, userId }) => {
          const quote = await quoteSelection(supabase, userId, input);
          if (!quote) throw apiError(400, "Esa selección no se puede reservar");
          return {
            items: quote.priced.items,
            subtotal: quote.priced.subtotal,
            discount: quote.discount,
            total: quote.total,
            membershipName: quote.membershipName,
            coupon: quote.coupon ? { valid: quote.coupon.valid, code: quote.coupon.code, message: quote.coupon.message } : null,
          };
        },
      }),
    ),
  },
});
