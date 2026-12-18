import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";

const OPERATIONS = ["state", "unlock", "answer", "visit", "notes", "admin_state", "admin_save", "admin_card"] as const;
export type InvestigationOp = (typeof OPERATIONS)[number];
const Input = z
  .object({ op: z.enum(OPERATIONS), payload: z.record(z.unknown()).default({}) })
  .refine((value) => JSON.stringify(value).length <= 30000, "Solicitud demasiado grande.");

/** The investigator is always the session's user; answers and release gates stay in the database routine. */
export const goldenInvestigation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<Json> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: result, error } = await supabaseAdmin.rpc("golden_service_action", {
      actor: context.userId,
      op: data.op,
      payload: data.payload as Json,
    });
    if (error) {
      console.error("Investigation request failed", error.code);
      return { error: "No se pudo guardar. Vuelve a intentarlo." };
    }
    return result as Json;
  });
