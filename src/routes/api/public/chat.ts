import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { ChatMessage, toChatMessage } from "@/lib/api-schemas/chat";

export const Route = createFileRoute("/api/public/chat")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getChat",
        summary: "The signed-in customer's conversation with the shop, oldest message first; reading it marks it read.",
        input: z.object({ peek: z.boolean().optional() }),
        output: z.object({ messages: z.array(ChatMessage), unread: z.number() }),
        handler: async ({ input, supabase, userId }) => {
          const { data: conversation } = await supabase
            .from("chat_conversations")
            .select("id, unread_by_user")
            .eq("user_id", userId)
            .order("created_at")
            .limit(1)
            .maybeSingle();
          if (!conversation) return { messages: [], unread: 0 };
          const { data, error } = await supabase
            .from("chat_messages")
            .select("id, message, sender_type, created_at, is_read")
            .eq("conversation_id", conversation.id)
            .order("created_at");
          if (error) throw error;
          const unread = data.filter((m) => m.sender_type === "admin" && !m.is_read).length;
          // `peek` only counts, for the badge; opening the conversation reads it.
          if (!input.peek && (unread || conversation.unread_by_user)) {
            await supabase.from("chat_conversations").update({ unread_by_user: false }).eq("id", conversation.id);
            await supabase.from("chat_messages").update({ is_read: true }).eq("conversation_id", conversation.id).eq("sender_type", "admin");
          }
          return { messages: input.peek ? [] : data.map(toChatMessage), unread };
        },
      }),
      apiPost({
        name: "sendChatMessage",
        summary: "Sends the shop a message from the signed-in customer.",
        input: z.object({ message: z.string().trim().min(1).max(1000) }),
        output: ChatMessage,
        handler: async ({ input, supabase, userId }) => {
          let { data: conversation } = await supabase
            .from("chat_conversations")
            .select("id")
            .eq("user_id", userId)
            .order("created_at")
            .limit(1)
            .maybeSingle();
          if (!conversation) {
            const created = await supabase.from("chat_conversations").insert({ user_id: userId }).select("id").single();
            if (created.error) throw created.error;
            conversation = created.data;
          }
          const { data, error } = await supabase
            .from("chat_messages")
            .insert({ conversation_id: conversation.id, sender_type: "user", message: input.message })
            .select("id, message, sender_type, created_at")
            .single();
          if (error) throw error;
          await supabase
            .from("chat_conversations")
            .update({ last_message_at: new Date().toISOString(), unread_by_admin: true })
            .eq("id", conversation.id);
          return toChatMessage(data);
        },
      }),
    ),
  },
});
