import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";
import { surveyDue } from "@/lib/membership-rules";

const Profile = z.object({
  fullName: z.string(),
  username: z.string(),
  contactMethod: z.string(),
  contactValue: z.string(),
  avatarUrl: z.string().nullable().optional(),
  // The club plan the customer has now, with what is left of it this period.
  membership: z
    .object({
      name: z.string(),
      endDate: z.string(),
      paused: z.boolean(),
      freeServicesRemaining: z.number(),
      beardsRemaining: z.number(),
      benefits: z.array(z.string()),
      surveyDue: z.boolean(),
    })
    .nullable()
    .optional(),
  achievements: z.array(
    z.object({ id: z.uuid(), name: z.string(), description: z.string(), icon: z.string(), awardedAt: z.string().nullable() }),
  ),
});

export const Route = createFileRoute("/api/public/profile")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getProfile",
        summary: "The signed-in customer's own details and every achievement, earned or not.",
        output: Profile,
        handler: async ({ supabase, userId }) => {
          const [profile, achievements, earned, plan, survey] = await Promise.all([
            supabase.from("profiles").select("full_name, username, contact_method, contact_value, avatar_url").eq("id", userId).maybeSingle(),
            supabase.from("achievements").select("id, name, description, icon").eq("is_active", true).order("created_at"),
            supabase.from("user_achievements").select("achievement_id, awarded_at").eq("user_id", userId),
            supabase
              .from("user_memberships")
              .select("start_date, end_date, is_paused, free_services_remaining, beard_services_remaining, membership:memberships!user_memberships_membership_id_fkey(name, benefits)")
              .eq("user_id", userId)
              .eq("status", "active")
              .maybeSingle(),
            supabase.from("membership_surveys").select("created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
          ]);
          const tier = Array.isArray(plan.data?.membership) ? plan.data?.membership[0] : plan.data?.membership;
          if (profile.error) throw profile.error;
          if (!profile.data) throw apiError(404, "Perfil no encontrado");
          return {
            fullName: profile.data.full_name,
            username: profile.data.username,
            contactMethod: profile.data.contact_method,
            contactValue: profile.data.contact_value,
            avatarUrl: profile.data.avatar_url,
            membership:
              plan.data && tier
                ? {
                    name: tier.name,
                    endDate: plan.data.end_date,
                    paused: !!plan.data.is_paused,
                    freeServicesRemaining: plan.data.free_services_remaining,
                    beardsRemaining: plan.data.beard_services_remaining,
                    benefits: Array.isArray(tier.benefits) ? tier.benefits.map(String) : [],
                    surveyDue: surveyDue(plan.data.start_date, survey.data?.created_at ?? null, new Date()),
                  }
                : null,
            achievements: (achievements.data ?? []).map((a) => ({
              ...a,
              awardedAt: earned.data?.find((e) => e.achievement_id === a.id)?.awarded_at ?? null,
            })),
          };
        },
      }),
      apiPatch({
        name: "updateProfile",
        summary: "Changes the signed-in customer's name, username or the phone or email the shop reaches them on.",
        input: z.object({
          fullName: z.string().trim().min(1).max(100).optional(),
          username: z
            .string()
            .min(3)
            .max(30)
            .regex(/^[a-z0-9_.]+$/)
            .refine((u) => !u.startsWith(".") && !u.endsWith(".") && !u.includes(".."))
            .optional(),
          contact: z
            .union([
              z.object({ method: z.literal("phone"), value: z.string().trim().regex(/^\+?[\d\s]{9,17}$/) }),
              z.object({ method: z.literal("email"), value: z.email().max(200) }),
            ])
            .optional(),
        }),
        output: z.object({ fullName: z.string(), username: z.string(), contactMethod: z.string().optional(), contactValue: z.string().optional() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.username) {
            const { data: taken } = await supabase.rpc("username_taken", { p_username: input.username, p_exclude: userId });
            if (taken) throw apiError(409, "Ese nombre de usuario ya está en uso.");
          }
          if (input.contact) {
            // The sign-in has to carry the same phone or email, or the username stops opening the account.
            const { changeContact, ContactChangeError } = await import("@/lib/contact-change.server");
            try {
              await changeContact(userId, input.contact);
            } catch (error) {
              if (error instanceof ContactChangeError) throw apiError(error.status, error.message);
              throw error;
            }
          }
          const changes = { ...(input.fullName ? { full_name: input.fullName } : {}), ...(input.username ? { username: input.username } : {}) };
          const row = supabase.from("profiles");
          const { data, error } = Object.keys(changes).length
            ? await row.update(changes).eq("id", userId).select("full_name, username, contact_method, contact_value").single()
            : await row.select("full_name, username, contact_method, contact_value").eq("id", userId).single();
          if (error) {
            if (error.code === "23505") throw apiError(409, "Ese nombre de usuario ya está en uso.");
            throw error;
          }
          return { fullName: data.full_name, username: data.username, contactMethod: data.contact_method, contactValue: data.contact_value };
        },
      }),
      apiPost({
        name: "finishPasswordChange",
        summary: "Marks the temporary password the shop gave as replaced, after the customer set their own.",
        output: z.object({ done: z.literal(true) }),
        handler: async ({ supabase, userId }) => {
          const { error } = await supabase
            .from("profiles")
            .update({ temp_password: null, temp_password_active: false, temp_password_created_at: null })
            .eq("id", userId);
          if (error) throw error;
          return { done: true as const };
        },
      }),
    ),
  },
});
