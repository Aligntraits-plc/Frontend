import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import Logo from "../../assets/logo.svg";
import { TRAIT_STYLE } from "../../data/personality";
import { TRAIT_ART } from "./shared";
import { longDate, type CareerReport } from "../../services/careerReport";
import "./careerReport.css";

/*
  The personality report, in the same layout for the student, a past report and the parent link:
    header (logo, date) -> hero (strongest trait, illustration) -> five trait bars ->
    "Who is <name>?" -> strengths and growth -> careers -> (paper only) courses and next steps.

  Printing uses this same markup with the rules in careerReport.css. On the student's page
  only the report prints (isolatePrint); `printExtra` adds the course recommendation, or a
  QR code when there are no courses to print yet.
*/

export type ReportStudent = { firstname: string; name: string; classLevel?: string | null; region?: string | null };

type Props = {
  report: CareerReport;
  student: ReportStudent;
  /** Tapping a career. Leave out to show the careers without buttons (past reports). */
  onCareer?: (key: string) => void;
  /** Opens "Add a career". Only on the student's own current report. */
  onAddCareer?: () => void;
  /** Takes a career the student added off the report. */
  onRemoveCareer?: (key: string) => void;
  /** "student" talks to the student; "parent" talks about them. */
  audience?: "student" | "parent";
  /** Print only this report, hiding the page around it (default true). */
  isolatePrint?: boolean;
  /** Printed after the careers: the Admission report or a QR code. */
  printExtra?: ReactNode;
  /**
   * Which part to show (20 Dec 2026, parent link order): "all" (default), only the careers,
   * or only the personality report. Split parts are for the screen; print uses "all".
   */
  parts?: "all" | "careers" | "personality";
  /** Small label above a split part, for example "1 · Career paths". */
  eyebrow?: string;
};

/* On the student's page only the report prints. Every ancestor loses its positioning,
   so the report is placed on the paper itself and no scrolling container can clip it. */
const ISOLATE_PRINT_CSS = `
@media print {
  html, body { height: auto !important; overflow: visible !important; }
  body * { visibility: hidden !important; }
  #root * { position: static !important; }
  #career-report, #career-report * { visibility: visible !important; }
  #career-report { position: absolute !important; left: 0; top: 0; width: 100%; }
}`;

const listNames = (names: string[]) => (names.length <= 1 ? names[0] || "" : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);
const h2 = "m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold";
const muted = "m-0 text-[15px] leading-relaxed text-[#33669D]";

const eyebrowClass = "m-0 text-xs font-bold tracking-[0.08em] uppercase text-[#0071ED]";

export default function ReportView({ report, student, onCareer, onAddCareer, onRemoveCareer, audience = "student", isolatePrint = true, printExtra, parts = "all", eyebrow }: Props) {
  if (parts === "careers")
    return (
      <article className="bg-white border border-[#DBE4EE] rounded-2xl px-5 py-8 sm:px-10 lg:px-14 sm:py-10 flex flex-col gap-4 text-[#002650]">
        {eyebrow && <p className={eyebrowClass}>{eyebrow}</p>}
        <Careers report={report} firstname={student.firstname} audience={audience} onCareer={onCareer} bare />
      </article>
    );
  if (parts === "personality")
    return (
      <article className="bg-white border border-[#DBE4EE] rounded-2xl px-5 py-8 sm:px-10 lg:px-14 sm:py-12 flex flex-col gap-10 sm:gap-12 text-[#002650]">
        {eyebrow && <p className={`${eyebrowClass} -mb-6 sm:-mb-8`}>{eyebrow}</p>}
        <ReportHeader createdAt={report.createdAt} />
        <Hero report={report} student={student} />
        <Breakdown report={report} audience={audience} />
        <WhoIs report={report} firstname={student.firstname} />
        <StrengthsAndGrowth report={report} />
        <NextSteps />
        <p className="m-0 pt-6 border-t border-[#DBE4EE] text-[13px] leading-relaxed text-[#33669D]">
          A starting point, not a fixed label. Personality is one part of a career decision; interests, skills and circumstances matter too. Course guidance is not an
          offer of admission, and admission is never guaranteed.
        </p>
      </article>
    );
  return (
    <article id="career-report" className="bg-white border border-[#DBE4EE] rounded-2xl px-5 py-8 sm:px-10 lg:px-14 sm:py-12 flex flex-col gap-10 sm:gap-12 text-[#002650]">
      {isolatePrint && <style>{ISOLATE_PRINT_CSS}</style>}
      <ReportHeader createdAt={report.createdAt} />
      <Hero report={report} student={student} />
      <Breakdown report={report} audience={audience} />
      <WhoIs report={report} firstname={student.firstname} />
      <StrengthsAndGrowth report={report} />
      <Careers report={report} firstname={student.firstname} audience={audience} onCareer={onCareer} onAddCareer={onAddCareer} onRemoveCareer={onRemoveCareer} />
      {printExtra && <div className="hidden print:block">{printExtra}</div>}
      <NextSteps />
      <p className="m-0 pt-6 border-t border-[#DBE4EE] text-[13px] leading-relaxed text-[#33669D]">
        A starting point, not a fixed label. Personality is one part of a career decision; interests, skills and circumstances matter too. Course guidance is not an
        offer of admission, and admission is never guaranteed. <span className="hidden print:inline">AlignTraits · aligntraits.com</span>
      </p>
    </article>
  );
}

