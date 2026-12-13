import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../../../contexts/useAuth";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { Check, ChevronLeft, Clock, Flag, Share2, X } from "lucide-react";
import { toast } from "react-toastify";
import { errorMessage } from "../../../../services/roles";
import {
  checkAnswer,
  finishAttempt,
  getAttempt,
  MODE_INFO,
  REPORT_REASONS,
  reportQuestion,
  saveAttempt,
  subjectLabel,
  type Attempt,
  type AttemptQuestion,
  type ReportReason,
} from "../../../../services/growth";
import { ui } from "../../../../components/careerReport/ui";
import { PRACTICE_SCORE_KEY } from "./practiceScore";

/* One practice exam try (approved design, 3 December 2026):
     running   timer, subject tabs, question, options, Flag, Previous and Next
     finished  result (score, by subject, topics to work on, course check, share)
     ?view=review   every question with the student's choice and the right answer:
                    the right answer in AlignTraits gold with a tick, a wrong choice in
                    secondary blue with a cross, and words beside both (never colour alone)
   Answers are kept on the phone as they are given and sent to the server a moment later,
   so a weak network loses nothing. The clock is the server's (endsAt).
   Quiz (approved 12 December 2026): "You missed this before" on a question coming back,
   reading passages, results by section, topics to work on with what to study, the weak
   topics result (last time and now per topic), and in review the common trap, the topic to
   study and "Report a problem with this question". */

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const SAVE_DELAY = 1500;
const localKey = (id: string) => `at_practice_${id}`;
/** 1:52:40, or 16:20 under an hour */
const clockTime = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s2 = String(sec % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s2}` : `${m}:${s2}`;
};

function Passage({ text }: { text: string }) {
  return (
    <div className="max-h-[260px] overflow-y-auto whitespace-pre-line rounded-xl border border-[#DBE4EE] bg-white p-3.5 text-[15px] leading-relaxed text-[#002650]" tabIndex={0} aria-label="Passage">
      {text}
    </div>
  );
}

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
        {q.passage && <Passage text={q.passage} />}
        {q.missedBefore && <span className="self-start rounded-full bg-[#FEF6DD] px-2.5 py-1 text-xs font-bold text-[#6B4E00]">YOU MISSED THIS BEFORE</span>}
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
        {q.missedBefore && inSubject.find((x) => x.missedBefore)?.id === q.id && (
          <p className="m-0 text-[13px] leading-snug text-[#33669D]">
            You've seen every {subjectLabel(q.subject, attempt.exam)} question once, so questions you got wrong come back first. The options are in a new order.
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
  if (params.get("view") === "review") return <Review attempt={attempt} onBack={() => setParams({})} />;
  if (attempt.result?.drill?.length) return <DrillResult attempt={attempt} onReview={() => setParams({ view: "review" })} />;
  return <Result attempt={attempt} onReview={() => setParams({ view: "review" })} />;
}

function Result({ attempt, onReview }: { attempt: Attempt; onReview: () => void }) {
  const navigate = useNavigate();
  const r = attempt.result!;
  const used = clockTime(r.usedSeconds);
  // The 400 scale only for a full Exam try (4 subjects); other modes show right answers out of the total.
  const isOld = attempt.mode === "prepared" || attempt.mode === "often";
  const fullJamb = attempt.exam === "JAMB" && attempt.subjects.length === 4 && (attempt.mode === "exam" || isOld);
  const topics = r.topicsToWork ?? r.weakTopics.map((t) => ({ ...t, section: "", level: "topic" as const, study: "" }));
  const weakest = [...r.perSubject].sort((a, b) => a.score100 - b.score100)[0]?.subject;
  const drillLink = `/dashboard/workshop/practice?mode=weak&subjects=${encodeURIComponent([...new Set(topics.map((t) => t.subject))].join(","))}`;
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
          {MODE_INFO[attempt.mode].label} · finished in {used}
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
          {r.perSubject.map((s) => {
            const secs = (r.perSection ?? []).filter((x) => x.subject === s.subject);
            if (secs.length < 2) return null;
            return (
              <details key={s.subject} open={s.subject === weakest} className="border-t border-[#EEF2F7] pt-2.5">
                <summary className="cursor-pointer text-[15px] font-bold text-[#004085]">{subjectLabel(s.subject, attempt.exam)} by section</summary>
                {secs.map((x) => (
                  <div key={x.section} className="flex flex-col gap-1.5 py-2">
                    <div className="flex justify-between text-[15px]">
                      <span>{x.section}</span>
                      <span className="font-semibold">
                        {x.correct} of {x.total}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E6ECF3]" aria-hidden="true">
                      <div className="h-2 rounded-full bg-[#004085]" style={{ width: `${x.total ? Math.round((100 * x.correct) / x.total) : 0}%` }} />
                    </div>
                  </div>
                ))}
              </details>
            );
          })}
        </section>

        {topics.length > 0 && (
          <section aria-labelledby="pe-topics" className={`${ui.card} flex flex-col p-4`}>
            <h2 id="pe-topics" className="m-0 mb-1 text-base font-bold">
              Topics to work on
            </h2>
            {r.topicsToWork && <p className="m-0 mb-1 text-[13px] leading-snug text-[#33669D]">Weakest first, from your last 3 tries. A topic shows here once you've answered at least 3 questions on it.</p>}
            {topics.map((t) => (
              <div key={`${t.subject}-${t.section}-${t.topic}`} className="flex flex-col gap-1 border-t border-[#EEF2F7] py-3">
                <div className="flex justify-between gap-2.5">
                  <span className="text-[15px] font-bold">{t.topic}</span>
                  <span className="whitespace-nowrap text-sm font-semibold text-[#B42318]">
                    {t.correct} of {t.total}
                  </span>
                </div>
                <span className="text-[13px] text-[#33669D]">{subjectLabel(t.subject, attempt.exam)}</span>
                {t.study && (
                  <span className="text-[13px] leading-snug">
                    <strong>Study:</strong> {t.study}
                  </span>
                )}
              </div>
            ))}
            {r.topicsToWork && (
              <>
                <Link to={drillLink} className={`${ui.btnPrimary} mt-2 flex h-[52px] w-full items-center justify-center no-underline`}>
                  Practise these topics
                </Link>
                <span className="mt-1.5 text-center text-[13px] text-[#33669D]">15 questions a subject, only from these topics</span>
              </>
            )}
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

        <button
          type="button"
          onClick={onReview}
          className={r.topicsToWork?.length ? "h-[52px] w-full rounded-xl border border-[#004085] bg-white text-base font-bold text-[#004085]" : `${ui.btnPrimary} h-[52px] w-full`}
        >
          Review my answers
        </button>
        <div className="grid grid-cols-2 gap-2.5">
          <Link to={`/dashboard/workshop/practice?mode=${attempt.mode}&subjects=${encodeURIComponent(attempt.subjects.join(","))}`} className="flex h-12 items-center justify-center rounded-xl border border-[#DBE4EE] bg-white text-center text-[15px] font-semibold text-[#002650] no-underline">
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

/** Weak topics try: how each topic moved since the tries it was picked from. */
function DrillResult({ attempt, onReview }: { attempt: Attempt; onReview: () => void }) {
  const r = attempt.result!;
  const drill = r.drill ?? [];
  const better = drill.filter((d) => d.better).length;
  const again = drill.filter((d) => !d.better);
  const againLink = `/dashboard/workshop/practice?mode=weak&subjects=${encodeURIComponent([...new Set(again.map((d) => d.subject))].join(","))}`;
  return (
    <div className="mx-auto w-full max-w-[640px] bg-[#F2F5F9] pb-24 text-[#002650]">
      <section className="flex flex-col items-center gap-2.5 bg-[#004085] px-4 py-6 text-center text-white">
        <span className="text-sm text-[#CCE0F5]">
          {MODE_INFO.weak.label} · {attempt.subjects.map((s) => subjectLabel(s, attempt.exam)).join(", ")} · finished in {clockTime(r.usedSeconds)}
        </span>
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-2xl font-extrabold">
          {r.correct} out of {r.total}
        </h1>
        <p className="m-0 text-sm text-[#E6ECF3]">
          {better} of your {drill.length} {drill.length === 1 ? "topic is" : "topics are"} better than last time.
        </p>
      </section>
      <main className="flex flex-col gap-4 px-4 pt-[18px]">
        <section aria-labelledby="pe-moved" className={`${ui.card} p-4`}>
          <h2 id="pe-moved" className="m-0 mb-1 text-[17px] font-bold">
            How your topics moved
          </h2>
          {drill.map((d) => (
            <div key={`${d.subject}-${d.section}-${d.topic}`} className="flex items-center justify-between gap-2.5 border-t border-[#EEF2F7] py-3">
              <span className="flex flex-col gap-[3px]">
                <span className="text-[15px] font-bold">{d.topic}</span>
                <span className="text-[13px] text-[#33669D]">
                  Last time {d.before.correct} of {d.before.total} · Now {d.now.correct} of {d.now.total}
                </span>
              </span>
              {d.better ? (
                <span className="flex-none rounded-full bg-[#D1FADF] px-[9px] py-[3px] text-xs font-bold text-[#027A48]">BETTER</span>
              ) : (
                <span className="flex-none rounded-full bg-[#FEE4E2] px-[9px] py-[3px] text-xs font-bold text-[#B42318]">KEEP GOING</span>
              )}
            </div>
          ))}
        </section>
        {again.length > 0 && (
          <Link to={againLink} className={`${ui.btnPrimary} flex h-[52px] w-full items-center justify-center no-underline`}>
            Practise the {again.length} {again.length === 1 ? "topic" : "topics"} again
          </Link>
        )}
        <button type="button" onClick={onReview} className="h-[52px] w-full rounded-xl border border-[#004085] bg-white text-base font-bold text-[#004085]">
          Review my answers
        </button>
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
          <ReviewCard key={q.id} q={q} n={qs.indexOf(q) + 1} exam={attempt.exam} attemptId={attempt.id} />
        ))}
      </main>
    </div>
  );
}

function ReviewCard({ q, n, exam, attemptId }: { q: AttemptQuestion; n: number; exam: "JAMB" | "WAEC"; attemptId: string }) {
  const gotIt = q.chosen === q.correct;
  const [showAll, setShowAll] = useState(!gotIt);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(!!q.reported);
  return (
    <article className={`${ui.card} flex flex-col gap-2.5 p-4`}>
      <span className="text-[13px] font-bold uppercase text-[#33669D]">
        Question {n} · {subjectLabel(q.subject, exam)} · {q.topic}
      </span>
      {q.missedBefore && <span className="self-start rounded-full bg-[#FEF6DD] px-2.5 py-1 text-xs font-bold text-[#6B4E00]">YOU MISSED THIS BEFORE</span>}
      {q.passage && <Passage text={q.passage} />}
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
      {q.trap && (gotIt ? showAll : true) && (
        <p className="m-0 rounded-[10px] border border-[#FADD91] bg-[#FFF8E6] p-3 text-sm leading-normal">
          <strong>Common trap:</strong> {q.trap}
        </p>
      )}
      {q.objective && (gotIt ? showAll : true) && (
        <span className="text-[13px] leading-snug text-[#33669D]">
          <strong className="text-[#002650]">Topic to study:</strong> {q.objective}
        </span>
      )}
      {q.objective !== undefined && (
        <button
          type="button"
          disabled={reported}
          onClick={() => setReporting(true)}
          className="flex items-center gap-1.5 self-start bg-transparent py-2.5 text-sm font-semibold text-[#0071ED] disabled:text-[#33669D]"
        >
          <Flag size={16} aria-hidden="true" />
          {reported ? "Reported. Our team checks every report." : "Report a problem with this question"}
        </button>
      )}
      {reporting && (
        <ReportSheet
          questionId={q.id}
          attemptId={attemptId}
          onClose={() => setReporting(false)}
          onSent={() => {
            setReported(true);
            setReporting(false);
          }}
        />
      )}
    </article>
  );
}

/** "What's wrong with this question?" sheet. The student's score does not change. */
function ReportSheet({ questionId, attemptId, onClose, onSent }: { questionId: string; attemptId: string; onClose: () => void; onSent: () => void }) {
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const send = async () => {
    setSending(true);
    try {
      await reportQuestion(questionId, { reason, note, attemptId });
      onSent();
    } catch (err) {
      toast.error(errorMessage(err));
      setSending(false);
    }
  };
  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[rgba(0,38,80,0.45)]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pe-report-title" className="mx-auto flex w-full max-w-[640px] flex-col gap-3.5 rounded-t-[20px] bg-white px-4 pb-7 pt-[22px] text-[#002650]">
        <span aria-hidden="true" className="h-1 w-10 self-center rounded-full bg-[#DBE4EE]" />
        <h2 id="pe-report-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-extrabold">
          What's wrong with this question?
        </h2>
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">Problem</legend>
          {REPORT_REASONS.map((r, i) => (
            <label
              key={r.value}
              className={`flex min-h-[48px] items-center gap-3 rounded-xl px-3.5 text-[15px] ${reason === r.value ? "border-2 border-[#004085] bg-[#EAF0F7]" : "border border-[#DBE4EE] bg-white"}`}
            >
              <input ref={i === 0 ? first : undefined} type="radio" name={`why-${questionId}`} checked={reason === r.value} onChange={() => setReason(r.value)} className="h-[18px] w-[18px] accent-[#004085]" />
              {r.label}
            </label>
          ))}
        </fieldset>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>
            Tell us more <span className="font-normal text-[#33669D]">(optional)</span>
          </span>
          <textarea
            rows={3}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="For example, I think the answer is B because..."
            className="resize-none rounded-xl border border-[#DBE4EE] p-3 text-[15px] font-normal"
          />
        </label>
        <button type="button" onClick={send} disabled={sending} className={`${ui.btnPrimary} h-[52px] w-full`}>
          {sending ? "Sending..." : "Send report"}
        </button>
        <span className="text-center text-[13px] text-[#33669D]">Our team checks every report. Your score doesn't change.</span>
      </div>
    </div>
  );
}
