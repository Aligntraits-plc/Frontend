import { FiRefreshCw } from "react-icons/fi";
import { usd, type AutomationFeature } from "../../../services/automation";
import Switch from "./Switch";

/*
  Admin, Website, Automate (22 Dec 2026, from the approved design):
    - the course and university data check card: the year, this round's progress, what it
      checks and what it costs;
    - the Ally on reports card, with a switch for each part.
*/

const NEW = <span className="ml-2 rounded-full bg-[#FEF6DD] px-2 py-0.5 align-middle text-[11px] font-bold text-[#6B4E00]">NEW</span>;
const when = (iso: string) =>
  new Date(iso)
    .toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" })
    .replace(/ (am|pm)$/i, (x) => ` ${x.trim().toLowerCase().replace("am", "a.m.").replace("pm", "p.m.")}`);

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-[#DBE4EE] bg-white px-4 py-3.5">
      <span className="text-[13px] font-semibold text-[#475467]">{label}</span>
      <span className="font-['Fira_Sans'] text-[24px] font-extrabold leading-tight text-[#002650]">{value}</span>
      <span className="text-[13px] text-[#667085]">{sub}</span>
    </div>
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const KIND = ["r", "r", "r", "c", "o", "o", "r", "r", "r", "c", "o", "o"];
const CHECKS = ["Tuition", "Acceptance fee", "Cut-off (subject total)", "UTME subjects", "O'level subjects and grades", "Course page link", "Still offered", "University ranking", "New courses", "New universities"];

export function DataCheckCard({ f, enabled, busy, onToggle, onRun }: { f: AutomationFeature; enabled: boolean; busy: boolean; onToggle: (on: boolean) => void; onRun: () => void }) {
  const r = f.round;
  const thisMonth = Number(new Date(Date.now() + 3600000).toISOString().slice(5, 7)) - 1;
  return (
    <section className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white" aria-labelledby="data-check-title">
      <div className="flex items-start justify-between gap-4 px-4 py-5 sm:px-5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 id="data-check-title" className="text-[18px] font-bold text-[#002650]">
            Course and university data check{NEW}
          </h3>
          <p className="text-[14px] leading-[21px] text-[#33669D]">
            Checks every university twice a year and looks for courses and universities we don't have yet. It reads the university's own site first. When that has nothing, it uses JAMB, NUC and
            well-known education sites, and labels those drafts "Unofficial source". Everything waits in the Review queue. Requirement, cut-off and new course drafts always need a person to approve
            them, even with Auto approve on.
          </p>
          <span className="text-[13px] text-[#667085]">When off: {f.whenOff}</span>
          {f.lastRun?.note && <span className="text-[13px] text-[#475467]">Last run: {f.lastRun.note}</span>}
          {f.lastRun && (f.lastRun.status === "failed" || f.lastRun.status === "stopped") && (
            <span className="text-[13px] text-[#B42318]">
              Last run {f.lastRun.status === "failed" ? "failed" : "stopped"}
              {f.lastRun.error ? `: ${f.lastRun.error}` : ""}
            </span>
          )}
        </div>
        <Switch on={f.on} busy={busy} onChange={onToggle} label="Course and university data check on or off" />
      </div>
      <div className="flex flex-col gap-5 px-4 pb-5 sm:px-5">
        <div className="flex flex-col gap-2.5">
          <span className="text-[13px] font-bold tracking-[0.4px] text-[#475467]">THE YEAR</span>
          <ol className="grid grid-cols-6 gap-1.5 sm:grid-cols-12" aria-label="When the data check runs">
            {MONTHS.map((m, i) => (
              <li
                key={m}
                aria-current={i === thisMonth ? "date" : undefined}
                className={`flex h-[34px] items-center justify-center rounded-lg text-[13px] font-bold ${
                  KIND[i] === "r" ? "bg-[#004085] text-white" : KIND[i] === "c" ? "bg-[#F6C648] text-[#002650]" : "bg-[#EEF2F6] text-[#667085]"
                } ${i === thisMonth ? "ring-2 ring-[#0071ED] ring-offset-2" : ""}`}
              >
                {m}
                <span className="sr-only">{KIND[i] === "r" ? ", round" : KIND[i] === "c" ? ", catch-up week" : ", off"}</span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-[13px] text-[#344054]" aria-hidden="true">
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-[#004085]" />
              Round 1, January to March, and round 2, July to September: every university, plus new courses and universities
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-[#F6C648]" />
              Catch-up week (first week of April and October): anything new since the round
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded bg-[#EEF2F6]" />
              Off, to save credit
            </span>
          </div>
        </div>
        {r && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label={r.window ? "This round" : "Next round"} value={`${r.round.checked} of ${r.round.total}`} sub={`Universities checked, round ${r.round.number}`} />
            <Stat label="Changes found" value={String(r.changes.found)} sub={`${r.changes.approved} approved, ${r.changes.waiting} waiting`} />
            <Stat label="New courses" value={String(r.newCourses.found)} sub={r.newCourses.found ? `From ${r.newCourses.schools} ${r.newCourses.schools === 1 ? "university" : "universities"}` : "None yet this round"} />
            <Stat label="New universities" value={String(r.newSchools.found)} sub={r.newSchools.waiting ? "Waiting for review" : "None waiting"} />
          </div>
        )}
        <div className="flex flex-col gap-2.5">
          <span className="text-[13px] font-bold tracking-[0.4px] text-[#475467]">WHAT IT CHECKS</span>
          <ul className="flex flex-wrap gap-2">
            {CHECKS.map((c) => (
              <li key={c} className="inline-flex h-[26px] items-center rounded-full bg-[#EEF4FB] px-2.5 text-[13px] font-semibold text-[#004085]">
                {c}
              </li>
            ))}
          </ul>
        </div>
        {r && (
          <div className="flex flex-col gap-2 rounded-xl bg-[#F7F9FC] px-4 py-3.5 text-[14px] text-[#344054] sm:flex-row sm:items-center sm:justify-between">
            <span>
              {r.window ? `About ${r.perRunNow} ${r.perRunNow === 1 ? "university" : "universities"} a day this round.` : "Off until the next round."}
              {f.on && enabled ? ` Next run: ${when(r.nextRunAt).replace(/\.?$/, ".")}` : ""}
            </span>
            <span className="flex flex-wrap items-center gap-3">
              <span>
                This round so far <strong className="text-[#002650]">{usd(r.costThisRound)}</strong> · about $14 a round
              </span>
              {f.on && enabled && (
                <button type="button" onClick={onRun} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-[#004085] hover:bg-[#EEF4FF]">
                  <FiRefreshCw size={14} aria-hidden="true" />
                  Run now
                </button>
              )}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}

const PARTS: { key: "report" | "careers" | "courses"; label: string; what: string }[] = [
  { key: "report", label: "Personality report", what: "Writes the report from the student's scores and answers. No name or email is sent." },
  { key: "careers", label: "Career picks", what: "Picks the 4 careers from the survey answers and trait scores, from the careers AlignTraits has courses for." },
  { key: "courses", label: "Course picks", what: "Chooses and orders the courses from the ones the student qualifies for or is within reach of." },
];

export function AllyReportsCard({
  f,
  busy,
  onToggle,
  onPart,
}: {
  f: AutomationFeature;
  busy: boolean;
  onToggle: (on: boolean) => void;
  onPart: (part: "report" | "careers" | "courses", on: boolean) => void;
}) {
  const m = f.reports?.month;
  const parts = f.parts || { report: true, careers: true, courses: true };
  return (
    <section className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white" aria-labelledby="ally-reports-title">
      <div className="flex items-start justify-between gap-4 px-4 py-5 sm:px-5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h3 id="ally-reports-title" className="text-[18px] font-bold text-[#002650]">
            Ally on reports{NEW}
          </h3>
          <p className="text-[14px] leading-[21px] text-[#33669D]">
            Ally writes each new student's personality report and picks their careers and courses. It only picks courses the student qualifies for or is within reach of. The admission check, cost and
            the reach, realistic and safety net labels still come from AlignTraits' rules. Each report is written once and kept, so the page, the parent link and the printout match.
          </p>
          <span className="text-[13px] text-[#667085]">When off, out of credit, or Ally takes longer than 8 seconds: the report and picks come from the current rules</span>
        </div>
        <Switch on={f.on} busy={busy} onChange={onToggle} label="Ally on reports on or off" />
      </div>
      <div className="px-4 pb-4 sm:px-5">
        {PARTS.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-4 border-t border-[#EAECF0] py-3">
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] font-semibold text-[#002650]">{p.label}</span>
              <span className="text-[13px] leading-[19px] text-[#475467]">{p.what}</span>
            </span>
            <Switch on={!!parts[p.key] && f.on} busy={busy || !f.on} onChange={(v) => onPart(p.key, v)} label={`${p.label} on or off`} />
          </div>
        ))}
        <div className="flex flex-col gap-1 border-t border-[#EAECF0] pt-3 text-[14px] text-[#344054] sm:flex-row sm:justify-between">
          <span>
            This month: {(m?.asked || 0).toLocaleString("en-NG")} {m?.asked === 1 ? "report or set of picks" : "reports and sets of picks"}, {(m?.fromRules || 0).toLocaleString("en-NG")} from the rules (slow or off)
          </span>
          <span>
            <strong className="text-[#002650]">{usd(m?.cost || 0)}</strong> · about $2 for every 1,000 students
          </span>
        </div>
      </div>
    </section>
  );
}
