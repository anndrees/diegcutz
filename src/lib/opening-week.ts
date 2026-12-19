// The shop's opening hours for the seven days starting today, Monday first, as the website's home shows them.
export type HoursRow = { dow: number; closed: boolean; allDay: boolean; ranges: { start: string; end: string }[] };
export type SpecialRow = { date: string; closed: boolean; ranges: { start: string; end: string }[] };

const DAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const text = (ranges: { start: string; end: string }[]) => ranges.map((r) => `${r.start.slice(0, 5)}–${r.end.slice(0, 5)}`).join(" · ");

/** `today` is the shop's date as YYYY-MM-DD. A special date replaces the weekly hours of its next occurrence. */
export function openingWeek(hours: HoursRow[], specials: SpecialRow[], today: string) {
  const [y = 1970, m = 1, d = 1] = today.split("-").map(Number);
  const todayDow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return ORDER.flatMap((dow) => {
    const row = hours.find((h) => h.dow === dow);
    if (!row) return [];
    const date = new Date(Date.UTC(y, m - 1, d + ((dow - todayDow + 7) % 7))).toISOString().slice(0, 10);
    const special = specials.find((s) => s.date === date);
    const closed = !!(special?.closed || row.closed);
    return [
      {
        day: DAYS[dow] ?? "",
        today: dow === todayDow,
        closed,
        text: closed ? "Cerrado" : special ? text(special.ranges) : row.allDay ? "24 horas" : text(row.ranges),
      },
    ];
  });
}
