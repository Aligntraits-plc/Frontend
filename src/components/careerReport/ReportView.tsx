import { ArrowRight, Check } from "lucide-react";
import Logo from "../../assets/logo.svg";
import curiosity from "../../assets/traits/curiosity.svg";
import organisation from "../../assets/traits/organisation.svg";
import social from "../../assets/traits/social.svg";
import cooperation from "../../assets/traits/cooperation.svg";
import calm from "../../assets/traits/calm.svg";
import { TRAIT_STYLE, type TraitKey } from "../../data/personality";
import { longDate, type CareerReport } from "../../services/careerReport";

/* The personality report: the same layout for the student, a past report and the parent link.
   Printing uses the same markup (see PRINT_CSS): app chrome and buttons are hidden, the second
   half starts on a new page, and a short "Next steps" block appears only on paper. */

export const TRAIT_ART: Record<TraitKey, string> = { curiosity, organisation, social, cooperation, calm };

export type ReportStudent = { firstname: string; name: string; classLevel?: string | null; region?: string | null };

const listNames = (names: string[]) => (names.length <= 1 ? names[0] || "" : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

export const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm 16mm; }
  #career-report { border: 0 !important; padding: 0 !important; gap: 24px !important; }
  #career-report, #career-report * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #career-report .at-print-break { break-before: page; page-break-before: always; }
  #career-report { gap: 18px !important; font-size: 13px; }
  #career-report section { gap: 10px !important; padding-top: 0 !important; border-top: 0 !important; break-inside: avoid; }
  #career-report h1 { font-size: 28px !important; }
  #career-report h2 { font-size: 19px !important; }
  #career-report p, #career-report span { font-size: 13px !important; line-height: 1.5 !important; }
  #career-report h1 span { font-size: inherit !important; line-height: inherit !important; }
  #career-report .at-hero { grid-template-columns: minmax(0, 1fr) 200px !important; gap: 20px !important; }
  #career-report .at-hero-art { height: 170px !important; padding: 12px !important; }
  #career-report .at-hero-art img { max-height: 140px !important; }
  #career-report .at-card { padding: 12px 14px !important; gap: 4px !important; }
  #career-report .at-card span:nth-child(2) { font-size: 15px !important; }
  #career-report .at-two { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 12px !important; }
}`;
/* On the student's page only the report prints, not the app around it. Ancestors lose their
   positioning so the report is placed on the page itself and nothing scrolls or clips it. */
const ISOLATE_CSS = `
@media print {
  html, body { height: auto !important; overflow: visible !important; }
  body * { visibility: hidden !important; }
  #root * { position: static !important; }
  #career-report, #career-report * { visibility: visible !important; }
  #career-report { position: absolute !important; left: 0; top: 0; width: 100%; }
}`;

type Props = {
  report: CareerReport;
  student: ReportStudent;
  /** Tapping a career. Leave out to show the careers without buttons. */
  onCareer?: (key: string) => void;
  /** "student" talks to the student; "parent" adds who shared it. */
  audience?: "student" | "parent";
  /** Print only this report, hiding the rest of the page (default true). */
  isolatePrint?: boolean;
};

export default function ReportView({ report, student, onCareer, audience = "student", isolatePrint = true }: Props) {
  const top = report.ranked[0];
  const strongest = report.ranked.filter((t) => report.strongest.includes(t.key));
  const names = (strongest.length ? strongest : [top]).map((t) => t.name);
  const style = TRAIT_STYLE[top.key];
  const first = student.firstname || "Your";
  const possessive = student.firstname ? `${student.firstname}'s` : "Your";
  const meta = [student.name, student.classLevel, student.region].filter(Boolean).join(" · ").toUpperCase();

  return (
    <article
      id="career-report"
      className="bg-white border border-[#DBE4EE] rounded-2xl px-5 py-8 sm:px-10 lg:px-14 sm:py-12 flex flex-col gap-10 sm:gap-12 text-[#002650]"
    >
      <style>{PRINT_CSS + (isolatePrint ? ISOLATE_CSS : "")}</style>
      <header className="flex flex-col gap-4">
        <div className="flex justify-between items-center gap-4">
          <img src={Logo} alt="AlignTraits" className="h-6 sm:h-[30px] w-auto" />
          <p className="m-0 text-[13px] sm:text-sm text-[#33669D]">Prepared {longDate(report.createdAt)}</p>
        </div>
        <div className="h-[3px] bg-[#004085] rounded-sm" />
      </header>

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

      <section className="flex flex-col gap-6" aria-labelledby="breakdown-title">
        <div className="flex flex-col gap-1.5">
          <h2 id="breakdown-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold">
            {audience === "parent" ? "Personality breakdown" : "Your personality breakdown"}
          </h2>
          <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">Five separate scales from 0 to 100. A lower score isn't worse; it's a different style.</p>
        </div>
        <div className="flex flex-col gap-[18px]">
          {report.ranked.map((t) => (
            <div key={t.key} className="grid grid-cols-[minmax(0,1fr)_48px] sm:grid-cols-[220px_minmax(0,1fr)_64px] gap-x-5 gap-y-2 items-center">
              <div>
                <p className="m-0 text-base font-semibold">{t.name}</p>
                <p className="m-0 mt-0.5 text-[13px] text-[#33669D]">{t.formal}</p>
              </div>
              <p className="m-0 text-base font-bold text-right sm:order-last">{t.score}</p>
              <div
                className="col-span-2 sm:col-span-1 h-3 rounded-md bg-[#E6ECF3]"
                role="img"
                aria-label={`${t.name}: ${t.score} out of 100`}
              >
                <div className="h-3 rounded-md" style={{ width: `${Math.max(2, Math.min(100, t.score))}%`, background: TRAIT_STYLE[t.key].bar }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 pt-10 border-t border-[#DBE4EE]" aria-labelledby="who-title">
        <div className="flex flex-col gap-1.5">
          <h2 id="who-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold">
            Who is {student.firstname || "you"}?
          </h2>
          <p className="m-0 text-[15px] text-[#33669D]">The person behind the scores.</p>
        </div>
        {report.writing.who.filter(Boolean).map((p, i) => (
          <p key={i} className="m-0 text-base sm:text-[17px] leading-[1.75]">
            {p}
          </p>
        ))}
      </section>

      <section className="at-print-break at-two grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="at-card bg-[#F2F5F9] rounded-[14px] p-6 sm:p-7 flex flex-col gap-4">
          <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">Strengths</h3>
          {report.writing.strengths.map((s, i) => (
            <div key={i} className="flex gap-3 items-start">
              <Check size={20} strokeWidth={2.5} color="#1B7F4D" aria-hidden="true" className="flex-none mt-0.5" />
              <p className="m-0 text-[15px] leading-relaxed">{s}</p>
            </div>
          ))}
        </div>
        <div className="at-card bg-[#F2F5F9] rounded-[14px] p-6 sm:p-7 flex flex-col gap-4">
          <h3 className="m-0 font-['Fira_Sans',sans-serif] text-xl font-bold">Areas for growth</h3>
          {report.writing.growth.map((s, i) => (
            <div key={i} className="flex gap-3 items-start">
              <ArrowRight size={20} strokeWidth={2.5} color="#0071ED" aria-hidden="true" className="flex-none mt-0.5" />
              <p className="m-0 text-[15px] leading-relaxed">{s}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-5 pt-10 border-t border-[#DBE4EE]" aria-labelledby="careers-title">
        <div className="flex flex-col gap-1.5">
          <h2 id="careers-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold">
            Careers worth exploring
          </h2>
          {onCareer && (
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D] print:hidden">
              {audience === "parent"
                ? `Tap a career to see the courses ${first} can apply for.`
                : "Tap the career that feels most like you to see courses you can apply for."}
            </p>
          )}
        </div>
        <div className="at-two grid grid-cols-1 md:grid-cols-2 gap-4">
          {report.writing.careers.map((c, i) => {
            const inner = (
              <>
                <span className={`text-xs font-bold tracking-[0.04em] ${i === 0 ? "text-[#0071ED]" : "text-[#33669D]"}`}>{c.tag}</span>
                <span className="font-['Fira_Sans',sans-serif] text-xl font-bold">{c.label}</span>
                <span className="text-[15px] leading-relaxed text-[#33669D]">{c.reason}</span>
              </>
            );
            return onCareer ? (
              <button
                key={c.key}
                type="button"
                onClick={() => onCareer(c.key)}
                className="at-card text-left flex flex-col gap-2.5 p-6 border border-[#DBE4EE] rounded-[14px] bg-white text-[#002650] hover:border-[#004085] hover:bg-[#F7F9FC] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0071ED]"
              >
                {inner}
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0071ED] print:hidden">
                  See courses <ArrowRight size={16} aria-hidden="true" />
                </span>
              </button>
            ) : (
              <div key={c.key} className="at-card flex flex-col gap-2.5 p-6 border border-[#DBE4EE] rounded-[14px] bg-white">
                {inner}
              </div>
            );
          })}
        </div>
      </section>

      <section className="hidden print:flex flex-col gap-2.5" aria-label="Next steps">
        <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Next steps</h2>
        <p className="m-0 text-base leading-normal">1. Talk through the four careers together and pick the one that feels closest.</p>
        <p className="m-0 text-base leading-normal">
          2. Add JAMB and WAEC or NECO results on AlignTraits to see a Reach, a Realistic match and a Safety net course.
        </p>
        <p className="m-0 text-base leading-normal">3. Check each school's official website and the JAMB portal for this year's requirements and dates.</p>
      </section>

      <p className="m-0 pt-6 border-t border-[#DBE4EE] text-[13px] leading-relaxed text-[#33669D]">
        A starting point, not a fixed label. Personality is one part of a career decision; interests, skills and circumstances matter too. Course
        guidance is not an offer of admission, and admission is never guaranteed. <span className="hidden print:inline">AlignTraits · aligntraits.com</span>
      </p>
    </article>
  );
}
