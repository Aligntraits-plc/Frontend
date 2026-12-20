import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../../contexts/useAuth";
import PaywallModal from "../../../../components/Paywall/PaywallModal";
import { hasActiveAccess } from "../../../../services/utils";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { ChevronDown, ChevronLeft, ChevronUp, Clock } from "lucide-react";
import { toast } from "react-toastify";
import { errorMessage } from "../../../../services/roles";
import { getExamOptions, MODE_INFO, startAttempt, subjectLabel, type ExamMode, type ExamOptions } from "../../../../services/growth";
import { ui } from "../../../../components/careerReport/ui";

/* Practice exam, steps 2 and 3 of the approved design (3 December 2026):
     setup  exam (dropdown), subjects (multi-pick dropdown), mode, and the estimated time
   Subjects (changed 4 December 2026): every Nigerian senior secondary subject the exam
   offers, in a list that shows 5 and half of the sixth, so it reads as scrollable (Tosin,
   5 December). Mathematics and Use of English sit at the top, ticked to start (both can be unticked); subjects with questions follow,
   then the ones still waiting for questions, shown as "Coming soon".
     rules  what the practice is for and the rules, then "Start the clock"
   The try itself is PracticeAttempt. ?subject=Biology&mode=practice preselects.
   Quiz (approved 12 December 2026): no exam choice (every question is written to the JAMB
   UTME syllabus, 40 seconds a question), 4 modes with how many questions each, and
   ?subjects=Physics,Chemistry&mode=weak from a result's "Practise these topics". */

const PINNED = ["Mathematics", "English"];
const MODES: ExamMode[] = ["warmup", "practice", "weak", "exam"];
const OLD: Record<string, ExamMode> = { prepared: "practice", often: "practice" };
const exam = "JAMB" as const;
const MAX_WEAK = 5;

/** "About 2 hours 13 minutes" */
const aboutTime = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h ? `${h} ${h === 1 ? "hour" : "hours"}` : "";
  const mins = m || !h ? `${m} ${m === 1 ? "minute" : "minutes"}` : "";
  return `About ${[hours, mins].filter(Boolean).join(" ")}`;
};

