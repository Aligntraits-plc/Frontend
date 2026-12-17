import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { getCourseDetails } from "../../../services/schools";
import { getCourseMatches, type CourseMatch, type CourseMatches, type MyReport } from "../../../services/careerReport";
import CoursesView, { PredictedBanner, SubscribePanel } from "../../../components/careerReport/CoursesView";
import PartnerCards from "../../../components/careerReport/PartnerCards";
import { scoreLine } from "../../../components/careerReport/shared";
import { ui } from "../../../components/careerReport/ui";
import PaywallModal from "../../../components/Paywall/PaywallModal";
import CoursePage from "../../../components/careerReport/CoursePage";
import type { Course } from "../../../types/course.types";
import ShareDialog from "../../../components/report/ShareDialog";
import { clearPracticeScore, readPracticeScore } from "../workshops/practice/practiceScore";

/*
  The courses for one career (?career=IT).

    no results yet   -> NeedResults: why results are needed, then "Add my results"
                        (AddResultsPage) or "Don't have WAEC or JAMB results yet?"
                        (PredictedResultsPage). Both come back here after saving.
    not subscribed   -> blurred page with the subscribe panel floating at the top
    subscribed       -> top three, partner universities the student fits (PartnerCards,
                        5 December 2026) and other courses (CoursesView)
*/

type State = "loading" | "ready" | "needResults" | "noReport" | "error";

const RESULTS_PATH = "/dashboard/career-pathway/results";
const PREDICTED_PATH = "/dashboard/career-pathway/predicted";

export default function CoursesScreen({ career, mine }: { career: string; mine: MyReport }) {
  const navigate = useNavigate();
  const label = mine.report?.writing.careers.find((c) => c.key === career)?.label || "this career";
  const withCareer = (path: string) => `${path}?career=${encodeURIComponent(career)}`;

  const [state, setState] = useState<State>("loading");
  const [matches, setMatches] = useState<CourseMatches | null>(null);
  const [error, setError] = useState("");
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);
  // From a practice exam's "Check my courses with 285": try that score instead of the saved one.
  const [practice, setPractice] = useState<number | null>(readPracticeScore);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const res = await getCourseMatches(career, practice);
      if (res.ok) {
        setMatches(res.data);
        setState("ready");
      } else if (res.code === "NO_RESULTS") setState("needResults");
      else if (res.code === "NO_REPORT") setState("noReport");
      else {
        setError(res.message);
        setState("error");
      }
    } catch {
      setError("We could not load your courses. Check your connection and try again.");
      setState("error");
    }
  }, [career, practice]);

  useEffect(() => {
    setDetail(null);
    load();
  }, [load]);

  // Back to the report. Always a plain link to the report: history may hold the results
  // pages or this same career, so "go back one step" is not reliable here.
  const backToReport = () => navigate("/dashboard/career-pathway");

  const viewCourse = async (m: CourseMatch) => {
    try {
      const res = await getCourseDetails(m.courseId);
      const course = (res?.data ?? res) as Course;
      if (course?.id) {
        setDetail(course);
        window.scrollTo({ top: 0 });
      }
    } catch {
      /* getCourseDetails shows its own error message */
    }
  };

  if (detail)
    return (
      <main className={`${ui.page} max-w-[1120px]`}>
        <CoursePage course={detail} onBack={() => setDetail(null)} backLabel={`Back to courses for ${label}`} career={career} />
      </main>
    );

  if (state === "needResults") return <NeedResults label={label} onBack={backToReport} resultsPath={withCareer(RESULTS_PATH)} predictedPath={withCareer(PREDICTED_PATH)} />;

  return (
    <main className={`${ui.page} max-w-[1120px] flex flex-col gap-7`}>
      <div className="flex flex-col gap-3.5">
        <button type="button" onClick={backToReport} className={ui.backLink}>
          ← Back to your career report
        </button>
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className={ui.h1}>Courses for {label}</h1>
            {matches && state === "ready" && <p className={`m-0 ${ui.muted}`}>{scoreLine(matches, "you")}</p>}
          </div>
          {matches && state === "ready" && (
            <Link to={withCareer(RESULTS_PATH)} className={`${ui.btnSecondary} no-underline`}>
              Edit results
            </Link>
          )}
        </div>
        {matches?.mode === "predicted" && state === "ready" && !practice && <PredictedBanner />}
        {practice && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FEF6DD] px-[18px] py-3.5">
            <p className="m-0 text-sm">
              Showing courses with your practice score of <strong>{practice}</strong>, not your saved results. Nothing is saved.
            </p>
            <button
              type="button"
              className={`${ui.link} text-sm`}
              onClick={() => {
                clearPracticeScore();
                setPractice(null);
              }}
            >
              Use my saved results
            </button>
          </div>
        )}
      </div>

      {state === "loading" && (
        <div className="flex justify-center items-center h-[240px]">
          <ClipLoader color="#004085" />
        </div>
      )}
      {state === "error" && (
        <div className={`${ui.card} p-6 flex flex-col gap-3 items-start`}>
          <p className={ui.error}>{error}</p>
          <button type="button" className={ui.btnSecondary} onClick={load}>
            Try again
          </button>
        </div>
      )}
      {state === "noReport" && <p className={`m-0 p-6 ${ui.card}`}>Pick one of the careers on your report to see its courses.</p>}
      {state === "ready" && matches && (
        <CoursesView
          matches={matches}
          region={mine.student.region}
          onView={viewCourse}
          career={career}
          afterTop={matches.partners?.length ? <PartnerCards items={matches.partners} budget={matches.budget} career={career} onView={viewCourse} /> : null}
          lockedCard={<SubscribePanel m={matches} onSubscribe={() => setPaywallOpen(true)} onAskParent={() => setShareOpen(true)} onBack={backToReport} />}
        />
      )}

      {paywallOpen && (
        <PaywallModal
          onClose={() => setPaywallOpen(false)}
          onUnlocked={() => {
            setPaywallOpen(false);
            toast.success("Your courses are unlocked");
            load();
          }}
        />
      )}
      {shareOpen && <ShareDialog onClose={() => setShareOpen(false)} />}
    </main>
  );
}

