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
    const { deleteAccountCompletely } = await import("./account-deletion.server");
    await deleteAccountCompletely(userId);
    return { success: true, message: "Usuario eliminado completamente" };
  });
