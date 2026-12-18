import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Removes every push subscription of the signed-in caller. */
export const pushUnsubscribe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("push_subscriptions").delete().eq("user_id", context.userId);
    if (error) {
      console.error("Error deleting subscription:", error);
      throw new Error("Failed to delete subscription");
    }
    return { success: true };
  });
