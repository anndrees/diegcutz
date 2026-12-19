import { z } from "zod/v4";

export const DateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const SlotTime = z.string().regex(/^\d{2}:\d{2}$/);

export const SelectionInput = {
  packId: z.uuid().nullable().optional(),
  serviceIds: z.array(z.uuid()).max(20).default([]),
  addonIds: z.array(z.uuid()).max(20).default([]),
};

export const Booking = z.object({
  id: z.uuid(),
  date: DateKey,
  time: SlotTime,
  services: z.array(z.string()),
  total: z.number(),
});

export const toBooking = (row: { id: string; booking_date: string; booking_time: string; services: unknown; total_price: number }) => ({
  id: row.id,
  date: row.booking_date,
  time: row.booking_time.slice(0, 5),
  services: Array.isArray(row.services) ? row.services.map(String) : [],
  total: Number(row.total_price),
});
