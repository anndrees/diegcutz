import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { DateKey, SlotTime } from "@/lib/api-schemas/booking";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/style-advice")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "getStyleAdvice",
        summary: "The style advisor: suggests services, and a free slot when asked, for what the signed-in customer describes.",
        input: z.object({ description: z.string().trim().min(10).max(600), preferences: z.string().trim().max(300).default("") }),
        output: z.object({
          message: z.string(),
          serviceIds: z.array(z.string()),
          slot: z.object({ date: DateKey, time: SlotTime, label: z.string() }).nullable(),
        }),
        handler: async ({ input, supabase }) => {
          // The advisor runs as the caller, so it applies the same account checks as on the website.
          const { data, error } = await supabase.functions.invoke("recommend-service", { body: input });
          if (error) throw apiError(502, "No hemos podido contactar con el asesor. Inténtalo de nuevo.");
          const payload = (data ?? {}) as { message?: unknown; serviceId?: unknown; serviceIds?: unknown; slot?: { date?: unknown; time?: unknown; label?: unknown } | null };
          const ids = Array.isArray(payload.serviceIds) && payload.serviceIds.length ? payload.serviceIds : payload.serviceId ? [payload.serviceId] : [];
          const slot = payload.slot;
          const time = typeof slot?.time === "string" ? slot.time.slice(0, 5) : "";
          return {
            message: typeof payload.message === "string" && payload.message ? payload.message : "Esto es lo que te pega más, dime si te encaja.",
            serviceIds: ids.map(String),
            slot:
              slot && typeof slot.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(slot.date) && /^\d{2}:\d{2}$/.test(time)
                ? { date: slot.date, time, label: typeof slot.label === "string" ? slot.label : `${slot.date} ${time}` }
                : null,
          };
        },
      }),
    ),
  },
});
