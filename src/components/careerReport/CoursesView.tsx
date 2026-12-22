import { useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, Lock } from "lucide-react";
import { nairaShort, type CourseMatch, type CourseMatches, type Tier } from "../../services/careerReport";
import { LOCAL_PRICE, TIER_STYLE } from "./shared";
import { ApplyButton, PartnerChip, useSeen, type PartnerMatch } from "./PartnerCards";

/*
  The course page for one career, shared by the student's Career path page and the parent link:
    - the three top matches (Reach, Realistic match, Safety net), each at a different university;
    - the other courses the student qualifies for, with filters.
  Locked until the student subscribes. When locked the server sends counts only, so the
  page shows blurred placeholder shapes (never blurred real names) with the subscribe or
  "Unlock for <name>" panel floating at the top, visible without scrolling (1 December 2026).
*/

const BUDGET = 250000;

function ChanceBar({ match, compact }: { match: CourseMatch; compact?: boolean }) {
  const color = TIER_STYLE[match.tier].bar;
  if (compact)
    return (
      <div className="h-1.5 rounded-[3px] bg-[#E6ECF3]" role="img" aria-label={`Estimated chance ${match.chanceLabel}`}>
        <div className="h-1.5 rounded-[3px]" style={{ width: `${match.chance}%`, background: color }} />
      </div>
    );
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-baseline gap-3 text-sm">
        <span className="text-[#33669D]">Estimated chance</span>
        <strong className="text-lg">{match.chanceLabel}</strong>
      </div>
      <div className="h-2 rounded bg-[#E6ECF3]" aria-hidden="true">
        <div className="h-2 rounded" style={{ width: `${match.chance}%`, background: color }} />
      </div>
    </div>
  );
}

const placeLine = (m: CourseMatch) => [m.schoolType, m.region].filter(Boolean).join(" · ");

