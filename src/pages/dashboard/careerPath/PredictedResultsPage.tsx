import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../../contexts/useAuth";
import { SUBJECTS } from "../../../data/generateYears";
import { careerName, getMyReport, getPredicted, savePredicted, waecGrade } from "../../../services/careerReport";
import { errorMessage } from "../../../services/roles";
import { ui } from "../../../components/careerReport/ui";

/*
  Predicted results: for students without WAEC or JAMB results yet (agreed 29 November 2026).

  Five subjects (English and Mathematics fixed, three chosen) with a score out of 100
  for each of the last two school terms. The server works out the real numbers:
    average of the two terms -> predicted WAEC grade
    predicted UTME = English plus three subjects, each average x 0.85, shown as a range
    of plus or minus 15; course matches use the LOW end, so predictions stay cautious.
  This page shows the same sums as a live preview. After saving, the student lands on
  the career's courses (?career=IT), which then checks the subscription.
*/

const UTME_FACTOR = 0.85; // keep in step with PREDICTED_UTME_FACTOR on the server
const UTME_RANGE = 15;
const CLASSES = ["SS1", "SS2", "SS3", "Finished"];
const TERMS: Record<string, string[]> = {
  SS1: ["SS1 first term", "SS1 second term", "SS1 third term"],
  SS2: ["SS1 third term", "SS2 first term", "SS2 second term", "SS2 third term"],
  SS3: ["SS2 second term", "SS2 third term", "SS3 first term", "SS3 second term"],
  Finished: ["SS2 third term", "SS3 first term", "SS3 second term", "SS3 third term"],
};

/** JAMB subjects most courses in a career ask for, used to suggest the three free choices. */
const SUGGESTED: Record<string, string[]> = {
  IT: ["Physics", "Chemistry", "Further Mathematics"],
  Engineering: ["Physics", "Chemistry", "Further Mathematics"],
  "Data Science": ["Physics", "Further Mathematics", "Economics"],
  Research: ["Biology", "Chemistry", "Physics"],
  Medicine: ["Biology", "Chemistry", "Physics"],
  Nursing: ["Biology", "Chemistry", "Physics"],
  Pharmacy: ["Biology", "Chemistry", "Physics"],
  Healthcare: ["Biology", "Chemistry", "Physics"],
  Psychology: ["Biology", "Economics", "Government"],
  Counseling: ["Biology", "Government", "Economics"],
  "Social Work": ["Government", "Economics", "Literature in English"],
  Teaching: ["Literature in English", "Government", "Economics"],
  Law: ["Literature in English", "Government", "Christian Religious Studies"],
  Writing: ["Literature in English", "Government", "Christian Religious Studies"],
  Government: ["Government", "Economics", "Literature in English"],
  "Public Relations": ["Literature in English", "Government", "Economics"],
  Marketing: ["Economics", "Commerce", "Government"],
};
const DEFAULT_SUGGESTED = ["Economics", "Accounting", "Government"];
/** Careers whose courses usually take Mathematics as a JAMB subject. */
const MATHS_CAREERS = new Set([
  "IT", "Engineering", "Data Science", "Research", "Accounting", "Finance", "Banking", "Economics", "Business",
  "Management", "Mid-Level Mgmt", "Entrepreneurship", "Startups", "Consulting", "Sales", "Marketing", "HR", "Support/Admin",
]);

type Row = { name: string; t1: string; t2: string };

