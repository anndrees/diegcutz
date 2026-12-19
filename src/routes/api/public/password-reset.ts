import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/password-reset")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "requestPasswordReset",
        summary: "Asks the shop for a new password for a username or phone. The answer never says whether the account exists.",
        // Someone locked out has no session. The database function keeps one pending request per account every ten
        // minutes, sends nothing and returns nothing, exactly as the website's form does.
        public: true,
        input: z.object({ identifier: z.string().trim().min(2).max(80) }),
        output: z.object({ requested: z.literal(true) }),
        handler: async ({ input, supabase }) => {
          const { error } = await supabase.rpc("request_password_reset", { p_identifier: input.identifier });
          if (error) console.error("[api] requestPasswordReset", error.message);
          return { requested: true as const };
        },
      }),
    ),
  },
});
