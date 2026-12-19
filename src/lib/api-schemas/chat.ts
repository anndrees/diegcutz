import { z } from "zod/v4";

export const ChatMessage = z.object({
  id: z.uuid(),
  text: z.string(),
  // Who wrote it: the customer or the shop.
  from: z.enum(["customer", "shop"]),
  sentAt: z.string(),
});

export const toChatMessage = (row: { id: string; message: string; sender_type: string; created_at: string }) => ({
  id: row.id,
  text: row.message,
  from: row.sender_type === "admin" ? ("shop" as const) : ("customer" as const),
  sentAt: row.created_at,
});
