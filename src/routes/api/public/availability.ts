import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { DateKey, SlotTime } from "@/lib/api-schemas/booking";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { loadAvailability } from "@/lib/phone-booking.server";

export const Route = createFileRoute("/api/public/availability")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAvailability",
        summary: "Every bookable day from today to two months ahead, with its one-hour slots.",
        public: true,
        output: z.object({
          days: z.array(
            z.object({
              date: DateKey,
              state: z.enum(["open", "few", "full", "closed"]),
              slots: z.array(z.object({ time: SlotTime, free: z.boolean() })),
            }),
          ),
        }),
        handler: async ({ supabase }) => ({ days: await loadAvailability(supabase) }),
      }),
    ),
  },
});
