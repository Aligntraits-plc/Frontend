import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { nairaShort, type SavedCourses } from "../../services/careerReport";
import { TIER_STYLE } from "./shared";

/*
  The Admission report: the three courses saved on the student's dashboard (Reach,
  Realistic match, Safety net). Shown on the parent link once it is ready, and printed
  under the career report (agreed 1 December 2026).

  When there is nothing to print yet (no results, or not subscribed), the printout gets
  a QR code instead. It points at the student's report link; that link works for 30 days
  and then sends people to aligntraits.com.
*/

const SUGGESTION_NOTE =
  "These three courses are suggestions to talk through together, not offers of admission. Open AlignTraits for the full details, and check each university's official admission requirements before applying.";

/** The three saved courses, for the screen and for paper. */
export function AdmissionReport({ saved, who }: { saved: SavedCourses; who: string }) {
  return (
    <section className="at-admission flex flex-col gap-4 text-[#002650]" aria-labelledby="admission-title">
      <div className="flex flex-col gap-1.5">
        <h2 id="admission-title" className="m-0 font-['Fira_Sans',sans-serif] text-[22px] sm:text-[26px] font-bold">
          Admission report
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">
          The courses saved on {who === "you" ? "your" : `${who}'s`} dashboard.
          {saved.mode === "predicted" ? " Worked out from predicted results, until real WAEC and JAMB results are added." : ""}
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {saved.items.map((c) => (
          <article key={c.courseId} className="border border-[#DBE4EE] rounded-[14px] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-x-6 gap-y-2 break-inside-avoid">
            <div className="flex flex-col gap-1">
              <span className={`self-start px-2.5 py-0.5 rounded-full text-xs font-bold ${TIER_STYLE[c.tier].pill}`}>
                {c.tierLabel.toUpperCase()}
                {saved.mode === "predicted" ? " · PREDICTED" : ""}
              </span>
              <h3 className="m-0 mt-1 text-[17px] font-bold">{c.title}</h3>
              <p className="m-0 text-sm text-[#33669D]">{[c.school, c.schoolType, c.region].filter(Boolean).join(" · ")}</p>
              {c.ranking && (
                <p className="m-0 text-[13px] text-[#33669D]">
                  {c.ranking.label} · {c.ranking.source}
                </p>
              )}
              {c.explanation && <p className="m-0 text-sm leading-relaxed">{c.explanation}</p>}
            </div>
            <dl className="m-0 grid grid-cols-2 sm:grid-cols-1 gap-x-4 gap-y-1 text-sm sm:text-right">
              <dt className="text-[#33669D]">Estimated chance</dt>
              <dd className="m-0 font-bold">{c.chanceLabel ?? "Check your results"}</dd>
              <dt className="text-[#33669D]">Year one cost</dt>
              <dd className="m-0 font-bold">{c.yearOneCost ? nairaShort(c.yearOneCost) : "Fees not listed yet"}</dd>
            </dl>
          </article>
        ))}
      </div>
      <p className="m-0 px-4 py-3 rounded-xl bg-[#FEF9ED] border border-[#FADD91] text-sm leading-relaxed">{SUGGESTION_NOTE}</p>
    </section>
  );
}

/** A QR code as an image. Calls onReady once the image exists, so printing can wait for it. */
export function QrImage({ value, size = 132, onReady }: { value: string; size?: number; onReady?: () => void }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: "#002650", light: "#FFFFFF" } })
      .then((url) => live && setSrc(url))
      .catch(() => live && setSrc(""));
    return () => {
      live = false;
    };
  }, [value, size]);
  useEffect(() => {
    if (src) onReady?.();
  }, [src, onReady]);
  return src ? <img src={src} width={size} height={size} alt="QR code to the course recommendations" /> : null;
}

/** On paper, when there are no courses to print yet: scan to see the course recommendations. */
export function CoursesQr({ link, who, onReady }: { link: string; who: string; onReady?: () => void }) {
  return (
    <section className="at-admission flex items-center gap-5 p-5 rounded-[14px] border border-[#DBE4EE] break-inside-avoid text-[#002650]" aria-label="Course recommendations">
      <QrImage value={link} onReady={onReady} />
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[20px] font-bold">Course recommendations</h2>
        <p className="m-0 text-sm leading-relaxed">
          Scan the code to see {who === "you" ? "your" : `${who}'s`} course recommendations: a Reach, a Realistic match and a Safety net, with the estimated chance and year one
          cost of each.
        </p>
        <p className="m-0 text-[13px] text-[#33669D]">{who === "you" ? "No camera? Open aligntraits.com and sign in." : `No camera? Ask ${who} to send the report link again.`}</p>
      </div>
    </section>
  );
}
