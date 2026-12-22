import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiExternalLink, FiRefreshCw } from "react-icons/fi";
import { getAutomation, nextRun, runFeatureNow, saveAutomation, usd, type Automation, type AutomationFeature } from "../../../services/automation";
import { errorMessage } from "../../../services/roles";
import { Btn, Card, ErrorNote, Loading, Pill } from "../../../components/Admin/kit";
import { AllyMark } from "../../../components/community/AllyMark";
import Switch from "./Switch";
import { AllyReportsCard, DataCheckCard } from "./AutomateCards";

/*
  Admin, Website, Automate (21 Dec 2026): one main switch, a monthly budget, credit spent
  and left, analytics, and a switch and "Run now" for each feature. When Automate is off, or
  the credit runs out, every feature goes back to default mode.
*/
const CONSOLE_URL = "https://platform.claude.com/settings/billing";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }).replace(/ (am|pm)$/i, (x) => ` ${x.trim().toLowerCase().replace("am", "a.m.").replace("pm", "p.m.")}`);
const dayWhen = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
const ago = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "1 day" : `${d} days`;
};

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl border border-[#DBE4EE] bg-white px-4 py-3.5">
      <span className="text-[13px] font-semibold text-[#475467]">{label}</span>
      <span className="font-['Fira_Sans'] text-[26px] font-extrabold leading-tight text-[#002650]">{value}</span>
      {sub && <span className="text-[13px] text-[#667085]">{sub}</span>}
    </div>
  );
}