function ReportHeader({ createdAt }: { createdAt: number }) {
  return (
    <header className="flex flex-col gap-4">
      <div className="flex justify-between items-center gap-4">
        <img src={Logo} alt="AlignTraits" className="h-6 sm:h-[30px] w-auto" />
        <p className="m-0 text-[13px] sm:text-sm text-[#33669D]">Prepared {longDate(createdAt)}</p>
      </div>
      <div className="h-[3px] bg-[#004085] rounded-sm" />
    </header>
  );
}

/** The strongest trait (or traits, when tied) with its illustration. */
function Hero({ report, student }: { report: CareerReport; student: ReportStudent }) {
  const top = report.ranked[0];
  const strongest = report.ranked.filter((t) => report.strongest.includes(t.key));
  const names = (strongest.length ? strongest : [top]).map((t) => t.name);
  const style = TRAIT_STYLE[top.key];
  const possessive = student.firstname ? `${student.firstname}'s` : "Your";
  const meta = [student.name, student.classLevel, student.region].filter(Boolean).join(" · ").toUpperCase();
  return (
    <section className="at-hero grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-center">
      <div className="flex flex-col gap-4">
        {meta && <p className="m-0 text-[13px] sm:text-sm font-semibold text-[#33669D] tracking-[0.02em]">{meta}</p>}
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[32px] sm:text-[44px] leading-[1.1] font-bold">
          {possessive} strongest {names.length > 1 ? "traits are" : "trait is"} <span style={{ color: style.ink }}>{listNames(names)}</span>.
        </h1>
        <p className="m-0 text-[17px] sm:text-lg leading-relaxed text-[#33669D]">{report.writing.heroLine}</p>
        <div className="inline-flex self-start items-center gap-2.5 px-3.5 py-2 rounded-full bg-[#F2F5F9]">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: style.bar }} aria-hidden="true" />
          <span className="text-sm font-semibold">
            {top.name} {top.score} out of 100
          </span>
        </div>
      </div>
      <div className="at-hero-art bg-[#F2F5F9] rounded-2xl h-[220px] sm:h-[300px] flex items-center justify-center p-6 box-border">
        <img src={TRAIT_ART[top.key]} alt="" className="max-w-full max-h-[180px] sm:max-h-[250px] w-auto" />
      </div>
    </section>
  );
}