const toNumber = (s: string) => (s.trim() === "" ? NaN : Number(s));
const validScore = (s: string) => {
  const n = toNumber(s);
  return Number.isFinite(n) && n >= 0 && n <= 100;
};
const averageOf = (r: Row) => (validScore(r.t1) && validScore(r.t2) ? Math.round(((toNumber(r.t1) + toNumber(r.t2)) / 2) * 10) / 10 : null);
const listNames = (n: string[]) => `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;

/**
 * The preview of the predicted UTME: English plus the three subjects that suit the career
 * best (Mathematics first for maths careers, then the suggested subjects, then the strongest).
 * The server picks the subjects per course, so this is only the general picture.
 */
function previewUtme(rows: Row[], career: string) {
  const averages = rows.map(averageOf);
  if (averages.some((a) => a === null)) return null;
  const suggested = SUGGESTED[career] || DEFAULT_SUGGESTED;
  const preferred = MATHS_CAREERS.has(career) ? ["Mathematics", ...suggested] : suggested;
  const rank = (name: string) => (preferred.includes(name) ? preferred.indexOf(name) : 99);
  const others = rows
    .map((r, i) => ({ name: r.name, avg: averages[i]! }))
    .slice(1) // English is always in
    .sort((a, b) => rank(a.name) - rank(b.name) || b.avg - a.avg)
    .slice(0, 3);
  const used = [{ name: "English", avg: averages[0]! }, ...others];
  const total = used.reduce((sum, s) => sum + Math.round(s.avg * UTME_FACTOR), 0);
  return { low: Math.max(0, total - UTME_RANGE), high: Math.min(400, total + UTME_RANGE), subjects: used.map((s) => s.name) };
}

export default function PredictedResultsPage() {
  const { setPageDesc } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const career = params.get("career") || "";
  const fromSettings = params.get("from") === "settings"; // opened from Settings, Academic records: go back there after saving
  const suggested = SUGGESTED[career] || DEFAULT_SUGGESTED;
  const resultsPath = `/dashboard/career-pathway/results${career ? `?career=${encodeURIComponent(career)}` : ""}`;

  const [careerLabel, setCareerLabel] = useState("your career");
  const [classLevel, setClassLevel] = useState("SS2");
  const [term1, setTerm1] = useState(TERMS.SS2[2]);
  const [term2, setTerm2] = useState(TERMS.SS2[3]);
  const [rows, setRows] = useState<Row[]>([
    { name: "English", t1: "", t2: "" },
    { name: "Mathematics", t1: "", t2: "" },
    ...suggested.map((name) => ({ name, t1: "", t2: "" })),
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPageDesc({ title: "Career path", desc: "Predict your results from your school scores." });
    // The career's name for the "Suggested for ..." hints.
    getMyReport()
      .then((r) => {
        const label = careerName(r.report, career);
        if (label) setCareerLabel(label);
      })
      .catch(() => undefined);
    // Bring back what they entered last time.
    getPredicted()
      .then((p) => {
        if (!p) return;
        if (p.classLevel) setClassLevel(p.classLevel);
        if (p.terms[0]) setTerm1(p.terms[0]);
        if (p.terms[1]) setTerm2(p.terms[1]);
        const english = p.subjects.find((s) => /english/i.test(s.name) && !/literature/i.test(s.name));
        const maths = p.subjects.find((s) => /^math/i.test(s.name));
        const rest = p.subjects.filter((s) => s !== english && s !== maths);
        if (english && maths && rest.length === 3) {
          setRows([english, maths, ...rest].map((s, i) => ({ name: i === 0 ? "English" : i === 1 ? "Mathematics" : s.name, t1: String(s.t1), t2: String(s.t2) })));
        }
      })
      .catch(() => undefined);
  }, [setPageDesc, career]);

  const changeClass = (c: string) => {
    setClassLevel(c);
    const terms = TERMS[c];
    setTerm1(terms[terms.length - 2]);
    setTerm2(terms[terms.length - 1]);
  };
  const setRow = (i: number, patch: Partial<Row>) => setRows((all) => all.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const cleanScore = (raw: string) => raw.replace(/[^0-9.]/g, "").slice(0, 5);

  const preview = previewUtme(rows, career);

  const save = async () => {
    setError("");
    const names = rows.map((r) => r.name.toLowerCase());
    if (rows.some((r) => averageOf(r) === null)) return setError("Enter a score from 0 to 100 for each subject in both terms.");
    if (new Set(names).size !== names.length) return setError("Pick five different subjects.");
    setSaving(true);
    try {
      await savePredicted({ classLevel, terms: [term1, term2], subjects: rows.map((r) => ({ name: r.name, t1: toNumber(r.t1), t2: toNumber(r.t2) })) });
      toast.success("Predicted results saved");
      navigate(fromSettings ? "/dashboard/settings/records" : career ? `/dashboard/career-pathway?career=${encodeURIComponent(career)}` : "/dashboard/career-pathway", { replace: true });
    } catch (e) {
      setError(errorMessage(e, "We could not save your scores. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const scoreInput = "h-10 w-full max-w-[72px] box-border border border-[#DBE4EE] rounded-lg px-2.5 text-[15px] text-[#002650]";

  return (
    <main className={`${ui.page} max-w-[760px] flex flex-col gap-6`}>
      <div className="flex flex-wrap justify-between gap-3">
        <button type="button" onClick={() => navigate(-1)} className={ui.backLink}>
          ← Back
        </button>
        <Link to={resultsPath} className="text-sm font-semibold text-[#0071ED] no-underline hover:underline">
          I have my real results
        </Link>
      </div>
      <header className="flex flex-col gap-2">
        <h1 className={ui.h1}>Predict your results from school scores</h1>
        <p className={`m-0 ${ui.muted}`}>
          Enter your scores from your last two terms. We'll estimate your WAEC grades and UTME score so you can explore courses before your exams.
        </p>
      </header>

      <section className={`${ui.card} p-5 sm:p-7 flex flex-col gap-5`}>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Your class
            <select className={ui.input} value={classLevel} onChange={(e) => changeClass(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c === "Finished" ? "Finished secondary school" : c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            First term used
            <select className={ui.input} value={term1} onChange={(e) => setTerm1(e.target.value)}>
              {TERMS[classLevel].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Second term used
            <select className={ui.input} value={term2} onChange={(e) => setTerm2(e.target.value)}>
              {TERMS[classLevel].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>

        {/* One row per subject. On a phone: subject on top, then term 1, term 2 and the grade. */}
        <div className="border border-[#DBE4EE] rounded-xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-[minmax(0,1.8fr)_repeat(4,minmax(0,1fr))] gap-2 px-4 py-3 bg-[#F2F5F9] text-[13px] font-semibold text-[#33669D]">
            <span>Subject</span>
            <span>Term 1</span>
            <span>Term 2</span>
            <span>Average</span>
            <span>Predicted WAEC</span>
          </div>
          {rows.map((r, i) => {
            const fixed = i < 2; // English and Mathematics
            const avg = averageOf(r);
            return (
              <div
                key={i}
                className="grid grid-cols-[72px_72px_minmax(0,1fr)] sm:grid-cols-[minmax(0,1.8fr)_repeat(4,minmax(0,1fr))] gap-2 px-4 py-2.5 items-center border-t border-[#DBE4EE] first:border-t-0 sm:first:border-t text-[15px]"
              >
                <span className="col-span-3 sm:col-span-1 flex flex-col gap-0.5">
                  {fixed ? (
                    <span className="font-semibold">{r.name}</span>
                  ) : (
                    <select aria-label={`Subject ${i + 1}`} className="h-10 border border-[#DBE4EE] rounded-lg px-2 text-[15px] font-semibold bg-white" value={r.name} onChange={(e) => setRow(i, { name: e.target.value })}>
                      {SUBJECTS.filter((s) => s !== "English" && s !== "Mathematics").map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  )}
                  {!fixed && suggested.includes(r.name) && <span className="text-xs text-[#0071ED]">Suggested for {careerLabel}</span>}
                </span>
                <input
                  inputMode="numeric"
                  aria-label={`${r.name} term 1 score`}
                  placeholder="T1"
                  className={`${scoreInput} ${r.t1 && !validScore(r.t1) ? "!border-[#D92D20]" : ""}`}
                  value={r.t1}
                  onChange={(e) => setRow(i, { t1: cleanScore(e.target.value) })}
                />
                <input
                  inputMode="numeric"
                  aria-label={`${r.name} term 2 score`}
                  placeholder="T2"
                  className={`${scoreInput} ${r.t2 && !validScore(r.t2) ? "!border-[#D92D20]" : ""}`}
                  value={r.t2}
                  onChange={(e) => setRow(i, { t2: cleanScore(e.target.value) })}
                />
                <span className="hidden sm:block">{avg ?? "–"}</span>
                <span className="font-bold text-right sm:text-left">
                  <span className="sm:hidden font-normal text-[13px] text-[#33669D]">{avg !== null ? `Average ${avg}, WAEC ` : ""}</span>
                  {avg !== null ? waecGrade(avg) : ""}
                </span>
              </div>
            );
          })}
        </div>

        {preview && (
          <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-5 items-center px-6 py-5 rounded-[14px] bg-[#FEF9ED] border border-[#FADD91]">
            <div className="flex flex-col gap-1">
              <span className="self-start px-2.5 py-[3px] rounded-full bg-[#F6C648] text-xs font-bold">PREDICTED</span>
              <span className="text-sm text-[#33669D] mt-1.5">Predicted UTME score</span>
              <span className="font-['Fira_Sans',sans-serif] text-[30px] font-bold">
                {preview.low} to {preview.high}
              </span>
            </div>
            <p className="m-0 text-sm leading-relaxed">
              From {listNames(preview.subjects)}. We match courses using <strong>{preview.low}</strong>, the low end, because schools mark differently and real UTME scores
              often come in lower.
            </p>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      <button type="button" onClick={save} disabled={saving} className={`${ui.btnPrimary} w-full h-[52px]`}>
        {saving ? "Saving..." : "See predicted matches"}
      </button>
      <p className="m-0 text-[13px] leading-relaxed text-[#33669D] text-center">Your matches will show "Predicted" until you add your real WAEC and JAMB results.</p>
    </main>
  );
}
