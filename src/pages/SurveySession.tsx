import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiArrowRight, FiCheck, FiClock } from "react-icons/fi";
import Logo from "../assets/logo.svg";
import "../styles/dashboard-brand.css";
import { questions, questionText } from "../data/questions";
import { PERSONALITY_ITEMS, SCALE } from "../data/personality";
import { checkSurveySession, errorCode, errorMessage, readSurveySession, submitSurveySession, type PublicSurveySession } from "../services/roles";
import { ErrorNote, Field, inputClass, Loading } from "../components/Admin/kit";

type Details = { firstname: string; lastname: string; email: string; classLevel: string };
const EMPTY: Details = { firstname: "", lastname: "", email: "", classLevel: "" };

/* The career survey from a counsellor's survey link. Works on any device without
   signing in, and is often shared by several students in turn, so nothing is kept
   once a student finishes. */
export default function SurveySession() {
  const { token = "" } = useParams();
  const [session, setSession] = useState<PublicSurveySession | null>(null);
  const [closed, setClosed] = useState("");
  const [details, setDetails] = useState<Details>(EMPTY);
  const [stage, setStage] = useState<"details" | "questions" | "done">("details");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  // Part 1: the 15 personality statements, answered 1 to 5.
  const [personality, setPersonality] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [existing, setExisting] = useState(false);
  const [result, setResult] = useState<{ firstname: string; email: string; emailSent: boolean } | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = "Career survey | AlignTraits";
    readSurveySession(token)
      .then((s) => {
        setSession(s);
        if (!s.open) setClosed(s.message);
      })
      .catch((err) => setClosed(errorMessage(err, "This survey link is not valid. Check the link with your counsellor.")));
  }, [token]);

  // Each new screen starts at the top, and screen readers hear it.
  useEffect(() => {
    heading.current?.focus();
  }, [stage, step]);

  const start = async (e: FormEvent) => {
    e.preventDefault();
    const d = { ...details, firstname: details.firstname.trim(), lastname: details.lastname.trim(), email: details.email.trim() };
    if (!d.firstname || !d.lastname) return setError("Enter your first name and last name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return setError("Enter your email address, or a parent's. Your results are sent there.");
    setError("");
    setExisting(false);
    setBusy(true);
    try {
      const r = await checkSurveySession(token, d);
      setDetails({ ...d, email: r.email });
      setStage("questions");
    } catch (err) {
      const code = errorCode(err);
      if (code === "SESSION_CLOSED" || code === "SESSION_GONE" || code === "SESSION_LIMIT") setClosed(errorMessage(err));
      else {
        setExisting(code === "EXISTING_ACCOUNT");
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await submitSurveySession(token, {
        ...details,
        classLevel: details.classLevel || undefined,
        answers: questions.filter((q) => answers[q.id]).map((q) => ({ question: q.question, answer: answers[q.id] })),
        personality: PERSONALITY_ITEMS.map((i) => ({ id: i.id, value: personality[i.id] })),
      });
      setResult(r);
      setStage("done");
    } catch (err) {
      const code = errorCode(err);
      if (code === "SESSION_CLOSED" || code === "SESSION_FULL" || code === "SESSION_GONE") {
        setClosed(`${errorMessage(err)} Your answers were not saved.`);
      } else setError(errorMessage(err, "We could not save your answers. Check the connection and press Finish again."));
    } finally {
      setBusy(false);
    }
  };

  // Clears everything so the next student on this device starts fresh.
  const nextStudent = () => {
    setDetails(EMPTY);
    setAnswers({});
    setPersonality({});
    setStep(0);
    setResult(null);
    setError("");
    setExisting(false);
    setStage("details");
    readSurveySession(token)
      .then((s) => !s.open && setClosed(s.message))
      .catch(() => undefined);
  };

  const shell = (children: React.ReactNode) => (
    <div className="at-app min-h-screen bg-[#F2F5F9]" style={{ fontFamily: "'AT Inter', Inter, system-ui, sans-serif" }}>
      <header className="border-b border-[#E4E9F0] bg-white">
        <div className="mx-auto flex max-w-[760px] items-center gap-3 px-4 py-3">
          <img src={Logo} alt="AlignTraits" className="w-[120px] shrink-0 sm:w-[136px]" />
          {session && (
            <>
              <span className="h-6 w-px bg-[#E4E9F0]" aria-hidden="true" />
              <p className="min-w-0 truncate text-[14px] font-semibold text-[#002650]">{session.schoolName}</p>
            </>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-[760px] px-4 py-6 sm:py-10">{children}</main>
    </div>
  );

  if (closed) {
    return shell(
      <div className="rounded-2xl border border-[#E4E9F0] bg-white p-6 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#F2F4F7] text-[#475467]">
          <FiClock className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="mt-4 text-[22px] font-bold text-[#002650] outline-none">
          This survey link is closed
        </h1>
        <p className="mx-auto mt-2 max-w-[460px] text-[15px] leading-[24px] text-[#475467]">{closed}</p>
      </div>
    );
  }
  if (!session) return shell(<Loading />);

  if (stage === "done" && result) {
    return shell(
      <div className="rounded-2xl border border-[#E4E9F0] bg-white p-6 text-center sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF3] text-[#067647]">
          <FiCheck className="h-7 w-7" aria-hidden="true" />
        </span>
        <h1 ref={heading} tabIndex={-1} className="mt-4 text-[24px] font-bold text-[#002650] outline-none">
          All done, {result.firstname}!
        </h1>
        {result.emailSent ? (
          <p className="mx-auto mt-2 max-w-[480px] text-[15px] leading-[24px] text-[#475467]">
            Your answers are saved. We have sent an email to <strong className="text-[#101828]">{result.email}</strong>. Open it to set up your account and see
            your results. If you cannot find it, check your spam folder.
          </p>
        ) : (
          <p className="mx-auto mt-2 max-w-[480px] text-[15px] leading-[24px] text-[#475467]">
            Your answers are saved, but the email did not go out just now. To see your results, go to aligntraits.com, choose Log in and enter{" "}
            <strong className="text-[#101828]">{result.email}</strong>. We will send you a code to set your password.
          </p>
        )}
        <button
          type="button"
          onClick={nextStudent}
          className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#004085] px-6 text-[15px] font-semibold text-white hover:bg-[#003369]"
        >
          Next student <FiArrowRight aria-hidden="true" />
        </button>
        <p className="mt-3 text-[13px] text-[#667085]">Sharing this device? Press Next student so the next person starts fresh.</p>
      </div>
    );
  }

  if (stage === "questions") {
    // Steps 0 to 14 are part 1 (personality); 15 to 28 are part 2 (the career questions).
    const P = PERSONALITY_ITEMS.length;
    const TOTAL = P + questions.length;
    const inPart1 = step < P;
    const item = inPart1 ? PERSONALITY_ITEMS[step] : null;
    const q = inPart1 ? { id: item!.id, question: item!.text, options: SCALE.map((o) => ({ label: String(o.value), value: o.label })) } : questions[step - P];
    const last = step === TOTAL - 1;
    const picked = (value: string) => (item ? SCALE.find((o) => o.label === value)?.value === personality[item.id] : answers[q.id] === value);
    const choose = (value: string) =>
      item ? setPersonality((p) => ({ ...p, [item.id]: SCALE.find((o) => o.label === value)!.value })) : setAnswers((a) => ({ ...a, [q.id]: value }));
    const hasAnswer = item ? personality[item.id] !== undefined : !!answers[q.id];
    const allDone = PERSONALITY_ITEMS.every((i) => personality[i.id] !== undefined) && questions.every((x) => answers[x.id]);
    return shell(
      <div>
        <div className="mb-4 flex items-center justify-between gap-3">
          {step === 0 ? (
            <button type="button" onClick={() => setStage("details")} className="inline-flex min-h-[44px] items-center gap-1 text-[14px] font-semibold text-[#004085]">
              <FiArrowLeft aria-hidden="true" /> Edit my details
            </button>
          ) : (
            <span />
          )}
          <span className="text-[14px] text-[#475467]">
            {details.firstname} · {inPart1 ? "part 1" : "part 2"} · {step + 1} of {TOTAL}
          </span>
        </div>
        <div className="mb-6 h-2 overflow-hidden rounded-full bg-[#E4E9F0]" role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={step + 1}>
          <div className="h-full rounded-full bg-[#F6C648] transition-all" style={{ width: `${((step + 1) / TOTAL) * 100}%` }} />
        </div>
        {step === 0 && (
          <p className="mb-4 rounded-lg bg-[#F5F8FF] px-3 py-2 text-[13px] text-[#344054]">
            Your results will be sent to <strong>{details.email}</strong>. Wrong email? Press Edit my details.
          </p>
        )}
        <div className="rounded-2xl border border-[#E4E9F0] bg-white p-5 sm:p-8">
          <h1
            ref={heading}
            tabIndex={-1}
            className="scroll-mt-4 text-[22px] font-bold leading-snug text-[#002650] outline-none sm:text-[26px]"
            style={{ fontFamily: "'AT Fira Sans', 'Fira Sans', sans-serif" }}
          >
            {item ? item.text : questionText(q)}
          </h1>
          {item && <p className="mt-2 text-[14px] text-[#475467]">How much is this like you?</p>}
          <div className="mt-6 grid gap-3" role="radiogroup" aria-label={item ? "How much is this like you?" : questionText(q)}>
            {q.options.map((o) => {
              const on = picked(o.value);
              return (
                <button
                  key={o.label}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => choose(o.value)}
                  className={`flex min-h-[60px] items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-[16px] font-medium transition-colors ${
                    on ? "border-[#004085] bg-[#EEF4FF] text-[#002650]" : "border-[#E4E9F0] text-[#344054] hover:border-[#B2CCFF]"
                  }`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${on ? "border-[#004085] bg-[#004085] text-white" : "border-[#D0D5DD]"}`}>
                    {on && <FiCheck className="h-4 w-4" aria-hidden="true" />}
                  </span>
                  {o.value}
                </button>
              );
            })}
          </div>
          {last && error && (
            <div className="mt-6">
              <ErrorNote>{error}</ErrorNote>
            </div>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-4 text-[15px] font-semibold text-[#344054] hover:bg-[#F9FAFB]"
              >
                <FiArrowLeft aria-hidden="true" /> Back
              </button>
            ) : (
              <span />
            )}
            {last ? (
              <button
                type="button"
                onClick={finish}
                disabled={busy || !allDone}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#004085] px-4 text-[15px] font-semibold text-white hover:bg-[#003369] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? "Saving..." : "Finish"} {!busy && <FiCheck aria-hidden="true" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                disabled={!hasAnswer}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#004085] px-4 text-[15px] font-semibold text-white hover:bg-[#003369] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Next <FiArrowRight aria-hidden="true" />
              </button>
            )}
          </div>
          {!hasAnswer && <p className="mt-3 text-center text-[13px] text-[#667085]">Pick an answer to continue.</p>}
        </div>
      </div>
    );
  }

  return shell(
    <div className="rounded-2xl border border-[#E4E9F0] bg-white p-5 sm:p-8">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#B54708]">{session.schoolName}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-[26px] font-bold leading-tight text-[#002650] outline-none sm:text-[30px]" style={{ fontFamily: "'AT Fira Sans', 'Fira Sans', sans-serif" }}>
        Career survey
      </h1>
      <p className="mt-2 text-[15px] leading-[24px] text-[#475467]">
        Answer 29 quick questions in two parts: 15 about you, then 14 about the work you enjoy. It takes about 7 minutes. Your results are sent to your email.
      </p>
      <form onSubmit={start} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="First name">
          <input className={inputClass} autoComplete="off" value={details.firstname} onChange={(e) => setDetails({ ...details, firstname: e.target.value })} />
        </Field>
        <Field label="Last name">
          <input className={inputClass} autoComplete="off" value={details.lastname} onChange={(e) => setDetails({ ...details, lastname: e.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Email address" hint="Your own email, or a parent's. We send your results and a link to set up your account there.">
            <input
              className={inputClass}
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="off"
              value={details.email}
              onChange={(e) => setDetails({ ...details, email: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Class (optional)">
          <select className={inputClass} value={details.classLevel} onChange={(e) => setDetails({ ...details, classLevel: e.target.value })}>
            <option value="">Choose your class</option>
            {session.classLevels.map((c) => (
              <option key={c} value={c}>
                {c === "Finished" ? "Finished secondary school" : c}
              </option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-2">
          <ErrorNote>{error}</ErrorNote>
          {existing && (
            <p className="mt-1 text-[14px]">
              <Link to="/login" className="font-semibold text-[#004085] underline">
                Sign in to your account
              </Link>
            </p>
          )}
        </div>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#004085] px-6 text-[15px] font-semibold text-white hover:bg-[#003369] disabled:opacity-60 sm:w-auto"
          >
            {busy ? "Checking..." : "Start the survey"} {!busy && <FiArrowRight aria-hidden="true" />}
          </button>
        </div>
      </form>
      <p className="mt-6 text-[12px] leading-[18px] text-[#667085]">
        Your school can see your survey results. AlignTraits suggests courses based on your answers and results. It does not promise admission.
      </p>
    </div>
  );
}
