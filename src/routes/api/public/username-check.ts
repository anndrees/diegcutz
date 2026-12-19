import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/username-check")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "checkUsername",
        summary: "Whether a username is still free, for the sign-up form.",
        public: true,
        input: z.object({ username: z.string().trim().min(3).max(30).regex(/^[a-z0-9_.]+$/) }),
        output: z.object({ available: z.boolean() }),
        handler: async ({ input, supabase }) => {
          const { data, error } = await supabase.rpc("username_taken", { p_username: input.username });
          if (error) throw error;
          return { available: data !== true };
        },
      }),
    ),
  },
});
