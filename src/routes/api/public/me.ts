import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { loadAddonDiscount } from "@/lib/phone-booking.server";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        summary: "The signed-in customer: name, booking restriction and membership discount.",
        output: z.object({
          fullName: z.string(),
          username: z.string(),
          restrictedUntil: z.iso.datetime({ offset: true }).nullable(),
          membership: z.object({ name: z.string(), extrasDiscountPercent: z.number() }).nullable(),
          // The shop gave a temporary password: the customer sets their own before anything else.
          mustChangePassword: z.boolean().optional(),
          // Runs the shop: the app shows its management screens. Every admin operation checks the role again.
          isAdmin: z.boolean().optional(),
        }),
        handler: async ({ supabase, userId }) => {
          const { data: profile, error } = await supabase
            .from("profiles")
            .select("full_name, username, is_banned, ban_reason, is_restricted, restriction_ends_at, temp_password_active")
            .eq("id", userId)
            .maybeSingle();
          if (error) throw error;
          if (!profile) throw apiError(404, "Perfil no encontrado");
          if (profile.is_banned) throw apiError(403, profile.ban_reason || "Tu cuenta ha sido suspendida.");
          const ends = profile.is_restricted && profile.restriction_ends_at ? new Date(profile.restriction_ends_at) : null;
          const { isAdminUser } = await import("@/lib/admin-caller.server");
          const [membership, isAdmin] = await Promise.all([loadAddonDiscount(supabase, userId), isAdminUser(userId)]);
          return {
            fullName: profile.full_name,
            username: profile.username,
            restrictedUntil: ends && ends > new Date() ? ends.toISOString() : null,
            membership: membership ? { name: membership.name, extrasDiscountPercent: membership.percent } : null,
            mustChangePassword: profile.temp_password_active === true,
            isAdmin,
          };
        },
      }),
    ),
  },
});
