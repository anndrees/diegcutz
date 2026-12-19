import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { loadCatalog, loadClosure } from "@/lib/phone-booking.server";

const Item = z.object({
  id: z.uuid(),
  name: z.string(),
  price: z.number(),
  description: z.string().nullable(),
  comingSoon: z.boolean(),
});

export const Route = createFileRoute("/api/public/booking-catalog")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getBookingCatalog",
        summary: "Services, packs and extras that can be booked, and whether the shop is taking bookings.",
        public: true,
        output: z.object({
          services: z.array(Item),
          packs: z.array(
            Item.extend({
              includedServiceIds: z.array(z.uuid()),
              extras: z.array(z.object({ name: z.string(), price: z.number() })),
            }),
          ),
          addons: z.array(Item.omit({ description: true })),
          closure: z.object({ active: z.boolean(), reason: z.string() }),
        }),
        handler: async ({ supabase }) => {
          const [catalog, closure] = await Promise.all([loadCatalog(supabase), loadClosure(supabase)]);
          const item = (s: (typeof catalog.services)[number]) => ({
            id: s.id,
            name: s.name,
            price: s.price,
            description: s.description,
            comingSoon: s.coming_soon,
          });
          return {
            services: catalog.services.filter((s) => s.service_type === "service").map(item),
            packs: catalog.services
              .filter((s) => s.service_type === "pack")
              .map((s) => ({
                ...item(s),
                includedServiceIds: s.included_service_ids ?? [],
                extras: s.extras.map((e) => ({ name: String(e.name), price: Number(e.price) || 0 })),
              })),
            addons: catalog.addons.map((a) => ({ id: a.id, name: a.name, price: a.price, comingSoon: a.coming_soon })),
            closure,
          };
        },
      }),
    ),
  },
});
