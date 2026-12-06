import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { nairaShort, type CourseMatch } from "../../services/careerReport";
import { markPartnersSeen, markPartnerOpened, type PartnerTag } from "../../services/university";
import { TIER_STYLE } from "./shared";

/*
  Partner university courses on the student's course page (design "1. Student: partner course
  in the Match Report", built 5 December 2026). Shown only to subscribed students, after their
  top three, at most one per tier, always labelled "Partner university". A card counts as a
  recommendation for the university only once it has been on screen (useSeen below).
*/

export type PartnerMatch = CourseMatch & { partner: PartnerTag };

/** Tells the server which partner cards were actually on screen (once per card per visit). */
export function useSeen(ids: string[]) {
  const sent = useRef(new Set<string>());
  const refs = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      const fresh = ids.filter((id) => !sent.current.has(id));
      fresh.forEach((id) => sent.current.add(id));
      if (fresh.length) markPartnersSeen(fresh);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        const fresh = entries.filter((e) => e.isIntersecting).map((e) => (e.target as HTMLElement).dataset.partner || "").filter((id) => id && !sent.current.has(id));
        fresh.forEach((id) => sent.current.add(id));
        if (fresh.length) markPartnersSeen(fresh);
      },
      { threshold: 0.5 }
    );
    refs.current.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [ids.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  return (id: string) => (el: HTMLElement | null) => {
    if (el) refs.current.set(id, el);
    else refs.current.delete(id);
  };
}

export const PartnerChip = () => <span className="whitespace-nowrap rounded-full border border-[#D0D5DD] px-2.5 py-[3px] text-xs font-semibold text-[#344054]">Partner university</span>;

const Tick = () => <Check size={18} strokeWidth={2.4} className="mt-px flex-none text-[#1B7F4D]" aria-hidden="true" />;
const Dot = () => <span className="mx-[7px] mt-[9px] h-1 w-1 flex-none rounded-full bg-[#99B3CE]" aria-hidden="true" />;

/** The fit lines on a partner card: score, subjects, cost against the student's budget. */
export function FitLines({ m, budget }: { m: CourseMatch; budget: number | null | undefined }) {
  const clears = m.score >= m.cutOff;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0 text-sm leading-snug">
      <li className="flex gap-2.5">
        {clears ? <Tick /> : <Dot />}
        <span>{clears ? `Your ${m.score} clears the ${m.cutOff} cut-off` : m.explanation}</span>
      </li>
      <li className="flex gap-2.5">
        <Tick />
        <span>Your JAMB and O'level subjects match</span>
      </li>
      <li className="flex gap-2.5">
        {m.yearOneCost && budget ? <Tick /> : <Dot />}
        <span>
          {m.yearOneCost ? `${nairaShort(m.yearOneCost)} in year one${budget ? ", inside your budget" : ""}` : "Fees not listed yet"}
        </span>
      </li>
    </ul>
  );
}

/** Easy apply, or where the application stands once sent. */
export function ApplyButton({ m, career, wide }: { m: PartnerMatch; career: string; wide?: boolean }) {
  if (m.partner.applied)
    return (
      <Link
        to="/dashboard/applications"
        className={`flex h-12 items-center justify-center rounded-xl bg-[#E8F5EE] px-3 text-center text-sm font-semibold leading-tight text-[#1B7F4D] no-underline ${wide ? "w-full" : ""}`}
      >
        Applied: {m.partner.applied}
      </Link>
    );
  return (
    <Link
      to={`/dashboard/apply/${m.partner.uniCourseId}?career=${encodeURIComponent(career)}`}
      className={`flex h-12 items-center justify-center rounded-xl bg-[#004085] text-[15px] font-bold text-white no-underline hover:bg-[#003366] ${wide ? "w-full" : ""}`}
    >
      Easy apply
    </Link>
  );
}

export default function PartnerCards({ items, budget, career, onView }: { items: PartnerMatch[]; budget: number | null | undefined; career: string; onView?: (m: CourseMatch) => void }) {
  const seen = useSeen(items.map((m) => m.partner.uniCourseId));
  if (!items.length) return null;
  return (
    <section aria-labelledby="partner-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="partner-title" className="m-0 font-['Fira_Sans',sans-serif] text-2xl font-bold">
          Partner universities you fit
        </h2>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {items.map((m) => {
          const s = TIER_STYLE[m.tier];
          return (
            <article
              key={m.courseId}
              ref={seen(m.partner.uniCourseId)}
              data-partner={m.partner.uniCourseId}
              aria-label={`${m.title} at ${m.school}, partner university`}
              className="flex flex-col gap-3 rounded-2xl border-2 border-[#004085] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`rounded-full px-2.5 py-[3px] text-xs font-bold ${s.pill}`}>{m.tierLabel.toUpperCase()}</span>
                <PartnerChip />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="m-0 text-[17px] font-bold">{m.title}</h3>
                <p className="m-0 text-sm text-[#33669D]">{[m.school, m.region, m.schoolType].filter(Boolean).join(" · ")}</p>
              </div>
              <FitLines m={m} budget={budget} />
              <div className="mt-auto grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    markPartnerOpened(m.partner.uniCourseId);
                    onView?.(m);
                  }}
                  className="h-12 rounded-xl border border-[#99B3CE] bg-white text-[15px] font-semibold text-[#002650]"
                >
                  See course
                </button>
                <ApplyButton m={m} career={career} />
              </div>
            </article>
          );
        })}
      </div>
      <p className="m-0 text-[13px] leading-relaxed text-[#33669D]">
        Partner universities pay to be shown. They only appear when you meet the score, subjects and budget, and they sit in the same group they would anyway.
      </p>
    </section>
  );
}
