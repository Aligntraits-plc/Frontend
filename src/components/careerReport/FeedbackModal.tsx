import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { sendReportFeedback } from "../../services/careerReport";
import { errorMessage } from "../../services/roles";

/*
  Feedback on the career report: a pop-up with three pages and a thank-you screen
  (agreed 1 December 2026).
    1. How well does this report describe you?  1 to 4. An even scale, so there is no
       middle number to fall back on.
    2. Which part helped most?
    3. Anything that felt wrong? (optional: "Skip and send")
  Closing it (X, Escape, tapping outside or "Not now") just closes it. The page decides
  when it opens and counts each opening, so it comes back on the next visit, up to 3 visits.
*/

export const FEEDBACK_SCALE = 4;
const SCALE_LABELS = ["Not at all", "A little", "Mostly", "Very well"];
const PARTS = ["Personality", "Strengths and growth", "Career paths"];
const PAGES = 3;

type Props = { firstname: string; onClose: () => void; onSent: () => void };

export default function FeedbackModal({ firstname, onClose, onSent }: Props) {
  const [page, setPage] = useState(1); // 1 to 3, then 4 is the thank-you screen
  const [rating, setRating] = useState<number | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const [wrong, setWrong] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDivElement>(null);

  // Move focus into the pop-up, close on Escape, and give focus back when it closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [onClose]);

  const send = async (withNote: boolean) => {
    if (!rating || sending) return;
    setSending(true);
    setError("");
    try {
      await sendReportFeedback({ rating, part, wrong: withNote ? wrong : "" });
      setPage(4);
      onSent();
    } catch (e) {
      setError(errorMessage(e, "We could not send your feedback. Please try again."));
    } finally {
      setSending(false);
    }
  };

  const choice = (on: boolean) =>
    `min-h-[48px] px-4 rounded-xl text-[15px] font-semibold text-left ${
      on ? "border-2 border-[#004085] bg-[#E6ECF3] text-[#004085]" : "border border-[#DBE4EE] bg-white text-[#002650] hover:bg-[#F2F5F9]"
    }`;
  const primary = "h-12 px-6 rounded-xl bg-[#004085] text-white text-[15px] font-bold disabled:opacity-50";
  const quiet = "h-12 px-4 bg-transparent text-[#33669D] text-[15px] font-semibold";

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(0,38,80,0.55)] flex items-end sm:items-center justify-center p-0 sm:p-6 print:hidden" onClick={onClose}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[520px] bg-white rounded-t-[20px] sm:rounded-[20px] border-t-4 border-[#F6C648] p-6 sm:p-8 box-border flex flex-col gap-5 text-[#002650] outline-none"
      >
        <div className="flex justify-between items-start gap-4">
          {page <= PAGES ? (
            <p className="m-0 text-[13px] font-semibold text-[#33669D]">
              Question {page} of {PAGES}
            </p>
          ) : (
            <span />
          )}
          <button type="button" aria-label="Close" onClick={onClose} className="flex-none -mt-1 -mr-1 w-10 h-10 rounded-full bg-[#F2F5F9] flex items-center justify-center">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {page <= PAGES && (
          <div className="flex gap-1.5" aria-hidden="true">
            {Array.from({ length: PAGES }).map((_, i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i < page ? "bg-[#004085]" : "bg-[#E6ECF3]"}`} />
            ))}
          </div>
        )}

        {page === 1 && (
          <>
            <h2 id="feedback-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] leading-snug font-bold">
              How well does this report describe you?
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-labelledby="feedback-title">
              {SCALE_LABELS.map((label, i) => {
                const n = i + 1;
                return (
                  <button key={n} type="button" role="radio" aria-checked={rating === n} onClick={() => setRating(n)} className={`${choice(rating === n)} flex flex-col items-center justify-center py-3 text-center`}>
                    <span className="text-xl font-bold">{n}</span>
                    <span className="text-xs font-medium">{label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between items-center gap-3">
              <button type="button" onClick={onClose} className={quiet}>
                Not now
              </button>
              <button type="button" disabled={!rating} onClick={() => setPage(2)} className={primary}>
                Next
              </button>
            </div>
          </>
        )}

        {page === 2 && (
          <>
            <h2 id="feedback-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] leading-snug font-bold">
              Which part helped you most?
            </h2>
            <div className="flex flex-col gap-2" role="radiogroup" aria-labelledby="feedback-title">
              {PARTS.map((p) => (
                <button key={p} type="button" role="radio" aria-checked={part === p} onClick={() => setPart(p)} className={choice(part === p)}>
                  {p}
                </button>
              ))}
            </div>
            <div className="flex justify-between items-center gap-3">
              <button type="button" onClick={() => setPage(1)} className={quiet}>
                Back
              </button>
              <button type="button" disabled={!part} onClick={() => setPage(3)} className={primary}>
                Next
              </button>
            </div>
          </>
        )}

        {page === 3 && (
          <>
            <h2 id="feedback-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] leading-snug font-bold">
              Anything that felt wrong?
            </h2>
            <label htmlFor="feedback-wrong" className="-mt-2 text-sm text-[#33669D]">
              Optional. For example, a strength that doesn't sound like you.
            </label>
            <textarea
              id="feedback-wrong"
              rows={4}
              maxLength={1000}
              value={wrong}
              onChange={(e) => setWrong(e.target.value)}
              className="box-border w-full border border-[#DBE4EE] rounded-xl px-3.5 py-3 text-[15px] text-[#002650] resize-y"
            />
            {error && (
              <p role="alert" className="m-0 text-sm text-[#B42318]">
                {error}
              </p>
            )}
            <div className="flex flex-wrap justify-between items-center gap-3">
              <button type="button" onClick={() => setPage(2)} className={quiet}>
                Back
              </button>
              <div className="flex items-center gap-2">
                {!wrong.trim() && (
                  <button type="button" disabled={sending} onClick={() => send(false)} className={quiet}>
                    Skip and send
                  </button>
                )}
                {wrong.trim() && (
                  <button type="button" disabled={sending} onClick={() => send(true)} className={primary}>
                    {sending ? "Sending..." : "Send feedback"}
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {page === 4 && (
          <div className="flex flex-col items-center text-center gap-3 py-2" role="status">
            <span className="w-14 h-14 rounded-full bg-[#E8F5EE] flex items-center justify-center">
              <Check size={28} color="#1B7F4D" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <h2 id="feedback-title" className="m-0 font-['Fira_Sans',sans-serif] text-[24px] font-bold">
              Thank you{firstname ? `, ${firstname}` : ""}
            </h2>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">We read every answer. Your feedback shapes the next version of the report for every student.</p>
            <button type="button" onClick={onClose} className={`${primary} mt-2 w-full sm:w-auto`}>
              Back to my report
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
