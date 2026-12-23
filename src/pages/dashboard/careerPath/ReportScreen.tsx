import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Clock, Printer, RotateCcw, Share2 } from "lucide-react";
import { toast } from "react-toastify";
import { addCareer, chooseCareer, getPastReport, getSavedCourses, longDate, removeCareer, shortDate, type AddedCareer, type CareerReport, type MyReport, type SavedCourses } from "../../../services/careerReport";
import { getParentLink } from "../../../services/roles";
import ReportView from "../../../components/careerReport/ReportView";
import FeedbackModal from "../../../components/careerReport/FeedbackModal";
import AddCareerSheet from "../../../components/careerReport/AddCareerSheet";
import PastReportsPopover from "../../../components/careerReport/PastReports";
import { AdmissionReport, CoursesQr } from "../../../components/careerReport/AdmissionReport";
import { ui } from "../../../components/careerReport/ui";
import ShareDialog from "../../../components/report/ShareDialog";
import { useFeedbackPrompt } from "./useFeedbackPrompt";

/*
  The student's personality report, with its actions:
    Past reports (pop-over), Print, Retake (locked for 7 days) and Share with a parent.
  Tapping a career opens its courses (?career=IT). "Add a career" lists the ones not suggested;
  tapping one keeps it on the report and opens its courses. The feedback pop-up opens on its own
  (see useFeedbackPrompt).

  Print: the career report plus the course recommendation. With results and a
  subscription that is the Admission report (the three saved courses); otherwise a QR
  code to the student's report link, which works for 30 days and then goes to aligntraits.com.
*/

type PrintJob = { saved: SavedCourses; link: string | null };

export default function ReportScreen({ mine, onFeedbackDone, onReport }: { mine: MyReport; onFeedbackDone: () => void; onReport: (r: CareerReport) => void }) {
  const [params, setParams] = useSearchParams();
  const pastId = params.get("report");
  const current = mine.report!;

  const [past, setPast] = useState<CareerReport | null>(null);
  const [pastOpen, setPastOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [printJob, setPrintJob] = useState<PrintJob | null>(null);
  const [printing, setPrinting] = useState(false); // waiting for data or the QR image
  const feedback = useFeedbackPrompt(past ? null : current.id, current.feedbackDue, "#careers-title");

  // A past report named in the address.
  useEffect(() => {
    if (!pastId || pastId === current.id) {
      setPast(null);
      return;
    }
    getPastReport(pastId)
      .then(setPast)
      .catch(() => {
        toast.error("We could not open that report.");
        setParams({}, { replace: true });
      });
  }, [pastId, current.id, setParams]);

  const openCareer = (key: string) => {
    chooseCareer(key).catch(() => undefined); // remembered for the counsellor and for tap-rate figures
    setParams({ career: key });
    window.scrollTo({ top: 0 });
  };

  const add = async (c: AddedCareer) => {
    try {
      onReport(await addCareer(c.key));
      setAddOpen(false);
      openCareer(c.key);
      return true;
    } catch {
      toast.error("We could not add that career. Please try again.");
      return false;
    }
  };
  const remove = (key: string) =>
    removeCareer(key)
      .then(onReport)
      .catch(() => toast.error("We could not remove that career. Please try again."));

  /* ---------- Print ---------- */
  const startPrint = async () => {
    if (printing) return;
    setPrinting(true);
    try {
      const saved = await getSavedCourses();
      // Only fetch a report link when the QR code is needed.
      const link = saved.status === "ready" ? null : (await getParentLink()).link;
      setPrintJob({ saved, link });
    } catch {
      setPrinting(false);
      toast.error("We could not prepare the printout. Please try again.");
    }
  };
  // Courses print as soon as they render; the QR code calls this once its image exists.
  const printNow = useCallback(() => {
    requestAnimationFrame(() => {
      window.print();
      setPrinting(false);
    });
  }, []);
  useEffect(() => {
    if (printing && printJob?.saved.status === "ready") printNow();
  }, [printing, printJob, printNow]);

  const printExtra = printJob ? (
    printJob.saved.status === "ready" ? (
      <AdmissionReport saved={printJob.saved} who="you" />
    ) : printJob.link ? (
      <CoursesQr link={printJob.link} who="you" onReady={printing ? printNow : undefined} />
    ) : null
  ) : null;

  const shown = past || current;
  const student = { firstname: mine.student.firstname, name: mine.student.name, classLevel: mine.student.classLevel, region: mine.student.region };

  return (
    <main className={`${ui.page} max-w-[960px] flex flex-col gap-6`}>
      {/* Actions */}
      <div className="flex flex-wrap justify-between items-center gap-3 print:hidden">
        <p className="m-0 text-sm text-[#33669D]">Career survey taken {longDate(shown.createdAt)}</p>
        <div className="relative flex flex-wrap gap-2 items-start">
          <button
            type="button"
            data-past-toggle
            aria-expanded={pastOpen}
            onClick={() => setPastOpen((o) => !o)}
            className={pastOpen ? `${ui.btnSecondary} !border-2 !border-[#004085] !bg-[#E6ECF3] !text-[#004085]` : ui.btnSecondary}
          >
            <Clock size={16} aria-hidden="true" /> Past reports
          </button>
          <button type="button" className={ui.btnSecondary} onClick={startPrint} disabled={printing}>
            <Printer size={16} aria-hidden="true" /> {printing ? "Preparing..." : "Print"}
          </button>
          {mine.retakeAt ? (
            <span className="flex flex-col items-end gap-1.5">
              <button type="button" disabled className={`${ui.btnSecondary} !border-dashed !border-[#99B3CE] !bg-[#F2F5F9] !text-[#33669D]`}>
                <RotateCcw size={16} aria-hidden="true" /> Retake on {shortDate(mine.retakeAt)}
              </button>
              <span className="text-xs text-[#33669D]">One retake every 7 days</span>
            </span>
          ) : (
            <Link to="/questionaire" className={`${ui.btnSecondary} no-underline`}>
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
              viewingId={shown.id}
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
          <button type="button" onClick={() => setParams({})} className={`${ui.link} text-sm`}>
            Back to my current report
          </button>
        </div>
      )}

      <ReportView
        report={shown}
        student={student}
        onCareer={past ? undefined : openCareer}
        onAddCareer={past ? undefined : () => setAddOpen(true)}
        onRemoveCareer={past ? undefined : remove}
        printExtra={printExtra}
      />

      {feedback.open && !addOpen && (
        <FeedbackModal
          firstname={mine.student.firstname}
          onSent={onFeedbackDone}
          onClose={() => {
            feedback.close();
            onFeedbackDone(); // not again this visit
          }}
        />
      )}
      {addOpen && <AddCareerSheet onPick={add} onClose={() => setAddOpen(false)} />}
      {shareOpen && <ShareDialog onClose={() => setShareOpen(false)} />}
    </main>
  );
}
