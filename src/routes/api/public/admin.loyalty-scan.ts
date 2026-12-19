import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/loyalty-scan")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "adminScanLoyalty",
        summary: "For the shop's admins: adds a stamp to the customer whose loyalty card was scanned.",
        input: z.object({ token: z.string().trim().min(1).max(200) }),
        output: z.object({ fullName: z.string(), username: z.string(), totalVisits: z.number() }),
        handler: async ({ input, userId }) => {
          await requireAdmin(userId);
          const { scanLoyaltyToken } = await import("@/lib/loyalty-scan.server");
          const result = await scanLoyaltyToken(input.token);
          if ("error" in result) throw apiError(400, result.error);
          return { fullName: result.userName, username: result.username, totalVisits: result.newCount };
        },
      }),
    ),
  },
});
