import { SCALE } from "../../data/personality";

/* One statement from part 1 of the survey, with the five answers as large rows
   (easy to tap on a phone). Used by the student survey and the counsellor's survey link. */
export default function PersonalityStep({
  text,
  value,
  onChange,
}: {
  text: string;
  value: number | undefined;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="m-0 text-sm text-[#33669D]">How much is this like you?</p>
        <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[24px] sm:text-[28px] leading-snug font-bold text-[#002650]">{text}</h2>
      </div>
      <div role="radiogroup" aria-label="How much is this like you?" className="flex flex-col gap-2.5">
        {SCALE.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`flex items-center gap-3.5 min-h-[56px] px-[18px] rounded-xl text-left text-base font-medium text-[#002650] ${
                on ? "border-2 border-[#004085] bg-[#E6ECF3]" : "border border-[#DBE4EE] bg-white hover:bg-[#F2F5F9]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex-none w-5 h-5 rounded-full box-border ${on ? "border-[6px] border-[#004085] bg-white" : "border-2 border-[#99B3CE]"}`}
              />
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** The two-part progress bar at the top of the survey. */
export function SurveyProgress({ part, index, total }: { part: 1 | 2; index: number; total: number }) {
  const pct = Math.round(((index + 1) / total) * 100);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <p className="m-0 text-sm font-semibold text-[#33669D]">
          {index + 1} of {total}
        </p>
      </div>
      <div className="grid grid-cols-[15fr_14fr] gap-1.5">
        <div className="flex flex-col gap-1.5">
          <div className="h-1.5 rounded bg-[#E6ECF3]">
            <div className="h-1.5 rounded bg-[#004085]" style={{ width: part === 1 ? `${pct}%` : "100%" }} />
          </div>
          <span className={`text-xs ${part === 1 ? "font-semibold text-[#004085]" : "text-[#33669D]"}`}>Part 1 · About you</span>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="h-1.5 rounded bg-[#E6ECF3]">
            <div className="h-1.5 rounded bg-[#004085]" style={{ width: part === 2 ? `${pct}%` : "0%" }} />
          </div>
          <span className={`text-xs ${part === 2 ? "font-semibold text-[#004085]" : "text-[#33669D]"}`}>Part 2 · What you enjoy</span>
        </div>
      </div>
    </div>
  );
}
