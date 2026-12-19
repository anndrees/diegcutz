import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.union([
  z.object({ method: z.literal("phone"), value: z.string().trim().regex(/^\+?[\d\s]{9,17}$/) }),
  z.object({ method: z.literal("email"), value: z.string().trim().email().max(200) }),
]);

/** Changes the signed-in customer's own phone or email, in the sign-in and the profile together. */
export const changeMyContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { changeContact, ContactChangeError } = await import("./contact-change.server");
    try {
      const contact = await changeContact(context.userId, data);
      return { ok: true as const, contact };
    } catch (error) {
      if (error instanceof ContactChangeError) return { ok: false as const, message: error.message };
      throw error;
    }
  });
