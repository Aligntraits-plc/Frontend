/*
  Shared Tailwind class names for the Career path screens, so buttons, cards and
  headings look the same everywhere. Colours are the AlignTraits brand shades:
    navy #004085 (actions), ink #002650 (text), muted #33669D, line #DBE4EE,
    surface #F2F5F9, link #0071ED, gold #F6C648 (pay and highlight).
*/

export const ui = {
  /** Page wrapper inside the dashboard. */
  page: "w-full mx-auto box-border px-4 pt-6 pb-24 sm:px-8 sm:pt-8 text-[#002650]",
  card: "bg-white border border-[#DBE4EE] rounded-2xl",
  h1: "m-0 font-['Fira_Sans',sans-serif] text-[28px] sm:text-[34px] leading-tight font-bold",
  h2: "m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[24px] leading-snug font-bold",
  muted: "text-[15px] leading-relaxed text-[#33669D]",
  backLink: "self-start p-0 bg-transparent text-sm font-semibold text-[#0071ED] hover:underline",
  link: "bg-transparent p-0 text-[15px] font-semibold text-[#0071ED] hover:underline",
  btnPrimary:
    "inline-flex items-center justify-center gap-2 h-12 px-6 rounded-xl bg-[#004085] text-white text-[15px] font-bold hover:bg-[#003366] disabled:opacity-50 disabled:cursor-not-allowed",
  btnGold:
    "inline-flex items-center justify-center gap-2 h-[52px] px-6 rounded-xl bg-[#F6C648] text-[#002650] text-base font-bold hover:bg-[#F3B91A] disabled:opacity-60",
  btnSecondary:
    "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-[10px] border border-[#DBE4EE] bg-white text-[#002650] text-sm font-semibold hover:bg-[#F2F5F9] disabled:cursor-not-allowed",
  input: "h-11 w-full box-border border border-[#DBE4EE] rounded-[10px] px-3 text-[15px] text-[#002650] bg-white",
  error: "m-0 text-sm text-[#B42318]",
};
