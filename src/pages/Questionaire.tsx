import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaLongArrowAltLeft } from "react-icons/fa";
import { BeatLoader } from "react-spinners";
import { toast } from "react-toastify";
import Header from "../components/Header";
import resetIcon from "../assets/recommedationIcon.svg";
import { questions, questionText } from "../data/questions";
import { PERSONALITY_ITEMS } from "../data/personality";
import PersonalityStep, { SurveyProgress } from "../components/survey/PersonalityStep";
import { sendCareerPath } from "../services/utils";
import { submitMySurvey } from "../services/careerReport";
import { useAuth } from "../contexts/useAuth";

/* The career survey, in two parts:
     Part 1, About you: 15 personality statements (1 to 5).
     Part 2, What you enjoy: the 14 career questions.
   Signed-in students save to their own account (one retake every 7 days).
   Visitors coming from the landing page keep the old route: the answers are
   sent with the email they gave, then they set a password to see the results. */

type CareerAnswers = Record<string, string>;
type PersonalityAnswers = Record<string, number>;

const STEPS = PERSONALITY_ITEMS.length + questions.length;
const readStore = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export default function Questionaire() {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<CareerAnswers>(() => readStore("questionnaire-answers", {}));
  const [personality, setPersonality] = useState<PersonalityAnswers>(() => readStore("questionnaire-personality", {}));
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [blocked, setBlocked] = useState("");

  const foundUser = localStorage.getItem("userData");
  const data = foundUser ? JSON.parse(foundUser) : { ok: false };

  useEffect(() => {
    localStorage.setItem("questionnaire-answers", JSON.stringify(answers));
  }, [answers]);
  useEffect(() => {
    localStorage.setItem("questionnaire-personality", JSON.stringify(personality));
  }, [personality]);

  const inPart1 = step < PERSONALITY_ITEMS.length;
  const item = inPart1 ? PERSONALITY_ITEMS[step] : null;
  const question = inPart1 ? null : questions[step - PERSONALITY_ITEMS.length];
  const answered = item ? personality[item.id] !== undefined : question ? !!answers[question.id] : false;
  const last = step === STEPS - 1;

  const clearStore = () => {
    localStorage.removeItem("questionnaire-answers");
    localStorage.removeItem("questionnaire-personality");
  };

  const handleSubmit = async () => {
    if (isLoading) return;
    const missing = PERSONALITY_ITEMS.findIndex((i) => personality[i.id] === undefined);
    if (missing !== -1) {
      setStep(missing);
      toast.error("Answer every statement in part 1 first.");
      return;
    }
    const answerArray = questions
      .filter((q) => answers[q.id])
      .map((q) => ({ question: q.question, answer: answers[q.id] }));
    const personalityArray = PERSONALITY_ITEMS.map((i) => ({ id: i.id, value: personality[i.id] }));
    setIsLoading(true);
    try {
      if (token) {
        const res = await submitMySurvey({ answers: answerArray, personality: personalityArray });
        if (res?.code === "RETAKE_TOO_SOON") {
          setBlocked(res.message);
          return;
        }
        if (res?.ok === false) throw new Error(res?.message || "Could not save");
        clearStore();
        toast.success("Your career report is ready");
        navigate("/dashboard/career-pathway", { replace: true });
        return;
      }
      const stored = readStore<{ firstName?: string; lastName?: string; email?: string }>("pathway-data", {});
      const response = await sendCareerPath({
        answers: answerArray,
        personality: personalityArray,
        firstName: stored.firstName || "",
        lastName: stored.lastName || "",
        email: stored.email || "",
      });
      // RETAKE_TOO_SOON: inside the 7 days. LOGIN_REQUIRED: this email has an account with a
      // password, so the survey must be taken signed in. Both show the "Sign in" screen below.
      if (response?.code === "RETAKE_TOO_SOON" || response?.code === "LOGIN_REQUIRED") {
        setBlocked(response.message);
        return;
      }
      if (response?.ok === true) setDone(true);
      else toast.error(response?.message || "We could not save your answers. Please try again.");
    } catch (e: any) {
      const msg = e?.response?.data?.message;
      if (e?.response?.data?.code === "RETAKE_TOO_SOON" || e?.response?.data?.code === "LOGIN_REQUIRED") setBlocked(msg);
      else toast.error(msg || "We could not save your answers. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // Visitors: continue to sign up or sign in to see the results.
  const continueAfter = () => {
    const stored = readStore<{ email?: string }>("pathway-data", { email: "" });
    clearStore();
    localStorage.removeItem("pathway-data");
    if (data.ok) navigate(token ? "/dashboard" : "/login");
    else navigate("/setup-password?email=" + encodeURIComponent(stored.email || ""));
  };

  if (blocked) {
    return (
      <div className="relative min-h-screen w-full bg-white">
        <Header />
        <div className="max-w-md mx-auto px-5 py-16 flex flex-col items-center gap-5 text-center">
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-2xl font-bold text-[#002650]">Not quite yet</h1>
          <p className="m-0 text-base leading-relaxed text-[#33669D]">{blocked}</p>
          <button
            type="button"
            onClick={() => {
              clearStore();
              navigate(token ? "/dashboard/career-pathway" : "/login");
            }}
            className="w-full max-w-xs h-12 rounded-xl bg-[#004085] text-white font-semibold"
          >
            {token ? "Back to my career report" : "Sign in"}
          </button>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="relative min-h-screen w-full bg-white">
        <Header />
        <div className="flex flex-col items-center bg-white p-5 gap-y-5 mt-10">
          <img src={resetIcon} alt="" className="w-16 sm:w-24" />
          <p className="text-[#4C4E53] text-center text-base sm:text-lg max-w-md">
            Great! Your career report is ready. Please {!data.ok ? "sign up" : token ? "click here" : "sign in"} to see it.
          </p>
          <button type="button" onClick={continueAfter} className="w-full max-w-xs h-12 rounded-xl bg-[#004085] text-white text-base sm:text-lg">
            Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen w-full bg-white">
      <Header />
      <div className="max-w-[640px] mx-auto px-5 pb-10">
        <button
          type="button"
          className="flex gap-x-2 items-center mt-4 text-[#004085] text-sm sm:text-base"
          onClick={() => (step > 0 ? setStep(step - 1) : navigate(-1))}
        >
          <FaLongArrowAltLeft aria-hidden="true" />
          {step > 0 ? "Back" : "Leave the survey"}
        </button>

        <div className="mt-5">
          <SurveyProgress part={inPart1 ? 1 : 2} index={inPart1 ? step : step - PERSONALITY_ITEMS.length} total={inPart1 ? PERSONALITY_ITEMS.length : questions.length} />
        </div>

        {step === 0 && (
          <p className="mt-6 mb-0 p-4 rounded-xl bg-[#F2F5F9] text-[15px] leading-relaxed text-[#002650]">
            About 7 minutes. There are no right or wrong answers, so answer as you really are, not as you think you should be.
          </p>
        )}
        {step === PERSONALITY_ITEMS.length && (
          <p className="mt-6 mb-0 p-4 rounded-xl bg-[#F2F5F9] text-[15px] leading-relaxed text-[#002650]">
            Part 2: 14 questions about the work you enjoy.
          </p>
        )}

        <div className="mt-8">
          {item ? (
            <PersonalityStep key={item.id} text={item.text} value={personality[item.id]} onChange={(v) => setPersonality((p) => ({ ...p, [item.id]: v }))} />
          ) : question ? (
            <div className="flex flex-col gap-6">
              <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] leading-snug font-bold text-[#002650]">{questionText(question)}</h2>
              <div role="radiogroup" aria-label={questionText(question)} className="flex flex-col gap-2.5">
                {question.options.map((o) => {
                  const on = answers[question.id] === o.value;
                  return (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setAnswers((a) => ({ ...a, [question.id]: o.value }))}
                      className={`flex items-center gap-3.5 min-h-[56px] px-[18px] py-3 rounded-xl text-left text-base font-medium text-[#002650] ${
                        on ? "border-2 border-[#004085] bg-[#E6ECF3]" : "border border-[#DBE4EE] bg-white hover:bg-[#F2F5F9]"
                      }`}
                    >
                      <span aria-hidden="true" className={`flex-none w-5 h-5 rounded-full box-border ${on ? "border-[6px] border-[#004085] bg-white" : "border-2 border-[#99B3CE]"}`} />
                      {o.value}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>

        <div className="mt-8 flex gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
            className="flex-1 h-[52px] rounded-xl border border-[#DBE4EE] bg-white text-[#002650] font-semibold disabled:opacity-40"
          >
            Back
          </button>
          {last ? (
            <button
              type="button"
              disabled={!answered || isLoading}
              onClick={handleSubmit}
              className="flex-[2] h-[52px] rounded-xl bg-[#004085] text-white font-semibold disabled:opacity-50 flex items-center justify-center"
            >
              {isLoading ? <BeatLoader size={10} color="#fff" /> : "Finish"}
            </button>
          ) : (
            <button
              type="button"
              disabled={!answered}
              onClick={() => setStep(step + 1)}
              className="flex-[2] h-[52px] rounded-xl bg-[#004085] text-white font-semibold disabled:opacity-50"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
