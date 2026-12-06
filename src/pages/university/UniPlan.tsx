import { useState } from "react";
import { toast } from "react-toastify";
import { Btn, Card } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { PLAN_CARDS, acceptAgreement, naira, requestPlan, shortDate } from "../../services/university";
import { useUni } from "./UniContext";

/* Design "3. University joins: choose a plan" (built 5 December 2026), with the data agreement
   step before it. Plans are paid by bank transfer against an invoice; AlignTraits starts the
   plan when the payment arrives (payments stay manual). Only the owner can accept or choose. */
export default function UniPlan() {
  const { me, refresh } = useUni();
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  if (!me) return null;
  const owner = me.me.role === "OWNER";

  const accept = async () => {
    if (!agree) {
      toast.error("Tick the box to accept the data agreement.");
      return;
    }
    setBusy("agree");
    try {
      const r = await acceptAgreement();
      toast.success(r.message);
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const choose = async (plan: string) => {
    setBusy(plan);
    try {
      const r = await requestPlan(plan);
      toast.success(r.message);
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const steps = ["University", "Your team", "Courses", "Plan", "Agreement"];
  const current = me.plan ? null : !me.setup.agreement ? "Agreement" : "Plan";

  return (
    <div className="flex flex-col items-center gap-6">
      {current && (
        <ol aria-label="Joining steps" className="m-0 flex list-none flex-wrap justify-center gap-2 p-0 text-[14px] font-semibold">
          {steps.map((s, i) => {
            const done = s === "University" || s === "Your team" || (s === "Courses" && me.setup.courses) || (s === "Agreement" && me.setup.agreement) || (s === "Plan" && me.setup.plan);
            const on = s === current;
            return (
              <li
                key={s}
                aria-current={on ? "step" : undefined}
                className={`rounded-full px-3.5 py-2 ${on ? "bg-[#004085] text-white" : done ? "bg-[#ECFDF3] text-[#027A48]" : "border border-[#D0D5DD] bg-white text-[#344054]"}`}
              >
                {i + 1}. {s}
              </li>
            );
          })}
        </ol>
      )}

      {me.plan && (
        <Card className="w-full max-w-[1000px]">
          <h1 className="m-0 text-[20px] font-bold">Your plan: {me.plan.label}</h1>
          <p className="m-0 mt-1 text-[15px] text-[#475467]">
            {me.plan.used} of {me.plan.quota} qualified recommendations used · {shortDate(me.plan.startsAt)} to {shortDate(me.plan.endsAt)} · {me.plan.courseLimit === null ? "all your courses" : `up to ${me.plan.courseLimit} courses`}
          </p>
        </Card>
      )}

      {!me.setup.agreement ? (
        <Card className="w-full max-w-[760px]">
          <h1 className="m-0 text-[22px] font-bold">The data agreement</h1>
          <ul className="m-0 mt-3 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-relaxed text-[#344054]">
            <li>You see the email, state and date of every student your courses are recommended to, and full details of students who apply with Easy apply.</li>
            <li>You use these details only for admission to your university, and only to contact the student about the course they were shown or applied for.</li>
            <li>You don't sell, share or pass these details to anyone else, and you delete them when the admission cycle ends.</li>
            <li>You reply to each applicant within 7 days. Listings pause when an applicant waits more than 9 days.</li>
            <li>Every time your team opens a student's profile it is recorded, and AlignTraits can see it.</li>
          </ul>
          {owner ? (
            <div className="mt-4 flex flex-col gap-3">
              <label className="flex items-start gap-2.5 text-[15px]">
                <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-[#004085]" />I accept the data agreement for {me.university.name}.
              </label>
              <div>
                <Btn onClick={accept} busy={busy === "agree"}>
                  Accept and continue
                </Btn>
              </div>
            </div>
          ) : (
            <p className="m-0 mt-4 text-[14px] text-[#475467]">Your university's owner accepts the agreement.</p>
          )}
        </Card>
      ) : (
        <>
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h1 className="m-0 text-[28px] font-bold">{me.plan ? "Change or renew your plan" : "Choose how many students to reach"}</h1>
            <p className="m-0 max-w-[640px] text-[16px] leading-normal text-[#475467]">
              You pay for qualified recommendations: students who meet your cut-off, subjects and fees and see your course. Applications through Easy apply are included.
            </p>
          </div>
          {me.requestedPlan && (
            <p role="status" className="m-0 rounded-xl bg-[#FEF6DD] px-4 py-3 text-[14px] text-[#6B4E00]">
              You asked for the {me.requestedPlan.label} plan ({naira(me.requestedPlan.priceNaira)}). AlignTraits will send an invoice; the plan starts when payment arrives.
            </p>
          )}
          <div className="grid w-full max-w-[1000px] grid-cols-1 gap-5 md:grid-cols-3">
            {PLAN_CARDS.map((p) => (
              <section key={p.key} aria-labelledby={`pl-${p.key}`} className={`flex flex-col gap-3.5 rounded-2xl bg-white p-[22px] ${p.start ? "border-2 border-[#004085]" : "border border-[#EAECF0]"}`}>
                <div className="flex items-center justify-between">
                  <h2 id={`pl-${p.key}`} className="m-0 text-[18px] font-bold">
                    {p.label}
                  </h2>
                  {p.start && <span className="rounded-full bg-[#FEF6DD] px-2.5 py-[3px] text-[12px] font-bold text-[#6B4E00]">Start here</span>}
                </div>
                <p className="m-0 text-[30px] font-bold">{naira(p.price)}</p>
                <ul className="m-0 flex list-disc flex-col gap-1.5 pl-[18px] text-[14px] leading-snug text-[#344054]">
                  <li>
                    {p.quota.toLocaleString("en-NG")} qualified recommendations ({naira(p.each)} each)
                  </li>
                  <li>{p.courses}</li>
                  <li>Applicants with full details</li>
                  <li>{p.extra}</li>
                </ul>
                {owner && (
                  <div className="mt-auto">
                    <Btn tone={p.start ? "primary" : "secondary"} onClick={() => choose(p.key)} busy={busy === p.key} disabled={!!busy || me.requestedPlan?.plan === p.key}>
                      {me.requestedPlan?.plan === p.key ? "Requested" : `Choose ${p.label}`}
                    </Btn>
                  </div>
                )}
              </section>
            ))}
          </div>
        </>
      )}

      <section aria-labelledby="pl-rules" className="grid w-full max-w-[1000px] grid-cols-1 gap-4 rounded-2xl border border-[#EAECF0] bg-white px-[22px] py-[18px] md:grid-cols-3">
        <h2 id="pl-rules" className="m-0 text-[16px] font-semibold md:col-span-3">
          The rules every partner signs up to
        </h2>
        <p className="m-0 text-[14px] leading-normal text-[#344054]">
          <strong>Fit first.</strong> Your course shows only to students who meet its requirements, in the group their chances put it in.
        </p>
        <p className="m-0 text-[14px] leading-normal text-[#344054]">
          <strong>Clearly labelled.</strong> Every card says "Partner university", and students choose whether to apply.
        </p>
        <p className="m-0 text-[14px] leading-normal text-[#344054]">
          <strong>Reply within 7 days.</strong> Slow replies pause your listing until applicants are answered.
        </p>
      </section>
      <p className="m-0 text-[13px] text-[#475467]">Paid by bank transfer against an invoice.</p>
    </div>
  );
}
