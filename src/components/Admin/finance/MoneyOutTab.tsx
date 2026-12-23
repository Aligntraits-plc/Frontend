import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FiPlus } from "react-icons/fi";
import { toast } from "react-toastify";
import { COST_TYPES, deleteCost, getMoneyOut, saveCost, type Cost, type CostForm, type MoneyOut, type Period } from "../../../services/adminFinance";
import { recordPayout } from "../../../services/growth";
import { errorMessage } from "../../../services/roles";
import { Btn, Card, Empty, ErrorNote, Field, inputClass, Loading, Pill } from "../kit";
import { count, dateText, Dialog, naira, todayLagos } from "./shared";

type Partner = MoneyOut["partners"][number];

export default function MoneyOutTab({ period, onLabel }: { period: Period; onLabel: (s: string) => void }) {
  const [d, setD] = useState<MoneyOut | null>(null);
  const [error, setError] = useState("");
  const [cost, setCost] = useState<Cost | "new" | null>(null);
  const [partner, setPartner] = useState<Partner | null>(null);

  const load = useCallback(
    () =>
      getMoneyOut(period)
        .then((r) => {
          setD(r);
          setError("");
          onLabel(r.period.label);
        })
        .catch((e) => setError(errorMessage(e))),
    [period, onLabel],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (!d) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
  const years = new Set(d.costs.map((c) => c.paidOn.slice(0, 4))).size > 1;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Tile label={period === "this_month" ? "Money out this month" : "Money out"} value={naira(d.total)} sub="Partners and running costs" />
        <Tile label="Paid to partners" value={naira(d.payouts.amount)} sub={count(d.payouts.count, "payout")} />
        <Tile label="Owed to partners" value={naira(d.owed.amount)} sub={count(d.owed.count, "partner")} />
      </div>

      <Card>
        <Head title="Referral partners" hint="30% of a student's first payment. You pay by bank transfer, then record it here." />
        {d.partners.length === 0 ? (
          <Empty title="Nothing owed yet">{d.partnerCount ? "A partner shows here once a student they brought pays for a plan." : "Add partners in Referral partners."}</Empty>
        ) : (
          <div>
            <div className="hidden grid-cols-[1fr_110px_110px_110px_150px] gap-3 border-t border-[#EAECF0] py-2.5 text-[13px] font-semibold text-[#475467] md:grid">
              <span>Partner</span>
              <span className="text-right">Earned</span>
              <span className="text-right">Paid</span>
              <span className="text-right">Owed</span>
              <span />
            </div>
            {d.partners.map((p) => (
              <div key={p.id} className="grid grid-cols-3 items-center gap-x-3 gap-y-2.5 border-t border-[#EAECF0] py-[13px] text-[14px] text-[#101828] md:grid-cols-[1fr_110px_110px_110px_150px]">
                <Link to={`/admin/referral-partners/${p.id}`} className="col-span-3 min-w-0 break-words font-semibold hover:underline md:col-span-1">
                  {p.name}
                </Link>
                <Amount label="Earned" value={p.earned} />
                <Amount label="Paid" value={p.paidOut} />
                <Amount label="Owed" value={p.owed} strong />
                <span className="col-span-3 flex md:col-span-1 md:justify-end">
                  {p.owed > 0 ? (
                    <Btn tone="secondary" small onClick={() => setPartner(p)}>
                      Record payout
                    </Btn>
                  ) : (
                    <Pill tone="green">Paid up</Pill>
                  )}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <Head title="Running costs" hint="Anything you pay to keep AlignTraits running. You add these yourself." />
          <span className="mb-4 shrink-0">
            <Btn small onClick={() => setCost("new")}>
              <FiPlus className="h-4 w-4" aria-hidden="true" />
              Add a cost
            </Btn>
          </span>
        </div>
        {d.costs.length === 0 ? (
          <Empty title="No costs in this period">Add hosting, emails, printing and anything else you paid for, so Left over is right.</Empty>
        ) : (
          <div>
            <div className="hidden grid-cols-[110px_1fr_190px_120px_70px] gap-3 border-t border-[#EAECF0] py-2.5 text-[13px] font-semibold text-[#475467] md:grid">
              <span>Date</span>
              <span>What</span>
              <span>Type</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            {d.costs.map((c) => (
              <div key={c.id} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-t border-[#EAECF0] py-[13px] text-[14px] text-[#101828] md:grid-cols-[110px_1fr_190px_120px_70px]">
                <span className="order-3 text-[13px] text-[#667085] md:order-none md:text-[14px] md:text-[#101828]">
                  {dateText(`${c.paidOn}T12:00:00Z`, years)}
                  <span className="md:hidden">
                    {" "}
                    · {c.type}, {c.repeats ? "every month" : "once"}
                  </span>
                </span>
                <span className="order-1 min-w-0 break-words font-semibold md:order-none md:font-normal">{c.what}</span>
                <span className="hidden text-[#475467] md:block">
                  {c.type}, {c.repeats ? "every month" : "once"}
                </span>
                <span className="order-2 text-right font-semibold md:order-none">{naira(c.amount)}</span>
                <button type="button" onClick={() => setCost(c)} className="order-4 -my-2 min-h-[44px] text-right font-semibold text-[#004085] hover:underline md:order-none" aria-label={`Edit ${c.what}`}>
                  Edit
                </button>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#D0D5DD] pt-[13px] text-[15px] font-bold text-[#101828] md:grid md:grid-cols-[110px_1fr_190px_120px_70px] md:gap-3">
              <span className="md:col-span-3">{period === "this_month" ? "Total this month" : "Total"}</span>
              <span className="md:text-right">{naira(d.costTotal)}</span>
            </div>
          </div>
        )}
      </Card>

      {d.ally && (
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="m-0 text-[16px] font-semibold text-[#101828]">Ally</h2>
              <p className="m-0 mt-1 text-[13px] leading-[20px] text-[#667085]">Counted by AlignTraits and paid from your Claude credit. Not included in the totals, because the credit was bought earlier.</p>
            </div>
            <div className="shrink-0 sm:text-right">
              <strong className="block text-[20px] text-[#101828]">${d.ally.spent.toFixed(2)}</strong>
              <span className="text-[13px] text-[#667085]">of ${d.ally.budget.toFixed(2)} this month</span>
            </div>
          </div>
        </Card>
      )}

      {cost && <CostDialog cost={cost === "new" ? null : cost} onClose={() => setCost(null)} onSaved={() => (setCost(null), load())} />}
      {partner && <PayoutDialog partner={partner} onClose={() => setPartner(null)} onSaved={() => (setPartner(null), load())} />}
    </>
  );
}

const Tile = ({ label, value, sub }: { label: string; value: string; sub: string }) => (
  <div className="flex min-w-0 flex-col gap-1.5 rounded-2xl border border-[#EAECF0] bg-white p-4 sm:px-5 sm:py-[18px]">
    <span className="text-[13px] font-medium text-[#475467] sm:text-[14px]">{label}</span>
    <span className="break-words text-[22px] font-bold leading-[1.25] text-[#101828] sm:text-[24px] xl:text-[28px]">{value}</span>
    <span className="text-[13px] leading-[19px] text-[#667085]">{sub}</span>
  </div>
);
const Head = ({ title, hint }: { title: string; hint: string }) => (
  <div className="mb-4">
    <h2 className="m-0 text-[16px] font-semibold text-[#101828]">{title}</h2>
    <p className="m-0 mt-1 text-[13px] leading-[20px] text-[#667085]">{hint}</p>
  </div>
);
const Amount = ({ label, value, strong }: { label: string; value: number; strong?: boolean }) => (
  <span className={`md:text-right ${strong ? "font-bold" : ""}`}>
    <span className="block text-[12px] font-normal text-[#667085] md:hidden">{label}</span>
    {naira(value)}
  </span>
);

const FieldError = ({ children }: { children?: string }) => (children ? <span className="text-[12px] font-normal text-[#B42318]">{children}</span> : null);

function CostDialog({ cost, onClose, onSaved }: { cost: Cost | null; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<CostForm>(cost ? { ...cost, amount: String(cost.amount) } : { what: "", amount: "", paidOn: todayLagos(), type: "Hosting", repeats: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"" | "save" | "delete">("");
  const [sure, setSure] = useState(false);
  const act = async (key: "save" | "delete", work: () => Promise<string>) => {
    setBusy(key);
    setErrors({});
    setError("");
    try {
      toast.success(await work());
      onSaved();
    } catch (e: any) {
      const fields = e?.response?.data?.fields;
      if (fields) setErrors(fields);
      else setError(errorMessage(e));
      setBusy("");
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    act("save", () => saveCost({ what: f.what, amount: f.amount, paidOn: f.paidOn, type: f.type, repeats: f.repeats }, cost?.id));
  };
  const n = Number(f.paidOn.slice(8)) || 1;
  const nth = `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
  return (
    <Dialog title={cost ? "Edit cost" : "Add a cost"} onClose={onClose} busy={!!busy}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field label="What was it for?">
          <input data-first className={inputClass} value={f.what} maxLength={120} onChange={(e) => setF({ ...f, what: e.target.value })} placeholder="Railway, server" />
          <FieldError>{errors.what}</FieldError>
        </Field>
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 min-[420px]:gap-3">
          <Field label="Amount in naira">
            <input
              className={inputClass}
              inputMode="numeric"
              value={f.amount ? `₦${Number(f.amount).toLocaleString("en-NG")}` : ""}
              onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[^0-9]/g, "").slice(0, 10) })}
              placeholder="₦24,000"
            />
            <FieldError>{errors.amount}</FieldError>
          </Field>
          <Field label="Date paid">
            <input className={inputClass} type="date" max={todayLagos()} value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} />
            <FieldError>{errors.paidOn}</FieldError>
          </Field>
        </div>
        <Field label="Type">
          <select className={inputClass} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            {COST_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <FieldError>{errors.type}</FieldError>
        </Field>
        <label className="flex items-start gap-2.5 text-[14px] leading-[21px] text-[#101828]">
          <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#004085]" checked={f.repeats} onChange={(e) => setF({ ...f, repeats: e.target.checked })} />
          <span>Repeat every month. We add it on the {nth} until you stop it.</span>
        </label>
        <ErrorNote>{error}</ErrorNote>
        <div className="grid grid-cols-2 gap-2.5">
          <Btn tone="secondary" onClick={onClose} disabled={!!busy}>
            Cancel
          </Btn>
          <Btn type="submit" busy={busy === "save"} disabled={!!busy}>
            {cost ? "Save" : "Add cost"}
          </Btn>
        </div>
        {cost && (
          <button
            type="button"
            disabled={!!busy}
            onClick={() => (sure ? act("delete", () => deleteCost(cost.id)) : setSure(true))}
            className="-mt-1 min-h-[44px] text-[14px] font-semibold text-[#B42318] hover:underline disabled:opacity-60"
          >
            {sure ? "Tap again to delete it" : "Delete this cost"}
          </button>
        )}
      </form>
    </Dialog>
  );
}

function PayoutDialog({ partner, onClose, onSaved }: { partner: Partner; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ amount: String(partner.owed), paidOn: todayLagos(), reference: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      toast.success(await recordPayout(partner.id, f));
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };
  return (
    <Dialog title={`Record a payout to ${partner.name}`} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <p className="m-0 text-[14px] leading-[21px] text-[#475467]">After you pay them by bank transfer. This only keeps the record; no money moves from here.</p>
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 min-[420px]:gap-3">
          <Field label="Amount in naira">
            <input
              data-first
              className={inputClass}
              inputMode="numeric"
              value={f.amount ? `₦${Number(f.amount).toLocaleString("en-NG")}` : ""}
              onChange={(e) => setF({ ...f, amount: e.target.value.replace(/[^0-9]/g, "").slice(0, 10) })}
            />
          </Field>
          <Field label="Date paid">
            <input className={inputClass} type="date" max={todayLagos()} value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} />
          </Field>
        </div>
        <Field label="Transfer reference">
          <input className={inputClass} value={f.reference} maxLength={80} onChange={(e) => setF({ ...f, reference: e.target.value })} placeholder="From your bank app" />
        </Field>
        <ErrorNote>{error}</ErrorNote>
        <div className="grid grid-cols-2 gap-2.5">
          <Btn tone="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Btn>
          <Btn type="submit" busy={busy} disabled={!f.amount}>
            Save payout
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}
