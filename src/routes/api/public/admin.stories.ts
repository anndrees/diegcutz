import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

const Story = z.object({ id: z.uuid(), url: z.string(), video: z.boolean(), createdAt: z.string(), expiresAt: z.string().nullable(), linkLabel: z.string().nullable() });
const Line = z.object({ id: z.uuid(), text: z.string(), active: z.boolean() });

export const Route = createFileRoute("/api/public/admin/stories")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminStories",
        summary: "For the shop's admins: the stories on the home screen and the lines of its moving band.",
        output: z.object({ stories: z.array(Story), lines: z.array(Line) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const [stories, lines] = await Promise.all([
            supabase.from("home_stories").select("id, media_url, media_type, created_at, expires_at, link_label").order("created_at", { ascending: false }),
            supabase.from("marquee_items").select("id, text, is_active").order("sort_order"),
          ]);
          if (stories.error) throw stories.error;
          return {
            stories: stories.data.map((s) => ({ id: s.id, url: s.media_url, video: s.media_type === "video", createdAt: s.created_at, expiresAt: s.expires_at, linkLabel: s.link_label })),
            lines: (lines.data ?? []).map((l) => ({ id: l.id, text: l.text, active: l.is_active })),
          };
        },
      }),
      apiPost({
        name: "saveAdminBandLine",
        summary: "For the shop's admins: adds a line to the home screen's moving band, or changes one when an id is sent.",
        input: z.object({ id: z.uuid().optional(), text: z.string().trim().min(1).max(80), active: z.boolean().default(true) }),
        output: Line,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.id) {
            const { data, error } = await supabase.from("marquee_items").update({ text: input.text, is_active: input.active }).eq("id", input.id).select("id, text, is_active").single();
            if (error) throw error;
            return { id: data.id, text: data.text, active: data.is_active };
          }
          const { data: last } = await supabase.from("marquee_items").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
          const { data, error } = await supabase
            .from("marquee_items")
            .insert({ text: input.text, is_active: input.active, sort_order: (last?.sort_order ?? 0) + 1 })
            .select("id, text, is_active")
            .single();
          if (error) throw error;
          return { id: data.id, text: data.text, active: data.is_active };
        },
      }),
      apiDelete({
        name: "deleteAdminHomeItem",
        summary: "For the shop's admins: removes a story or a line of the moving band from the home screen.",
        input: z.object({ id: z.uuid(), kind: z.enum(["story", "line"]) }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { error } =
            input.kind === "story" ? await supabase.from("home_stories").delete().eq("id", input.id) : await supabase.from("marquee_items").delete().eq("id", input.id);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