/** Tapping a career without results: say why results are needed before asking for them. */
function NeedResults({ label, onBack, resultsPath, predictedPath }: { label: string; onBack: () => void; resultsPath: string; predictedPath: string }) {
  const steps = [
    "Add your JAMB subjects and score, and your WAEC or NECO grades.",
    "We check them against every course's requirements and cut-off.",
    "You see a Reach, a Realistic match and a Safety net, with your estimated chance at each.",
  ];
  return (
    <main className={`${ui.page} max-w-[720px] flex flex-col gap-6`}>
      <button type="button" onClick={onBack} className={ui.backLink}>
        ← Back to your career report
      </button>
      <section className={`${ui.card} p-6 sm:p-10 flex flex-col gap-6`}>
        <div className="flex flex-col gap-2">
          <p className="m-0 text-sm font-semibold text-[#33669D]">{label.toUpperCase()}</p>
          <h1 className={ui.h1}>Add your results to see your courses</h1>
          <p className={`m-0 ${ui.muted}`}>Your course recommendations depend on your results, so we need them before we can match you to courses for {label}. You only do this once.</p>
        </div>
        <ol className="m-0 p-0 list-none flex flex-col gap-3">
          {steps.map((s, i) => (
            <li key={s} className="flex gap-3.5 items-start p-4 rounded-xl bg-[#F2F5F9]">
              <span className="flex-none w-8 h-8 rounded-full bg-[#004085] text-white flex items-center justify-center font-bold text-sm">{i + 1}</span>
              <span className="text-[15px] leading-relaxed pt-1">{s}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Link to={resultsPath} className={`${ui.btnPrimary} h-[52px] no-underline`}>
            Add my results
          </Link>
          <Link to={predictedPath} className="text-[15px] font-semibold text-[#0071ED] no-underline hover:underline">
            Don't have WAEC or JAMB results yet?
          </Link>
        </div>
      </section>
    </main>
  );
}
