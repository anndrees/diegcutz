import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/app-links")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAppLinks",
        summary: "Web pages the phone app opens for a person: privacy and terms.",
        public: true,
        output: z.object({ privacyUrl: z.url(), termsUrl: z.url() }),
        handler: async () => {
          const site = (process.env["LOVABLE_SITE_URL"] || "https://diegcutz.es").replace(/\/$/, "");
          return { privacyUrl: `${site}/privacy`, termsUrl: `${site}/terms` };
        },
      }),
    ),
  },
});
