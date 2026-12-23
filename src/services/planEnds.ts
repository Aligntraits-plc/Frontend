/* When a paid plan is about to end (23 Dec 2026). Plans never renew by themselves. */

type PlanUser = { payment_plan?: string | null; payment_plan_expires_at?: string | Date | null } | null | undefined;

const TZ = "Africa/Lagos";
const DAY = 24 * 60 * 60 * 1000;
const lagosDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);

/** Days left by the calendar in Lagos (0 on the last day), or null when there is nothing the student can extend. */
export function planDaysLeft(user: PlanUser, now = new Date()): number | null {
  if (user?.payment_plan !== "QUARTERLY" && user?.payment_plan !== "YEARLY") return null; // school codes are the school's
  const ends = user.payment_plan_expires_at ? new Date(user.payment_plan_expires_at) : null;
  if (!ends || Number.isNaN(ends.getTime()) || ends.getTime() <= now.getTime()) return null;
  return Math.round((Date.parse(lagosDay(ends)) - Date.parse(lagosDay(now))) / DAY);
}

export const endsWords = (days: number) => (days <= 0 ? "ends today" : days === 1 ? "ends tomorrow" : `ends in ${days} days`);
export const endsDay = (at: string | Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(at)).replace(",", "");
/** The same plan can be bought again from 14 days before it ends. The new time is added. */
export const canExtendPlan = (user: PlanUser) => {
  const left = planDaysLeft(user);
  return left !== null && left <= 14;
};
