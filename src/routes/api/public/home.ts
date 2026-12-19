import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { loadHome } from "@/lib/phone-home.server";

const Story = z.object({
  id: z.string(),
  url: z.string(),
  video: z.boolean(),
  linkUrl: z.string().nullable(),
  linkLabel: z.string().nullable(),
});

export const Route = createFileRoute("/api/public/home")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getHome",
        summary: "The home screen: stories, notices, the active giveaway, this week's opening hours and reviews.",
        public: true,
        output: z.object({
          igEnabled: z.boolean(),
          stories: z.array(z.object({ key: z.string(), name: z.string(), items: z.array(Story) })),
          marquee: z.array(z.string()),
          giveaway: z.object({ title: z.string(), prize: z.string() }).nullable(),
          week: z.array(z.object({ day: z.string(), today: z.boolean(), closed: z.boolean(), text: z.string() })),
          reviews: z.object({
            average: z.number(),
            count: z.number(),
            items: z.array(
              z.object({
                id: z.string(),
                rating: z.number(),
                comment: z.string().nullable(),
                username: z.string().nullable(),
                date: z.string(),
              }),
            ),
          }),
        }),
        handler: async ({ supabase }) => loadHome(supabase),
      }),
    ),
  },
});
