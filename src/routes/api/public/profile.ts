import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPatch, apiPost } from "@/lib/api-route";

const Profile = z.object({
  fullName: z.string(),
  username: z.string(),
  contactMethod: z.string(),
  contactValue: z.string(),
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
          const [profile, achievements, earned] = await Promise.all([
            supabase.from("profiles").select("full_name, username, contact_method, contact_value").eq("id", userId).maybeSingle(),
            supabase.from("achievements").select("id, name, description, icon").eq("is_active", true).order("created_at"),
            supabase.from("user_achievements").select("achievement_id, awarded_at").eq("user_id", userId),
          ]);
          if (profile.error) throw profile.error;
          if (!profile.data) throw apiError(404, "Perfil no encontrado");
          return {
            fullName: profile.data.full_name,
            username: profile.data.username,
            contactMethod: profile.data.contact_method,
            contactValue: profile.data.contact_value,
            achievements: (achievements.data ?? []).map((a) => ({
              ...a,
              awardedAt: earned.data?.find((e) => e.achievement_id === a.id)?.awarded_at ?? null,
            })),
          };
        },
      }),
      apiPatch({
        name: "updateProfile",
        summary: "Changes the signed-in customer's name or username.",
        input: z.object({
          fullName: z.string().trim().min(1).max(100).optional(),
          username: z
            .string()
            .min(3)
            .max(30)
            .regex(/^[a-z0-9_.]+$/)
            .refine((u) => !u.startsWith(".") && !u.endsWith(".") && !u.includes(".."))
            .optional(),
        }),
        output: z.object({ fullName: z.string(), username: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          if (input.username) {
            const { data: taken } = await supabase.rpc("username_taken", { p_username: input.username, p_exclude: userId });
            if (taken) throw apiError(409, "Ese nombre de usuario ya está en uso.");
          }
          const { data, error } = await supabase
            .from("profiles")
            .update({ ...(input.fullName ? { full_name: input.fullName } : {}), ...(input.username ? { username: input.username } : {}) })
            .eq("id", userId)
            .select("full_name, username")
            .single();
          if (error) {
            if (error.code === "23505") throw apiError(409, "Ese nombre de usuario ya está en uso.");
            throw error;
          }
          return { fullName: data.full_name, username: data.username };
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
