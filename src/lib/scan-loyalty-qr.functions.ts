import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({ loyalty_token: z.string().min(1).max(200) });

type ScanResult =
  | { error: string }
  | { success: true; message: string; userName: string; username: string; newCount: number };

export const scanLoyaltyQr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }): Promise<ScanResult> => {
    const { assertAdmin } = await import("@/lib/admin-caller.server");
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: loyaltySetting } = await supabaseAdmin
      .from("app_settings").select("value").eq("key", "loyalty_program_enabled").maybeSingle();
    if (loyaltySetting?.value !== true) return { error: "El programa de fidelización está desactivado." };

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles").select("id, full_name, username").eq("loyalty_token", data.loyalty_token).single();
    if (profileError || !profile) return { error: "QR no válido. Cliente no encontrado." };

    // Most recent uncredited booking for this user
    const { data: booking } = await supabaseAdmin
      .from("bookings")
      .select("id, booking_date, booking_time, total_price")
      .eq("user_id", profile.id)
      .eq("loyalty_credited", false)
      .or("is_cancelled.is.null,is_cancelled.eq.false")
      .gte("total_price", 5)
      .order("booking_date", { ascending: false })
      .order("booking_time", { ascending: false })
      .limit(1)
      .maybeSingle();

    const { data: currentLoyalty } = await supabaseAdmin
      .from("loyalty_rewards").select("completed_bookings, free_cuts_available").eq("user_id", profile.id).maybeSingle();

    const newBookings = (currentLoyalty?.completed_bookings || 0) + 1;
    const shouldAddFreeCut = newBookings % 10 === 0;

    const { error: upsertError } = await supabaseAdmin.from("loyalty_rewards").upsert(
      {
        user_id: profile.id,
        completed_bookings: newBookings,
        free_cuts_available: (currentLoyalty?.free_cuts_available || 0) + (shouldAddFreeCut ? 1 : 0),
      },
      { onConflict: "user_id" },
    );
    if (upsertError) {
      console.error("Error upserting loyalty:", upsertError);
      return { error: "Error al actualizar fidelización" };
    }

    if (booking) {
      await supabaseAdmin.from("bookings").update({ loyalty_credited: true, loyalty_credited_by: "qr" }).eq("id", booking.id);
    }

    await supabaseAdmin.from("admin_action_logs").insert({
      action_type: "loyalty_qr_scan",
      description: `Sello de fidelización añadido por QR a ${profile.full_name} (@${profile.username}). Nuevo total: ${newBookings}`,
      target_user_id: profile.id,
      target_user_name: profile.full_name,
    });

    return { success: true, message: "¡Sello añadido correctamente!", userName: profile.full_name, username: profile.username, newCount: newBookings };
  });
