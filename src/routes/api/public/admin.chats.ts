import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/chats")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminChats",
        summary: "For the shop's admins: customer conversations, the latest first.",
        output: z.object({
          chats: z.array(
            z.object({
              id: z.uuid(),
              fullName: z.string(),
              username: z.string(),
              lastMessage: z.string(),
              lastAt: z.string(),
              unread: z.boolean(),
              archived: z.boolean(),
            }),
          ),
        }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const { data, error } = await supabase
            .from("chat_conversations")
            .select("id, user_id, last_message_at, unread_by_admin, is_archived")
            .order("last_message_at", { ascending: false })
            .limit(80);
          if (error) throw error;
          const ids = data.map((c) => c.id);
          const [profiles, messages] = await Promise.all([
            data.length
              ? supabase.from("profiles").select("id, full_name, username").in("id", data.map((c) => c.user_id))
              : Promise.resolve({ data: [] as { id: string; full_name: string; username: string }[] }),
            ids.length
              ? supabase.from("chat_messages").select("conversation_id, message, created_at").in("conversation_id", ids).order("created_at", { ascending: false }).limit(600)
              : Promise.resolve({ data: [] as { conversation_id: string; message: string; created_at: string }[] }),
          ]);
          return {
            chats: data.map((c) => {
              const profile = profiles.data?.find((p) => p.id === c.user_id);
              return {
                id: c.id,
                fullName: profile?.full_name ?? "Cliente",
                username: profile?.username ?? "",
                lastMessage: messages.data?.find((m) => m.conversation_id === c.id)?.message ?? "",
                lastAt: c.last_message_at,
                unread: c.unread_by_admin,
                archived: c.is_archived,
              };
            }),
          };
        },
      }),
    ),
  },
});
