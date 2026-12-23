import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { useAuth } from "../../../contexts/useAuth";
import { upDateUserProfile } from "../../../services/auth.service";
import { getMyReport, type MyReport } from "../../../services/careerReport";
import StartScreen from "./StartScreen";
import ReportScreen from "./ReportScreen";
import CoursesScreen from "./CoursesScreen";

/*
  Career path (/dashboard/career-pathway), rebuilt 23 November to 1 December 2026.

    no survey yet         -> StartScreen ("Start the survey")
    old survey only       -> StartScreen asking them to take the new one
    survey done           -> ReportScreen, the personality report
    ?career=IT            -> CoursesScreen for that career
                             (no results yet: an explainer leading to the results pages)
    ?report=<id>          -> ReportScreen showing a past report

  The career and the past report live in the address, so the phone's back button
  steps back through the flow. Adding results happens on its own pages:
    /dashboard/career-pathway/results?career=IT     AddResultsPage
    /dashboard/career-pathway/predicted?career=IT   PredictedResultsPage
*/

export default function CareerPathPage() {
  const { setPageDesc, token, user } = useAuth();
  const [params] = useSearchParams();
  const career = params.get("career");

  const [mine, setMine] = useState<MyReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setPageDesc({ title: "Career path", desc: "Your personality report, careers that suit you and courses you can apply for." });
    // The old dashboard nudged students to this page until they opened it once.
    if (user && !user.isCareerPathChecked && token) upDateUserProfile({ isCareerPathChecked: true }, token).catch(() => undefined);
    getMyReport()
      .then(setMine)
      .catch(() => setError("We could not load your career report. Check your connection and try again."));
    // Runs once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error)
    return (
      <div className="p-5 sm:p-8">
        <p className="m-0 p-6 rounded-2xl bg-white border border-[#DBE4EE] text-[#B42318]">{error}</p>
      </div>
    );
  if (!mine)
    return (
      <div className="flex justify-center items-center h-[300px]">
        <ClipLoader color="#004085" />
      </div>
    );
  if (!mine.report) return <StartScreen firstname={mine.student.firstname} oldResult={mine.hasOldResult} />;
  if (career) return <CoursesScreen career={career} mine={mine} />;
  return (
    <ReportScreen
      mine={mine}
      onReport={(report) => setMine((m) => (m?.report ? { ...m, report: { ...report, feedbackDue: m.report.feedbackDue } } : m))}
      onFeedbackDone={() => setMine((m) => (m?.report ? { ...m, report: { ...m.report, feedbackDue: false } } : m))}
    />
  );
}
