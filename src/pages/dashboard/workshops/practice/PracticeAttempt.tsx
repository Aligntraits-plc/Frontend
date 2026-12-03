import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../../contexts/useAuth";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { Check, ChevronLeft, Clock, Flag, Share2, X } from "lucide-react";
import { toast } from "react-toastify";
import { errorMessage } from "../../../../services/roles";
import { checkAnswer, finishAttempt, getAttempt, MODE_INFO, saveAttempt, subjectLabel, type Attempt, type AttemptQuestion } from "../../../../services/growth";
import { ui } from "../../../../components/careerReport/ui";
import { PRACTICE_SCORE_KEY } from "./practiceScore";

/* One practice exam try (approved design, 3 December 2026):
     running   timer, subject tabs, question, options, Flag, Previous and Next
     finished  result (score, by subject, topics to work on, course check, share)
     ?view=review   every question with the student's choice and the right answer:
                    the right answer in AlignTraits gold with a tick, a wrong choice in
                    secondary blue with a cross, and words beside both (never colour alone)
   Answers are kept on the phone as they are given and sent to the server a moment later,
   so a weak network loses nothing. The clock is the server's (endsAt). */

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const SAVE_DELAY = 1500;
const localKey = (id: string) => `at_practice_${id}`;

export default function PracticeAttempt() {
  const { id = "" } = useParams();
  const [a, setA] = useState<Attempt | null>(null);
  const [error, setError] = useState("");
  const { setPageDesc } = useAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Workshop", desc: "" }), []);
  const load = useCallback(() => {
    getAttempt(id)
      .then(setA)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);
  useEffect(load, [load]);

  if (error)
    return (
      <main className={`${ui.page} max-w-[640px] flex flex-col gap-3`}>
        <p className={`m-0 p-6 ${ui.card}`}>{error}</p>
        <Link to="/dashboard/workshop/practice" className={ui.link}>
          Start a new practice exam
        </Link>
      </main>
    );
  if (!a)
    return (
      <div className="flex h-[240px] items-center justify-center">
        <ClipLoader color="#004085" />
      </div>
    );
  return a.status === "running" ? <Runner attempt={a} onFinished={setA} /> : <Finished attempt={a} />;
}

/* ----------------------------- Running ----------------------------- */

function Runner({ attempt, onFinished }: { attempt: Attempt; onFinished: (a: Attempt) => void }) {
  const qs = attempt.questions;
  // Answers: the server's, then anything newer kept on this phone.
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    let local: Record<string, number> = {};
    try {
      local = JSON.parse(localStorage.getItem(localKey(attempt.id)) || "{}").answers || {};
    } catch {
      /* ignore */
    }
    return { ...(attempt.answers || {}), ...local };
  });
  const [flags, setFlags] = useState<string[]>(attempt.flags || []);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState<Record<string, { correct: number; explanation: string }>>({});
  const [finishing, setFinishing] = useState(false);
  const warmup = attempt.mode === "warmup";
  const q = qs[index];

  // Server clock: how far this phone's clock is from the server's.
  const offset = useMemo(() => new Date(attempt.serverNow).getTime() - Date.now(), [attempt.serverNow]);
  const endsAt = attempt.endsAt ? new Date(attempt.endsAt).getTime() : null;
  const [now, setNow] = useState(Date.now() + offset);
  useEffect(() => {
    if (!endsAt) return;
    const t = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(t);
  }, [endsAt, offset]);
  const left = endsAt ? Math.max(0, endsAt - now) : null;

  // Keep on the phone straight away; send to the server shortly after.
  const timer = useRef<number | null>(null);
  const pending = useRef<{ answers: Record<string, number>; flags: string[] } | null>(null);
  const flush = useCallback(async () => {
    if (!pending.current) return;
    const body = pending.current;
    pending.current = null;
    try {
      await saveAttempt(attempt.id, body);
    } catch {
      pending.current = pending.current || body; // try again with the next change
    }
  }, [attempt.id]);
  const queueSave = (next: Record<string, number>, nextFlags: string[]) => {
    try {
      localStorage.setItem(localKey(attempt.id), JSON.stringify({ answers: next }));
    } catch {
      /* ignore */
    }
    pending.current = { answers: next, flags: nextFlags };
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY);
  };

  const finish = useCallback(async () => {
    if (finishing) return;
    setFinishing(true);
    if (timer.current) window.clearTimeout(timer.current);
    await flush();
    try {
      const done = await finishAttempt(attempt.id);
      try {
        localStorage.removeItem(localKey(attempt.id));
      } catch {
        /* ignore */
      }
      window.scrollTo({ top: 0 });
      onFinished(done);
    } catch (err) {
      toast.error(errorMessage(err, "We could not mark your answers. Check your connection and try again."));
      setFinishing(false);
    }
  }, [attempt.id, finishing, flush, onFinished]);

  // Time up: mark what there is.
  useEffect(() => {
    if (left === 0) finish();
  }, [left, finish]);

  const choose = async (i: number) => {
    if (warmup && revealed[q.id]) return; // warm up: one go per question
    const next = { ...answers, [q.id]: i };
    setAnswers(next);
    queueSave(next, flags);
    if (warmup) {
      try {
        const r = await checkAnswer(attempt.id, q.id);
        setRevealed((m) => ({ ...m, [q.id]: r }));
      } catch {
        /* the answer still counts; it shows at the end */
      }
    }
  };
  const toggleFlag = () => {
    const next = flags.includes(q.id) ? flags.filter((f) => f !== q.id) : [...flags, q.id];
    setFlags(next);
    queueSave(answers, next);
  };

  const subjects = attempt.subjects;
  const currentSubject = q.subject;
  const inSubject = qs.filter((x) => x.subject === currentSubject);
  const posInSubject = inSubject.findIndex((x) => x.id === q.id) + 1;
  const answeredCount = Object.keys(answers).filter((k) => qs.some((x) => x.id === k)).length;
  const reveal = revealed[q.id];
  const mmss = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
  const spent = endsAt ? 1 - (left ?? 0) / (endsAt - new Date(attempt.startedAt).getTime()) : answeredCount / qs.length;

  return (
    <div className="mx-auto flex min-h-[calc(100vh-60px)] w-full max-w-[640px] flex-col bg-[#F2F5F9] text-[#002650]">
      <header className="flex flex-col gap-3 bg-[#004085] px-4 pb-3.5 pt-3 text-white">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-[#DCE7F3]">
            {attempt.exam === "JAMB" ? "JAMB UTME" : "WAEC"} · {MODE_INFO[attempt.mode].label}
          </span>
          {left !== null ? (
            <span role="timer" aria-label={`${mmss(left)} left`} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-base font-extrabold tabular-nums text-[#002650] ${left < 60000 ? "bg-[#FDA29B]" : "bg-[#F6C648]"}`}>
              <Clock size={16} aria-hidden="true" />
              {mmss(left)} left
            </span>
          ) : (
            <span className="text-sm font-semibold text-[#DCE7F3]">
              {answeredCount} of {qs.length} answered
            </span>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-[#1F5A96]" aria-hidden="true">
          <div className="h-1.5 rounded-full bg-[#F6C648]" style={{ width: `${Math.min(100, Math.max(0, spent * 100))}%` }} />
        </div>
        <nav aria-label="Subjects" className="flex gap-1.5 overflow-x-auto pb-0.5">
          {subjects.map((s) => {
            const list = qs.filter((x) => x.subject === s);
            const done = list.filter((x) => answers[x.id] !== undefined).length;
            const flagged = list.some((x) => flags.includes(x.id));
            const on = s === currentSubject;
            return (
              <button
                key={s}
                type="button"
                aria-current={on ? "true" : undefined}
                onClick={() => setIndex(qs.findIndex((x) => x.subject === s))}
                className={`flex h-[34px] flex-none items-center gap-1 rounded-lg px-3 text-[13px] ${on ? "bg-white font-bold text-[#004085]" : "bg-[#1F5A96] font-semibold text-white"}`}
              >
                {subjectLabel(s, attempt.exam).replace("Use of ", "")} {done}/{list.length}
                {flagged && <Flag size={12} aria-label="has flagged questions" />}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex flex-1 flex-col gap-3.5 px-4 py-[18px]">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-[#33669D]">
            Question {posInSubject} of {inSubject.length}
          </span>
          <button
            type="button"
            aria-pressed={flags.includes(q.id)}
            onClick={toggleFlag}
            className={`inline-flex h-11 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold ${flags.includes(q.id) ? "border-2 border-[#004085] bg-[#E6ECF3] text-[#004085]" : "border border-[#DBE4EE] bg-white text-[#002650]"}`}
          >
            <Flag size={16} aria-hidden="true" />
            {flags.includes(q.id) ? "Flagged" : "Flag"}
          </button>
        </div>
        {index === 0 && <p className="-mt-1.5 m-0 text-[13px] leading-snug text-[#33669D]">Not sure? Tap Flag to mark this question. Flagged questions show a flag on the subject tab, so you can come back before you submit.</p>}
        <p className="m-0 text-lg font-semibold leading-normal">{q.stem}</p>
        <div role="radiogroup" aria-label="Answers" className="flex flex-col gap-2.5">
          {q.options.map((o, i) => {
            const picked = answers[q.id] === i;
            const isRight = reveal && reveal.correct === i;
            const isWrong = reveal && picked && reveal.correct !== i;
            const cls = isRight
              ? "border-2 border-[#C99A0E] bg-[#FDEFC4] font-semibold"
              : isWrong
                ? "border-2 border-[#0071ED] bg-[#E6F1FD]"
                : picked
                  ? "border-2 border-[#004085] bg-[#E6ECF3] font-semibold"
                  : "border border-[#DBE4EE] bg-white";
            return (
              <button key={i} type="button" role="radio" aria-checked={picked} onClick={() => choose(i)} className={`flex min-h-[56px] items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] text-[#002650] ${cls}`}>
                <span
                  className={`flex h-8 w-8 flex-none items-center justify-center rounded-full font-bold ${
                    isRight ? "bg-[#F6C648] text-[#002650]" : isWrong ? "bg-[#0071ED] text-white" : picked ? "bg-[#004085] text-white" : "border-[1.5px] border-[#99B3CE]"
                  }`}
                >
                  {isRight ? <Check size={16} aria-hidden="true" /> : isWrong ? <X size={16} aria-hidden="true" /> : LETTERS[i]}
                </span>
                <span className="flex-1">{o}</span>
                {isRight && <span className="text-xs font-bold text-[#6B4E00]">CORRECT ANSWER</span>}
                {isWrong && <span className="text-xs font-bold text-[#004085]">YOUR ANSWER</span>}
              </button>
            );
          })}
        </div>
        {reveal?.explanation && (
          <p className="m-0 rounded-[10px] bg-white p-3 text-sm leading-normal">
            <strong>Why:</strong> {reveal.explanation}
          </p>
        )}
        <div className="flex-1" />
        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={index === 0} onClick={() => setIndex((i) => i - 1)} className="h-12 rounded-xl border border-[#DBE4EE] bg-white text-sm font-semibold text-[#002650] disabled:opacity-50">
            Previous
          </button>
          {index < qs.length - 1 ? (
            <button type="button" onClick={() => setIndex((i) => i + 1)} className="h-12 rounded-xl bg-[#004085] text-sm font-bold text-white">
              Next
            </button>
          ) : (
            <button type="button" onClick={finish} disabled={finishing} className="h-12 rounded-xl bg-[#004085] text-sm font-bold text-white">
              {finishing ? "Marking..." : "Finish"}
            </button>
          )}
        </div>
        {index < qs.length - 1 && (
          <button type="button" onClick={() => (answeredCount < qs.length && !window.confirm(`You have answered ${answeredCount} of ${qs.length}. Submit now?`) ? undefined : finish())} disabled={finishing} className="self-center bg-transparent p-2.5 text-sm font-semibold text-[#0071ED]">
            {finishing ? "Marking..." : "Submit now"}
          </button>
        )}
      </main>
    </div>
  );
}

/* ----------------------------- Finished ----------------------------- */

function Finished({ attempt }: { attempt: Attempt }) {
  const [params, setParams] = useSearchParams();
  return params.get("view") === "review" ? <Review attempt={attempt} onBack={() => setParams({})} /> : <Result attempt={attempt} onReview={() => setParams({ view: "review" })} />;
}

function Result({ attempt, onReview }: { attempt: Attempt; onReview: () => void }) {
  const navigate = useNavigate();
  const r = attempt.result!;
  const used = `${Math.floor(r.usedSeconds / 60)}:${String(r.usedSeconds % 60).padStart(2, "0")}`;
  const fullJamb = attempt.exam === "JAMB" && attempt.subjects.length === 4;
  const share = async () => {
    const text = `I scored ${r.correct} of ${r.total} in a ${attempt.exam === "JAMB" ? "JAMB UTME" : "WAEC"} practice exam on AlignTraits.`;
    try {
      if (navigator.share) await navigator.share({ text, url: "https://aligntraits.com" });
      else {
        await navigator.clipboard.writeText(`${text} https://aligntraits.com`);
        toast.success("Copied. Paste it anywhere to share.");
      }
    } catch {
      /* closed the share sheet */
    }
  };
  const checkCourses = () => {
    try {
      sessionStorage.setItem(PRACTICE_SCORE_KEY, String(r.practiceScore));
    } catch {
      /* ignore */
    }
    navigate("/dashboard/career-pathway");
  };

  return (
    <div className="mx-auto w-full max-w-[640px] bg-[#F2F5F9] pb-24 text-[#002650]">
      <section className="flex flex-col items-center gap-2.5 bg-[#004085] px-5 pb-7 pt-6 text-center text-white">
        <span className="text-[13px] font-semibold text-[#DCE7F3]">
          {attempt.exam === "JAMB" ? "JAMB UTME" : "WAEC"} · {MODE_INFO[attempt.mode].label} · finished in {used}
        </span>
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Well done</h1>
        <div className="mt-1.5 flex h-[148px] w-[148px] flex-col items-center justify-center rounded-full border-[10px] border-[#F6C648]">
          <span className="font-['Fira_Sans',sans-serif] text-[40px] font-extrabold leading-none">{fullJamb ? r.practiceScore : r.correct}</span>
          <span className="text-[13px] text-[#DCE7F3]">{fullJamb ? "out of 400" : `out of ${r.total}`}</span>
        </div>
        <p className="m-0 text-sm text-[#DCE7F3]">
          {r.correct} of {r.total} correct.{fullJamb ? " Practice score in JAMB's 400 scale, not a prediction of your real score." : " Practice only, not a prediction of your real result."}
        </p>
      </section>

      <main className="flex flex-col gap-4 px-4 pt-[18px]">
        <section aria-labelledby="pe-subj" className={`${ui.card} flex flex-col gap-3 p-4`}>
          <h2 id="pe-subj" className="m-0 text-base font-bold">
            By subject
          </h2>
          {r.perSubject.map((s) => (
            <div key={s.subject} className="flex flex-col gap-1">
              <div className="flex justify-between text-sm">
                <span>{subjectLabel(s.subject, attempt.exam)}</span>
                <span className="font-bold">
                  {s.correct} of {s.total}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#E6ECF3]" aria-hidden="true">
                <div className="h-2 rounded-full bg-[#004085]" style={{ width: `${s.score100}%` }} />
              </div>
            </div>
          ))}
        </section>

        {r.weakTopics.length > 0 && (
          <section aria-labelledby="pe-topics" className={`${ui.card} flex flex-col p-4`}>
            <h2 id="pe-topics" className="m-0 mb-1 text-base font-bold">
              Topics to work on
            </h2>
            {r.weakTopics.map((t) => (
              <div key={`${t.subject}-${t.topic}`} className="flex items-center justify-between gap-2.5 border-t border-[#EEF2F7] py-2.5 first:border-t-0">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold">{t.topic}</span>
                  <span className="text-[13px] text-[#33669D]">
                    {subjectLabel(t.subject, attempt.exam)} · {t.correct} of {t.total} right
                  </span>
                </div>
                <Link to={`/dashboard/workshop/practice?subject=${encodeURIComponent(t.subject)}&mode=prepared`} className="flex-none py-2.5 text-sm font-semibold text-[#0071ED] no-underline">
                  Practise
                </Link>
              </div>
            ))}
          </section>
        )}

        {fullJamb && (
          <section aria-labelledby="pe-courses" className="flex flex-col gap-2 rounded-2xl bg-[#FEF6DD] p-4">
            <h2 id="pe-courses" className="m-0 text-base font-bold">
              What {r.practiceScore} could mean for your courses
            </h2>
            <p className="m-0 text-sm leading-normal">See your Reach, Realistic and Safety courses worked out with this practice score instead of your saved one.</p>
            <button type="button" onClick={checkCourses} className="self-start bg-transparent py-1.5 text-sm font-bold text-[#0071ED]">
              Check my courses with {r.practiceScore}
            </button>
          </section>
        )}

        <button type="button" onClick={onReview} className={`${ui.btnPrimary} h-[52px] w-full`}>
          Review my answers
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <Link to={`/dashboard/workshop/practice?mode=${attempt.mode}`} className="flex h-12 items-center justify-center rounded-xl border border-[#DBE4EE] bg-white text-center text-[15px] font-semibold text-[#002650] no-underline">
            Retake with new questions
          </Link>
          <button type="button" onClick={share} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#F6C648] text-[15px] font-bold text-[#002650]">
            <Share2 size={16} aria-hidden="true" /> Share result
          </button>
        </div>
        <p className="m-0 text-center text-[13px] text-[#33669D]">Sharing shows your score and the exam, never your answers.</p>
      </main>
    </div>
  );
}

function Review({ attempt, onBack }: { attempt: Attempt; onBack: () => void }) {
  const [filter, setFilter] = useState<"all" | "wrong" | "flagged">("all");
  const qs = attempt.questions;
  const wrong = qs.filter((q) => q.chosen !== q.correct);
  const flagged = qs.filter((q) => q.flagged);
  const shown = filter === "wrong" ? wrong : filter === "flagged" ? flagged : qs;
  const chips: { key: typeof filter; label: string }[] = [
    { key: "all", label: `All ${qs.length}` },
    { key: "wrong", label: `Wrong ${wrong.length}` },
    { key: "flagged", label: `Flagged ${flagged.length}` },
  ];

  return (
    <div className="mx-auto w-full max-w-[640px] bg-[#F2F5F9] pb-24 text-[#002650]">
      <header className="flex h-14 items-center gap-2 border-b border-[#DBE4EE] bg-white px-3">
        <button type="button" aria-label="Back to result" onClick={onBack} className="flex h-11 w-11 items-center justify-center bg-transparent">
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
        <span className="text-base font-semibold">Review your answers</span>
      </header>
      <main className="flex flex-col gap-3.5 p-4">
        <div className="flex gap-2">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={filter === c.key}
              onClick={() => setFilter(c.key)}
              className={`h-10 rounded-full px-3.5 text-sm font-semibold ${filter === c.key ? "bg-[#004085] text-white" : "border border-[#DBE4EE] bg-white text-[#002650]"}`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 text-[13px] text-[#33669D]" aria-label="Key">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border-2 border-[#C99A0E] bg-[#FDEFC4]" aria-hidden="true" />
            Correct answer
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border-2 border-[#0071ED] bg-[#E6F1FD]" aria-hidden="true" />
            Your wrong answer
          </span>
        </div>
        {shown.length === 0 && <p className={`m-0 p-4 text-sm ${ui.card}`}>Nothing here.</p>}
        {shown.map((q) => (
          <ReviewCard key={q.id} q={q} n={qs.indexOf(q) + 1} exam={attempt.exam} />
        ))}
      </main>
    </div>
  );
}

function ReviewCard({ q, n, exam }: { q: AttemptQuestion; n: number; exam: "JAMB" | "WAEC" }) {
  const gotIt = q.chosen === q.correct;
  const [showAll, setShowAll] = useState(!gotIt);
  return (
    <article className={`${ui.card} flex flex-col gap-2.5 p-4`}>
      <span className="text-[13px] font-bold uppercase text-[#33669D]">
        Question {n} · {subjectLabel(q.subject, exam)} · {q.topic}
      </span>
      <p className="m-0 text-base font-semibold leading-normal">{q.stem}</p>
      {q.chosen == null && <p className="m-0 text-[13px] font-semibold text-[#33669D]">Not answered</p>}
      {q.options.map((o, i) => {
        const right = i === q.correct;
        const mineWrong = i === q.chosen && !right;
        if (!showAll && !right) return null;
        return (
          <div
            key={i}
            className={`flex min-h-[52px] items-center gap-3 rounded-xl px-3 py-2 text-[15px] ${right ? "border-2 border-[#C99A0E] bg-[#FDEFC4]" : mineWrong ? "border-2 border-[#0071ED] bg-[#E6F1FD]" : "border border-[#DBE4EE]"}`}
          >
            <span
              className={`flex h-[30px] w-[30px] flex-none items-center justify-center rounded-full font-bold ${right ? "bg-[#F6C648] text-[#002650]" : mineWrong ? "bg-[#0071ED] text-white" : "border-[1.5px] border-[#99B3CE]"}`}
            >
              {right ? <Check size={16} aria-hidden="true" /> : mineWrong ? <X size={16} aria-hidden="true" /> : LETTERS[i]}
            </span>
            <span className={`flex-1 ${right ? "font-semibold" : ""}`}>{o}</span>
            {right && <span className="text-xs font-bold text-[#6B4E00]">{q.chosen === i ? "YOUR ANSWER, CORRECT" : "CORRECT ANSWER"}</span>}
            {mineWrong && <span className="text-xs font-bold text-[#004085]">YOUR ANSWER</span>}
          </div>
        );
      })}
      {!showAll && (
        <button type="button" onClick={() => setShowAll(true)} className="self-start bg-transparent p-0 text-[13px] font-semibold text-[#0071ED]">
          Show the other options
        </button>
      )}
      {q.explanation && (gotIt ? showAll : true) && (
        <p className="m-0 rounded-[10px] bg-[#F2F5F9] p-3 text-sm leading-normal">
          <strong>Why:</strong> {q.explanation}
        </p>
      )}
    </article>
  );
}
