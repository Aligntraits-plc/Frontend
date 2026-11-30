import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "react-toastify";
import { sendReportFeedback, skipReportFeedback } from "../../services/careerReport";
import { errorMessage } from "../../services/roles";

/* Three questions at the end of the report. The page shows it 45 seconds after the
   student reaches the careers, once per report, and once more after "Not now". */

const PARTS = ["Personality", "Strengths and growth", "Career paths"];

export default function FeedbackCard({ firstname, onClose, onSent, sentAlready = false }: { firstname: string; onClose: () => void; onSent?: () => void; sentAlready?: boolean }) {
  const [rating, setRating] = useState<number | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const [wrong, setWrong] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(sentAlready);

  const send = async () => {
    if (!rating || sending) return;
    setSending(true);
    try {
      await sendReportFeedback({ rating, part, wrong });
      setSent(true);
      onSent?.();
    } catch (e) {
      toast.error(errorMessage(e, "We could not send your feedback. Please try again."));
    } finally {
      setSending(false);
    }
  };

  const notNow = () => {
    skipReportFeedback().catch(() => undefined);
    onClose();
  };

  const pill = (on: boolean) =>
    `h-11 rounded-[10px] text-[15px] font-semibold ${on ? "border-2 border-[#004085] bg-[#E6ECF3] text-[#004085]" : "border border-[#DBE4EE] bg-white text-[#002650] hover:bg-[#F2F5F9]"}`;

  return (
    <section
      aria-label="Feedback on this report"
      className="print:hidden box-border w-full bg-white border border-[#DBE4EE] border-t-4 border-t-[#F6C648] rounded-2xl px-5 py-6 sm:px-8 sm:py-7 text-[#002650]"
    >
      {sent ? (
        <div className="flex gap-4 items-start py-2" role="status">
          <span className="flex-none w-12 h-12 rounded-full bg-[#E8F5EE] flex items-center justify-center">
            <Check size={24} color="#1B7F4D" strokeWidth={2.5} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Thank you{firstname ? `, ${firstname}` : ""}</h2>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">We read every answer. Your feedback shapes the next version of the report for every student.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-[22px]">
          <div className="flex flex-col gap-1.5">
            <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">Did this report get you right?</h2>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">Three quick questions. Your answers help us make every student's report better.</p>
          </div>
          <fieldset className="m-0 p-0 border-0 flex flex-col gap-2.5">
            <legend className="p-0 mb-2.5 text-[15px] font-semibold">1. How well does this report describe you?</legend>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-pressed={rating === n} onClick={() => setRating(n)} className={pill(rating === n)}>
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[13px] text-[#33669D]">
              <span>Not at all</span>
              <span>Very well</span>
            </div>
          </fieldset>
          <fieldset className="m-0 p-0 border-0">
            <legend className="p-0 mb-2.5 text-[15px] font-semibold">2. Which part helped most?</legend>
            <div className="flex flex-wrap gap-2">
              {PARTS.map((p) => (
                <button key={p} type="button" aria-pressed={part === p} onClick={() => setPart(part === p ? null : p)} className={`${pill(part === p)} px-4 rounded-full`}>
                  {p}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-2">
            <label htmlFor="fb-wrong" className="text-[15px] font-semibold">
              3. Anything that felt wrong? <span className="font-normal text-[#33669D]">(optional)</span>
            </label>
            <textarea
              id="fb-wrong"
              rows={3}
              maxLength={1000}
              value={wrong}
              onChange={(e) => setWrong(e.target.value)}
              placeholder="For example, a strength that doesn't sound like you"
              className="box-border w-full border border-[#DBE4EE] rounded-[10px] px-3.5 py-3 text-[15px] text-[#002650] resize-y"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={send}
              disabled={!rating || sending}
              className="h-12 px-6 rounded-[10px] bg-[#004085] text-white text-[15px] font-semibold disabled:opacity-50"
            >
              {sending ? "Sending..." : "Send feedback"}
            </button>
            <button type="button" onClick={notNow} className="h-12 px-4 bg-transparent text-[#33669D] text-[15px] font-semibold">
              Not now
            </button>
          </div>
          {!rating && <p className="m-0 -mt-3 text-[13px] text-[#33669D]">Pick a number for question 1 to send.</p>}
        </div>
      )}
    </section>
  );
}
