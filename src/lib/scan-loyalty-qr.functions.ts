import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({ loyalty_token: z.string().min(1).max(200) });

import type { ScanResult } from "@/lib/loyalty-scan.server";

export const scanLoyaltyQr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<ScanResult> => {
    const { assertAdmin } = await import("@/lib/admin-caller.server");
    await assertAdmin(context.userId);
    const { scanLoyaltyToken } = await import("@/lib/loyalty-scan.server");
    return scanLoyaltyToken(data.loyalty_token);
  });