function FeatureRow({ f, enabled, busy, onToggle, onRun }: { f: AutomationFeature; enabled: boolean; busy: boolean; onToggle: (on: boolean) => void; onRun: () => void }) {
  const usingClaude = enabled && f.on;
  const stat = !f.on
    ? "Off this month"
    : f.event
    ? `${f.month.answered || 0} answered, ${f.month.handedOver || 0} handed over · ${usd(f.month.cost)}`
    : [f.drafts ? `${f.month.drafts} ${f.month.drafts === 1 ? "draft" : "drafts"}${f.month.approved ? `, ${f.month.approved} approved` : ""}` : `${f.month.items} ${f.key === "parentWeekly" ? "emails" : "posts"}`, usd(f.month.cost)].join(" · ");
  return (
    <div className="grid grid-cols-1 gap-3 border-t border-[#EAECF0] px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_220px_200px_56px] lg:items-center lg:gap-5">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[16px] font-bold text-[#002650]">{f.label}</span>
          <span className="text-[14px] leading-[21px] text-[#33669D]">{f.what}</span>
          <span className="text-[13px] text-[#667085]">When off: {f.whenOff}</span>
          {f.lastRun && (f.lastRun.status === "failed" || f.lastRun.status === "stopped") && (
            <span className="text-[13px] text-[#B42318]">
              Last run {when(f.lastRun.at)} {f.lastRun.status === "failed" ? "failed" : "stopped"}
              {f.lastRun.error ? `: ${f.lastRun.error}` : ""}
            </span>
          )}
        </div>
        <span className="lg:hidden">
          <Switch on={f.on} busy={busy} onChange={onToggle} label={`${f.label} on or off`} />
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[14px] font-semibold text-[#002650]">{f.when}</span>
        <span className="text-[13px] text-[#475467]">{stat}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {usingClaude ? <Pill tone="blue">Claude</Pill> : <Pill>Default mode</Pill>}
        {f.on && !f.event && (enabled || f.hasDefault) && (
          <button type="button" onClick={onRun} className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-[#004085] hover:bg-[#EEF4FF] lg:min-h-0 lg:py-1">
            <FiRefreshCw size={14} aria-hidden="true" />
            Run now
          </button>
        )}
      </div>
      <div className="hidden justify-end lg:flex">
        <Switch on={f.on} busy={busy} onChange={onToggle} label={`${f.label} on or off`} />
      </div>
    </div>
  );
}

export default function AutomateTab({ onWaiting }: { onWaiting?: (n: number) => void }) {
  const [data, setData] = useState<Automation | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editBudget, setEditBudget] = useState(false);
  const [budget, setBudget] = useState("");
  const [addCredit, setAddCredit] = useState(false);
  const [credit, setCredit] = useState("");

  const load = () =>
    getAutomation()
      .then((d) => {
        setData(d);
        onWaiting?.(d.analytics.waiting);
      })
      .catch((err) => setError(errorMessage(err, "We could not load Automate.")));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (body: Parameters<typeof saveAutomation>[0], done?: string) => {
    setBusy(true);
    try {
      const next = await saveAutomation(body);
      setData(next);
      onWaiting?.(next.analytics.waiting);
      if (done) toast.success(done);
      return true;
    } catch (err) {
      toast.error(errorMessage(err, "We could not save that change. Try again."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const run = async (f: AutomationFeature) => {
    try {
      toast.info(await runFeatureNow(f.key));
      setTimeout(load, 8000);
    } catch (err) {
      toast.error(errorMessage(err, "We could not start it."));
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  const s = data.settings;
  const c = data.credit;
  const out = s.stoppedReason === "credit";
  const pct = Math.min(100, Math.round((c.spentThisMonth / Math.max(0.01, c.budget)) * 100));
  const spendRows = data.features.filter((f) => f.month.cost > 0).sort((a, b) => b.month.cost - a.month.cost);
  const maxSpend = spendRows[0]?.month.cost || 1;
  const dataCheck = data.features.find((f) => f.key === "dataCheck");
  const allyReports = data.features.find((f) => f.key === "allyReports");
  const upcoming = data.features
    .filter((f) => f.on && (s.enabled || f.hasDefault))
    .filter((f) => f.cron)
    .map((f) => ({ f, at: f.key === "dataCheck" && f.round ? new Date(f.round.nextRunAt) : nextRun(f.cron) }))
    .filter((x) => x.at)
    .sort((a, b) => (a.at as Date).getTime() - (b.at as Date).getTime())
    .slice(0, 3);

  return (
    <div className="flex flex-col gap-5">
      {s.stoppedReason && !s.enabled && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-4 sm:px-5">
          <FiAlertTriangle size={22} className="mt-0.5 shrink-0 text-[#B42318]" aria-hidden="true" />
          <div className="flex flex-col gap-1 text-[#912018]">
            <span className="text-[16px] font-bold">Automate turned itself off{s.stoppedAt ? ` on ${when(s.stoppedAt)}` : ""}</span>
            <span className="text-[14px] leading-[21px]">
              {out
                ? 'Claude said the credit has run out. Every feature is back in default mode and students see no errors. Your feature choices are kept. Add credit in the Claude Console, tap "I added credit", then turn Automate on. All admins got an email about this.'
                : s.stoppedReason === "budget"
                  ? "This month's budget is used up. Every feature is back in default mode. Raise the budget, or wait for it to start again next month."
                  : "The Claude API key is missing or wrong on the server. Add ANTHROPIC_API_KEY on Railway, then turn Automate on."}
            </span>
          </div>
        </div>
      )}
      {!data.hasKey && !s.stoppedReason && (
        <p className="rounded-2xl border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3 text-[14px] leading-[21px] text-[#93370D]">
          Add <strong>ANTHROPIC_API_KEY</strong> in Railway's variables before you turn Automate on. Web search must also be allowed for the key's organisation in the Claude Console.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#DBE4EE] bg-white">
                  <AllyMark size={26} />
                </span>
                <h2 className="font-['Fira_Sans'] text-[20px] font-extrabold text-[#002650] sm:text-[22px]">Automate with Claude</h2>
              </div>
              <span className={`flex shrink-0 items-center gap-2.5 text-[15px] font-bold ${s.enabled ? "text-[#1B7F4D]" : "text-[#B42318]"}`}>
                {s.enabled ? "On" : "Off"}
                <Switch
                  on={s.enabled}
                  busy={busy}
                  onChange={(v) => save({ enabled: v }, v ? "Automate is on." : "Automate is off. Everything is in default mode.")}
                  label="Automate with Claude on or off"
                />
              </span>
            </div>
            <span className={`text-[14px] ${s.enabled ? "text-[#475467]" : out ? "font-semibold text-[#B42318]" : "text-[#475467]"}`}>
              {s.enabled
                ? `On since ${s.enabledAt ? when(s.enabledAt) : "now"}${s.enabledBy ? `, turned on by ${s.enabledBy}` : ""}`
                : out
                  ? `Off: the credit ran out${s.stoppedAt ? ` on ${when(s.stoppedAt)}` : ""}. Default mode since then.`
                  : "Off. Every feature is in default mode."}
            </span>
            {upcoming.length > 0 && (
              <div className="flex flex-col gap-1.5 rounded-xl bg-[#F7F9FC] px-3.5 py-3">
                <span className="text-[12px] font-bold tracking-[0.5px] text-[#475467]">NEXT RUNS</span>
                {upcoming.map(({ f, at }) => (
                  <span key={f.key} className="text-[14px] text-[#002650]">
                    {f.label} · {when((at as Date).toISOString())}
                  </span>
                ))}
              </div>
            )}
            <p className="max-w-[760px] text-[14px] leading-[22px] text-[#33669D]">
              When Automate is on, each feature you switch on below uses Claude. When it is off, or the credit runs out, every feature goes back to default mode, the way
              AlignTraits works today. Nothing students see stops working. Drafts wait in the Review queue until someone approves them, unless you switch on Auto approve
              for that feature.
            </p>
          </div>
        </Card>

        <Card>
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[16px] font-bold text-[#002650]">Credit this month</span>
              <span className="text-[13px] text-[#667085]">Model: Claude Haiku 5.5</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className={`font-['Fira_Sans'] text-[32px] font-extrabold ${out ? "text-[#B42318]" : "text-[#004085]"}`}>{usd(c.spentThisMonth)}</span>
              <span className="text-[15px] text-[#475467]">spent of {usd(c.budget)} monthly budget</span>
            </div>
            <span className="relative block h-3 rounded-full bg-[#EEF2F6]" role="img" aria-label={`${pct}% of the budget used`}>
              <span className={`absolute inset-y-0 left-0 rounded-full ${out ? "bg-[#B42318]" : "bg-[#004085]"}`} style={{ width: `${Math.max(pct, 2)}%` }} />
            </span>
            <span className={`text-[13px] ${out ? "font-semibold text-[#B42318]" : "text-[#667085]"}`}>
              {out ? "Claude said the credit has run out." : "Automate stops by itself at the budget, or when Claude says the credit has run out."}
            </span>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] text-[#475467]">Credit left (estimate)</span>
                <span className={`text-[18px] font-bold ${out ? "text-[#B42318]" : "text-[#004085]"}`}>{out ? "$0.00" : c.creditLeft === null ? "Not set" : usd(c.creditLeft)}</span>
                <span className="text-[12px] text-[#667085]">
                  {c.creditAddedAt ? `${usd(c.creditAddedUsd)} added on ${dayWhen(c.creditAddedAt)}, minus spend` : 'Tap "I added credit" after you buy credit'}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] text-[#475467]">Resets on</span>
                <span className="text-[18px] font-bold text-[#002650]">{dayWhen(c.resetsOn)}</span>
                <span className="text-[12px] text-[#667085]">The budget starts again each month</span>
              </div>
            </div>
            {editBudget && (
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await save({ budgetUsd: Number(budget) }, "Budget saved.")) setEditBudget(false);
                }}
              >
                <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#344054]">
                  Monthly budget in dollars
                  <input inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} className="h-11 w-36 rounded-lg border border-[#D0D5DD] px-3 text-[16px]" />
                </label>
                <Btn type="submit" busy={busy}>
                  Save
                </Btn>
                <Btn tone="ghost" onClick={() => setEditBudget(false)}>
                  Cancel
                </Btn>
              </form>
            )}
            {addCredit && (
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (await save({ creditAddedUsd: Number(credit) }, "Credit noted. You can turn Automate on.")) setAddCredit(false);
                }}
              >
                <label className="flex flex-col gap-1 text-[13px] font-semibold text-[#344054]">
                  Credit you added, in dollars
                  <input inputMode="decimal" value={credit} onChange={(e) => setCredit(e.target.value)} className="h-11 w-36 rounded-lg border border-[#D0D5DD] px-3 text-[16px]" />
                </label>
                <Btn type="submit" busy={busy}>
                  Save
                </Btn>
                <Btn tone="ghost" onClick={() => setAddCredit(false)}>
                  Cancel
                </Btn>
              </form>
            )}
            {!editBudget && !addCredit && (
              <div className="flex flex-wrap items-center gap-2.5">
                <Btn
                  tone="secondary"
                  onClick={() => {
                    setBudget(String(s.budgetUsd));
                    setEditBudget(true);
                  }}
                >
                  Edit budget
                </Btn>
                <Btn
                  tone="secondary"
                  onClick={() => {
                    setCredit("");
                    setAddCredit(true);
                  }}
                >
                  I added credit
                </Btn>
                <a href={CONSOLE_URL} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-[#0071ED]">
                  Open Claude Console <FiExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Runs this month" value={String(data.analytics.runs)} />
        <Stat label="Drafts made" value={String(data.analytics.drafts)} sub={`${data.analytics.approved} approved, ${data.analytics.rejected} rejected`} />
        <Stat label="Waiting for review" value={String(data.analytics.waiting)} sub={data.analytics.oldestWaiting ? `Oldest: ${ago(data.analytics.oldestWaiting)}` : "Nothing waiting"} />
        <Stat label="Emails sent" value={data.analytics.parentEmails.toLocaleString("en-NG")} sub="Parent weekly emails" />
      </div>

      <Card>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-[16px] font-bold text-[#002650]">Spend by feature this month</span>
            <span className="text-[13px] text-[#667085]">
              {data.analytics.approvalRate === null ? "No decisions yet" : `Approval rate ${Math.round(data.analytics.approvalRate * 100)}%`}
              {data.analytics.costPerDraft !== null ? ` · Average cost per draft ${usd(data.analytics.costPerDraft)}` : ""}
            </span>
          </div>
          {spendRows.length === 0 && <p className="text-[14px] text-[#667085]">Nothing spent yet this month.</p>}
          {spendRows.map((f) => (
            <div key={f.key} className="grid grid-cols-[minmax(0,130px)_1fr_56px] items-center gap-3 text-[13px] text-[#344054] sm:grid-cols-[180px_1fr_56px]">
              <span className="truncate">{f.label}</span>
              <span className="relative block h-2.5 rounded-full bg-[#EEF2F6]">
                <span className="absolute inset-y-0 left-0 rounded-full bg-[#004085]" style={{ width: `${Math.max(4, Math.round((f.month.cost / maxSpend) * 100))}%` }} />
              </span>
              <span className="text-right font-semibold text-[#002650]">{usd(f.month.cost)}</span>
            </div>
          ))}
        </div>
      </Card>

      {dataCheck && (
        <DataCheckCard
          f={dataCheck}
          enabled={s.enabled}
          busy={busy}
          onToggle={(on) => save({ features: { dataCheck: { on } } }, `The data check is ${on ? "on" : "off"}.`)}
          onRun={() => run(dataCheck)}
        />
      )}
      {allyReports && (
        <AllyReportsCard
          f={allyReports}
          busy={busy}
          onToggle={(on) => save({ features: { allyReports: { on } } }, `Ally on reports is ${on ? "on" : "off"}.`)}
          onPart={(part, on) => save({ features: { allyReports: { parts: { [part]: on } } } }, "Saved.")}
        />
      )}

      <div className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
          <span className="text-[18px] font-bold text-[#002650]">Features</span>
          <span className="text-[13px] text-[#667085]">{s.enabled ? "Switch each one on or off. Times are West Africa Time." : "Your choices come back when Automate is on again"}</span>
        </div>
        <div className="hidden grid-cols-[minmax(0,1fr)_220px_200px_56px] gap-5 border-t border-[#EAECF0] bg-[#F7F9FC] px-5 py-2.5 text-[12px] font-bold tracking-[0.4px] text-[#475467] lg:grid">
          <span>FEATURE</span>
          <span>WHEN AND THIS MONTH</span>
          <span>RUNS ON</span>
          <span className="text-right">ON</span>
        </div>
        {data.features.filter((f) => f.key !== "dataCheck" && f.key !== "allyReports").map((f) => (
          <FeatureRow
            key={f.key}
            f={f}
            enabled={s.enabled}
            busy={busy}
            onToggle={(on) => save({ features: { [f.key]: { on } } }, `${f.label} is ${on ? "on" : "off"}.`)}
            onRun={() => run(f)}
          />
        ))}
      </div>
    </div>
  );
}
