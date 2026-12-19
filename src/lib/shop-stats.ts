// The month's figures the shop reads in its panel. Cancelled appointments never count as income.
export type StatBooking = { booking_date: string; services: unknown; total_price: number | string; is_cancelled: boolean | null };

export function summariseBookings(bookings: StatBooking[]) {
  const live = bookings.filter((b) => !b.is_cancelled);
  const revenue = Math.round(live.reduce((sum, b) => sum + Number(b.total_price), 0) * 100) / 100;
  const counts = new Map<string, number>();
  // Monday first, as the shop's week reads.
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  for (const booking of live) {
    for (const name of Array.isArray(booking.services) ? booking.services.map(String) : []) counts.set(name, (counts.get(name) ?? 0) + 1);
    const [y = 1970, m = 1, d = 1] = booking.booking_date.split("-").map(Number);
    const weekday = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
    byWeekday[weekday] = (byWeekday[weekday] ?? 0) + 1;
  }
  return {
    figures: {
      bookings: live.length,
      cancelled: bookings.length - live.length,
      revenue,
      averageTicket: live.length ? Math.round((revenue / live.length) * 100) / 100 : 0,
    },
    topServices: [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 6),
    byWeekday,
  };
}
