import type { ReactNode } from "react";

/* One message in the middle of a page: no connection, a problem on our side, and what happened to
   a payment (approved designs, 23 Dec 2026). */

const ICONS = {
  offline: { bg: "#EAF0F7", ink: "#004085", art: <path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11.3-3.8M12 20h.01" /> },
  server: { bg: "#FEF6DD", ink: "#94772B", art: (<><path d="M12 8v5M12 16.5h.01" /><circle cx="12" cy="12" r="10" /></>) },
  waiting: { bg: "#EAF0F7", ink: "#004085", art: (<><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>) },
  failed: { bg: "#FEF3F2", ink: "#B42318", art: (<><circle cx="12" cy="12" r="10" /><path d="M15 9l-6 6M9 9l6 6" /></>) },
};

export const mainButton = "flex h-12 w-full items-center justify-center rounded-xl bg-[#004085] text-[15px] font-bold text-white disabled:opacity-60";
export const otherButton = "flex h-12 w-full items-center justify-center rounded-xl border border-[#DBE4EE] bg-white text-[15px] font-semibold text-[#002650]";

export default function StatusCard({ icon, title, children }: { icon: keyof typeof ICONS; title: string; children: ReactNode }) {
  const i = ICONS[icon];
  return (
    <section role="status" className="flex w-full max-w-[440px] flex-col items-center gap-4 rounded-2xl border border-[#DBE4EE] bg-white px-6 py-8 text-center text-[#002650]">
      <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full" style={{ background: i.bg }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke={i.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {i.art}
        </svg>
      </span>
      <h1 className="m-0 text-[24px] font-bold leading-[1.25]" style={{ fontFamily: "'Fira Sans', sans-serif" }}>
        {title}
      </h1>
      {children}
    </section>
  );
}
export const Said = ({ children }: { children: ReactNode }) => <p className="m-0 text-[16px] leading-[1.6] text-[#33669D]">{children}</p>;
