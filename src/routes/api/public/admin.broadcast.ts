import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/broadcast")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminBroadcasts",
        summary: "For the shop's admins: the last notices sent to customers, to one or to everyone.",
        output: z.object({
          sent: z.array(z.object({ id: z.uuid(), title: z.string(), body: z.string(), toEveryone: z.boolean(), recipient: z.string().nullable(), delivered: z.number(), createdAt: z.string() })),
        }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const { data, error } = await supabase
            .from("notification_history")
            .select("id, title, body, user_id, user_name, sent_count, created_at")
            .order("created_at", { ascending: false })
            .limit(30);
          if (error) throw error;
          return {
            sent: data.map((n) => ({ id: n.id, title: n.title, body: n.body, toEveryone: !n.user_id, recipient: n.user_name, delivered: n.sent_count ?? 0, createdAt: n.created_at })),
          };
        },
      }),
      apiPost({
        name: "sendAdminBroadcast",
        summary: "For the shop's admins: sends a notice to every customer; it reaches browsers with notifications on and every customer's inbox in the app.",
        input: z.object({ title: z.string().trim().min(1).max(60), body: z.string().trim().min(1).max(240) }),
        output: z.object({ delivered: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { data, error } = await supabase.functions.invoke("send-push-notification-all", {
            body: { notification: { title: input.title, body: input.body, data: { type: "admin_broadcast" } }, notificationType: "admin_broadcast", metadata: { sent_by: "admin", from: "app" } },
          });
          if (error) {
            console.error("[api] sendAdminBroadcast failed", error);
            throw apiError(400, "No se pudo enviar el aviso.");
          }
          return { delivered: Number((data as { sent?: number } | null)?.sent ?? 0) };
        },
      }),
    ),
  },
});
