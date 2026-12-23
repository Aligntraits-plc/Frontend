import { useEffect, useRef, type ReactNode } from "react";
import { FiCalendar, FiChevronDown, FiX } from "react-icons/fi";
import { PERIODS, type PayRow, type PayState, type Period, type Sync } from "../../../services/adminFinance";
import { Pill } from "../kit";

/* Shared pieces of the Finance page (approved design, 23 Dec 2026). */

/** ₦3,700, or ₦155.50 when there are kobo and `kobo` is set. */
export const naira = (n: number, kobo = false) =>
  `${n < 0 ? "-" : ""}₦${Math.abs(n).toLocaleString("en-NG", kobo && Math.round(n * 100) % 100 !== 0 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`;
export const money = (p: { amount: number; currency: string }) => (p.currency === "NGN" ? naira(p.amount) : `${p.currency} ${p.amount.toLocaleString("en-NG")}`);
export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-NG")} ${n === 1 ? one : many}`;

const LAGOS = { timeZone: "Africa/Lagos" } as const;
/** "23 Dec", or "23 Dec 2026". Chrome writes "Sept" in en-GB, so the month comes from en-US. */
export const dateText = (iso: string, year = false) => {
  const d = new Date(iso);
  return `${d.toLocaleDateString("en-GB", { ...LAGOS, day: "numeric" })} ${d.toLocaleDateString("en-US", { ...LAGOS, month: "short" })}${year ? ` ${d.toLocaleDateString("en-GB", { ...LAGOS, year: "numeric" })}` : ""}`;
};
/** "4:12 p.m." */
export const timeText = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { ...LAGOS, hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?AM$/, " a.m.").replace(/\s?PM$/, " p.m.");
export const whenText = (iso: string) => `${dateText(iso, new Date(iso).getFullYear() !== new Date().getFullYear())}, ${timeText(iso)}`;
export const weekday = (iso: string) => `${new Date(iso).toLocaleDateString("en-US", { ...LAGOS, weekday: "short" })} ${dateText(iso)}`;
export const todayLagos = () => new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10);

export const paidWith = (channel: string | null) => (channel === "card" ? "Card" : channel && /bank|nuban|transfer/.test(channel) ? "Bank transfer" : channel ? channel.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) : "Not known");

const STATE: Record<PayState, { label: string; tone: "green" | "gold" | "red" | "grey" }> = {
  paid: { label: "Paid", tone: "green" },
  part_refunded: { label: "Part refunded", tone: "grey" },
  refunded: { label: "Refunded", tone: "grey" },
  stuck: { label: "Paid, plan not on", tone: "red" },
  waiting: { label: "Waiting", tone: "gold" },
  failed: { label: "Not paid", tone: "grey" },
  left: { label: "Not paid", tone: "grey" },
  unmatched: { label: "Not in our records", tone: "red" },
};
export const StatePill = ({ p }: { p: Pick<PayRow, "state" | "kind"> }) => <Pill tone={STATE[p.state].tone}>{p.state === "stuck" && p.kind === "school" ? "Paid, no code yet" : STATE[p.state].label}</Pill>;

export function PeriodPicker({ value, label, onChange }: { value: Period; label?: string; onChange: (p: Period) => void }) {
  const name = PERIODS.find((p) => p.value === value)?.label;
  return (
    <label className="relative inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3.5 text-[14px] font-semibold text-[#344054] focus-within:ring-2 focus-within:ring-[#004085]/30 sm:h-9 sm:w-auto">
      <FiCalendar className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <span className="truncate">
        {name}
        {label && value !== "all" ? `, ${label}` : ""}
      </span>
      <FiChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
      <select aria-label="Period" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" value={value} onChange={(e) => onChange(e.target.value as Period)}>
        {PERIODS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Says when the Paystack figures may be behind. Nothing shows when all is well. */
export function SyncNote({ sync, missing = 0 }: { sync?: Sync; missing?: number }) {
  if (!sync) return null;
  if (sync.reading) return <Note>Reading your payments from Paystack. The first time can take a minute or two. This page updates by itself.</Note>;
  if (sync.failed) return <Note>We could not reach Paystack{sync.at ? `, so fees, refunds and new payments since ${whenText(sync.at)} may be missing` : ", so fees and refunds are not shown yet"}.</Note>;
  if (missing > 0) return <Note>Paystack has no fee for {count(missing, "older payment")}, so the fees shown may be a little low.</Note>;
  return null;
}
const Note = ({ children }: { children: ReactNode }) => (
  <p role="status" className="m-0 rounded-xl bg-[#FEF6DD] px-4 py-3 text-[14px] leading-[21px] text-[#6B4E00]">
    {children}
  </p>
);

/** Closes on Escape, keeps the keyboard inside, and gives the focus back afterwards. */
export function useDialog(onClose: () => void, busy = false) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef({ onClose, busy });
  state.current = { onClose, busy };
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const inside = () => Array.from(box.current?.querySelectorAll<HTMLElement>("button, a[href], input, select, textarea") || []).filter((e) => !(e as HTMLButtonElement).disabled);
    (box.current?.querySelector<HTMLElement>("[data-first]") || box.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !state.current.busy) state.current.onClose();
      if (e.key !== "Tab") return;
      const all = inside();
      if (!all.length) return;
      const [first, last] = [all[0], all[all.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, []);
  return box;
}

export const CloseButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" onClick={onClick} aria-label="Close" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#002650] hover:bg-[#F2F4F7]">
    <FiX className="h-5 w-5" />
  </button>
);

export function Dialog({ title, onClose, busy, children }: { title: string; onClose: () => void; busy?: boolean; children: ReactNode }) {
  const box = useDialog(onClose, busy);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[rgba(16,24,40,0.45)] sm:items-center sm:p-4" onClick={() => !busy && onClose()}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-[480px] flex-col gap-4 overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl outline-none sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-[18px] font-semibold text-[#101828]">{title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        {children}
      </div>
    </div>
  );
}

export const Fact = ({ label, children, sub }: { label: string; children: ReactNode; sub?: ReactNode }) => (
  <div className="flex justify-between gap-3 border-t border-[#EAECF0] py-[11px] text-[14px] leading-[20px]">
    <span className="shrink-0 text-[#475467]">{label}</span>
    <span className="flex min-w-0 flex-col text-right">
      <strong className="break-words font-semibold text-[#101828]">{children}</strong>
      {sub && <span className="break-words text-[12px] text-[#667085]">{sub}</span>}
    </span>
  </div>
);
