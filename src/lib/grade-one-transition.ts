/** DIEGCUTZ joins Grade One 2.0: the last day that can be booked here, and the moment the farewell becomes permanent. */
export const LAST_BOOKING_DATE = "2027-01-03";
/** 4 January 2027 at 00:00 in the shop's time zone (Europe/Madrid, UTC+1 in winter). */
export const HANDOVER_AT = Date.parse("2027-01-03T23:00:00Z");
/** Grade One's Instagram, opened from the animated logo. */
export const GRADE_ONE_INSTAGRAM_URL = "https://www.instagram.com/grade0ne2.0/";
/** Grade One's booking page; while empty the button stays disabled. */
export const GRADE_ONE_BOOKING_URL: string = "";

export const isHandedOver = (now: number = Date.now()): boolean => now >= HANDOVER_AT;

export const HANDOVER_REFUSAL = "Desde el 4 de enero las citas se piden en Grade One 2.0.";
export const isHandoverError = (error: { message?: string; hint?: string } | null | undefined): boolean =>
  !!error && (error.hint === "grade_one_handover" || (error.message ?? "").includes("DIEGCUTZ_GRADE_ONE_HANDOVER"));
