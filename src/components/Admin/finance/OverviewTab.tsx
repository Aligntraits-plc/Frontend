import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { checkWaiting, getEnding, getOverview, switchOnPlan, type EndingRow, type Overview, type Period } from "../../../services/adminFinance";
import { errorMessage } from "../../../services/roles";
import { Btn, Card, CardTitle, ErrorNote, Loading, Pill } from "../kit";
import MonthChart, { PARTS } from "./MonthChart";
import { count, dateText, Dialog, Fact, naira, SyncNote, weekday, whenText } from "./shared";

type Go = (to: { tab?: string; payment?: string }) => void;

export default function OverviewTab({ period, onLabel, go }: { period: Period; onLabel: (s: string) => void; go: Go }) {
  const [d, setD] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(false);

  const load = useCallback(
    () =>
      getOverview(period)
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
  // The first read of Paystack takes a while: look again until it is done.
  const reading = !!d?.sync.reading;
  useEffect(() => {
    if (!reading) return;
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [reading, load]);

  if (!d) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
  const t = d.tiles;
  const s = d.sources;
  return (
    <>
      <ErrorNote>{error}</ErrorNote>
      <SyncNote sync={d.sync} missing={t.feesMissing} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Tile label="Money in" value={naira(t.moneyIn)} sub={<Change now={t.moneyIn} change={t.change} />} className="order-2 col-span-2 sm:col-span-1 sm:order-1" />
        <Tile label="Paystack fees and refunds" value={naira(t.fees + t.refunds)} sub={`Fees ${naira(t.fees)}, refunds ${naira(t.refunds)}`} className="order-3 sm:order-2" />
        <Tile label="Money out" value={naira(t.moneyOut)} sub={`Partners ${naira(t.partners)}, costs ${naira(t.costs)}`} className="order-4 sm:order-3" />
        <Tile label="Left over" value={naira(t.leftOver)} sub="Money in, less everything else" main className="order-1 col-span-2 sm:order-4 sm:col-span-1" />
      </div>
      <Needs d={d} go={go} reload={load} />
      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <Card className="min-w-0">
          <CardTitle>Money in by month</CardTitle>
          <MonthChart months={d.months} />
        </Card>
        <Card>
          <CardTitle hint="Before fees and refunds.">Where it came from</CardTitle>
          <div>
            <Source color={PARTS[0].color} title="Full year plan" sub={count(s.yearly.count, "payment")} amount={s.yearly.amount} />
            <Source color={PARTS[0].color} title="3 month plan" sub={count(s.quarterly.count, "payment")} amount={s.quarterly.amount} />
            {s.older.count > 0 && <Source color={PARTS[0].color} title="Older plans" sub={count(s.older.count, "payment")} amount={s.older.amount} />}
            <Source color={PARTS[1].color} title="School seats" sub={`${count(s.seats.seats, "seat")}, ${count(s.seats.schools, "school")}`} amount={s.seats.amount} />
            <Source color={PARTS[2].color} title="University plans" sub={`${count(s.universities.count, "plan")}, bank transfer`} amount={s.universities.amount} />
            <div className="flex justify-between border-t border-[#D0D5DD] pt-[13px] text-[15px] font-bold text-[#101828]">
              <span>Total</span>
              <span>{naira(s.total)}</span>
            </div>
          </div>
        </Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardTitle hint="Students and parents who opened Paystack.">From checkout to paid</CardTitle>
          <Fact label="Opened Paystack">{d.checkout.opened}</Fact>
          <Fact label="Paid" sub={d.checkout.opened > 0 ? `${Math.round((d.checkout.paid / d.checkout.opened) * 100)} of every 100` : undefined}>
            {d.checkout.paid}
          </Fact>
          <Fact label="Left without paying">{d.checkout.left}</Fact>
          <Fact label="Still waiting">{d.checkout.waiting}</Fact>
          <Fact label="Card or transfer failed">{d.checkout.failed}</Fact>
        </Card>
        <Card>
          <CardTitle>Plans running now</CardTitle>
          <Fact label="Students with a plan" sub={`${d.plans.paid} paid, ${d.plans.school} from a school code`}>
            {d.plans.running}
          </Fact>
          <Fact
            label="End in the next 14 days"
            sub={
              d.plans.ending > 0 ? (
                <button type="button" className="text-[13px] font-semibold text-[#0062CC] hover:underline" onClick={() => setEnding(true)}>
                  See who
                </button>
              ) : undefined
            }
          >
            {d.plans.ending}
          </Fact>
          <Fact label="Ended in the last 30 days" sub={d.plans.ended > 0 ? `${d.plans.again} bought again` : undefined}>
            {d.plans.ended}
          </Fact>
        </Card>
        <Card className="md:col-span-2 xl:col-span-1">
          <CardTitle hint="Read from Paystack.">Paid into your bank</CardTitle>
          {d.bank === null && <p className="m-0 border-t border-[#EAECF0] pt-3 text-[14px] leading-[21px] text-[#667085]">We could not read this from Paystack just now.</p>}
          {d.bank?.length === 0 && <p className="m-0 border-t border-[#EAECF0] pt-3 text-[14px] leading-[21px] text-[#667085]">Nothing yet. Paystack's transfers to your bank show here.</p>}
          {d.bank?.map((b, i) => (
            <Fact key={`${b.date}${i}`} label={weekday(b.date)} sub={b.state === "in" ? "In your account" : "On its way"}>
              {naira(b.amount)}
            </Fact>
          ))}
        </Card>
      </div>
      {ending && <EndingDialog onClose={() => setEnding(false)} />}
    </>
  );
}

function Tile({ label, value, sub, main, className = "" }: { label: string; value: string; sub: ReactNode; main?: boolean; className?: string }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 rounded-2xl border p-4 sm:px-5 sm:py-[18px] ${main ? "border-[#004085] bg-[#004085]" : "border-[#EAECF0] bg-white"} ${className}`}>
      <span className={`text-[13px] font-medium sm:text-[14px] ${main ? "text-white/85" : "text-[#475467]"}`}>{label}</span>
      <span className={`break-words text-[22px] font-bold leading-[1.25] sm:text-[28px] ${main ? "text-white" : "text-[#101828]"}`}>{value}</span>
      <span className={`text-[12px] leading-[18px] sm:text-[13px] sm:leading-[19px] ${main ? "text-white/80" : "text-[#667085]"}`}>{sub}</span>
    </div>
  );
}

function Change({ now, change }: { now: number; change: Overview["tiles"]["change"] }) {
  if (!change) return <>Since you started</>;
  if (!change.before) return <>Nothing came in {change.label}</>;
  const p = Math.round(((now - change.before) / change.before) * 100);
  if (p === 0) return <>The same as {change.label}</>;
  return (
    <span className={p > 0 ? "text-[#067647]" : "text-[#B42318]"}>
      {Math.abs(p)}% {p > 0 ? "more" : "less"} than {change.label}
    </span>
  );
}

const Source = ({ color, title, sub, amount }: { color: string; title: string; sub: string; amount: number }) => (
  <div className="flex items-center gap-3 border-t border-[#EAECF0] py-[13px]">
    <span className="h-[10px] w-[10px] shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden="true" />
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-[14px] font-semibold text-[#101828]">{title}</span>
      <span className="text-[13px] text-[#667085]">{sub}</span>
    </span>
    <strong className="text-[15px] text-[#101828]">{naira(amount)}</strong>
  </div>
);

/* ----------------------------- Needs you ----------------------------- */

function Needs({ d, go, reload }: { d: Overview; go: Go; reload: () => Promise<void> }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState("");
  const [all, setAll] = useState(false);
  const run = async (key: string, work: () => Promise<string>) => {
    setBusy(key);
    try {
      toast.success(await work());
    } catch (e) {
      toast.error(errorMessage(e));
    }
    await reload();
    setBusy("");
  };

  const n = d.needs;
  const rows: { key: string; tone: "red" | "gold" | "blue"; tag: string; text: string; action: ReactNode }[] = [
    ...n.stuck.map((p) => ({
      key: p.reference,
      tone: "red" as const,
      tag: p.kind === "school" ? "Paid, no code yet" : "Paid, plan not on",
      text: `${p.who} paid ${naira(p.amount)} on ${whenText(p.at)}`,
      action: (
        <Btn tone="secondary" small busy={busy === p.reference} disabled={!!busy} onClick={() => run(p.reference, () => switchOnPlan(p.reference))}>
          {p.kind === "school" ? "Make the code" : "Switch on plan"}
        </Btn>
      ),
    })),
    ...n.refundedPlanOn.map((p) => ({
      key: p.reference,
      tone: "red" as const,
      tag: "Refunded, plan on",
      text: `${p.who} got a refund in Paystack, and the plan is still on`,
      action: (
        <Btn tone="secondary" small onClick={() => go({ tab: "payments", payment: p.reference })}>
          Open
        </Btn>
      ),
    })),
    ...n.unmatched.map((p) => ({
      key: p.reference,
      tone: "red" as const,
      tag: "Not in our records",
      text: `${p.who} paid ${p.currency === "NGN" ? naira(p.amount) : `${p.currency} ${p.amount}`} on ${whenText(p.at)}, and AlignTraits has no record of it`,
      action: (
        <Btn tone="secondary" small onClick={() => go({ tab: "payments", payment: p.reference })}>
          Open
        </Btn>
      ),
    })),
    ...(n.waiting > 0
      ? [
          {
            key: "waiting",
            tone: "gold" as const,
            tag: "Waiting",
            text: `${count(n.waiting, "payment has", "payments have")} waited more than 1 hour`,
            action: (
              <Btn tone="secondary" small busy={busy === "waiting"} disabled={!!busy} onClick={() => run("waiting", checkWaiting)}>
                Check with Paystack
              </Btn>
            ),
          },
        ]
      : []),
    ...n.universities.map((u, i) => ({
      key: `${u.id}${i}`,
      tone: "blue" as const,
      tag: "University plan",
      text: `${u.name} asked for ${u.plan}, ${naira(u.amount)}`,
      action: (
        <Btn tone="secondary" small onClick={() => navigate(`/admin/partner-universities/${u.id}`)}>
          Open
        </Btn>
      ),
    })),
    ...(n.partnersOwed.count > 0
      ? [
          {
            key: "partners",
            tone: "blue" as const,
            tag: "Partners",
            text: `${count(n.partnersOwed.count, "referral partner is", "referral partners are")} owed ${naira(n.partnersOwed.amount)}`,
            action: (
              <Btn tone="secondary" small onClick={() => go({ tab: "money-out" })}>
                See
              </Btn>
            ),
          },
        ]
      : []),
  ];
  const shown = all ? rows : rows.slice(0, 6);
  return (
    <Card>
      <CardTitle>Needs you</CardTitle>
      {rows.length === 0 && <p className="m-0 text-[14px] leading-[21px] text-[#475467]">Nothing right now. Payments that need a look, and money you owe, show here.</p>}
      <div className="-mt-2">
        {shown.map((r, i) => (
          <div key={r.key} className={`flex flex-col gap-2 py-3 md:flex-row md:items-center md:gap-[14px] ${i ? "border-t border-[#EAECF0]" : ""}`}>
            <span className="shrink-0 md:w-[150px]">
              <Pill tone={r.tone}>{r.tag}</Pill>
            </span>
            <span className="min-w-0 flex-1 break-words text-[14px] leading-[20px] text-[#101828]">{r.text}</span>
            <span className="shrink-0">{r.action}</span>
          </div>
        ))}
      </div>
      {rows.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-1 min-h-[44px] text-[14px] font-semibold text-[#004085] hover:underline">
          See {rows.length - shown.length} more
        </button>
      )}
    </Card>
  );
}

function EndingDialog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<EndingRow[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getEnding()
      .then(setRows)
      .catch((e) => setError(errorMessage(e)));
  }, []);
  return (
    <Dialog title="Plans ending in the next 14 days" onClose={onClose}>
      <ErrorNote>{error}</ErrorNote>
      {!rows && !error && <Loading />}
      <div>
        {rows?.map((r) => (
          <Fact key={r.id} label={r.name} sub={`${r.plan} · ${r.email}`}>
            {dateText(r.endsAt)}
          </Fact>
        ))}
      </div>
    </Dialog>
  );
}
