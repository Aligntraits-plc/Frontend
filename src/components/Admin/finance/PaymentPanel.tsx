import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { checkPayment, endPlan, getPayment, sendReceipt, switchOnPlan, type PayDetail } from "../../../services/adminFinance";
import { errorMessage } from "../../../services/roles";
import { Btn, ErrorNote, Loading } from "../kit";
import { CloseButton, Fact, money, naira, paidWith, StatePill, useDialog, whenText } from "./shared";

/* One payment (approved design board 3). Refunds are made in Paystack, so there is no refund
   button here: a refund shows by itself, with a button to end the plan it paid for. */

const MONTHS: Record<string, string> = { "3 month plan": "3 months", "Full year plan": "12 months" };
const first = (name: string) => name.trim().split(/\s+/)[0];
const brand = (s: string | null) => (s ? s.trim().replace(/^./, (c) => c.toUpperCase()) : "Card");

export default function PaymentPanel({ reference, onClose, onChanged }: { reference: string; onClose: () => void; onChanged: () => void }) {
  const navigate = useNavigate();
  const [p, setP] = useState<PayDetail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const box = useDialog(onClose, !!busy);

  const load = useCallback(
    () =>
      getPayment(reference)
        .then(setP)
        .catch((e) => setError(errorMessage(e))),
    [reference],
  );
  useEffect(() => {
    load();
  }, [load]);

  const run = async (key: string, work: (r: string) => Promise<string>) => {
    setBusy(key);
    try {
      toast.success(await work(reference));
    } catch (e) {
      toast.error(errorMessage(e));
    }
    await load();
    onChanged();
    setBusy("");
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-[rgba(16,24,40,0.4)]" onClick={() => !busy && onClose()}>
      <div
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Payment"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[460px] flex-col gap-[18px] overflow-y-auto bg-white p-5 outline-none sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          {p ? (
            <div className="flex min-w-0 flex-col items-start gap-1.5">
              <h2 className="m-0 text-[26px] font-bold leading-[1.2] text-[#101828]">{money(p)}</h2>
              <StatePill p={p} />
            </div>
          ) : (
            <span />
          )}
          <CloseButton onClick={onClose} />
        </div>
        <ErrorNote>{error}</ErrorNote>
        {!p && !error && <Loading />}
        {p && (
          <>
            <Problem p={p} busy={busy} run={run} />
            <div>
              {p.kind === "student" && (
                <>
                  <Fact label="Student" sub={p.email}>
                    {p.who}
                  </Fact>
                  <Fact label="Paid by">{p.paidBy === "parent" ? "A parent" : "The student"}</Fact>
                </>
              )}
              {p.kind === "school" && (
                <Fact label="School" sub={p.email}>
                  {p.who}
                </Fact>
              )}
              {p.kind === "university" && <Fact label="University">{p.who}</Fact>}
              {p.kind === "unknown" && <Fact label="Email in Paystack">{p.who}</Fact>}
              <Fact label="For">{p.kind === "school" ? `School seats, ${p.sub}` : p.kind === "university" ? p.sub : p.forLabel}</Fact>
              <Fact label="Paid with" sub={p.channel === "card" && p.last4 ? `${brand(p.card)} ending ${p.last4}` : p.channel !== "card" ? p.card : undefined}>
                {paidWith(p.channel)}
              </Fact>
              {p.kind !== "university" && p.paidAt && (
                <Fact label="Paystack fee" sub={p.fees !== null && p.currency === "NGN" ? `You keep ${naira(p.amount - p.fees - p.refunded, true)}` : undefined}>
                  {p.fees === null ? "Not known" : naira(p.fees, true)}
                </Fact>
              )}
              {p.refunded > 0 && (
                <Fact label="Refunded" sub={p.refundedAt ? whenText(p.refundedAt) : undefined}>
                  {naira(p.refunded, true)}
                </Fact>
              )}
              {p.partner && (
                <Fact label="Referral partner" sub={p.partner.share > 0 ? `${p.partner.status === "paid out" ? "Paid" : "Owed"} ${naira(p.partner.share)}` : "Nothing owed for this payment"}>
                  {p.partner.name}
                </Fact>
              )}
              <Fact label="Reference">{p.transferReference || p.reference}</Fact>
            </div>
            {p.kind !== "university" && <Steps p={p} />}
            {p.kind !== "university" && (
              <div className="flex flex-wrap gap-2 border-t border-[#EAECF0] pt-4">
                <Btn tone="secondary" small busy={busy === "check"} disabled={!!busy} onClick={() => run("check", checkPayment)}>
                  Check with Paystack
                </Btn>
                {p.canReceipt && (
                  <Btn tone="secondary" small busy={busy === "receipt"} disabled={!!busy} onClick={() => run("receipt", sendReceipt)}>
                    Send receipt again
                  </Btn>
                )}
                {p.kind === "student" && p.personId && p.personId !== "deleted-student" && (
                  <Btn tone="secondary" small disabled={!!busy} onClick={() => navigate(`/admin/users?open=${p.personId}`)}>
                    Open student
                  </Btn>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Problem({ p, busy, run }: { p: PayDetail; busy: string; run: (key: string, work: (r: string) => Promise<string>) => void }) {
  let text = "";
  let button: React.ReactNode = null;
  if (p.state === "stuck") {
    text =
      p.kind === "school"
        ? `${p.who} paid, but the code for the seats was not made. Making it gives the school its ${p.sub}.`
        : `${first(p.who)} paid, but the plan did not switch on. Switching it on gives ${MONTHS[p.forLabel] || "the time paid for"} from today.`;
    button = (
      <Btn small busy={busy === "on"} disabled={!!busy} onClick={() => run("on", switchOnPlan)}>
        {p.kind === "school" ? "Make the code" : "Switch on plan"}
      </Btn>
    );
  } else if (p.planStillOn) {
    text = `This was refunded in Paystack, but the plan it paid for is still on. Ending it takes back only the time this payment bought.`;
    button = (
      <Btn small busy={busy === "end"} disabled={!!busy} onClick={() => run("end", endPlan)}>
        End plan
      </Btn>
    );
  } else if (p.state === "unmatched") text = "Paystack has this payment, but AlignTraits has no record of who it is for. Find the email in Students, or open the payment in Paystack.";
  if (!text) return null;
  return (
    <div className="flex flex-col items-start gap-2.5 rounded-xl bg-[#FEF3F2] px-4 py-3.5">
      <p className="m-0 text-[14px] leading-[21px] text-[#7A271A]">{text}</p>
      {button}
    </div>
  );
}

function Steps({ p }: { p: PayDetail }) {
  const steps: { good: "yes" | "no" | "wait"; title: string; sub: string }[] = [{ good: "yes", title: "Opened Paystack", sub: whenText(p.startedAt) }];
  if (p.paidAt) steps.push({ good: "yes", title: "Paid", sub: whenText(p.paidAt) });
  if (p.state === "stuck") steps.push({ good: "no", title: p.kind === "school" ? "Code not made" : "Plan not switched on", sub: `Our server did not finish.${p.foundAt ? ` We found this on ${whenText(p.foundAt)}` : ""}` });
  if (p.state === "waiting") steps.push({ good: "wait", title: "Waiting for the money", sub: "A bank transfer can take a little longer." });
  if (p.state === "failed") steps.push({ good: "no", title: "Card or transfer failed", sub: "No money was taken for this." });
  if (p.state === "left") steps.push({ good: "wait", title: "Left without paying", sub: "Closed Paystack before paying." });
  if (p.refunded > 0) steps.push({ good: "wait", title: p.state === "part_refunded" ? "Part refunded" : "Refunded", sub: p.refundedAt ? whenText(p.refundedAt) : "In Paystack" });
  if (p.planEndedAt) steps.push({ good: "wait", title: "Plan ended", sub: whenText(p.planEndedAt) });
  const color = { yes: "#067647", no: "#B42318", wait: "#98A2B3" };
  return (
    <ol className="m-0 list-none p-0">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-3">
          <span className="flex flex-col items-center" aria-hidden="true">
            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: color[s.good] }} />
            {i < steps.length - 1 && <span className="w-0.5 flex-1 bg-[#EAECF0]" />}
          </span>
          <span className={`flex flex-col ${i < steps.length - 1 ? "pb-3.5" : ""}`}>
            <strong className="text-[14px] font-semibold text-[#101828]">{s.title}</strong>
            <span className="text-[13px] leading-[19px] text-[#667085]">{s.sub}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
