import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPut } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/closure")({
  server: {
    handlers: apiHandlers(
      apiPut({
        name: "setAdminClosure",
        summary: "For the shop's admins: opens or closes booking for everyone, with the reason customers read.",
        input: z.object({ active: z.boolean(), reason: z.string().trim().max(300).default("") }),
        output: z.object({ active: z.boolean(), reason: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.active && !input.reason) throw apiError(400, "Escribe el motivo del cierre para activarlo.");
          const at = new Date().toISOString();
          const { error } = await supabase
            .from("app_settings")
            .upsert({ key: "temporary_closure", value: { active: input.active, reason: input.reason, updated_at: at }, updated_at: at }, { onConflict: "key" });
          if (error) throw error;
          return { active: input.active, reason: input.reason };
        },
      }),
    ),
  },
});
