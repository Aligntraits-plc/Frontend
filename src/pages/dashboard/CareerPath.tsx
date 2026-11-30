import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Clock, Printer, RotateCcw, Share2 } from "lucide-react";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/useAuth";
import { upDateUserProfile } from "../../services/auth.service";
import { getCourseDetails } from "../../services/schools";
import {
  chooseCareer,
  getCourseMatches,
  getMyReport,
  getPastReport,
  longDate,
  shortDate,
  type CareerReport,
  type CourseMatch,
  type CourseMatches,
  type MyReport,
} from "../../services/careerReport";
import ReportView, { TRAIT_ART } from "../../components/careerReport/ReportView";
import FeedbackCard from "../../components/careerReport/FeedbackCard";
import PastReportsPopover from "../../components/careerReport/PastReports";
import PredictedResultsForm from "../../components/careerReport/PredictedResultsForm";
import CoursesView, { PredictedBanner, SubscribeCard, scoreLine } from "../../components/careerReport/CoursesView";
import ManageRecord from "../../components/AccountRecords/ManageRecord";
import PaywallModal from "../../components/Paywall/PaywallModal";
import Details from "../../components/CareerPathway/Details";
import { ShareDialog } from "./Dashboard";
import type { Course } from "../../types/course.types";

/* Career path, rebuilt (agreed 23 and 29 November 2026):
     no survey yet  -> start screen
     old survey only -> ask to take the new one
     survey done    -> personality report; tap a career for its courses
   The career and a past report live in the address (?career=IT, ?report=<id>),
   so the phone's back button steps back through the flow. */

const FEEDBACK_DELAY_MS = 45_000;

const actionBtn =
  "inline-flex items-center gap-2 h-11 px-4 rounded-[10px] border border-[#DBE4EE] bg-white text-[#002650] text-sm font-semibold hover:bg-[#F2F5F9] disabled:cursor-not-allowed";

function StartScreen({ firstname, oldResult }: { firstname: string; oldResult: boolean }) {
  return (
    <section className="bg-white border border-[#DBE4EE] rounded-2xl p-6 sm:p-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-10 items-center text-[#002650]">
      <div className="flex flex-col gap-5">
        <p className="m-0 text-sm font-semibold text-[#33669D]">{firstname ? `WELCOME, ${firstname.toUpperCase()}` : "WELCOME"}</p>
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[30px] sm:text-[40px] leading-[1.12] font-bold">
          {oldResult ? "Your career report has a new look. Take the new survey to see it" : "Find careers and courses that fit who you are"}
        </h1>
        <p className="m-0 text-[17px] leading-relaxed text-[#33669D]">
          {oldResult
            ? "We added a short personality section, so your report now explains who you are, your strengths and why each career fits. It takes about 7 minutes. Your old results stay in Profile and settings, My reports."
            : "A 7 minute survey in two parts. There are no right or wrong answers, so answer as you really are, not as you think you should be."}
        </p>
        <div className="flex flex-col gap-3">
          {[
            ["1", "About you", "15 short statements · about 3 minutes"],
            ["2", "What you enjoy", "14 questions about the work you like · about 4 minutes"],
          ].map(([n, title, sub]) => (
            <div key={n} className="flex gap-3.5 items-start p-4 rounded-xl bg-[#F2F5F9]">
              <span className="flex-none w-8 h-8 rounded-full bg-[#004085] text-white flex items-center justify-center font-bold text-sm">{n}</span>
              <span className="flex flex-col gap-0.5">
                <span className="text-base font-semibold">{title}</span>
                <span className="text-sm text-[#33669D]">{sub}</span>
              </span>
            </div>
          ))}
        </div>
        <Link
          to="/questionaire"
          className="self-start inline-flex items-center gap-2.5 h-[52px] px-7 rounded-xl bg-[#F6C648] text-[#002650] text-base font-bold no-underline hover:bg-[#F3B91A]"
        >
          {oldResult ? "Take the new survey" : "Start the survey"} <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="flex flex-col gap-4">
        <div className="bg-[#F2F5F9] rounded-2xl h-[200px] sm:h-[240px] flex items-center justify-center p-5 box-border">
          <img src={TRAIT_ART.curiosity} alt="" className="max-h-[160px] sm:max-h-[200px] max-w-full w-auto" />
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="m-0 text-[15px] font-semibold">What you'll get</p>
          <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Your personality report, free</p>
          <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Four careers that suit you, free</p>
          <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Courses you can apply for, once you add your results</p>
        </div>
      </div>
    </section>
  );
}

