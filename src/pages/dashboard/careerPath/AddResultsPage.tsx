import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { useAuth } from "../../../contexts/useAuth";
import { SUBJECTS } from "../../../data/generateYears";
import { errorMessage } from "../../../services/roles";
import { getMyResults, isJamb, isOlevel, OLEVEL_GRADES, OLEVEL_TYPES, saveMyResults, type Exam } from "../../../services/results";
import { getStudentSettings, saveAcademicDetails } from "../../../services/settings";
import { ui } from "../../../components/careerReport/ui";

/*
  Add results: a full page (not a pop-up) for JAMB and WAEC or NECO results.

  Reached from a career on the report when the student has no results yet, or from
  "Edit results" on the course page. ?career=IT says where to go back to: after saving,
  the student lands on that career's courses, which then checks the subscription.

  Course matching needs both parts: the JAMB subjects and score, and O'level grades
  (most courses ask for five credits). A student without them uses predicted results.

  Settings mode (/dashboard/settings/records/edit, from Settings, Academic records): the same
  editor titled "Edit your results". JAMB or O'level can each be removed or left out, the exam
  years can be set, and Back, Cancel and Save all return to Academic records.
*/

const PREDICTED_PATH = "/dashboard/career-pathway/predicted";
const SETTINGS_PATH = "/dashboard/settings/records";
const THIS_YEAR = new Date().getFullYear();
const EXAM_YEARS = Array.from({ length: 12 }, (_, i) => THIS_YEAR - i);
const DANGER = "bg-transparent p-0 text-sm font-semibold text-[#B42318] hover:underline";
const JAMB_SUBJECT_COUNT = 4; // English plus three
const MIN_OLEVEL_SUBJECTS = 5;
const MAX_OLEVEL_SUBJECTS = 9;
const MAX_SITTINGS = 2;

type Row = { subject: string; grade: string };
type Sitting = { examType: string; rows: Row[] };

const emptyRows = (names: string[], total: number): Row[] =>
  Array.from({ length: total }, (_, i) => ({ subject: names[i] || "", grade: "" }));
const newSitting = (): Sitting => ({ examType: "WAEC", rows: emptyRows(["English", "Mathematics"], MIN_OLEVEL_SUBJECTS) });

/** A score typed by the student, kept to whole numbers from 0 to 100. */
const cleanScore = (raw: string) => raw.replace(/[^0-9]/g, "").slice(0, 3);
const validScore = (s: string) => s !== "" && Number(s) >= 0 && Number(s) <= 100;

