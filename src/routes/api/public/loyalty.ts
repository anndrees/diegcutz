import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { freeCutServiceIds } from "@/lib/booking-rules";
import { loadCatalog } from "@/lib/phone-booking.server";

export const Route = createFileRoute("/api/public/loyalty")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getLoyalty",
        summary: "The signed-in customer's loyalty card: stamps, free cuts and the code the shop scans.",
        output: z.object({
          // Off: the shop gives free cuts by hand and there is no stamp card.
          enabled: z.boolean(),
          stamps: z.number(),
          totalVisits: z.number(),
          freeCuts: z.number(),
          qrToken: z.string().nullable(),
          freeCutServices: z.array(z.string()),
        }),
        handler: async ({ supabase, userId }) => {
          const [setting, rewards, profile, catalog] = await Promise.all([
            supabase.from("app_settings").select("value").eq("key", "loyalty_program_enabled").maybeSingle(),
            supabase.from("loyalty_rewards").select("completed_bookings, free_cuts_available").eq("user_id", userId).maybeSingle(),
            supabase.from("profiles").select("loyalty_token").eq("id", userId).maybeSingle(),
            loadCatalog(supabase),
          ]);
          const visits = rewards.data?.completed_bookings ?? 0;
          const free = freeCutServiceIds(catalog.services);
          return {
            enabled: setting.data?.value === true,
            stamps: visits % 10,
            totalVisits: visits,
            freeCuts: rewards.data?.free_cuts_available ?? 0,
            qrToken: profile.data?.loyalty_token ?? null,
            freeCutServices: catalog.services.filter((s) => free.includes(s.id)).map((s) => s.name),
          };
        },
      }),
    ),
  },
});
