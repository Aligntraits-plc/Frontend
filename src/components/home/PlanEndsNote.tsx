import { useState } from "react";
import { Link } from "react-router-dom";
import { endsDay, endsWords, planDaysLeft } from "../../services/planEnds";

/*
  "Your plan ends in 7 days" on the dashboard (23 Dec 2026, from the approved design). Shown in the
  last 7 days of a plan the student or a parent paid for. "Not now" hides it until the day before.
*/
const KEY = "at.home.planEndsLater";

export default function PlanEndsNote({ user }: { user: { payment_plan?: string | null; payment_plan_expires_at?: string | null } | null | undefined }) {
  const days = planDaysLeft(user);
  const stage = `${user?.payment_plan_expires_at}:${days !== null && days <= 1 ? "last" : "week"}`;
  const [later, setLater] = useState(() => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  });
  if (days === null || days > 7 || later === stage) return null;
  const hide = () => {
    try {
      localStorage.setItem(KEY, stage);
    } catch {
      /* storage may be blocked */
    }
    setLater(stage);
  };
  return (
    <div role="status" className="flex flex-col gap-2.5 rounded-2xl border border-[#F6E3A8] bg-[#FFFBF0] px-4 py-4">
      <span className="text-[16px] font-bold text-[#002650]">Your plan {endsWords(days)}</span>
      <span className="text-[14px] leading-[21px] text-[#344054]">
        It ends on {endsDay(user!.payment_plan_expires_at!)}. Extend it to keep seeing your chances and practice exams. New time is added to what you have left.
      </span>
      <span className="flex flex-wrap items-center gap-3">
        <Link to="/dashboard/settings/subscription?tab=plans" className="inline-flex min-h-[44px] items-center rounded-xl bg-[#004085] px-4 text-[15px] font-bold !text-white hover:bg-[#003366]">
          Extend my plan
        </Link>
        <button type="button" onClick={hide} className="min-h-[44px] px-1 text-[14px] font-semibold text-[#004085]">
          Not now
        </button>
      </span>
    </div>
  );
}
