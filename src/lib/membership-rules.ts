// Club rules shared by the website's admin and the phone app: 30-day periods, pauses that give the days back.
export const MEMBERSHIP_DAYS = 30;

/** Adds days to a YYYY-MM-DD key without a time zone moving it. */
export function addDays(key: string, days: number): string {
  const [y = 1970, m = 1, d = 1] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** A new or upgraded membership runs 30 days from the day it starts. */
export const membershipPeriod = (startKey: string) => ({ start: startKey, end: addDays(startKey, MEMBERSHIP_DAYS) });

/** A renewal starts where the current period ends, so no day is lost or given away. */
export const renewedPeriod = (currentEndKey: string) => ({ start: currentEndKey, end: addDays(currentEndKey, MEMBERSHIP_DAYS) });

/** Resuming gives back every day the membership was paused, counting a started day as a whole one. */
export function resumedEnd(endKey: string, pausedAt: Date | null, now: Date): { end: string; days: number } {
  const days = pausedAt ? Math.max(0, Math.ceil((now.getTime() - pausedAt.getTime()) / 86400000)) : 0;
  return { end: addDays(endKey, days), days };
}

/** Beards a plan includes per period; the plan stores -1 for unlimited. */
export const beardAllowance = (count: number) => (count === -1 ? 999 : count);

/** Who can win a giveaway: everyone who joined except the people the shop excluded. */
export const eligibleParticipants = <T extends { user_id: string }>(participants: T[], excluded: readonly string[]) =>
  participants.filter((p) => !excluded.includes(p.user_id));

/** The plan survey is asked after 30 days as a member, then again every 90 days. */
export function surveyDue(startKey: string, lastSurveyAt: string | null, now: Date): boolean {
  const daysSince = (from: number) => Math.ceil((now.getTime() - from) / 86400000);
  if (lastSurveyAt) return daysSince(new Date(lastSurveyAt).getTime()) >= 90;
  return daysSince(new Date(`${startKey}T00:00:00`).getTime()) >= 30;
}
