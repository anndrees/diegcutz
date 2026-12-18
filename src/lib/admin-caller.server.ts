import { supabaseAdmin } from "@/integrations/supabase/client.server";

/** Admin status always comes from public.user_roles for the session's user, never from the client. */
export async function isAdminUser(userId: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

export async function assertAdmin(userId: string): Promise<void> {
  if (!(await isAdminUser(userId))) throw new Error("No tienes permiso para esta acción.");
}