function TopCard({ tier, tierLabel, match, plan, onView, career, seenRef }: CourseMatches["top"][number] & { onView?: (m: CourseMatch) => void; career?: string; seenRef?: (id: string) => (el: HTMLElement | null) => void }) {
  const s = TIER_STYLE[tier];
  if (!match) {
    return (
      <article className="bg-white border border-dashed border-[#99B3CE] rounded-2xl p-[22px] flex flex-col gap-3.5">
        <span className={`self-start px-2.5 py-1 rounded-full text-xs font-bold ${s.pill}`}>{tierLabel.toUpperCase()}</span>
        {plan ? (
          <>
            <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">{plan.title}</h3>
            <p className="m-0 text-sm leading-relaxed text-[#33669D]">No course for this career is a safe pick with your current results yet. These routes can open one:</p>
            <ol className="m-0 pl-5 flex flex-col gap-2 text-sm leading-relaxed">
              {plan.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </>
        ) : (
          <>
            <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">No {tierLabel.toLowerCase()} yet</h3>
            <p className="m-0 text-sm leading-relaxed text-[#33669D]">We couldn't find a course at this level for your results. The other courses below are still open to you.</p>
          </>
        )}
      </article>
    );
  }
  return (
    <article
      ref={match.partner && seenRef ? seenRef(match.partner.uniCourseId) : undefined}
      data-partner={match.partner?.uniCourseId}
      className="bg-white border border-[#DBE4EE] rounded-2xl p-[22px] flex flex-col gap-3.5"
    >
      {/* A Reach the student is likely to get (a high scorer's pick) is labelled "Most competitive". */}
      <div className="flex items-center justify-between gap-2">
        <span className={`self-start px-2.5 py-1 rounded-full text-xs font-bold ${s.pill}`}>
          {match.ambitious && match.chance >= 50 ? "MOST COMPETITIVE" : tierLabel.toUpperCase()}
        </span>
        {match.partner && <PartnerChip />}
      </div>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[13px] font-semibold text-[#0071ED]">{match.title}</p>
        <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">{match.school}</h3>
        {placeLine(match) && <p className="m-0 text-[13px] text-[#33669D]">{placeLine(match)}</p>}
      </div>
      {match.reason && <p className="m-0 text-sm leading-relaxed text-[#344054]">{match.reason}</p>}
      {match.ambitious && match.chance < 50 && <p className="m-0 text-xs font-semibold text-[#94772B]">The most competitive course you qualify for</p>}
      {match.fromCareer && <p className="m-0 text-xs font-semibold text-[#0071ED]">From a related career: {match.fromCareer}</p>}
      {match.ranking && (
        <p className="m-0 px-3 py-2.5 rounded-[10px] bg-[#F2F5F9] text-[13px] leading-snug">
          <strong>{match.ranking.label}</strong>
          <br />
          <span className="text-[#33669D]">{match.ranking.source}</span>
        </p>
      )}
      <p className="m-0 text-sm leading-relaxed">{match.explanation}</p>
      <ChanceBar match={match} />
      <div className="flex justify-between gap-3 pt-3 border-t border-[#DBE4EE] text-sm">
        <span className="text-[#33669D]">Year one cost</span>
        {match.yearOneCost ? <strong>{nairaShort(match.yearOneCost)}</strong> : <span className="text-[#33669D]">Fees not listed yet</span>}
      </div>
      {onView && (
        <button
          type="button"
          onClick={() => onView(match)}
          className="mt-auto h-11 rounded-[10px] bg-[#004085] text-white flex items-center justify-center text-sm font-semibold hover:bg-[#003366]"
        >
          View Details
        </button>
      )}
      {match.partner && career && <ApplyButton m={match as PartnerMatch} career={career} wide />}
    </article>
  );
}

function OtherRow({ m, onView }: { m: CourseMatch; onView?: (m: CourseMatch) => void }) {
  const body = (
    <>
      <div className="flex justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-base font-semibold">{m.title}</span>
          <span className="text-[13px] text-[#33669D]">{[m.school, m.schoolType].filter(Boolean).join(" · ")}</span>
          {m.fromCareer && <span className="block mt-1 text-xs font-semibold text-[#0071ED]">From a related career: {m.fromCareer}</span>}
          {m.partner && <span className="mt-1 inline-block rounded-full border border-[#D0D5DD] px-2 py-px text-[11px] font-semibold text-[#344054]">Partner university</span>}
        </span>
        <span className={`flex-none text-xs font-bold ${TIER_STYLE[m.tier].ink}`}>{TIER_STYLE[m.tier].short}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 items-center text-sm">
        <ChanceBar match={m} compact />
        <strong>{m.chance}%</strong>
        <span className="text-[#33669D]">{m.yearOneCost ? `${nairaShort(m.yearOneCost)}/yr` : "Fees not listed yet"}</span>
      </div>
    </>
  );
  const cls = "bg-white border border-[#DBE4EE] rounded-[14px] p-[18px] flex flex-col gap-2.5 text-left text-[#002650] w-full";
  return onView ? (
    <button type="button" onClick={() => onView(m)} className={`${cls} hover:border-[#004085]`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Skeleton({ tier, label }: { tier: Tier; label: string }) {
  return (
    <div className="bg-white border border-[#DBE4EE] rounded-2xl p-[22px] flex flex-col gap-3.5" aria-hidden="true">
      <div className="flex justify-between items-center">
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${TIER_STYLE[tier].pill}`}>{label.toUpperCase()}</span>
        <Lock size={16} color="#99B3CE" />
      </div>
      <div className="h-3 w-[45%] rounded-md bg-[#E6ECF3]" />
      <div className="h-5 w-[80%] rounded-md bg-[#E6ECF3]" />
      <div className="h-10 rounded-[10px] bg-[#F2F5F9]" />
      <div className="h-3 w-[90%] rounded-md bg-[#E6ECF3]" />
      <div className="h-3 w-[70%] rounded-md bg-[#E6ECF3]" />
      <div className="h-2 rounded bg-[#E6ECF3]" />
      <div className="h-11 rounded-[10px] bg-[#E6ECF3]" />
    </div>
  );
}

export function PredictedBanner({ who = "you" }: { who?: string }) {
  return (
    <div className="flex flex-wrap sm:flex-nowrap gap-3 items-center px-[18px] py-3.5 rounded-xl bg-[#FEF9ED] border border-[#FADD91]">
      <span className="px-2.5 py-[3px] rounded-full bg-[#F6C648] text-xs font-bold">PREDICTED</span>
      <p className="m-0 text-sm leading-normal">
        {who === "you"
          ? "These matches use predicted results. Update them with your real WAEC and JAMB results when you have them."
          : `These matches use ${who}'s predicted results from school scores, until real WAEC and JAMB results are added.`}
      </p>
    </div>
  );
}

export const HowWeEstimate = () => (
  <div className="flex gap-3 px-5 py-[18px] rounded-[14px] bg-[#E6F2FF]">
    <Info size={20} color="#0062CC" aria-hidden="true" className="flex-none mt-0.5" />
    <p className="m-0 text-sm leading-relaxed">
      <strong>How we estimate chances.</strong> We compare the UTME score with each course's cut-off: the department's own cut-off where the university publishes
      one, otherwise the school's cut-off plus a margin for courses in high demand and for universities with many applicants per place. At the cut-off the chance is
      about 50%, rising to 95% at 25% above it. We never show 100%, because no one can promise admission. Rankings always name their source and year.
    </p>
  </div>
);

/** Nothing matched at all: say so plainly and never ask for payment. */
export function NoMatches({ m, who = "you" }: { m: CourseMatches; who?: string }) {
  return (
    <section className="bg-white border border-[#DBE4EE] rounded-2xl p-6 sm:p-8 flex flex-col gap-3">
      <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">No course matches for {m.careerLabel} yet</h2>
      <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">
        None of the courses we have for this career accept {who === "you" ? "your" : `${who}'s`} current subjects and score. Try another career on the report, or
        look at these routes:
      </p>
      <ol className="m-0 pl-5 flex flex-col gap-2 text-[15px] leading-relaxed">
        {(m.top.find((t) => t.plan)?.plan?.steps || []).map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </section>
  );
}

type Props = {
  matches: CourseMatches;
  /** "you" for the student, or the student's first name on the parent link. */
  who?: string;
  region?: string | null;
  onView?: (m: CourseMatch) => void;
  /** The panel that floats over the blurred page when the matches are locked. */
  lockedCard: ReactNode;
  /** The student's own page: the career (for Easy apply) and the partner row under the top three. */
  career?: string;
  afterTop?: ReactNode;
};

export default function CoursesView({ matches: m, who = "you", region, onView, lockedCard, career, afterTop }: Props) {
  const [filter, setFilter] = useState<string>("all");
  // Partner courses among the top three count as seen once they are on screen.
  const seenRef = useSeen(career ? m.top.map((t) => t.match?.partner?.uniCourseId).filter((x): x is string => !!x) : []);
  const [showAll, setShowAll] = useState(false);
  const total = m.counts.top + m.counts.others;

  const filters = useMemo(() => {
    const list: { key: string; label: string; test: (x: CourseMatch) => boolean }[] = [
      { key: "all", label: "All", test: () => true },
      { key: "safety", label: "Safety net", test: (x) => x.tier === "safety" },
      { key: "realistic", label: "Realistic match", test: (x) => x.tier === "realistic" },
      { key: "reach", label: "Reach", test: (x) => x.tier === "reach" },
      { key: "budget", label: `Year one under ${nairaShort(BUDGET)}`, test: (x) => !!x.yearOneCost && x.yearOneCost < BUDGET },
    ];
    if (region) list.push({ key: "region", label: `In ${region}`, test: (x) => !!x.region && x.region.toLowerCase().includes(region.toLowerCase()) });
    return list;
  }, [region]);

  if (total === 0) return <NoMatches m={m} who={who} />;

  if (m.locked) {
    // The placeholders and the floating panel share one grid cell, so the panel sits on
    // top of the blur and the page grows to fit whichever is taller.
    return (
      <div className="grid">
        <div className="[grid-area:1/1] flex flex-col gap-7 blur-[3px] opacity-60 pointer-events-none select-none" aria-hidden="true">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {m.top.map((t) => (
              <Skeleton key={t.tier} tier={t.tier} label={t.tierLabel} />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="bg-white border border-[#DBE4EE] rounded-[14px] p-[18px] flex flex-col gap-2.5">
                <div className="h-3.5 w-1/2 rounded-md bg-[#E6ECF3]" />
                <div className="h-2.5 w-[70%] rounded-md bg-[#E6ECF3]" />
                <div className="h-1.5 rounded-[3px] bg-[#E6ECF3]" />
              </div>
            ))}
          </div>
        </div>
        <div className="[grid-area:1/1] self-start justify-self-center w-full max-w-[680px] pt-2 sm:pt-4 z-10">{lockedCard}</div>
      </div>
    );
  }

  const active = filters.find((f) => f.key === filter) || filters[0];
  const others = m.others.filter(active.test);
  const shown = showAll ? others : others.slice(0, 6);

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap justify-between items-end gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-2xl font-bold">{who === "you" ? "Your top matches" : `${who}'s top matches`}</h2>
            <p className="m-0 text-[15px] text-[#33669D]">One ambitious pick, one likely fit and one safe choice, each at a different university.</p>
            {m.highScorer && (
              <p className="m-0 mt-2 px-4 py-3 rounded-xl bg-[#E8F5EE] text-[#1B7F4D] text-[15px] leading-relaxed font-medium">
                {who === "you" ? "Your" : `${who}'s`} {m.score} is above the cut-off of every course we have for {m.careerLabel}. All three are strong options; the first is
                the most competitive.
              </p>
            )}
          </div>
          {m.savedTiers.length > 0 && (
            <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#E8F5EE] text-[#1B7F4D] text-sm font-semibold" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              Saved to your dashboard
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {m.top.map((t) => (
            <TopCard key={t.tier} {...t} onView={onView} career={career} seenRef={career ? seenRef : undefined} />
          ))}
        </div>
        <p className="m-0 text-[13px] text-[#33669D]">Estimated chance is worked out from the score and the course cut-off. Post-UTME, O'level grades and school quotas also count.</p>
      </section>
      {afterTop}

      {m.others.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-2xl font-bold">Other courses {who === "you" ? "you qualify" : `${who} qualifies`} for</h2>
            <p className="m-0 text-[15px] text-[#33669D]">
              {m.others.length} more {m.others.length === 1 ? "course" : "courses"} for {m.careerLabel} and related careers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter courses">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                aria-pressed={filter === f.key}
                onClick={() => {
                  setFilter(f.key);
                  setShowAll(false);
                }}
                className={`h-10 px-4 rounded-full text-sm font-semibold ${filter === f.key ? "bg-[#004085] text-white" : "border border-[#DBE4EE] bg-white text-[#002650] hover:bg-[#F2F5F9]"}`}
              >
                {f.label}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className="m-0 text-[15px] text-[#33669D]">No courses match this filter.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {shown.map((x) => (
                <OtherRow key={x.courseId} m={x} onView={onView} />
              ))}
            </div>
          )}
          {!showAll && others.length > shown.length && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="self-start h-11 px-[18px] border border-[#DBE4EE] rounded-[10px] bg-white text-[#002650] text-sm font-semibold"
            >
              Show all {others.length} courses
            </button>
          )}
        </section>
      )}

      <HowWeEstimate />
    </div>
  );
}

/** The floating panel on the student's locked course page. Fits a phone screen without scrolling. */
export function SubscribePanel({ m, onSubscribe, onAskParent, onBack }: { m: CourseMatches; onSubscribe: () => void; onAskParent: () => void; onBack: () => void }) {
  const top = m.counts.top;
  const more = m.counts.others;
  return (
    <section
      role="dialog"
      aria-labelledby="subscribe-title"
      className="bg-white rounded-[18px] border border-[#DBE4EE] shadow-[0_20px_48px_rgba(0,38,80,0.22)] p-5 sm:p-8 flex flex-col gap-4 text-[#002650]"
    >
      <p className="m-0 text-xs sm:text-sm font-bold tracking-[0.04em] text-[#94772B]">YOUR MATCHES ARE READY</p>
      <h2 id="subscribe-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[28px] leading-tight font-bold">
        We found {top} top {top === 1 ? "match" : "matches"}
        {more > 0 ? ` and ${more} more ${more === 1 ? "course" : "courses"}` : ""} for {m.careerLabel}
      </h2>
      <ul className="m-0 p-0 list-none flex flex-col gap-1.5 text-[15px] text-[#33669D]">
        <li>✓&nbsp; A Reach, a Realistic match and a Safety net</li>
        <li>✓&nbsp; Your estimated chance and year one cost at each</li>
        <li>✓&nbsp; Your top three saved to your dashboard</li>
      </ul>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
        <button type="button" onClick={onSubscribe} className="inline-flex items-center justify-center h-[52px] px-6 rounded-xl bg-[#F6C648] text-[#002650] text-base font-bold hover:bg-[#F3B91A]">
          Subscribe from {LOCAL_PRICE}
        </button>
        <button type="button" onClick={onAskParent} className="bg-transparent text-[15px] font-semibold text-[#0071ED] hover:underline">
          Ask a parent to unlock it
        </button>
      </div>
      <div className="flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-[#DBE4EE] text-[13px] text-[#33669D]">
        <span>Paid securely with Paystack</span>
        <button type="button" onClick={onBack} className="bg-transparent p-0 text-[13px] font-semibold text-[#004085] hover:underline">
          Back to my report
        </button>
      </div>
    </section>
  );
}

