import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { FiPrinter } from "react-icons/fi";
import { ClipLoader } from "react-spinners";
import "../styles/dashboard-brand.css";
import Logo from "../assets/logo.svg";
import ReportView from "../components/careerReport/ReportView";
import CoursesView, { PredictedBanner } from "../components/careerReport/CoursesView";
import { LOCAL_PRICE, scoreLine } from "../components/careerReport/shared";
import { AdmissionReport, CoursesQr } from "../components/careerReport/AdmissionReport";
import { errorCode, errorMessage, getParentReport, type ParentReport as Report } from "../services/roles";
import { getParentCourses, startParentUnlock, type CourseMatches, type SavedCourses } from "../services/careerReport";

/*
  The report a student shares with their parents (/report/<token>). No sign-in: the link is
  the key. It works for 30 days; after that, or if it is not valid, it goes to aligntraits.com.

    report        personality report and careers, then the Admission report section:
                    no results yet     -> a line saying courses come once results are added
                    not subscribed     -> "Unlock for <name>"
                    nothing saved yet  -> tap a career to see the courses
                    ready              -> the three saved courses
    ?career=IT    that career's courses; locked ones show "Unlock for <name>" floating on top
    ?unlocked=1   back from Paystack: thank you, and keep checking until the unlock arrives

  Print: the career report plus the Admission report, or a QR code back to this link.
*/

