import { useEffect, useRef, useState } from "react";
import { ChevronRight, Search, X } from "lucide-react";
import { getCareersToAdd, type AddedCareer } from "../../services/careerReport";

/*
  "Add a career" on the student's report (23 December 2026): every career AlignTraits has
  courses for that is not on the report, A to Z, with search. A sheet from the bottom on a
  phone and a pop-up in the middle on a computer, like the feedback pop-up.
  Tapping a career adds it and opens its courses (the report page does both).
*/

type Props = {
  /** Adds the career. Resolves false when it could not be added, so the list can be used again. */
  onPick: (career: AddedCareer) => Promise<boolean>;
  onClose: () => void;
};

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export default function AddCareerSheet({ onPick, onClose }: Props) {
  const [list, setList] = useState<AddedCareer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<string | null>(null);
  const dialog = useRef<HTMLDivElement>(null);

  const load = () => {
    setFailed(false);
    getCareersToAdd()
      .then(setList)
      .catch(() => setFailed(true));
  };
  useEffect(load, []);

  // Move focus into the sheet, keep Tab inside it, close on Escape, and give focus back when it closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !dialog.current) return;
      const stops = Array.from(dialog.current.querySelectorAll<HTMLElement>("button:not([disabled]), input"));
      if (!stops.length) return;
      const [first, last] = [stops[0], stops[stops.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = scroll;
      before?.focus?.();
    };
    // Runs once when the sheet opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = async (c: AddedCareer) => {
    if (adding) return;
    setAdding(c.key);
    if (!(await onPick(c))) setAdding(null);
  };

  const q = plain(query.trim());
  const shown = (list || []).filter((c) => plain(c.label).includes(q));

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(16,24,40,0.55)] flex items-end sm:items-center justify-center p-0 sm:p-6 print:hidden" onClick={onClose}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-career-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-[520px] h-[76vh] sm:h-[640px] max-h-full bg-white rounded-t-[22px] sm:rounded-[20px] px-[18px] pt-3 sm:px-7 sm:pt-6 box-border flex flex-col gap-3.5 text-[#002650] outline-none overflow-hidden"
      >
        <span aria-hidden="true" className="sm:hidden flex-none self-center w-10 h-[5px] rounded-full bg-[#D0D5DD]" />
        <div className="flex-none flex justify-between items-center gap-4">
          <h2 id="add-career-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-extrabold">
            Add a career
          </h2>
          <button type="button" aria-label="Close" onClick={onClose} className="flex-none -mr-2.5 w-11 h-11 flex items-center justify-center bg-transparent text-[#475467]">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <label className="flex-none flex items-center gap-2.5 h-12 px-3.5 rounded-[10px] border border-[#D0D5DD] bg-white focus-within:border-[#004085]">
          <Search size={18} aria-hidden="true" className="flex-none text-[#667085]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search careers"
            aria-label="Search careers"
            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-[#002650] outline-none placeholder:text-[#98A2B3]"
          />
        </label>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-6" aria-busy={!list && !failed}>
          {failed ? (
            <div className="py-6 flex flex-col items-start gap-3">
              <p className="m-0 text-[15px] text-[#B42318]">We could not load the careers. Check your connection and try again.</p>
              <button type="button" onClick={load} className="min-h-[44px] bg-transparent p-0 text-[15px] font-semibold text-[#0071ED]">
                Try again
              </button>
            </div>
          ) : !list ? (
            <div aria-hidden="true">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-[52px] border-t border-[#EEF2F6] flex items-center">
                  <span className="h-4 w-40 rounded bg-[#F2F5F9] animate-pulse" />
                </div>
              ))}
            </div>
          ) : shown.length ? (
            <ul className="m-0 p-0 list-none">
              {shown.map((c) => (
                <li key={c.key} className="border-t border-[#EEF2F6]">
                  <button
                    type="button"
                    disabled={!!adding}
                    onClick={() => pick(c)}
                    className="w-full min-h-[52px] px-1 flex justify-between items-center gap-3 bg-transparent text-left text-base text-[#002650] hover:bg-[#F7F9FC] disabled:opacity-60"
                  >
                    {c.label}
                    {adding === c.key ? (
                      <span className="text-sm text-[#33669D]">Adding...</span>
                    ) : (
                      <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" className="flex-none text-[#98A2B3]" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="m-0 py-6 text-[15px] leading-relaxed text-[#33669D]">
              {list.length ? `No career matches "${query.trim()}".` : "Every career is already on your report."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