export default function PracticeSetup() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [opts, setOpts] = useState<ExamOptions | null>(null);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState<string[]>(
    params.get("subjects") ? params.get("subjects")!.split(",").filter(Boolean).slice(0, 4) : params.get("subject") ? [params.get("subject")!] : PINNED
  );
  const [mode, setMode] = useState<ExamMode>(() => {
    const m = params.get("mode") || "";
    return OLD[m] ?? (MODES.includes(m as ExamMode) ? (m as ExamMode) : "practice");
  });
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"setup" | "rules">("setup");
  const [starting, setStarting] = useState(false);
  // Practice exams are part of every plan (20 Dec 2026): the plan cards open before question 1.
  const [paywall, setPaywall] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const { setPageDesc, user } = useAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Workshop", desc: "" }), []);

  useEffect(() => {
    getExamOptions()
      .then(setOpts)
      .catch((err) => setError(errorMessage(err, "We could not load practice exams. Check your connection and try again.")));
  }, []);

  // Pinned first, then subjects with questions, then the ones coming soon.
  const available = useMemo(() => {
    const all = opts?.subjects ?? [];
    const pinned = PINNED.map((p) => all.find((a) => a.subject === p)).filter(Boolean) as typeof all;
    const rest = all.filter((a) => !PINNED.includes(a.subject));
    return [...pinned, ...rest.filter((a) => a.questions > 0), ...rest.filter((a) => a.questions === 0)];
  }, [opts]);
  // Keep only ticked subjects this exam has questions for.
  useEffect(() => {
    if (!opts) return;
    setSubjects((s) => s.filter((x) => available.some((a) => a.subject === x && a.questions > 0)));
  }, [opts, available]);

  // Close the subjects list on Escape or a tap outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => panel.current && !panel.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const max = opts?.maxSubjects ?? 4;
  const seconds = opts?.secondsPerQuestion ?? 40;
  const examInfo = { label: "JAMB UTME", secondsPerQuestion: seconds };
  // Weak topics: the 5 weakest across the ticked subjects; a subject with none sits this one out.
  const weakPicked = useMemo(
    () =>
      subjects
        .flatMap((s) => (opts?.weak?.[s] ?? []).map((w) => ({ ...w, subject: s })))
        .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
        .slice(0, MAX_WEAK),
    [opts, subjects]
  );
  const counted = mode === "weak" ? subjects.filter((s) => weakPicked.some((w) => w.subject === s)) : subjects;
  const modeInfo = opts?.modes.find((m) => m.value === mode);
  const plan = counted.map((s) => {
    const want = !modeInfo ? 0 : s === "English" ? modeInfo.english : modeInfo.perSubject;
    const have = available.find((a) => a.subject === s);
    return { subject: s, count: Math.min(want, have?.questions ?? 0), short: (have?.questions ?? 0) < want, allNew: (have?.unseen ?? 0) >= want };
  });
  const total = plan.reduce((a, p) => a + p.count, 0);
  const minutes = Math.max(1, Math.round((total * seconds) / 60));
  const shortSubjects = plan.filter((p) => p.short).map((p) => subjectLabel(p.subject, exam));
  const allNew = mode !== "weak" && plan.length > 0 && plan.every((p) => p.allNew);
  const modeCount = (m: ExamMode) => {
    const info = opts?.modes.find((x) => x.value === m);
    if (!info) return "";
    return info.english !== info.perSubject ? `${info.perSubject} questions a subject, ${info.english} for Use of English` : `${info.perSubject} questions a subject`;
  };

  const toggle = (s: string) =>
    setSubjects((cur) => {
      if (cur.includes(s)) return cur.filter((x) => x !== s);
      if (cur.length >= max) {
        toast.info(`${exam === "JAMB" ? "JAMB" : "Practice"} allows up to ${max} subjects. Untick one first.`);
        return cur;
      }
      return [...cur, s];
    });

  const start = async (afterPaying = false) => {
    if (!afterPaying && user && (user as { role?: string }).role === "USER" && !hasActiveAccess(user)) {
      setPaywall(true);
      return;
    }
    setStarting(true);
    try {
      const { id } = await startAttempt({ subjects, mode });
      navigate(`/dashboard/workshop/practice/${id}`, { replace: true });
    } catch (err) {
      setStarting(false);
      if ((err as { response?: { data?: { code?: string } } })?.response?.data?.code === "SUBSCRIBE") setPaywall(true);
      else toast.error(errorMessage(err));
    }
  };

  const header = (
    <header className="flex h-14 items-center gap-2 border-b border-[#DBE4EE] px-3">
      {step === "rules" ? (
        <button type="button" aria-label="Back" onClick={() => setStep("setup")} className="flex h-11 w-11 items-center justify-center bg-transparent">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
      ) : (
        <Link to="/dashboard/workshop" aria-label="Back to Workshops" className="flex h-11 w-11 items-center justify-center text-[#002650]">
          <ChevronLeft size={22} aria-hidden="true" />
        </Link>
      )}
      <span className="text-base font-semibold">{step === "rules" ? `${examInfo.label} · ${MODE_INFO[mode].label}` : "Practice exam"}</span>
    </header>
  );

  if (error)
    return (
      <main className={`${ui.page} max-w-[640px]`}>
        <p className={`m-0 p-6 ${ui.card}`}>{error}</p>
      </main>
    );
  if (!opts)
    return (
      <div className="flex h-[240px] items-center justify-center">
        <ClipLoader color="#004085" />
      </div>
    );

  if (step === "rules")
    return (
      <div className="mx-auto w-full max-w-[640px] bg-white text-[#002650]">
        {header}
        <main className="flex flex-col gap-5 px-4 pb-24 pt-5">
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] font-bold">Before you start</h1>
          <section aria-labelledby="pe-obj" className="flex flex-col gap-2 rounded-[14px] bg-[#FEF6DD] p-4">
            <h2 id="pe-obj" className="m-0 text-[15px] font-bold">
              What this practice is for
            </h2>
            <ul className="m-0 flex flex-col gap-1.5 pl-[18px] text-sm leading-normal">
              <li>{mode === "warmup" ? "Get going with easier questions, at your own pace." : `Get used to the time: ${examInfo.secondsPerQuestion} seconds a question.`}</li>
              <li>Find the topics you keep missing.</li>
              <li>See roughly where your score sits against your course's cut-off.</li>
            </ul>
          </section>
          <section aria-labelledby="pe-rules" className="flex flex-col gap-3">
            <h2 id="pe-rules" className="m-0 text-[15px] font-bold">
              Rules
            </h2>
            {[
              mode === "warmup" ? `${total} questions, no clock. You see the answer after each one.` : `${total} questions, ${minutes} minutes. The clock keeps running if you leave the page.`,
              "Move between subjects and questions freely. Flag any question to come back to it.",
              "No marks are taken off for wrong answers, so answer every question.",
              mode === "warmup" ? "Finish when you're ready to see your score." : "When time runs out, your answers are marked as they are.",
              "Weak network? The paper loads before the clock starts and your answers save on your phone.",
            ].map((r, i) => (
              <div key={r} className="flex items-start gap-3">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-[#004085] text-[13px] font-bold text-white">{i + 1}</span>
                <p className="m-0 pt-[3px] text-sm leading-normal">{r}</p>
              </div>
            ))}
          </section>
          <button type="button" onClick={() => start()} disabled={starting} className={`${ui.btnPrimary} h-[52px] w-full`}>
            {starting ? "Getting your paper ready..." : mode === "warmup" ? "Start" : "Start the clock"}
          </button>
        </main>
        {paywall && (
          <PaywallModal
            title="Your paper is ready. Subscribe to start the clock."
            subtitle="Your subjects and mode stay saved. The paper starts as soon as you subscribe or enter your school code."
            onClose={() => setPaywall(false)}
            onUnlocked={() => {
              setPaywall(false);
              start(true);
            }}
          />
        )}
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-[640px] bg-white text-[#002650]">
      {header}
      <main className="flex flex-col gap-[22px] px-4 pb-24 pt-5">
        <div className="flex flex-col gap-2">
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[28px] font-bold leading-tight">Practise like it's exam day</h1>
          <p className={`m-0 ${ui.muted}`}>
            Questions are drawn from a large bank written to the JAMB UTME syllabus, so each try is different. They are not past questions. Your score is for practice only and does not predict your real result.
          </p>
        </div>

        <div className="relative flex flex-col gap-2" ref={panel}>
          <span id="pe-subjects" className="text-[15px] font-bold">
            1. Subjects
          </span>
          <button
            type="button"
            aria-expanded={open}
            aria-labelledby="pe-subjects pe-subjects-value"
            onClick={() => setOpen((o) => !o)}
            className={`flex h-[52px] items-center justify-between gap-2 rounded-xl bg-white px-3.5 text-left text-[15px] text-[#002650] ${open ? "border-2 border-[#004085]" : "border border-[#99B3CE]"}`}
          >
            <span id="pe-subjects-value" className="truncate">{subjects.length ? subjects.map((s) => subjectLabel(s, exam)).join(", ") : "Pick your subjects"}</span>
            {open ? <ChevronUp size={18} aria-hidden="true" /> : <ChevronDown size={18} aria-hidden="true" />}
          </button>
          <span className="text-[13px] font-normal text-[#33669D]">
            Up to {max} subjects. {available.filter((a) => a.questions > 0).length} subjects to choose from.
          </span>
          {open && (
            <div role="group" aria-label="Pick subjects" className="flex max-h-[254px] flex-col overflow-y-auto overscroll-contain rounded-xl border border-[#DBE4EE] bg-white py-1.5 shadow-[0_10px_24px_rgba(0,38,80,0.10)]">
              {available.length === 0 && <p className="m-0 px-3.5 py-2 text-sm text-[#33669D]">No subjects for this exam yet.</p>}
              {available.map((a) => {
                const soon = a.questions === 0;
                return (
                  <label key={a.subject} className={`flex min-h-[44px] flex-none items-center gap-3 px-3.5 text-[15px] ${soon ? "text-[#7F9AB8]" : ""}`}>
                    <input type="checkbox" checked={subjects.includes(a.subject)} disabled={soon} onChange={() => toggle(a.subject)} className="h-5 w-5 flex-none accent-[#004085]" />
                    <span className="flex-1">{subjectLabel(a.subject, exam)}</span>
                    {soon && <span className="text-xs font-semibold">Coming soon</span>}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2.5 p-0 text-[15px] font-bold">2. Mode</legend>
          {MODES.map((m) => {
            const off = m === "weak" && weakPicked.length === 0;
            const sel = mode === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={sel}
                disabled={off}
                onClick={() => setMode(m)}
                className={`flex flex-col gap-1 rounded-[14px] px-4 py-3.5 text-left text-[#002650] disabled:opacity-60 ${sel ? "border-2 border-[#004085] bg-[#E6ECF3]" : "border border-[#DBE4EE] bg-white"}`}
              >
                <span className="flex w-full items-center justify-between">
                  <span className="text-[15px] font-bold">{MODE_INFO[m].label}</span>
                  {sel && <span className="text-xs font-bold text-[#004085]">SELECTED</span>}
                </span>
                <span className="text-[13px] font-semibold text-[#004085]">{modeCount(m)}</span>
                <span className="text-[13px] leading-snug text-[#33669D]">{MODE_INFO[m].text}</span>
                {m === "weak" && (
                  <span className="mt-1 self-start rounded-full bg-[#FEF6DD] px-2.5 py-1 text-xs font-bold text-[#6B4E00]">
                    {off
                      ? "No topics to work on yet. Finish a Practice or Exam try first."
                      : `${weakPicked.length} ${weakPicked.length === 1 ? "topic" : "topics"} to work on from your last tries`}
                  </span>
                )}
              </button>
            );
          })}
        </fieldset>

        {subjects.length > 0 && (
          <div className="flex items-center gap-3.5 rounded-[14px] bg-[#F2F5F9] p-4">
            <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white">
              <Clock size={22} color="#004085" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="text-base font-bold">{mode === "warmup" ? "No clock" : aboutTime(minutes)}</span>
              <span className="text-[13px] text-[#33669D]">
                {plan.length} {plan.length === 1 ? "subject" : "subjects"} · {total} questions
                {mode !== "warmup" && ` · ${examInfo.secondsPerQuestion} seconds each, like ${exam}`}
              </span>
              {allNew && <span className="text-[13px] text-[#33669D]">All new questions for you this time.</span>}
              {shortSubjects.length > 0 && <span className="text-[13px] text-[#33669D]">We're still adding questions for {shortSubjects.join(", ")}, so this try is shorter than the real paper.</span>}
            </div>
          </div>
        )}

        <button type="button" onClick={() => setStep("rules")} disabled={!subjects.length || total === 0} className={`${ui.btnPrimary} h-[52px] w-full`}>
          Continue
        </button>
      </main>
    </div>
  );
}
