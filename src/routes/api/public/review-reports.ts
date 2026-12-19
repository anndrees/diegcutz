import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/review-reports")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reportReview",
        summary: "Reports a customer review to the shop: it reaches the shop's inbox as a message from the signed-in person.",
        input: z.object({ reviewId: z.uuid() }),
        output: z.object({ reported: z.literal(true) }),
        handler: async ({ input, supabase, userId }) => {
          // Other people's reviews are private rows: this returns only what the public review shows.
          const { data: found, error: reviewError } = await supabase.rpc("public_review", { p_review_id: input.reviewId });
          if (reviewError) throw reviewError;
          const review = found?.[0];
          if (!review) throw apiError(404, "Reseña no encontrada");
          const author = review.username ?? "cliente";
          let { data: conversation } = await supabase.from("chat_conversations").select("id").eq("user_id", userId).order("created_at").limit(1).maybeSingle();
          if (!conversation) {
            const created = await supabase.from("chat_conversations").insert({ user_id: userId }).select("id").single();
            if (created.error) throw created.error;
            conversation = created.data;
          }
          const { error } = await supabase.from("chat_messages").insert({
            conversation_id: conversation.id,
            sender_type: "user",
            message: `Denuncia de reseña: la reseña de @${author} (${review.rating}/5)${review.comment ? ` «${review.comment.slice(0, 300)}»` : ""} me parece inapropiada. Ref. ${review.id}`,
          });
          if (error) throw error;
          await supabase.from("chat_conversations").update({ last_message_at: new Date().toISOString(), unread_by_admin: true }).eq("id", conversation.id);
          return { reported: true as const };
        },
      }),
    ),
  },
});
