// Removes an account and everything it owns. Server only; the caller checks who may ask for it.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function deleteAccountCompletely(userId: string): Promise<void> {
  // The conversation with the shop goes too: the account's data is removed, not only the sign-in.
  const { data: conversations } = await supabaseAdmin.from("chat_conversations").select("id").eq("user_id", userId);
  const conversationIds = (conversations ?? []).map((c) => c.id);
  if (conversationIds.length) {
    await supabaseAdmin.from("chat_messages").delete().in("conversation_id", conversationIds);
    await supabaseAdmin.from("chat_conversations").delete().in("id", conversationIds);
  }
  await supabaseAdmin.from("loyalty_rewards").delete().eq("user_id", userId);
  await supabaseAdmin.from("ratings").delete().eq("user_id", userId);
  await supabaseAdmin.from("bookings").delete().eq("user_id", userId);
  await supabaseAdmin.from("profiles").delete().eq("id", userId);

  const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (error) {
    console.error("Error deleting auth user:", error);
    throw new Error("Error al eliminar el usuario de autenticación");
  }
}
