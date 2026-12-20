import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import LogoReversed from "../../assets/brand/aligntraits-logo-reversed.svg";

/*
  Sign in, sign up and password pages (agreed 20 December 2026): the same split layout as
  the school and university portal sign in pages. A navy panel with words for that person,
  the form on white. On a phone the panel becomes a short navy band above the form.
*/
export default function AuthShell({
  eyebrow,
  headline,
  sub,
  points = [],
  foot,
  children,
}: {
  eyebrow: string;
  headline: string;
  sub?: string;
  points?: string[];
  foot?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white text-[#002650] font-[Inter,sans-serif]">
      <aside className="bg-[#004085] text-white px-5 pt-5 pb-6 lg:w-[44%] lg:max-w-[640px] lg:min-h-screen lg:px-12 lg:py-10 flex flex-col gap-3.5 lg:gap-10 lg:justify-between">
        <Link to="/" aria-label="AlignTraits home" className="self-start">
          <img src={LogoReversed} alt="AlignTraits" className="h-6 lg:h-7 w-auto" />
        </Link>
        <div className="flex flex-col gap-3 lg:gap-4 max-w-[460px]">
          <p className="m-0 text-xs lg:text-[13px] font-bold tracking-[0.08em] text-[#F6C648]">{eyebrow}</p>
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] lg:text-[38px] leading-tight font-extrabold">{headline}</h1>
          {sub && <p className="m-0 hidden lg:block text-base leading-relaxed text-white/85">{sub}</p>}
          {points.length > 0 && (
            <ul className="m-0 mt-1.5 hidden lg:flex flex-col gap-2.5 p-0 list-none">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[15px] leading-snug">
                  <Check size={18} strokeWidth={2.5} className="mt-0.5 flex-none text-[#F6C648]" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          )}
        </div>
        {foot && <p className="m-0 hidden lg:block text-[13px] text-white/70">{foot}</p>}
      </aside>
      <main className="flex-1 flex justify-center px-4 py-6 lg:items-center lg:px-6 lg:py-12">
        <div className="w-full max-w-[400px] flex flex-col gap-[18px]">{children}</div>
      </main>
    </div>
  );
}

export const authTitle = "m-0 font-['Fira_Sans',sans-serif] text-2xl lg:text-[28px] font-extrabold text-[#002650]";
export const authLead = "m-0 text-[15px] leading-relaxed text-[#33669D]";
export const authLabel = "flex flex-col gap-1.5 text-sm font-semibold text-[#002650]";
export const authInput =
  "h-[52px] w-full rounded-xl border border-[#DBE4EE] bg-white px-3.5 text-base font-normal text-[#002650] placeholder:text-[#98A2B3] outline-none focus:border-[#0071ED] focus:ring-4 focus:ring-[#0071ED]/15";
export const authButton =
  "h-[52px] w-full rounded-xl bg-[#004085] text-white text-base font-bold flex items-center justify-center hover:bg-[#003366] disabled:opacity-60";
export const authGoogle =
  "h-[52px] w-full rounded-xl border border-[#D0D5DD] bg-white flex items-center justify-center gap-2.5 text-base font-semibold text-[#002650] hover:bg-[#F7F9FC]";
export const authLink = "font-bold text-[#0071ED] no-underline hover:underline bg-transparent p-0";

export function OrLine() {
  return (
    <span className="flex items-center gap-2.5 text-[13px] text-[#33669D]" aria-hidden="true">
      <span className="flex-1 h-px bg-[#DBE4EE]" />
      or
      <span className="flex-1 h-px bg-[#DBE4EE]" />
    </span>
  );
}
