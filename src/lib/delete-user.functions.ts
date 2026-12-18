import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({ userId: z.string().uuid() });

/** Only the account owner or a verified admin may delete an account. */
export const deleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = data;
    if (context.userId !== userId) {
      const { assertAdmin } = await import("@/lib/admin-caller.server");
      await assertAdmin(context.userId);
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin.from("loyalty_rewards").delete().eq("user_id", userId);
    await supabaseAdmin.from("ratings").delete().eq("user_id", userId);
    await supabaseAdmin.from("bookings").delete().eq("user_id", userId);
    await supabaseAdmin.from("profiles").delete().eq("id", userId);

    const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authError) {
      console.error("Error deleting auth user:", authError);
      throw new Error("Error al eliminar el usuario de autenticación");
    }
    return { success: true, message: "Usuario eliminado completamente" };
  });
