import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { FiPrinter } from "react-icons/fi";
import { ClipLoader } from "react-spinners";
import "../styles/dashboard-brand.css";
import Logo from "../assets/logo.svg";
import TakeHomeReport from "../components/report/TakeHomeReport";
import ReportView from "../components/careerReport/ReportView";
import CoursesView, { LOCAL_PRICE, PredictedBanner, scoreLine } from "../components/careerReport/CoursesView";
import { errorMessage, getParentReport, type ParentReport as Report } from "../services/roles";
import { getParentCourses, startParentUnlock, type CourseMatches } from "../services/careerReport";

/* The report a student shares with their parents. No sign-in needed: the link itself
   is the key, and it stops working after 30 days. It shows the personality report;
   tapping a career shows its courses, which the parent can unlock ("Unlock for <name>"). */

function UnlockCard({ token, first, career, onAlready }: { token: string; first: string; career: string; onAlready: () => void }) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter your email address for the receipt.");
    setBusy(true);
    try {
      const r = await startParentUnlock(token, email.trim(), career);
      window.location.href = r.authorization_url;
    } catch (err) {
      if ((err as { response?: { data?: { code?: string } } })?.response?.data?.code === "ALREADY_UNLOCKED") onAlready();
      else setError(errorMessage(err, "We could not start the payment. Please try again."));
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={go}
      className="bg-white border border-[#DBE4EE] border-t-4 border-t-[#F6C648] rounded-2xl px-5 py-6 sm:px-8 sm:py-7 flex flex-col gap-3.5 text-[#002650] max-w-[640px]"
    >
      <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] leading-tight font-bold">Unlock {first}'s course matches</h2>
      <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">
        You'll both see which universities they are, {first}'s estimated chance at each and the year one cost, so you can plan the choice and the budget together.
      </p>
      <p className="m-0 font-['Fira_Sans',sans-serif] text-[28px] font-bold">
        {LOCAL_PRICE} <span className="text-[15px] font-medium text-[#33669D]">a month, {first}'s Local plan</span>
      </p>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Your email, for the receipt
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-12 border border-[#DBE4EE] rounded-[10px] px-3.5 text-base font-normal text-[#002650]"
        />
      </label>
      {error && (
        <p role="alert" className="m-0 text-sm text-[#B42318]">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="h-[52px] rounded-xl bg-[#F6C648] text-[#002650] text-base font-bold disabled:opacity-60">
        {busy ? "Opening Paystack..." : `Unlock for ${first}`}
      </button>
      <p className="m-0 text-[13px] leading-normal text-[#33669D] text-center">
        Paid securely with Paystack. It renews each month until cancelled, and your receipt goes to your email.
      </p>
    </form>
  );
}

export default function ParentReport() {
  const { token = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const career = params.get("career");
  const unlocked = params.get("unlocked") === "1";
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState<CourseMatches | null>(null);
  const [courseState, setCourseState] = useState<"idle" | "loading" | "noResults" | "error">("idle");
  const [courseError, setCourseError] = useState("");

  useEffect(() => {
    document.title = "Career report · AlignTraits";
    getParentReport(token)
      .then(setReport)
      .catch((err) => setError(errorMessage(err, "This report link is not valid.")));
  }, [token]);

  const loadCourses = (key: string) => {
    setCourseState("loading");
    getParentCourses(token, key)
      .then((r) => {
        if (r.ok) {
          setCourses(r.data);
          setCourseState("idle");
        } else if (r.code === "NO_RESULTS") setCourseState("noResults");
        else {
          setCourseError(r.message);
          setCourseState("error");
        }
      })
      .catch(() => {
        setCourseError("We could not load the courses. Check your connection and try again.");
        setCourseState("error");
      });
  };

  useEffect(() => {
    if (career) loadCourses(career);
    else setCourses(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [career, token]);

  // Back from Paystack: the subscription switches on when Paystack confirms it, usually within a minute.
  const [checks, setChecks] = useState(0);
  useEffect(() => {
    if (!unlocked || !career || !courses?.locked || checks >= 10) return;
    const t = setTimeout(() => {
      setChecks((n) => n + 1);
      loadCourses(career);
    }, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, career, courses]);

  const first = report?.student.firstname || report?.student.name.split(" ")[0] || "your child";
  const label = report?.personality?.writing.careers.find((c) => c.key === career)?.label || courses?.careerLabel || "this career";

  const openCareer = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("career", key);
    setParams(next);
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    const next = new URLSearchParams(params);
    next.delete("career");
    setParams(next);
  };

  return (
    <div className="at-app min-h-screen bg-[#F2F5F9] print:bg-white">
      <header className="bg-white border-b border-[#DBE4EE] print:hidden">
        <div className="mx-auto max-w-[960px] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-2">
            <img src={Logo} alt="AlignTraits" className="h-5 w-auto self-start" />
            {report && <p className="m-0 text-[13px] text-[#33669D]">{report.student.name} shared this report with you</p>}
          </div>
          {report && !career && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-4 text-[14px] font-semibold text-[#344054]"
            >
              <FiPrinter aria-hidden="true" /> Print or save
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[960px] px-4 py-6 flex flex-col gap-6 print:p-0">
        {unlocked && (
          <div role="status" className="px-[18px] py-3.5 rounded-xl bg-[#E8F5EE] text-[#1B7F4D] text-[15px] font-semibold print:hidden">
            Thank you. {first}'s course matches unlock as soon as Paystack confirms the payment, usually within a minute.
          </div>
        )}

        {error ? (
          <div className="mx-auto max-w-[560px] rounded-2xl bg-white p-6 text-center">
            <h1 className="text-[20px] font-bold text-[#002650]">This report isn't available</h1>
            <p className="mt-2 text-[15px] text-[#475467]">{error} Ask your child to send a new link from their AlignTraits dashboard.</p>
            <Link to="/" className="mt-4 inline-block font-semibold text-[#004085] underline">
              What is AlignTraits?
            </Link>
          </div>
        ) : !report ? (
          <p className="text-center text-[15px] text-[#475467]">Loading the report...</p>
        ) : career ? (
          <div className="flex flex-col gap-6 text-[#002650]">
            <button type="button" onClick={back} className="self-start p-0 bg-transparent text-sm font-semibold text-[#0071ED]">
              ← Back to {first}'s report
            </button>
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] sm:text-[34px] leading-tight font-bold">Courses for {label}</h1>
              {courses && <p className="m-0 text-[15px] text-[#33669D]">{scoreLine(courses, first)}</p>}
            </div>
            {courses?.mode === "predicted" && <PredictedBanner who={first} />}
            {courseState === "loading" && (
              <div className="flex justify-center py-12">
                <ClipLoader color="#004085" />
              </div>
            )}
            {courseState === "noResults" && (
              <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[15px] leading-relaxed">
                {first} hasn't added WAEC or JAMB results yet, or predicted results from school scores. Once they do, the courses for {label} show here.
              </p>
            )}
            {courseState === "error" && <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[#B42318]">{courseError}</p>}
            {courses && courseState === "idle" && (
              <CoursesView matches={courses} who={first} lockedCard={<UnlockCard token={token} first={first} career={career} onAlready={() => loadCourses(career)} />} />
            )}
          </div>
        ) : (
          <>
            {report.personality && (
              <ReportView
                report={report.personality}
                student={{ firstname: first, name: report.student.name, classLevel: report.school?.classLevel, region: report.student.region }}
                onCareer={openCareer}
                audience="parent"
                isolatePrint={false}
              />
            )}
            <div className="rounded-2xl bg-white shadow-sm print:shadow-none print:break-before-page">
              <TakeHomeReport
                student={{ name: report.student.name, classLevel: report.school?.classLevel, region: report.student.region }}
                school={report.school}
                report={report}
                review={report.review ? { approvedAt: report.review.approvedAt, by: report.review.by } : null}
                generatedAt={report.generatedAt}
              />
            </div>
            <div className="rounded-2xl bg-[#004085] p-5 text-white print:hidden sm:p-6">
              <p className="m-0 text-[18px] font-bold">Questions about these options?</p>
              <p className="m-0 mt-1 text-[15px] text-white/85">AlignTraits helps families choose courses and universities their child can realistically get into and afford.</p>
              <Link to="/" className="mt-4 inline-flex h-11 items-center rounded-lg bg-[#F6C648] px-5 text-[15px] font-bold text-[#002650]">
                Learn how it works
              </Link>
            </div>
          </>
        )}
        <p className="m-0 text-xs leading-relaxed text-[#33669D] print:hidden">
          AlignTraits gives guidance to help families decide. It is not an offer of admission, and admission is never guaranteed.
        </p>
      </main>
    </div>
  );
}
