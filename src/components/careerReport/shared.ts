import { PLAN_LIST } from "../../data/planData";
import type { TraitKey } from "../../data/personality";
import type { CourseMatches, Tier } from "../../services/careerReport";
import curiosity from "../../assets/traits/curiosity.svg";
import organisation from "../../assets/traits/organisation.svg";
import social from "../../assets/traits/social.svg";
import cooperation from "../../assets/traits/cooperation.svg";
import calm from "../../assets/traits/calm.svg";

/* Constants and small helpers shared by the Career path screens. */

/** One illustration per trait, recoloured in the brand shades. */
export const TRAIT_ART: Record<TraitKey, string> = { curiosity, organisation, social, cooperation, calm };

/** Colours for each tier: the pill, the text, and the chance bar. */
export const TIER_STYLE: Record<Tier, { pill: string; ink: string; bar: string; short: string }> = {
  reach: { pill: "bg-[#FEF9ED] text-[#94772B]", ink: "text-[#94772B]", bar: "#C59E3A", short: "REACH" },
  realistic: { pill: "bg-[#E6F2FF] text-[#0062CC]", ink: "text-[#0062CC]", bar: "#0071ED", short: "REALISTIC" },
  safety: { pill: "bg-[#E8F5EE] text-[#1B7F4D]", ink: "text-[#1B7F4D]", bar: "#1B7F4D", short: "SAFETY NET" },
};

/** The lowest plan price (3 months) as shown on the plan page. */
export const LOCAL_PRICE = PLAN_LIST.find((p) => p.planKey === "QUARTERLY")?.nairaPrice || "₦3,700";

/**
 * The line under "Courses for ...": which score the matches use.
 * @param who "you" for the student, or the student's first name on the parent link
 */
export function scoreLine(m: CourseMatches, who: "you" | string) {
  const your = who === "you" ? "your" : `${who}'s`;
  if (m.mode === "predicted" && m.predictedRange)
    return `Matched to ${who === "you" ? "your personality and " : ""}${your} predicted UTME score of ${m.predictedRange.low} to ${m.predictedRange.high}. We use ${m.predictedRange.low}, the low end.`;
  return `Matched to ${who === "you" ? "your personality, " : ""}${your} UTME score of ${m.score} and ${your} O'level grades.`;
}
