import { useNavigate } from "react-router-dom";
import { markCourseChangesSeen } from "../../services/careerReport";

/*
  "This course changed" (22 Dec 2026, from the approved design). Shown to a student when a course
  they saved, or were suggested, changed: on the dashboard (with "Not now") and at the top of the
  course page. "Re-check my matches" opens their matches and hides the note until the next change.
*/
export const changedDay = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const MATCHES = "/dashboard/school";
/** "tuition", "tuition and cut-off", "tuition, cut-off and UTME subjects". */
export const listWords = (l: string[]) => (l.length <= 1 ? l[0] || "" : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);

export function CourseChangedNote({
  title,
  text,
  onDismiss,
  compact = false,
}: {
  title: string;
  text: string;
  onDismiss?: () => void;
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const recheck = async () => {
    await markCourseChangesSeen().catch(() => undefined);
    navigate(MATCHES);
  };
  return (
    <div role="status" className="flex flex-col gap-2.5 rounded-2xl border border-[#F6E3A8] bg-[#FFFBF0] px-4 py-4">
      <span className={`${compact ? "text-[15px]" : "text-[16px]"} font-bold text-[#002650]`}>{title}</span>
      <span className="text-[14px] leading-[21px] text-[#344054]">{text}</span>
      <span className="flex flex-wrap items-center gap-3">
        {compact ? (
          <button type="button" onClick={recheck} className="min-h-[44px] text-left text-[14px] font-bold text-[#004085] underline-offset-2 hover:underline">
            Re-check my matches
          </button>
        ) : (
          <button type="button" onClick={recheck} className="inline-flex min-h-[44px] items-center rounded-xl bg-[#004085] px-4 text-[15px] font-bold text-white hover:bg-[#003366]">
            Re-check my matches
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={async () => {
              await markCourseChangesSeen().catch(() => undefined);
              onDismiss();
            }}
            className="min-h-[44px] px-1 text-[14px] font-semibold text-[#004085]"
          >
            Not now
          </button>
        )}
      </span>
    </div>
  );
}

/** The small tag on a saved course that changed. */
export function ChangedTag({ at }: { at: string }) {
  return <span className="inline-flex shrink-0 items-center rounded-full bg-[#FDF3D7] px-2.5 py-0.5 text-[12px] font-bold text-[#6B4A00]">Changed {changedDay(at)}</span>;
}
