import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Booking, toBooking } from "@/lib/api-schemas/booking";
import { apiError, apiGet, apiHandlers } from "@/lib/api-route";
import { isUpcomingBooking, shopNow } from "@/lib/booking-rules";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/clients/$id")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminClient",
        summary: "For the shop's admins: one customer's details, loyalty, membership and appointments.",
        input: z.object({ id: z.uuid() }),
        output: z.object({
          id: z.uuid(),
          fullName: z.string(),
          username: z.string(),
          contactMethod: z.string(),
          contact: z.string(),
          memberSince: z.string().nullable(),
          banned: z.boolean(),
          stamps: z.number(),
          totalVisits: z.number(),
          freeCuts: z.number(),
          membershipName: z.string().nullable(),
          upcoming: z.array(Booking),
          past: z.array(Booking),
        }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const [profile, loyalty, membership, bookings] = await Promise.all([
            supabase.from("profiles").select("id, full_name, username, contact_method, contact_value, created_at, is_banned").eq("id", input.id).maybeSingle(),
            supabase.from("loyalty_rewards").select("completed_bookings, free_cuts_available").eq("user_id", input.id).maybeSingle(),
            supabase
              .from("user_memberships")
              .select("membership:memberships!user_memberships_membership_id_fkey(name)")
              .eq("user_id", input.id)
              .eq("status", "active")
              .maybeSingle(),
            supabase
              .from("bookings")
              .select("id, booking_date, booking_time, services, total_price, is_cancelled")
              .eq("user_id", input.id)
              .order("booking_date", { ascending: false })
              .order("booking_time", { ascending: false })
              .limit(80),
          ]);
          if (!profile.data) throw apiError(404, "Cliente no encontrado");
          const now = shopNow();
          const live = (bookings.data ?? []).filter((b) => !b.is_cancelled);
          const plan = Array.isArray(membership.data?.membership) ? membership.data?.membership[0] : membership.data?.membership;
          const visits = loyalty.data?.completed_bookings ?? 0;
          return {
            id: profile.data.id,
            fullName: profile.data.full_name,
            username: profile.data.username,
            contactMethod: profile.data.contact_method,
            contact: profile.data.contact_value,
            memberSince: profile.data.created_at,
            banned: !!profile.data.is_banned,
            stamps: visits % 10,
            totalVisits: visits,
            freeCuts: loyalty.data?.free_cuts_available ?? 0,
            membershipName: plan?.name ?? null,
            upcoming: live.filter((b) => isUpcomingBooking(b, now)).reverse().map(toBooking),
            past: live.filter((b) => !isUpcomingBooking(b, now)).slice(0, 20).map(toBooking),
          };
        },
      }),
    ),
  },
});
