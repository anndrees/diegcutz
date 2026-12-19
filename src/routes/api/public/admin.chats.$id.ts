import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatMessage, toChatMessage } from "@/lib/api-schemas/chat";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/chats/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminChat",
        summary: "For the shop's admins: one customer conversation, oldest message first; reading it marks it read.",
        input: z.object({ id: z.uuid() }),
        output: z.object({ fullName: z.string(), username: z.string(), messages: z.array(ChatMessage) }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { data: conversation } = await supabase.from("chat_conversations").select("id, user_id, unread_by_admin").eq("id", input.id).maybeSingle();
          if (!conversation) throw apiError(404, "Conversación no encontrada");
          const [profile, messages] = await Promise.all([
            supabase.from("profiles").select("full_name, username").eq("id", conversation.user_id).maybeSingle(),
            supabase.from("chat_messages").select("id, message, sender_type, created_at").eq("conversation_id", input.id).order("created_at"),
          ]);
          if (messages.error) throw messages.error;
          if (conversation.unread_by_admin) {
            await supabase.from("chat_conversations").update({ unread_by_admin: false }).eq("id", input.id);
            await supabase.from("chat_messages").update({ is_read: true }).eq("conversation_id", input.id).eq("sender_type", "user");
          }
          return {
            fullName: profile.data?.full_name ?? "Cliente",
            username: profile.data?.username ?? "",
            messages: messages.data.map(toChatMessage),
          };
        },
      }),
      apiPost({
        name: "replyAdminChat",
        summary: "For the shop's admins: answers a customer in their conversation and tells them.",
        input: z.object({ id: z.uuid(), message: z.string().trim().min(1).max(1000) }),
        output: ChatMessage,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { data: conversation } = await supabase.from("chat_conversations").select("id, user_id").eq("id", input.id).maybeSingle();
          if (!conversation) throw apiError(404, "Conversación no encontrada");
          const { data, error } = await supabase
            .from("chat_messages")
            .insert({ conversation_id: input.id, sender_type: "admin", message: input.message })
            .select("id, message, sender_type, created_at")
            .single();
          if (error) throw error;
          await supabase.from("chat_conversations").update({ last_message_at: new Date().toISOString(), unread_by_user: true }).eq("id", input.id);
          // Telling the customer must never undo a sent message.
          try {
            await supabase.functions.invoke("send-push-notification", {
              body: {
                userId: conversation.user_id,
                notification: {
                  title: "Nuevo mensaje",
                  body: input.message.length > 100 ? `${input.message.slice(0, 100)}...` : input.message,
                  tag: "chat-message",
                  data: { type: "chat-message", url: "/" },
                },
                notificationType: "chat_message",
              },
            });
          } catch (pushError) {
            console.error("[api] replyAdminChat: push failed", pushError);
          }
          return toChatMessage(data);
        },
      }),
    ),
  },
});
