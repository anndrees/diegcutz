import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      apiDelete({
        name: "deleteMyAccount",
        summary: "Deletes the signed-in customer's account with its bookings, ratings and loyalty.",
        output: z.object({ deleted: z.literal(true) }),
        handler: async ({ userId }) => {
          // Only ever the caller's own account: the id comes from the verified session.
          const { deleteAccountCompletely } = await import("@/lib/account-deletion.server");
          await deleteAccountCompletely(userId);
          return { deleted: true as const };
        },
      }),
    ),
  },
});
