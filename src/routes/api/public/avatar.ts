import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;

export const Route = createFileRoute("/api/public/avatar")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "setAvatar",
        summary: "Replaces the signed-in customer's profile photo with the picture sent.",
        input: z.object({ mime: z.enum(["image/jpeg", "image/png", "image/webp"]), imageBase64: z.string().min(100).max(2_800_000) }),
        output: z.object({ avatarUrl: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          let bytes: Uint8Array;
          try {
            bytes = Uint8Array.from(atob(input.imageBase64), (ch) => ch.charCodeAt(0));
          } catch {
            throw apiError(400, "La imagen no se pudo leer.");
          }
          const path = `${userId}/avatar.${TYPES[input.mime]}`;
          const { error } = await supabase.storage.from("avatars").upload(path, bytes, { contentType: input.mime, upsert: true });
          if (error) throw apiError(400, "No se pudo guardar la foto.");
          const url = `${supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl}?t=${Date.now()}`;
          const { error: saveError } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", userId);
          if (saveError) throw saveError;
          return { avatarUrl: url };
        },
      }),
    ),
  },
});
