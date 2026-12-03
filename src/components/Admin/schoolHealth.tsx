import type { Health } from "../../services/growth";

/* Health of a partner school, shown with words and an icon, never colour alone. */
const LOOK: Record<Health, { label: string; cls: string; icon: string }> = {
  active: { label: "Active", cls: "bg-[#ECFDF3] text-[#067647]", icon: "M20 6L9 17l-5-5" },
  slowing: { label: "Slowing", cls: "bg-[#FFFAEB] text-[#B54708]", icon: "M5 12h14" },
  attention: { label: "Needs attention", cls: "bg-[#FEF3F2] text-[#B42318]", icon: "M12 8v5M12 17h.01" },
};

export function HealthPill({ health }: { health: Health }) {
  const l = LOOK[health];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${l.cls}`}>
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={l.icon} />
      </svg>
      {l.label}
    </span>
  );
}

export const lastSeenText = (d: string | null) => {
  if (!d) return "not yet";
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
};
