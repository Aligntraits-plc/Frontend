import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getMyReports, longDate, type PastReport } from "../../services/careerReport";

/* The list of a student's reports, newest first. Used in the Past reports pop-over on the
   Career path page and on Profile and settings, My reports. */

export function usePastReports() {
  const [list, setList] = useState<PastReport[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getMyReports()
      .then(setList)
      .catch(() => setError("We could not load your past reports."));
  }, []);
  return { list, error };
}

const summary = (r: PastReport) =>
  r.old
    ? `Old career survey · no personality report${r.careers?.length ? ` · ${r.careers.join(", ")}` : ""}`
    : [r.strongest, r.chosenCareer ? `chose ${r.chosenCareer}` : null].filter(Boolean).join(" · ");

export function PastReportList({ list, onOpen, viewingId }: { list: PastReport[]; onOpen: (r: PastReport) => void; viewingId?: string | null }) {
  if (list.length === 0) return <p className="m-0 p-3.5 text-sm text-[#33669D]">No reports yet.</p>;
  return (
    <ul className="m-0 p-0 list-none flex flex-col gap-1">
      {list.map((r) => {
        const on = viewingId ? viewingId === r.id : r.current;
        const body = (
          <>
            <span className="text-[15px] font-semibold">{longDate(r.createdAt)}</span>
            {r.current ? (
              <span className="text-xs font-bold text-[#004085]">CURRENT</span>
            ) : r.old ? (
              <span />
            ) : (
              <span className="text-[13px] text-[#0071ED]">View</span>
            )}
            <span className="col-span-2 text-sm text-[#33669D]">{summary(r)}</span>
          </>
        );
        const cls = `grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 p-3.5 rounded-[10px] text-left w-full text-[#002650] ${on ? "bg-[#E6ECF3]" : "bg-transparent"}`;
        return (
          <li key={r.id}>
            {r.old ? (
              <div className={cls}>{body}</div>
            ) : (
              <button type="button" onClick={() => onOpen(r)} className={`${cls} hover:bg-[#F2F5F9]`} aria-current={on ? "true" : undefined}>
                {body}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function PastReportsPopover({ onOpen, onClose, viewingId }: { onOpen: (r: PastReport) => void; onClose: () => void; viewingId?: string | null }) {
  const { list, error } = usePastReports();
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-past-toggle]")) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);
  return (
    <section
      ref={ref}
      aria-label="Past reports"
      className="absolute z-30 right-0 top-[52px] w-[min(440px,calc(100vw-32px))] bg-white border border-[#DBE4EE] rounded-[14px] shadow-[0_12px_32px_rgba(0,38,80,0.14)] p-5 flex flex-col gap-1 text-[#002650]"
    >
      <p className="m-0 mb-2 font-['Fira_Sans',sans-serif] text-lg font-bold">Past reports</p>
      {error ? (
        <p className="m-0 text-sm text-[#B42318]">{error}</p>
      ) : !list ? (
        <p className="m-0 text-sm text-[#33669D]">Loading...</p>
      ) : (
        <PastReportList list={list.slice(0, 5)} onOpen={onOpen} viewingId={viewingId} />
      )}
      <Link to="/dashboard/settings/reports" className="mt-2 pt-3 border-t border-[#DBE4EE] text-sm font-semibold text-[#0071ED] no-underline">
        See all in Profile and settings, My reports
      </Link>
    </section>
  );
}
