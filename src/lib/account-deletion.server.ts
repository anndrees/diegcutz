// Removes an account and everything it owns. Server only; the caller checks who may ask for it.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function deleteAccountCompletely(userId: string): Promise<void> {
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
