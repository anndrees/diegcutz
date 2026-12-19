// Dates and prices in the shop's words. Hand-built: the phone's Intl data is not guaranteed to carry Spanish.
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"] as const;
export const MONTHS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
] as const;

export const parseKey = (key: string) => {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
};

export const dateKey = (year: number, month: number, day: number) =>
  `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

/** "lunes 21 de diciembre" */
export function longDate(key: string): string {
  const { year, month, day } = parseKey(key);
  return `${WEEKDAYS[new Date(year, month, day).getDay()]} ${day} de ${MONTHS[month]}`;
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "8 €", "2,50 €" */
export function price(amount: number): string {
  return `${Number.isInteger(amount) ? amount : amount.toFixed(2).replace(".", ",")} €`;
}

/** "2.5€", "8€": prices as the website writes them. */
export const euro = (amount: number) => `${Math.round(amount * 100) / 100}€`;

const SHORT_DAYS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"] as const;
export const shortDay = (key: string) => {
  const { year, month, day } = parseKey(key);
  return SHORT_DAYS[new Date(year, month, day).getDay()] ?? "";
};
export const shortMonth = (key: string) => (MONTHS[parseKey(key).month] ?? "").slice(0, 3);
/** "21 Dic" */
export const dayMonth = (key: string) => `${parseKey(key).day} ${capitalize(shortMonth(key))}`;