/** Five separate bars, strongest first. */
function Breakdown({ report, audience }: { report: CareerReport; audience: "student" | "parent" }) {
  return (
    <section className="flex flex-col gap-6" aria-labelledby="breakdown-title">
      <div className="flex flex-col gap-1.5">
        <h2 id="breakdown-title" className={h2}>
          {audience === "parent" ? "Personality breakdown" : "Your personality breakdown"}
        </h2>
        <p className={muted}>Five separate scales from 0 to 100. A lower score isn't worse; it's a different style.</p>
      </div>
      <div className="flex flex-col gap-[18px]">
        {report.ranked.map((t) => (
          <div key={t.key} className="grid grid-cols-[minmax(0,1fr)_48px] sm:grid-cols-[220px_minmax(0,1fr)_64px] gap-x-5 gap-y-2 items-center">
            <div>
              <p className="m-0 text-base font-semibold">{t.name}</p>
              <p className="m-0 mt-0.5 text-[13px] text-[#33669D]">{t.formal}</p>
            </div>
            {/* On a phone the score sits beside the name and the bar goes underneath. */}
            <p className="m-0 text-base font-bold text-right sm:order-last">{t.score}</p>
            <div className="col-span-2 sm:col-span-1 h-3 rounded-md bg-[#E6ECF3]" role="img" aria-label={`${t.name}: ${t.score} out of 100`}>
              <div className="h-3 rounded-md" style={{ width: `${Math.max(2, Math.min(100, t.score))}%`, background: TRAIT_STYLE[t.key].bar }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function WhoIs({ report, firstname }: { report: CareerReport; firstname: string }) {
  return (
    <section className="flex flex-col gap-4 pt-10 border-t border-[#DBE4EE]" aria-labelledby="who-title">
      <div className="flex flex-col gap-1.5">
        <h2 id="who-title" className={h2}>
          Who is {firstname || "you"}?
        </h2>
        <p className="m-0 text-[15px] text-[#33669D]">The person behind the scores.</p>
      </div>
      {report.writing.who.filter(Boolean).map((p, i) => (
        <p key={i} className="m-0 text-base sm:text-[17px] leading-[1.75]">
          {p}
        </p>
      ))}
    </section>
  );
}

function StrengthsAndGrowth({ report }: { report: CareerReport }) {
  const box = "at-card bg-[#F2F5F9] rounded-[14px] p-6 sm:p-7 flex flex-col gap-4";
  return (
    <section className="at-print-break at-two grid grid-cols-1 md:grid-cols-2 gap-5">
      <div className={box}>
        <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">Strengths</h3>
        {report.writing.strengths.map((s, i) => (
          <div key={i} className="flex gap-3 items-start">
            <Check size={20} strokeWidth={2.5} color="#1B7F4D" aria-hidden="true" className="flex-none mt-0.5" />
            <p className="m-0 text-[15px] leading-relaxed">{s}</p>
          </div>
        ))}
      </div>
      <div className={box}>
        <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">Areas for growth</h3>
        {report.writing.growth.map((s, i) => (
          <div key={i} className="flex gap-3 items-start">
            <ArrowRight size={20} strokeWidth={2.5} color="#0071ED" aria-hidden="true" className="flex-none mt-0.5" />
            <p className="m-0 text-[15px] leading-relaxed">{s}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const GLARE_STAGGER_S = 0.15; // seconds between cards
const GLARE_REPLAY_MS = 8000; // replay once if no career was tapped by then

/**
 * The four careers. When they scroll into view a glare crosses each card (see careerReport.css),
 * and once more after 8 seconds if nothing was tapped. The best fit has a stronger border.
 * Careers the student added come after the four (23 Dec 2026), labelled as theirs and with no reason.
 */
type CareersProps = {
  report: CareerReport;
  firstname: string;
  audience: "student" | "parent";
  onCareer?: (key: string) => void;
  onAddCareer?: () => void;
  onRemoveCareer?: (key: string) => void;
  bare?: boolean;
};

function Careers({ report, firstname, audience, onCareer, onAddCareer, onRemoveCareer, bare = false }: CareersProps) {
  const grid = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState<0 | 1 | 2>(0);

  useEffect(() => {
    if (!onCareer || !grid.current || typeof IntersectionObserver === "undefined") return;
    let replay: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        setGlare(1);
        replay = setTimeout(() => setGlare(2), GLARE_REPLAY_MS);
      },
      { threshold: 0.4 }
    );
    io.observe(grid.current);
    return () => {
      io.disconnect();
      if (replay) clearTimeout(replay);
    };
  }, [onCareer]);

  return (
    <section className={`flex flex-col gap-5 ${bare ? "" : "pt-10 border-t border-[#DBE4EE]"}`} aria-labelledby="careers-title">
      <div className="flex flex-col gap-1.5">
        <h2 id="careers-title" className={h2}>
          Careers worth exploring
        </h2>
        {onCareer && (
          <p className={`${muted} print:hidden`}>
            {audience === "parent" ? `Tap a career to see the courses ${firstname || "they"} can apply for.` : "Tap the career that feels most like you to see courses you can apply for."}
          </p>
        )}
      </div>
      <div ref={grid} data-glare={glare || undefined} className="at-two grid grid-cols-1 md:grid-cols-2 gap-4">
        {report.writing.careers.map((c, i) => {
          const best = i === 0;
          const body = (
            <>
              <span className={`text-xs font-bold tracking-[0.04em] ${best ? "text-[#0071ED]" : "text-[#33669D]"}`}>{c.tag}</span>
              <span className="font-['Fira_Sans',sans-serif] text-xl font-bold">{c.label}</span>
              <span className="text-[15px] leading-relaxed text-[#33669D]">{c.reason}</span>
            </>
          );
          if (!onCareer)
            return (
              <div key={c.key} className="at-card flex flex-col gap-2.5 p-6 border border-[#DBE4EE] rounded-[14px] bg-white">
                {body}
              </div>
            );
          return (
            <button
              key={c.key}
              type="button"
              onClick={() => {
                setGlare(0);
                onCareer(c.key);
              }}
              style={{ ["--at-delay" as string]: `${i * GLARE_STAGGER_S}s` }}
              className={`at-card at-career text-left flex flex-col gap-2.5 p-6 rounded-[14px] bg-white text-[#002650] hover:bg-[#F7F9FC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0071ED] ${
                best ? "border-2 border-[#004085]" : "border border-[#DBE4EE] hover:border-[#004085]"
              }`}
            >
              {body}
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0071ED] print:hidden">
                See courses <ArrowRight size={16} aria-hidden="true" className={best ? "at-nudge" : ""} />
              </span>
            </button>
          );
        })}
        {(report.added || []).map((c) => (
          <AddedCard
            key={c.key}
            label={c.label}
            tag={audience === "parent" ? `${firstname || "Student"} added this` : "You added this"}
            onOpen={onCareer && (() => onCareer(c.key))}
            onRemove={onRemoveCareer && (() => onRemoveCareer(c.key))}
          />
        ))}
      </div>
      {onAddCareer && (
        <button
          type="button"
          onClick={onAddCareer}
          className="self-start inline-flex items-center gap-2 min-h-[44px] bg-transparent p-0 text-[15px] font-semibold text-[#0071ED] hover:underline print:hidden"
        >
          <Plus size={18} strokeWidth={2.2} aria-hidden="true" /> Add a career
        </button>
      )}
    </section>
  );
}

/** A career the student added: the same card, tappable all over, with Remove on their own report. */
function AddedCard({ label, tag, onOpen, onRemove }: { label: string; tag: string; onOpen?: () => void; onRemove?: () => void }) {
  return (
    <div className={`at-card relative flex flex-col gap-2.5 p-6 border border-[#DBE4EE] rounded-[14px] bg-white text-[#002650] ${onOpen ? "hover:bg-[#F7F9FC] hover:border-[#004085]" : ""}`}>
      <span className="text-xs font-bold tracking-[0.04em] uppercase text-[#94772B]">{tag}</span>
      <span className="font-['Fira_Sans',sans-serif] text-xl font-bold">{label}</span>
      {(onOpen || onRemove) && (
        <span className="mt-auto -my-2.5 flex justify-between items-center gap-4 print:hidden">
          {onOpen && (
            <button type="button" onClick={onOpen} aria-label={`See courses for ${label}`} className="inline-flex items-center gap-1.5 min-h-[44px] bg-transparent p-0 text-sm font-semibold text-[#0071ED] after:absolute after:inset-0 after:content-['']">
              See courses <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
          {onRemove && (
            <button type="button" onClick={onRemove} aria-label={`Remove ${label}`} className="relative z-[1] min-h-[44px] bg-transparent p-0 text-sm font-semibold text-[#667085] hover:underline">
              Remove
            </button>
          )}
        </span>
      )}
    </div>
  );
}

/** Paper only. */
function NextSteps() {
  return (
    <section className="hidden print:flex flex-col gap-2.5" aria-label="Next steps">
      <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Next steps</h2>
      <p className="m-0 text-base leading-normal">1. Talk through the four careers together and pick the one that feels closest.</p>
      <p className="m-0 text-base leading-normal">2. Look at the course recommendations together: a Reach, a Realistic match and a Safety net.</p>
      <p className="m-0 text-base leading-normal">3. Check each university's official website and the JAMB portal for this year's requirements and dates.</p>
    </section>
  );
}
