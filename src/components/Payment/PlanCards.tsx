import { Check } from "lucide-react";
import { BeatLoader } from "react-spinners";
import { PLAN_LIST, SCHOOL_PLAN, type PlanDetail } from "../../data/planData";
import s from "./PlanCards.module.css";

interface PlanCardsProps {
  /** Starts payment for a plan (3 months or a full year). */
  onSelectPlan: (planKey: string) => void;
  /** Opens the school code step. */
  onProvideCode: () => void;
  /** The plan being started right now, to show a spinner on its button. */
  loadingPlanKey?: string | null;
  /** The student's active plan, if any, so it can't be bought twice. */
  currentPlanKey?: string | null;
  /** The active plan ends soon: it can be bought again, and the new time is added (23 Dec 2026). */
  canExtend?: boolean;
  plans?: PlanDetail[];
}

// The two plans (3 months, Full year) plus the School card, used on the plan page, in the
// dashboard's Subscription tab and in the paywall pop-up.
export default function PlanCards({
  onSelectPlan,
  onProvideCode,
  loadingPlanKey = null,
  currentPlanKey = null,
  canExtend = false,
  plans = PLAN_LIST,
}: PlanCardsProps) {
  const covered = currentPlanKey === SCHOOL_PLAN.planKey;

  return (
    <div className={s.wrap}>
      <div className={s.grid}>
        {plans.map((plan) => {
          const isCurrent = currentPlanKey === plan.planKey;
          const isLoading = loadingPlanKey === plan.planKey;
          return (
            <article
              key={plan.planKey}
              className={[s.card, plan.highlighted ? s.featured : "", isCurrent ? s.current : ""].join(" ")}
              aria-label={`${plan.title}, ${plan.nairaPrice} ${plan.per || "per month"}`}
            >
              <span className={s.label}>{plan.label}</span>
              <h3 className={s.title}>{plan.title}</h3>
              <p className={s.tier}>{plan.subtitle || plan.tier}</p>
              <div className={s.divider} />
              <ul className={s.benefits}>
                {plan.benefits.map((benefit) => (
                  <li key={benefit}>
                    <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
              <div className={s.price}>
                <span className={s.amount}>{plan.nairaPrice}</span>
                <span className={s.per}>
                  {plan.per || "per month"} · {plan.dollarPrice}
                </span>
              </div>
              {plan.note && <p className={s.note}>{plan.note}</p>}
              <button
                type="button"
                className={s.button}
                disabled={(isCurrent && !canExtend) || isLoading}
                onClick={() => onSelectPlan(plan.planKey)}
              >
                {isLoading ? (
                  <BeatLoader size={8} color={plan.highlighted ? "#1C1C1C" : "#FFFFFF"} />
                ) : isCurrent ? (
                  canExtend ? "Extend my plan" : "Your current plan"
                ) : (
                  plan.choose || `Choose ${plan.tier}`
                )}
              </button>
            </article>
          );
        })}

        <article
          className={[s.card, s.school, covered ? s.current : ""].join(" ")}
          aria-label="School Partner Plan, paid by your school"
        >
          <span className={s.label}>{SCHOOL_PLAN.label}</span>
          <h3 className={s.title}>{SCHOOL_PLAN.title}</h3>
          <p className={s.tier}>{SCHOOL_PLAN.tier}</p>
          <div className={s.divider} />
          <ul className={s.benefits}>
            {SCHOOL_PLAN.benefits.map((benefit) => (
              <li key={benefit}>
                <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
          <div className={s.price}>
            <span className={s.schoolAmount}>{SCHOOL_PLAN.nairaPrice}</span>
          </div>
          <button type="button" className={s.button} onClick={onProvideCode} disabled={covered}>
            {covered ? "Covered by your school" : "Provide code"}
          </button>
        </article>
      </div>
      <p className={s.methods}>Paid securely with Paystack: card or bank transfer.</p>
    </div>
  );
}
