/* An on/off switch for admin pages (20 Dec 2026, shared since 21 Dec). */
export default function Switch({ on, busy, onChange, label }: { on: boolean; busy?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={busy}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#004085]/25 disabled:opacity-60 ${on ? "bg-[#1B7F4D]" : "bg-[#D0D5DD]"}`}
    >
      <span className={`h-[22px] w-[22px] rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}