export default function CareerPath() {
  const { setPageDesc, token, user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const career = params.get("career");
  const pastId = params.get("report");

  const [mine, setMine] = useState<MyReport | null>(null);
  const [loadError, setLoadError] = useState("");
  const [past, setPast] = useState<CareerReport | null>(null);
  const [pastOpen, setPastOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [feedback, setFeedback] = useState<"hidden" | "open" | "sent">("hidden");

  // Course page
  const [matches, setMatches] = useState<CourseMatches | null>(null);
  const [matchState, setMatchState] = useState<"idle" | "loading" | "needResults" | "noReport" | "error">("idle");
  const [matchError, setMatchError] = useState("");
  const [resultsOpen, setResultsOpen] = useState(false);
  const [predictedOpen, setPredictedOpen] = useState(false);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [detail, setDetail] = useState<Course | null>(null);

  useEffect(() => {
    setPageDesc({ title: "Career path", desc: "Your personality report, careers that suit you and courses you can apply for." });
    if (user && !user.isCareerPathChecked && token) upDateUserProfile({ isCareerPathChecked: true }, token).catch(() => undefined);
    getMyReport()
      .then(setMine)
      .catch(() => setLoadError("We could not load your career report. Check your connection and try again."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A past report from the address.
  useEffect(() => {
    if (!pastId || pastId === mine?.report?.id) {
      setPast(null);
      return;
    }
    getPastReport(pastId)
      .then(setPast)
      .catch(() => {
        toast.error("We could not open that report.");
        setParams({}, { replace: true });
      });
  }, [pastId, mine?.report?.id, setParams]);

  const loadMatches = useCallback(async (key: string) => {
    setMatchState("loading");
    setMatchError("");
    try {
      const res = await getCourseMatches(key);
      if (res.ok) {
        setMatches(res.data);
        setMatchState("idle");
      } else if (res.code === "NO_RESULTS") {
        setMatches(null);
        setMatchState("needResults");
        setResultsOpen(true);
      } else if (res.code === "NO_REPORT") {
        setMatchState("noReport");
      } else {
        setMatchState("error");
        setMatchError(res.message);
      }
    } catch {
      setMatchState("error");
      setMatchError("We could not load your courses. Check your connection and try again.");
    }
  }, []);

  useEffect(() => {
    setDetail(null);
    if (career) loadMatches(career);
    else {
      setMatches(null);
      setMatchState("idle");
    }
  }, [career, loadMatches]);

  // Feedback: 45 seconds after the careers come into view, when this report still wants it.
  const careersRef = useRef<HTMLDivElement>(null);
  const feedbackDue = !!mine?.report?.feedbackDue && !career && !past;
  useEffect(() => {
    if (!feedbackDue || feedback !== "hidden") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const target = careersRef.current?.querySelector("#careers-title");
    if (!target || typeof IntersectionObserver === "undefined") {
      timer = setTimeout(() => setFeedback("open"), FEEDBACK_DELAY_MS);
      return () => clearTimeout(timer);
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        timer = setTimeout(() => setFeedback("open"), FEEDBACK_DELAY_MS);
      }
    });
    io.observe(target);
    return () => {
      io.disconnect();
      if (timer) clearTimeout(timer);
    };
  }, [feedbackDue, feedback]);

  const openCareer = (key: string) => {
    chooseCareer(key).catch(() => undefined);
    setParams({ career: key });
    window.scrollTo({ top: 0 });
  };
  const backToReport = () => (window.history.state?.idx > 0 ? navigate(-1) : setParams({}));

  const viewCourse = async (m: CourseMatch) => {
    try {
      const res = await getCourseDetails(m.courseId);
      const course = (res?.data ?? res) as Course;
      if (course?.id) {
        setDetail(course);
        window.scrollTo({ top: 0 });
      }
    } catch {
      /* the service shows the error */
    }
  };

  /* ---------------- Render ---------------- */

  if (loadError)
    return (
      <div className="p-5 sm:p-8">
        <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[#B42318]">{loadError}</p>
      </div>
    );
  if (!mine)
    return (
      <div className="flex justify-center items-center h-[300px]">
        <ClipLoader color="#004085" />
      </div>
    );

  const student = { firstname: mine.student.firstname, name: mine.student.name, classLevel: mine.student.classLevel, region: mine.student.region };

  if (!mine.report)
    return (
      <main className="w-full max-w-[960px] mx-auto box-border px-4 py-6 sm:px-8 sm:py-12">
        <StartScreen firstname={mine.student.firstname} oldResult={mine.hasOldResult} />
      </main>
    );

  /* ---------- Course page ---------- */
  if (career) {
    const label = mine.report.writing.careers.find((c) => c.key === career)?.label || matches?.careerLabel || "this career";
    if (detail)
      return (
        <main className="w-full max-w-[1120px] mx-auto box-border px-4 py-6 sm:px-8">
          <Details courseItem={detail} setShowDetails={() => setDetail(null)} />
        </main>
      );
    return (
      <main className="w-full max-w-[1120px] mx-auto box-border px-4 pt-6 pb-20 sm:px-8 sm:pt-7 flex flex-col gap-7 text-[#002650]">
        <div className="flex flex-col gap-3.5">
          <button type="button" onClick={backToReport} className="self-start p-0 bg-transparent text-sm font-semibold text-[#0071ED]">
            ← Back to your career report
          </button>
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div className="flex flex-col gap-1.5">
              <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[28px] sm:text-[34px] font-bold">Courses for {label}</h1>
              {matches && <p className="m-0 text-[15px] text-[#33669D]">{scoreLine(matches, "you")}</p>}
            </div>
            {matches && (
              <button type="button" className={actionBtn} onClick={() => setResultsOpen(true)}>
                Edit results
              </button>
            )}
          </div>
          {matches?.mode === "predicted" && <PredictedBanner />}
        </div>

        {matchState === "loading" && (
          <div className="flex justify-center items-center h-[240px]">
            <ClipLoader color="#004085" />
          </div>
        )}
        {matchState === "error" && (
          <div className="p-6 rounded-2xl bg-white border border-[#DBE4EE] flex flex-col gap-3 items-start">
            <p className="m-0 text-[#B42318]">{matchError}</p>
            <button type="button" className={actionBtn} onClick={() => loadMatches(career)}>
              Try again
            </button>
          </div>
        )}
        {matchState === "noReport" && (
          <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE]">Pick one of the careers on your report to see its courses.</p>
        )}
        {matchState === "needResults" && !resultsOpen && !predictedOpen && (
          <section className="bg-white border border-[#DBE4EE] rounded-2xl p-6 sm:p-8 flex flex-col gap-3 items-start">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Add your results to see courses for {label}</h2>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">We check your subjects and score against every course's requirements. You only do this once.</p>
            <div className="flex flex-wrap gap-3 items-center">
              <button type="button" onClick={() => setResultsOpen(true)} className="h-12 px-6 rounded-xl bg-[#004085] text-white font-bold">
                Add my results
              </button>
              <button type="button" onClick={() => setPredictedOpen(true)} className="bg-transparent text-[15px] font-semibold text-[#0071ED]">
                Don't have WAEC or JAMB results yet?
              </button>
            </div>
          </section>
        )}
        {matches && matchState === "idle" && (
          <CoursesView
            matches={matches}
            region={student.region}
            onView={viewCourse}
            lockedCard={<SubscribeCard m={matches} onSubscribe={() => setPaywallOpen(true)} onAskParent={() => setShareOpen(true)} />}
          />
        )}

        {resultsOpen && (
          <ManageRecord
            setShowModal={setResultsOpen}
            editRecord={null}
            recordList={[]}
            getRecords={() => {
              setResultsOpen(false);
              loadMatches(career);
            }}
            setEditRecord={() => {}}
            recordId={null}
            onNoResults={() => {
              setResultsOpen(false);
              setPredictedOpen(true);
            }}
          />
        )}
        {predictedOpen && (
          <PredictedResultsForm
            career={career}
            careerLabel={label}
            onBack={() => {
              setPredictedOpen(false);
              setResultsOpen(true);
            }}
            onClose={() => setPredictedOpen(false)}
            onSaved={() => {
              setPredictedOpen(false);
              loadMatches(career);
            }}
          />
        )}
        {paywallOpen && (
          <PaywallModal
            onClose={() => setPaywallOpen(false)}
            onUnlocked={() => {
              setPaywallOpen(false);
              toast.success("Your courses are unlocked");
              loadMatches(career);
            }}
          />
        )}
        {shareOpen && <ShareDialog onClose={() => setShareOpen(false)} />}
      </main>
    );
  }

  /* ---------- Report ---------- */
  const shown = past || mine.report;
  const retakeAt = mine.retakeAt;

  return (
    <main className="w-full max-w-[960px] mx-auto box-border px-4 pt-6 pb-24 sm:px-8 sm:pt-8 flex flex-col gap-6 text-[#002650]">
      <div className="flex flex-wrap justify-between items-center gap-3 print:hidden">
        <p className="m-0 text-sm text-[#33669D]">Career survey taken {longDate(shown.createdAt)}</p>
        <div className="relative flex flex-wrap gap-2 items-start">
          <button
            type="button"
            data-past-toggle
            aria-expanded={pastOpen}
            onClick={() => setPastOpen((o) => !o)}
            className={pastOpen ? `${actionBtn} !border-2 !border-[#004085] !bg-[#E6ECF3] !text-[#004085]` : actionBtn}
          >
            <Clock size={16} aria-hidden="true" /> Past reports
          </button>
          <button type="button" className={actionBtn} onClick={() => window.print()}>
            <Printer size={16} aria-hidden="true" /> Print
          </button>
          {retakeAt ? (
            <span className="flex flex-col items-end gap-1.5">
              <button type="button" disabled className={`${actionBtn} !border-dashed !border-[#99B3CE] !bg-[#F2F5F9] !text-[#33669D]`}>
                <RotateCcw size={16} aria-hidden="true" /> Retake on {shortDate(retakeAt)}
              </button>
              <span className="text-xs text-[#33669D]">One retake every 7 days</span>
            </span>
          ) : (
            <Link to="/questionaire" className={`${actionBtn} no-underline`}>
              <RotateCcw size={16} aria-hidden="true" /> Retake survey
            </Link>
          )}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex items-center gap-2 h-11 px-[18px] rounded-[10px] bg-[#004085] text-white text-sm font-semibold hover:bg-[#003366]"
          >
            <Share2 size={16} aria-hidden="true" /> Share with a parent
          </button>
          {pastOpen && (
            <PastReportsPopover
              viewingId={past?.id || mine.report.id}
              onClose={() => setPastOpen(false)}
              onOpen={(r) => {
                setPastOpen(false);
                setParams(r.current ? {} : { report: r.id });
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </div>
      </div>

      {past && (
        <div className="flex flex-wrap gap-3 items-center justify-between px-[18px] py-3.5 rounded-xl bg-[#E6F2FF] print:hidden" role="status">
          <p className="m-0 text-sm">You're looking at your report from {longDate(past.createdAt)}.</p>
          <button type="button" onClick={() => setParams({})} className="bg-transparent text-sm font-semibold text-[#0071ED]">
            Back to my current report
          </button>
        </div>
      )}

      <div ref={careersRef}>
        <ReportView report={shown} student={student} onCareer={past ? undefined : openCareer} />
      </div>

      {feedback !== "hidden" && !past && (
        <FeedbackCard
          firstname={mine.student.firstname}
          sentAlready={feedback === "sent"}
          onSent={() => {
            setFeedback("sent");
            setMine((m) => (m && m.report ? { ...m, report: { ...m.report, feedbackDue: false } } : m));
          }}
          onClose={() => {
            setFeedback("hidden");
            setMine((m) => (m && m.report ? { ...m, report: { ...m.report, feedbackDue: false } } : m));
          }}
        />
      )}

      {shareOpen && <ShareDialog onClose={() => setShareOpen(false)} />}
    </main>
  );
}
