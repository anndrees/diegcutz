import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

export const Route = createFileRoute("/api/public/admin/clients")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminClients",
        summary: "For the shop's admins: customers by name or username, newest first.",
        input: z.object({ search: z.string().trim().max(60).optional() }),
        output: z.object({
          total: z.number(),
          clients: z.array(
            z.object({
              id: z.uuid(),
              fullName: z.string(),
              username: z.string(),
              contact: z.string(),
              banned: z.boolean(),
              restricted: z.boolean(),
            }),
          ),
        }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          // Only letters, digits and spaces reach the filter, so the search text cannot change its meaning.
          const term = (input.search ?? "").replace(/[^\p{L}\p{N}_. ]/gu, "").trim();
          let query = supabase
            .from("profiles")
            .select("id, full_name, username, contact_value, is_banned, is_restricted, restriction_ends_at", { count: "exact" })
            .order("created_at", { ascending: false })
            .limit(60);
          if (term) query = query.or(`full_name.ilike.%${term}%,username.ilike.%${term}%`);
          const { data, error, count } = await query;
          if (error) throw error;
          return {
            total: count ?? data.length,
            clients: data.map((p) => ({
              id: p.id,
              fullName: p.full_name,
              username: p.username,
              contact: p.contact_value,
              banned: !!p.is_banned,
              restricted: !!p.is_restricted && !!p.restriction_ends_at && new Date(p.restriction_ends_at) > new Date(),
            })),
          };
        },
      }),
    ),
  },
});