export default function ParentReport() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const career = params.get("career");
  const unlocked = params.get("unlocked") === "1";
  const [report, setReport] = useState<Report | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    document.title = "Career report · AlignTraits";
    getParentReport(token)
      .then(setReport)
      .catch((err) => {
        // An expired or broken link goes to the home page (agreed 1 December 2026).
        if (errorCode(err) === "EXPIRED" || (err as { response?: { status?: number } })?.response?.status === 404) navigate("/", { replace: true });
        else setLoadError("We could not load this report. Check your connection and try again.");
      });
  }, [token, navigate]);

  // Back from Paystack on the report itself: refresh every 8 seconds (up to 10 times) until the
  // Admission report unlocks.
  const [checks, setChecks] = useState(0);
  useEffect(() => {
    if (!unlocked || career || report?.admission?.status !== "locked" || checks >= 10) return;
    const t = setTimeout(() => {
      setChecks((n) => n + 1);
      getParentReport(token).then(setReport).catch(() => undefined);
    }, 8000);
    return () => clearTimeout(t);
  }, [unlocked, career, report, checks, token]);

  const first = report?.student.firstname || report?.student.name.split(" ")[0] || "your child";
  const reportLink = `${window.location.origin}/report/${token}`;

  const setCareer = (key: string | null) => {
    const next = new URLSearchParams(params);
    if (key) next.set("career", key);
    else next.delete("career");
    setParams(next);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="at-app min-h-screen bg-[#F2F5F9]">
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

      <main className="mx-auto max-w-[960px] px-4 py-6 flex flex-col gap-6">
        {unlocked && (
          <div role="status" className="px-[18px] py-3.5 rounded-xl bg-[#E8F5EE] text-[#1B7F4D] text-[15px] font-semibold print:hidden">
            Thank you. {first}'s course matches unlock as soon as Paystack confirms the payment, usually within a minute.
          </div>
        )}

        {loadError ? (
          <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[#B42318]">{loadError}</p>
        ) : !report ? (
          <div className="flex justify-center py-16">
            <ClipLoader color="#004085" />
          </div>
        ) : career ? (
          <ParentCourses token={token} career={career} report={report} first={first} unlocked={unlocked} onBack={() => setCareer(null)} />
        ) : (
          <>
            {report.personality ? (
              <ReportView
                report={report.personality}
                student={{ firstname: first, name: report.student.name, classLevel: report.school?.classLevel, region: report.student.region }}
                onCareer={(key) => setCareer(key)}
                audience="parent"
                printExtra={
                  report.admission?.status === "ready" ? <AdmissionReport saved={report.admission} who={first} /> : <CoursesQr link={reportLink} who={first} />
                }
              />
            ) : (
              <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[15px] leading-relaxed text-[#002650]">
                {first} hasn't taken the new career survey yet. Their personality report and careers will show here once they do.
              </p>
            )}
            {report.admission && <AdmissionSection saved={report.admission} token={token} first={first} />}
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

/** The Admission report section under the personality report, by state (agreed 30 November 2026). */
function AdmissionSection({ saved, token, first }: { saved: SavedCourses; token: string; first: string }) {
  const box = "rounded-2xl bg-white border border-[#DBE4EE] p-6 sm:p-8 print:hidden";
  if (saved.status === "ready")
    return (
      <div className={box}>
        <AdmissionReport saved={saved} who={first} />
      </div>
    );
  if (saved.status === "locked") return <UnlockForm token={token} first={first} saved={saved} />;
  return (
    <p className={`${box} m-0 text-[15px] leading-relaxed text-[#002650]`}>
      {saved.status === "noResults"
        ? `Course recommendations appear once ${first} adds WAEC or JAMB results, or predicted results from school scores.`
        : `${first} hasn't saved any courses yet. Tap a career above to see the courses ${first} can apply for.`}
    </p>
  );
}

/** The courses for one career on the parent link. Locked: "Unlock for <name>" floats over the blur. */
function ParentCourses({ token, career, report, first, unlocked, onBack }: { token: string; career: string; report: Report; first: string; unlocked: boolean; onBack: () => void }) {
  const [courses, setCourses] = useState<CourseMatches | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "noResults" | "error">("loading");
  const [error, setError] = useState("");
  const [checks, setChecks] = useState(0);
  const label = report.personality?.writing.careers.find((c) => c.key === career)?.label || courses?.careerLabel || "this career";

  const load = () =>
    getParentCourses(token, career)
      .then((r) => {
        if (r.ok) {
          setCourses(r.data);
          setState("ready");
        } else if (r.code === "NO_RESULTS") setState("noResults");
        else {
          setError(r.message);
          setState("error");
        }
      })
      .catch(() => {
        setError("We could not load the courses. Check your connection and try again.");
        setState("error");
      });

  useEffect(() => {
    setState("loading");
    load();
    // Reload when the career changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, career]);

  // Back from Paystack: the plan switches on when Paystack confirms, usually within a minute.
  // Check every 8 seconds, up to 10 times, while the courses are still locked.
  useEffect(() => {
    if (!unlocked || !courses?.locked || checks >= 10) return;
    const t = setTimeout(() => {
      setChecks((n) => n + 1);
      load();
    }, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, courses]);

  return (
    <div className="flex flex-col gap-6 text-[#002650]">
      <button type="button" onClick={onBack} className="self-start p-0 bg-transparent text-sm font-semibold text-[#0071ED]">
        ← Back to {first}'s report
      </button>
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] sm:text-[34px] leading-tight font-bold">Courses for {label}</h1>
        {courses && <p className="m-0 text-[15px] text-[#33669D]">{scoreLine(courses, first)}</p>}
      </div>
      {courses?.mode === "predicted" && <PredictedBanner who={first} />}
      {state === "loading" && (
        <div className="flex justify-center py-12">
          <ClipLoader color="#004085" />
        </div>
      )}
      {state === "noResults" && (
        <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[15px] leading-relaxed">
          {first} hasn't added WAEC or JAMB results yet, or predicted results from school scores. Once they do, the courses for {label} show here.
        </p>
      )}
      {state === "error" && <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[#B42318]">{error}</p>}
      {state === "ready" && courses && (
        <CoursesView matches={courses} who={first} lockedCard={<UnlockForm token={token} first={first} career={career} counts={courses.counts} floating onAlready={load} />} />
      )}
    </div>
  );
}

/**
 * "Unlock for <name>": the parent pays the student's Local plan on Paystack and comes back
 * to the same page. Used in the Admission report section and floating over locked courses.
 */
function UnlockForm({
  token,
  first,
  career,
  counts,
  saved,
  floating = false,
  onAlready,
}: {
  token: string;
  first: string;
  career?: string;
  counts?: { top: number; others: number };
  saved?: SavedCourses;
  floating?: boolean;
  onAlready?: () => void;
}) {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter your email address for the receipt.");
    setBusy(true);
    try {
      const r = await startParentUnlock(token, email.trim(), career);
      window.location.href = r.authorization_url;
    } catch (err) {
      if (errorCode(err) === "ALREADY_UNLOCKED") {
        if (onAlready) onAlready();
        else window.location.reload();
      } else setError(errorMessage(err, "We could not start the payment. Please try again."));
      setBusy(false);
    }
  };

  const headline = counts
    ? `We found ${counts.top} top ${counts.top === 1 ? "match" : "matches"}${counts.others ? ` and ${counts.others} more` : ""} for ${first}`
    : saved && saved.savedCount > 0
      ? `${first}'s Admission report is ready`
      : `Unlock ${first}'s course recommendations`;

  return (
    <form
      onSubmit={submit}
      aria-label={`Unlock for ${first}`}
      className={`bg-white border border-[#DBE4EE] border-t-4 border-t-[#F6C648] rounded-2xl px-5 py-6 sm:px-8 sm:py-7 flex flex-col gap-3.5 text-[#002650] print:hidden ${
        floating ? "shadow-[0_20px_48px_rgba(0,38,80,0.22)]" : ""
      }`}
    >
      <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] leading-tight font-bold">{headline}</h2>
      <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">
        Unlock to see which universities they are, {first}'s estimated chance at each and the year one cost, so you can plan the choice and the budget together.
      </p>
      <p className="m-0 font-['Fira_Sans',sans-serif] text-[26px] font-bold">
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
      <p className="m-0 text-[13px] leading-normal text-[#33669D] text-center">Paid securely with Paystack. It renews each month until cancelled, and your receipt goes to your email.</p>
    </form>
  );
}
