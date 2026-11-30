import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "react-toastify";
import { SUBJECTS } from "../../data/generateYears";
import { getPredicted, savePredicted, waecGrade } from "../../services/careerReport";
import { errorMessage } from "../../services/roles";

/* "Don't have WAEC or JAMB results yet?": five subjects (English and Mathematics fixed),
   a score out of 100 for each of the last two terms. The server works out the predicted
   WAEC grades and UTME range; this form shows the same sums as a preview. */

const FACTOR = 0.85; // keep in step with PREDICTED_UTME_FACTOR on the server
const RANGE = 15;
const CLASSES = ["SS1", "SS2", "SS3", "Finished"];
const TERMS: Record<string, string[]> = {
  SS1: ["SS1 first term", "SS1 second term", "SS1 third term"],
  SS2: ["SS1 third term", "SS2 first term", "SS2 second term", "SS2 third term"],
  SS3: ["SS2 second term", "SS2 third term", "SS3 first term", "SS3 second term"],
  Finished: ["SS2 third term", "SS3 first term", "SS3 second term", "SS3 third term"],
};

/** JAMB subjects most courses in a career ask for, to suggest the three free choices. */
const SUGGESTED: Record<string, string[]> = {
  IT: ["Physics", "Chemistry", "Further Mathematics"],
  Engineering: ["Physics", "Chemistry", "Further Mathematics"],
  "Data Science": ["Physics", "Further Mathematics", "Economics"],
  Research: ["Biology", "Chemistry", "Physics"],
  Medicine: ["Biology", "Chemistry", "Physics"],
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
const MATHS_CAREERS = new Set(["IT", "Engineering", "Data Science", "Research", "Accounting", "Finance", "Banking", "Economics", "Business", "Management", "Mid-Level Mgmt", "Entrepreneurship", "Startups", "Consulting", "Sales", "Marketing", "HR", "Support/Admin"]);

type Row = { name: string; t1: string; t2: string };
const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
const valid = (s: string) => {
  const n = num(s);
  return Number.isFinite(n) && n >= 0 && n <= 100;
};

export default function PredictedResultsForm({
  career,
  careerLabel,
  onBack,
  onClose,
  onSaved,
}: {
  career: string;
  careerLabel: string;
  onBack: () => void;
  onClose: () => void;
  onSaved: () => void;
}) {
  const suggested = SUGGESTED[career] || DEFAULT_SUGGESTED;
  // Subjects the preview prefers for the UTME, in order.
  const preferred = MATHS_CAREERS.has(career) ? ["Mathematics", ...suggested] : suggested;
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

  // Bring back what they entered last time.
  useEffect(() => {
    getPredicted()
      .then((p) => {
        if (!p) return;
        if (p.classLevel) setClassLevel(p.classLevel);
        if (p.terms[0]) setTerm1(p.terms[0]);
        if (p.terms[1]) setTerm2(p.terms[1]);
        const eng = p.subjects.find((s) => /english/i.test(s.name) && !/literature/i.test(s.name));
        const maths = p.subjects.find((s) => /^math/i.test(s.name));
        const rest = p.subjects.filter((s) => s !== eng && s !== maths);
        if (eng && maths && rest.length === 3)
          setRows([eng, maths, ...rest].map((s, i) => ({ name: i === 0 ? "English" : i === 1 ? "Mathematics" : s.name, t1: String(s.t1), t2: String(s.t2) })));
      })
      .catch(() => undefined);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const changeClass = (c: string) => {
    setClassLevel(c);
    const t = TERMS[c];
    setTerm1(t[t.length - 2]);
    setTerm2(t[t.length - 1]);
  };

  const setRow = (i: number, patch: Partial<Row>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const averages = rows.map((r) => (valid(r.t1) && valid(r.t2) ? Math.round(((num(r.t1) + num(r.t2)) / 2) * 10) / 10 : null));
  const complete = averages.every((a) => a !== null);
  const names = rows.map((r) => r.name.toLowerCase());
  const duplicate = names.some((n, i) => names.indexOf(n) !== i);

  // Preview: English plus the three subjects that suit the career best (the server picks per course).
  const preview = (() => {
    if (!complete) return null;
    const others = rows
      .map((r, i) => ({ name: r.name, avg: averages[i]! }))
      .slice(1)
      .sort((a, b) => {
        const rank = (n: string) => (preferred.includes(n) ? preferred.indexOf(n) : 99);
        return rank(a.name) - rank(b.name) || b.avg - a.avg;
      })
      .slice(0, 3);
    const used = [{ name: "English", avg: averages[0]! }, ...others];
    const total = used.reduce((a, s) => a + Math.round(s.avg * FACTOR), 0);
    return { total, low: Math.max(0, total - RANGE), high: Math.min(400, total + RANGE), subjects: used.map((s) => s.name) };
  })();

  const save = async () => {
    setError("");
    if (!complete) return setError("Enter a score from 0 to 100 for each subject in both terms.");
    if (duplicate) return setError("Pick five different subjects.");
    setSaving(true);
    try {
      await savePredicted({
        classLevel,
        terms: [term1, term2],
        subjects: rows.map((r) => ({ name: r.name, t1: num(r.t1), t2: num(r.t2) })),
      });
      toast.success("Predicted results saved");
      onSaved();
    } catch (e) {
      setError(errorMessage(e, "We could not save your scores. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  const select = "h-12 border border-[#DBE4EE] rounded-[10px] px-2.5 text-[15px] text-[#002650] bg-white";
  const input = "h-10 w-full max-w-[72px] border border-[#DBE4EE] rounded-lg px-2.5 text-[15px] text-[#002650]";
  const listNames = (n: string[]) => `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(0,38,80,0.55)] flex justify-center items-start overflow-y-auto px-4 py-6 sm:py-12" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="pred-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[720px] bg-white rounded-[18px] p-5 sm:p-9 box-border flex flex-col gap-6 text-[#002650]"
      >
        <div className="flex justify-between items-start gap-4">
          <div className="flex flex-col gap-2">
            <button type="button" onClick={onBack} className="self-start p-0 bg-transparent text-sm font-semibold text-[#0071ED]">
              ← I have my real results
            </button>
            <h2 id="pred-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold">
              Predict your results from school scores
            </h2>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">
              Enter your scores from your last two terms. We'll estimate your WAEC grades and UTME score so you can explore courses before your exams.
            </p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="flex-none w-11 h-11 rounded-full bg-[#F2F5F9] flex items-center justify-center">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Your class
            <select className={select} value={classLevel} onChange={(e) => changeClass(e.target.value)}>
              {CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c === "Finished" ? "Finished secondary school" : c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            First term used
            <select className={select} value={term1} onChange={(e) => setTerm1(e.target.value)}>
              {TERMS[classLevel].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
            Second term used
            <select className={select} value={term2} onChange={(e) => setTerm2(e.target.value)}>
              {TERMS[classLevel].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="border border-[#DBE4EE] rounded-xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-[minmax(0,1.8fr)_repeat(4,minmax(0,1fr))] gap-2 px-4 py-3 bg-[#F2F5F9] text-[13px] font-semibold text-[#33669D]">
            <span>Subject</span>
            <span>Term 1</span>
            <span>Term 2</span>
            <span>Average</span>
            <span>Predicted WAEC</span>
          </div>
          {rows.map((r, i) => {
            const fixed = i < 2;
            const avg = averages[i];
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
                  className={`${input} ${r.t1 && !valid(r.t1) ? "border-[#D92D20]" : ""}`}
                  value={r.t1}
                  onChange={(e) => setRow(i, { t1: e.target.value.replace(/[^0-9.]/g, "").slice(0, 5) })}
                />
                <input
                  inputMode="numeric"
                  aria-label={`${r.name} term 2 score`}
                  placeholder="T2"
                  className={`${input} ${r.t2 && !valid(r.t2) ? "border-[#D92D20]" : ""}`}
                  value={r.t2}
                  onChange={(e) => setRow(i, { t2: e.target.value.replace(/[^0-9.]/g, "").slice(0, 5) })}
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
              From {listNames(preview.subjects)}. We match courses using <strong>{preview.low}</strong>, the low end, because schools mark differently and real UTME
              scores often come in lower.
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="m-0 text-sm text-[#B42318]">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="h-[52px] rounded-xl bg-[#004085] text-white text-base font-bold disabled:opacity-60"
        >
          {saving ? "Saving..." : "See predicted matches"}
        </button>
        <p className="m-0 text-[13px] leading-relaxed text-[#33669D] text-center">Your matches will show "Predicted" until you add your real WAEC and JAMB results.</p>
      </section>
    </div>
  );
}
