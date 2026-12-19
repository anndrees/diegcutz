import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";

const Preferences = z.object({
  bookingReminders: z.boolean(),
  bookingConfirmations: z.boolean(),
  chatMessages: z.boolean(),
  giveaways: z.boolean(),
  promotions: z.boolean(),
});

type PrefRow = { booking_reminders: boolean; booking_confirmations: boolean; chat_messages: boolean; giveaways: boolean; promotions: boolean };
const toPreferences = (row: PrefRow | null) => ({
  bookingReminders: row?.booking_reminders ?? true,
  bookingConfirmations: row?.booking_confirmations ?? true,
  chatMessages: row?.chat_messages ?? true,
  giveaways: row?.giveaways ?? true,
  promotions: row?.promotions ?? true,
});
const COLUMNS = "booking_reminders, booking_confirmations, chat_messages, giveaways, promotions";

export const Route = createFileRoute("/api/public/notifications")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listNotifications",
        summary: "The signed-in customer's own notices from the shop, newest first, and which kinds they want.",
        output: z.object({
          items: z.array(z.object({ id: z.uuid(), kind: z.string(), title: z.string(), body: z.string(), createdAt: z.string() })),
          preferences: Preferences,
        }),
        handler: async ({ supabase, userId }) => {
          const [items, prefs] = await Promise.all([
            supabase.rpc("my_notifications", { p_limit: 40 }),
            supabase.from("notification_preferences").select(COLUMNS).eq("user_id", userId).maybeSingle(),
          ]);
          if (items.error) throw items.error;
          return {
            items: (items.data ?? []).map((n) => ({ id: n.id, kind: n.notification_type, title: n.title, body: n.body, createdAt: n.created_at })),
            preferences: toPreferences(prefs.data),
          };
        },
      }),
      apiPatch({
        name: "updateNotificationPreferences",
        summary: "Turns kinds of notices from the shop on or off for the signed-in customer.",
        input: Preferences.partial(),
        output: Preferences,
        handler: async ({ input, supabase, userId }) => {
          const { data, error } = await supabase
            .from("notification_preferences")
            .upsert(
              {
                user_id: userId,
                ...withoutUndefined({
                  booking_reminders: input.bookingReminders,
                  booking_confirmations: input.bookingConfirmations,
                  chat_messages: input.chatMessages,
                  giveaways: input.giveaways,
                  promotions: input.promotions,
                }),
              },
              { onConflict: "user_id" },
            )
            .select(COLUMNS)
            .single();
          if (error) throw error;
          return toPreferences(data);
        },
      }),
    ),
  },
});
