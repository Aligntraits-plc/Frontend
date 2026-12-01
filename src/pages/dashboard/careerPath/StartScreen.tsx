import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { TRAIT_ART } from "../../../components/careerReport/shared";
import { ui } from "../../../components/careerReport/ui";

/*
  Shown before the student has a personality report.
    oldResult false: they never took the survey.
    oldResult true:  they took the old 14 question survey; the new one adds the personality part.
*/

const PARTS = [
  { n: "1", title: "About you", sub: "15 short statements · about 3 minutes" },
  { n: "2", title: "What you enjoy", sub: "14 questions about the work you like · about 4 minutes" },
];

export default function StartScreen({ firstname, oldResult }: { firstname: string; oldResult: boolean }) {
  return (
    <main className={`${ui.page} max-w-[960px]`}>
      <section className={`${ui.card} p-6 sm:p-12 grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-10 items-center`}>
        <div className="flex flex-col gap-5">
          <p className="m-0 text-sm font-semibold text-[#33669D]">{firstname ? `WELCOME, ${firstname.toUpperCase()}` : "WELCOME"}</p>
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[30px] sm:text-[40px] leading-[1.12] font-bold">
            {oldResult ? "Your career report has a new look. Take the new survey to see it" : "Find careers and courses that fit who you are"}
          </h1>
          <p className="m-0 text-[17px] leading-relaxed text-[#33669D]">
            {oldResult
              ? "We added a short personality section, so your report now explains who you are, your strengths and why each career fits. It takes about 7 minutes. Your old results stay in Profile and settings, My reports."
              : "A 7 minute survey in two parts. There are no right or wrong answers, so answer as you really are, not as you think you should be."}
          </p>
          <div className="flex flex-col gap-3">
            {PARTS.map((p) => (
              <div key={p.n} className="flex gap-3.5 items-start p-4 rounded-xl bg-[#F2F5F9]">
                <span className="flex-none w-8 h-8 rounded-full bg-[#004085] text-white flex items-center justify-center font-bold text-sm">{p.n}</span>
                <span className="flex flex-col gap-0.5">
                  <span className="text-base font-semibold">{p.title}</span>
                  <span className="text-sm text-[#33669D]">{p.sub}</span>
                </span>
              </div>
            ))}
          </div>
          <Link to="/questionaire" className={`${ui.btnGold} self-start px-7 no-underline`}>
            {oldResult ? "Take the new survey" : "Start the survey"} <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="flex flex-col gap-4">
          <div className="bg-[#F2F5F9] rounded-2xl h-[200px] sm:h-[240px] flex items-center justify-center p-5 box-border">
            <img src={TRAIT_ART.curiosity} alt="" className="max-h-[160px] sm:max-h-[200px] max-w-full w-auto" />
          </div>
          <div className="flex flex-col gap-2.5">
            <p className="m-0 text-[15px] font-semibold">What you'll get</p>
            <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Your personality report, free</p>
            <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Four careers that suit you, free</p>
            <p className="m-0 text-[15px] leading-normal text-[#33669D]">✓&nbsp; Courses you can apply for, once you add your results</p>
          </div>
        </div>
      </section>
    </main>
  );
}
