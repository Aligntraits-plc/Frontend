import { useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, Lock } from "lucide-react";
import { PLAN_LIST } from "../../data/planData";
import { nairaShort, type CourseMatch, type CourseMatches, type Tier } from "../../services/careerReport";

/* The course page for one career: the three top matches (Reach, Realistic match,
   Safety net) and the other courses the student qualifies for. Locked until the
   student subscribes; when locked the server sends counts only. Shared by the
   student's Career path page and the parent link. */

export const TIER_STYLE: Record<Tier, { pill: string; ink: string; bar: string; short: string }> = {
  reach: { pill: "bg-[#FEF9ED] text-[#94772B]", ink: "text-[#94772B]", bar: "#C59E3A", short: "REACH" },
  realistic: { pill: "bg-[#E6F2FF] text-[#0062CC]", ink: "text-[#0062CC]", bar: "#0071ED", short: "REALISTIC" },
  safety: { pill: "bg-[#E8F5EE] text-[#1B7F4D]", ink: "text-[#1B7F4D]", bar: "#1B7F4D", short: "SAFETY NET" },
};

const LOCAL_PRICE = PLAN_LIST.find((p) => p.planKey === "LOCAL_MONTHLY")?.nairaPrice || "₦3,700";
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

function TopCard({ tier, tierLabel, match, plan, onView }: CourseMatches["top"][number] & { onView?: (m: CourseMatch) => void }) {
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
    <article className="bg-white border border-[#DBE4EE] rounded-2xl p-[22px] flex flex-col gap-3.5">
      <span className={`self-start px-2.5 py-1 rounded-full text-xs font-bold ${s.pill}`}>{tierLabel.toUpperCase()}</span>
      <div className="flex flex-col gap-1">
        <p className="m-0 text-[13px] font-semibold text-[#0071ED]">{match.title}</p>
        <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">{match.school}</h3>
        {placeLine(match) && <p className="m-0 text-[13px] text-[#33669D]">{placeLine(match)}</p>}
      </div>
      {match.ambitious && <p className="m-0 text-xs font-semibold text-[#94772B]">Your most ambitious option</p>}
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
          View course details
        </button>
      )}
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

export function scoreLine(m: CourseMatches, who: "you" | string) {
  const your = who === "you" ? "your" : `${who}'s`;
  if (m.mode === "predicted" && m.predictedRange)
    return `Matched to ${who === "you" ? "your personality and " : ""}${your} predicted UTME score of ${m.predictedRange.low} to ${m.predictedRange.high}. We use ${m.predictedRange.low}, the low end.`;
  return `Matched to ${who === "you" ? "your personality, " : ""}${your} UTME score of ${m.score} and ${your} O'level grades.`;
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
  /** Shown in place of the subscribe card when the matches are locked. */
  lockedCard: ReactNode;
};

export default function CoursesView({ matches: m, who = "you", region, onView, lockedCard }: Props) {
  const [filter, setFilter] = useState<string>("all");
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
    return (
      <div className="flex flex-col gap-7">
        <section aria-label="Top matches, locked" className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {m.top.map((t) => (
            <Skeleton key={t.tier} tier={t.tier} label={t.tierLabel} />
          ))}
        </section>
        {lockedCard}
        {m.counts.others > 0 && (
          <section aria-label="Other courses, locked" className="grid grid-cols-1 md:grid-cols-2 gap-3 opacity-70" aria-hidden="true">
            {Array.from({ length: Math.min(4, m.counts.others) }).map((_, i) => (
              <div key={i} className="bg-white border border-[#DBE4EE] rounded-[14px] p-[18px] flex flex-col gap-2.5">
                <div className="h-3.5 w-1/2 rounded-md bg-[#E6ECF3]" />
                <div className="h-2.5 w-[70%] rounded-md bg-[#E6ECF3]" />
                <div className="h-1.5 rounded-[3px] bg-[#E6ECF3]" />
              </div>
            ))}
          </section>
        )}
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
            <TopCard key={t.tier} {...t} onView={onView} />
          ))}
        </div>
        <p className="m-0 text-[13px] text-[#33669D]">Estimated chance is worked out from the score and the course cut-off. Post-UTME, O'level grades and school quotas also count.</p>
      </section>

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

/** The navy card on the student's locked course page. */
export function SubscribeCard({ m, onSubscribe, onAskParent }: { m: CourseMatches; onSubscribe: () => void; onAskParent: () => void }) {
  const top = m.counts.top;
  return (
    <section className="bg-[#004085] text-white rounded-[18px] px-6 py-8 sm:px-10 sm:py-9 grid grid-cols-1 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-8 md:gap-9 items-center">
      <div className="flex flex-col gap-3.5">
        <p className="m-0 text-sm font-semibold text-[#F6C648]">YOUR MATCHES ARE READY</p>
        <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] sm:text-[30px] leading-tight font-bold">
          We found {top} top {top === 1 ? "match" : "matches"}
          {m.counts.others > 0 ? ` and ${m.counts.others} more ${m.counts.others === 1 ? "course" : "courses"}` : ""} for {m.careerLabel}
        </h2>
        <p className="m-0 text-base leading-relaxed text-[#CCD9E7]">
          Subscribe to see which universities, your estimated chance at each and the year one cost. Your top matches are saved to your dashboard straight away.
        </p>
        <div className="flex flex-col gap-2 text-[15px]">
          <span>✓&nbsp; A Reach, a Realistic match and a Safety net</span>
          <span>✓&nbsp; Every course you qualify for across your four careers</span>
          <span>✓&nbsp; Estimated chance and year one cost for each one</span>
        </div>
      </div>
      <div className="bg-white text-[#002650] rounded-[14px] p-6 flex flex-col gap-3.5">
        <p className="m-0 text-sm text-[#33669D]">Local plan</p>
        <p className="m-0 font-['Fira_Sans',sans-serif] text-[32px] font-bold">
          {LOCAL_PRICE} <span className="text-base font-medium text-[#33669D]">a month</span>
        </p>
        <button type="button" onClick={onSubscribe} className="h-[52px] rounded-xl bg-[#F6C648] text-[#002650] text-base font-bold hover:bg-[#F3B91A]">
          Subscribe and see my courses
        </button>
        <button type="button" onClick={onAskParent} className="text-center text-sm font-semibold text-[#0071ED] bg-transparent">
          Ask a parent to unlock it
        </button>
        <p className="m-0 text-xs text-center text-[#33669D]">Paid securely with Paystack</p>
      </div>
    </section>
  );
}

export { LOCAL_PRICE };