export default function AddResultsPage({ mode }: { mode?: "settings" }) {
  const inSettings = mode === "settings";
  const { setPageDesc } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const career = params.get("career");
  const coursesPath = inSettings ? SETTINGS_PATH : career ? `/dashboard/career-pathway?career=${encodeURIComponent(career)}` : "/dashboard/career-pathway";
  const predictedPath = inSettings ? `${PREDICTED_PATH}?from=settings` : career ? `${PREDICTED_PATH}?career=${encodeURIComponent(career)}` : PREDICTED_PATH;

  const [recordId, setRecordId] = useState<string | null>(null);
  const [otherExams, setOtherExams] = useState<Exam[]>([]); // exams this page doesn't edit, kept as they are
  const [jamb, setJamb] = useState<Row[]>(emptyRows(["English"], JAMB_SUBJECT_COUNT));
  const [sittings, setSittings] = useState<Sitting[]>([newSitting()]);
  // Settings mode only: whether JAMB is part of the record, and the exam years.
  const [jambOn, setJambOn] = useState(true);
  const [years, setYears] = useState<{ utme: string; olevel: string }>({ utme: "", olevel: "" });
  const [savedYears, setSavedYears] = useState<{ utme: string; olevel: string }>({ utme: "", olevel: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fill the form with whatever the student saved before.
  useEffect(() => {
    setPageDesc(inSettings ? { title: "Profile and settings", desc: "" } : { title: "Career path", desc: "Add your results to see the courses you can apply for." });
    if (inSettings)
      getStudentSettings()
        .then((st) => {
          const y = { utme: st.academics.utme.year ? String(st.academics.utme.year) : "", olevel: st.academics.olevel.year ? String(st.academics.olevel.year) : "" };
          setYears(y);
          setSavedYears(y);
        })
        .catch(() => undefined);
    getMyResults()
      .then(({ recordId: id, exams }) => {
        setRecordId(id);
        const savedJamb = exams.find(isJamb);
        if (savedJamb) {
          const english = savedJamb.subjects.find((s) => /^english/i.test(s.subject));
          const rest = savedJamb.subjects.filter((s) => s !== english);
          const saved = [{ subject: "English", grade: english?.grade || "" }, ...rest];
          setJamb(emptyRows([], JAMB_SUBJECT_COUNT).map((blank, i) => saved[i] ?? blank));
        }
        const savedOlevel = exams.filter(isOlevel).slice(0, MAX_SITTINGS);
        if (savedOlevel.length) setSittings(savedOlevel.map((e) => ({ examType: e.examType.toUpperCase(), rows: e.subjects.map((s) => ({ ...s })) })));
        setOtherExams(exams.filter((e) => !isJamb(e) && !isOlevel(e)));
        // In settings, a student with O'level but no JAMB starts without the JAMB card.
        if (inSettings && !savedJamb && savedOlevel.length) setJambOn(false);
      })
      .catch(() => undefined) // no record yet: start empty
      .finally(() => setLoading(false));
  }, [setPageDesc, inSettings]);

  const jambTotal = jamb.every((r) => validScore(r.grade)) ? jamb.reduce((a, r) => a + Number(r.grade), 0) : null;

  /** Returns the first problem with the form, or "" when it can be saved. */
  const problem = (): string => {
    const jambNames = jamb.map((r) => r.subject);
    if (inSettings && !jambOn && sittings.length === 0) return "Add your JAMB or O'level results, or go back to remove them.";
    if (jambOn) {
      if (jamb.some((r) => !r.subject)) return "Pick your four JAMB subjects.";
      if (new Set(jambNames).size !== jambNames.length) return "Each JAMB subject can only appear once.";
      if (jamb.some((r) => !validScore(r.grade))) return "Enter a score from 0 to 100 for each JAMB subject.";
    }
    for (const [i, s] of sittings.entries()) {
      const filled = s.rows.filter((r) => r.subject && r.grade);
      const label = sittings.length > 1 ? `sitting ${i + 1}` : "your O'level";
      if (s.rows.some((r) => (r.subject && !r.grade) || (!r.subject && r.grade))) return `Give every subject in ${label} a grade.`;
      if (filled.length < MIN_OLEVEL_SUBJECTS) return `Add at least ${MIN_OLEVEL_SUBJECTS} subjects with grades for ${label}.`;
      const names = filled.map((r) => r.subject);
      if (new Set(names).size !== names.length) return `Each subject can only appear once in ${label}.`;
    }
    return "";
  };

  const save = async () => {
    const issue = problem();
    if (issue) return setError(issue);
    setError("");
    setSaving(true);
    const exams: Exam[] = [
      ...(jambOn ? [{ examType: "JAMB", country: "Nigeria", subjects: jamb.map((r) => ({ subject: r.subject, grade: String(Number(r.grade)) })) }] : []),
      ...sittings.map((s) => ({ examType: s.examType, country: "Nigeria", subjects: s.rows.filter((r) => r.subject && r.grade) })),
      ...otherExams,
    ];
    try {
      await saveMyResults(recordId, exams);
      if (inSettings) {
        // Years go to the student's settings. A removed exam takes its year with it.
        const utme = jambOn ? years.utme : "";
        const olevel = sittings.length ? years.olevel : "";
        if (utme !== savedYears.utme || olevel !== savedYears.olevel) await saveAcademicDetails({ utmeYear: utme ? Number(utme) : null, olevelYear: olevel ? Number(olevel) : null });
      }
      toast.success("Results saved");
      navigate(coursesPath, { replace: true });
    } catch (e) {
      setError(errorMessage(e, "We could not save your results. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  /* Small state helpers, so the markup below stays readable. */
  const setJambRow = (i: number, patch: Partial<Row>) => setJamb((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const setSitting = (i: number, patch: Partial<Sitting>) => setSittings((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const setOlevelRow = (si: number, ri: number, patch: Partial<Row>) =>
    setSittings((all) => all.map((s, j) => (j === si ? { ...s, rows: s.rows.map((r, k) => (k === ri ? { ...r, ...patch } : r)) } : s)));

  if (loading)
    return (
      <div className="flex justify-center items-center h-[300px]">
        <ClipLoader color="#004085" />
      </div>
    );

  return (
    <main className={`${ui.page} max-w-[760px] flex flex-col gap-6`}>
      <button type="button" onClick={() => (inSettings ? navigate(SETTINGS_PATH) : navigate(-1))} className={ui.backLink}>
        ← {inSettings ? "Academic records" : "Back"}
      </button>
      <header className="flex flex-col gap-2">
        <h1 className={ui.h1}>{inSettings ? "Edit your results" : "Add your results"}</h1>
        <p className={`m-0 ${ui.muted}`}>
          {inSettings
            ? "Your course matches update as soon as you save."
            : "We check your JAMB subjects and score, and your O'level grades, against every course's requirements. You only do this once."}
        </p>
      </header>

      {/* No results yet: the predicted route, offered before any typing. */}
      <Link to={predictedPath} className="no-underline flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-5 py-4 rounded-xl bg-[#FEF9ED] border border-[#FADD91] text-[#002650]">
        <span className="flex flex-col gap-0.5">
          <span className="text-[15px] font-bold">I don't have my results yet</span>
          <span className="text-sm text-[#33669D]">Use your last two school terms. We'll mark every match as predicted.</span>
        </span>
        <span className="text-sm font-semibold text-[#0071ED]">Use predicted results →</span>
      </Link>

      {/* JAMB */}
      {!jambOn ? (
        <button type="button" className={`${ui.btnSecondary} self-start`} onClick={() => setJambOn(true)}>
          <Plus size={16} aria-hidden="true" /> Add your JAMB results
        </button>
      ) : (
        <section className={`${ui.card} p-5 sm:p-7 flex flex-col gap-4`} aria-labelledby="jamb-title">
          <div className="flex flex-wrap justify-between items-baseline gap-2">
            <h2 id="jamb-title" className={ui.h2}>
              JAMB (UTME)
            </h2>
            <span className="text-sm text-[#33669D]">
              Total: <strong className="text-[#002650]">{jambTotal ?? "–"}</strong> out of 400
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {jamb.map((r, i) => (
              <div key={i} className="grid grid-cols-[minmax(0,1fr)_96px] gap-2.5 items-center">
                {i === 0 ? (
                  <span className="h-11 flex items-center px-3 rounded-[10px] bg-[#F2F5F9] text-[15px] font-semibold">English</span>
                ) : (
                  <select aria-label={`JAMB subject ${i + 1}`} className={ui.input} value={r.subject} onChange={(e) => setJambRow(i, { subject: e.target.value })}>
                    <option value="">Choose a subject</option>
                    {SUBJECTS.filter((s) => s !== "English").map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                )}
                <input
                  inputMode="numeric"
                  aria-label={`${r.subject || `Subject ${i + 1}`} score`}
                  placeholder="Score"
                  className={`${ui.input} ${r.grade && !validScore(r.grade) ? "!border-[#D92D20]" : ""}`}
                  value={r.grade}
                  onChange={(e) => setJambRow(i, { grade: cleanScore(e.target.value) })}
                />
              </div>
            ))}
          </div>
          {inSettings && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <YearSelect label="JAMB year" value={years.utme} onChange={(v) => setYears((y) => ({ ...y, utme: v }))} />
              <button type="button" className={DANGER} onClick={() => setJambOn(false)}>
                Remove my JAMB results
              </button>
            </div>
          )}
        </section>
      )}

      {/* O'level, one or two sittings */}
      {sittings.map((s, si) => (
        <section key={si} className={`${ui.card} p-5 sm:p-7 flex flex-col gap-4`} aria-label={`O'level sitting ${si + 1}`}>
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className={ui.h2}>{sittings.length > 1 ? `O'level, sitting ${si + 1}` : "O'level"}</h2>
            <div className="flex items-center gap-2">
              <select aria-label="Exam" className={`${ui.input} !w-auto`} value={s.examType} onChange={(e) => setSitting(si, { examType: e.target.value })}>
                {OLEVEL_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
              {si > 0 && !inSettings && (
                <button type="button" aria-label="Remove this sitting" className={ui.btnSecondary} onClick={() => setSittings((all) => all.filter((_, j) => j !== si))}>
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2.5">
            {s.rows.map((r, ri) => (
              <div key={ri} className="grid grid-cols-[minmax(0,1fr)_96px] gap-2.5">
                <select aria-label={`Subject ${ri + 1}`} className={ui.input} value={r.subject} onChange={(e) => setOlevelRow(si, ri, { subject: e.target.value })}>
                  <option value="">Choose a subject</option>
                  {SUBJECTS.map((name) => (
                    <option key={name}>{name}</option>
                  ))}
                </select>
                <select aria-label={`${r.subject || `Subject ${ri + 1}`} grade`} className={ui.input} value={r.grade} onChange={(e) => setOlevelRow(si, ri, { grade: e.target.value })}>
                  <option value="">Grade</option>
                  {OLEVEL_GRADES.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          {s.rows.length < MAX_OLEVEL_SUBJECTS && (
            <button type="button" className={`${ui.link} self-start inline-flex items-center gap-1.5 text-sm`} onClick={() => setSitting(si, { rows: [...s.rows, { subject: "", grade: "" }] })}>
              <Plus size={16} aria-hidden="true" /> Add a subject
            </button>
          )}
          {inSettings && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {si === 0 ? <YearSelect label="O'level year" value={years.olevel} onChange={(v) => setYears((y) => ({ ...y, olevel: v }))} /> : <span />}
              <button type="button" className={DANGER} onClick={() => setSittings((all) => all.filter((_, j) => j !== si))}>
                Remove this sitting
              </button>
            </div>
          )}
        </section>
      ))}
      {sittings.length < MAX_SITTINGS && (
        <button type="button" className={`${ui.btnSecondary} self-start`} onClick={() => setSittings((all) => [...all, newSitting()])}>
          <Plus size={16} aria-hidden="true" /> {sittings.length === 0 ? "Add your O'level results" : "Add a second sitting"}
        </button>
      )}

      {error && (
        <p role="alert" className={ui.error}>
          {error}
        </p>
      )}
      <button type="button" onClick={save} disabled={saving} className={`${ui.btnPrimary} w-full h-[52px]`}>
        {saving ? "Saving..." : inSettings ? "Save" : career ? "Save and see my courses" : "Save my results"}
      </button>
      {inSettings && (
        <button type="button" onClick={() => navigate(SETTINGS_PATH)} className={`${ui.btnSecondary} w-full h-12`}>
          Cancel
        </button>
      )}
    </main>
  );
}

/** The year an exam was taken (settings mode). Optional. */
function YearSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm text-[#33669D]">
      {label}
      <select className={`${ui.input} !w-auto`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Not set</option>
        {EXAM_YEARS.map((y) => (
          <option key={y}>{y}</option>
        ))}
      </select>
    </label>
  );
}
