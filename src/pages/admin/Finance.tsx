import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiDownload } from "react-icons/fi";
import { toast } from "react-toastify";
import { Btn, Page } from "../../components/Admin/kit";
import MoneyOutTab from "../../components/Admin/finance/MoneyOutTab";
import OverviewTab from "../../components/Admin/finance/OverviewTab";
import PaymentsTab, { useDownload } from "../../components/Admin/finance/PaymentsTab";
import StatementsTab from "../../components/Admin/finance/StatementsTab";
import { PeriodPicker } from "../../components/Admin/finance/shared";
import { downloadStatement, PERIODS, type Period } from "../../services/adminFinance";
import { errorMessage } from "../../services/roles";

/* Finance (approved design, 23 Dec 2026): super admins only. The menu hides it from everyone else,
   the page sends them away, and the server refuses every call. */

const TABS = [
  { value: "overview", label: "Overview" },
  { value: "payments", label: "Payments" },
  { value: "money-out", label: "Money out" },
  { value: "statements", label: "Statements" },
] as const;
type Tab = (typeof TABS)[number]["value"];
const NO_FILTERS = { type: "", status: "", channel: "", search: "" };

export default function Finance() {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t.value === params.get("tab"))?.value || "overview";
  const period = (PERIODS.find((p) => p.value === params.get("period"))?.value || "this_month") as Period;
  const [label, setLabel] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [saving, setSaving] = useState(false);
  const download = useDownload(period, filters);
  const month = params.get("month");

  const go = (next: { tab?: string; period?: Period; payment?: string | null; month?: string }) => {
    const p = { tab, period, payment: null as string | null, month, ...next };
    const q: Record<string, string> = {};
    if (p.tab !== "overview") q.tab = p.tab;
    if (p.period !== "this_month") q.period = p.period;
    if (p.payment) q.payment = p.payment;
    if (p.month && p.tab === "statements") q.month = p.month;
    setParams(q, { replace: next.tab === undefined || next.tab === tab });
  };
  const onLabel = useCallback((s: string) => setLabel(s), []);

  const saveCsv = async () => {
    if (!month) return;
    setSaving(true);
    try {
      await downloadStatement(month);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div className="flex flex-col gap-3 sm:gap-0 xl:flex-row xl:items-end xl:justify-between xl:border-b xl:border-[#DBE4EE]">
        <div role="tablist" aria-label="Finance" className="flex gap-3 overflow-x-auto min-[380px]:gap-[14px] border-b border-[#DBE4EE] sm:gap-7 xl:border-0">
          {TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => go({ tab: t.value })}
              className={`-mb-px inline-flex min-h-[44px] shrink-0 items-center border-b-[3px] px-1 text-[15px] ${tab === t.value ? "border-[#004085] font-bold text-[#004085]" : "border-transparent font-medium text-[#4A5565] hover:text-[#004085]"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 sm:pt-3 xl:pb-2.5 xl:pt-0">
          {tab !== "statements" && <PeriodPicker value={period} label={label} onChange={(p) => (setLabel(""), go({ period: p }))} />}
          {tab === "payments" && (
            <span className="hidden lg:inline-flex">
              <Btn tone="secondary" small busy={download.busy} onClick={download.run}>
                <FiDownload className="h-4 w-4" aria-hidden="true" />
                Download CSV
              </Btn>
            </span>
          )}
          {tab === "statements" && (
            <>
              <Btn tone="secondary" small busy={saving} disabled={!month} onClick={saveCsv}>
                <FiDownload className="h-4 w-4" aria-hidden="true" />
                CSV
              </Btn>
              <Btn small disabled={!month} onClick={() => window.print()}>
                Print or save as PDF
              </Btn>
            </>
          )}
        </div>
      </div>

      {tab === "overview" && <OverviewTab period={period} onLabel={onLabel} go={go} />}
      {tab === "payments" && <PaymentsTab period={period} onLabel={onLabel} payment={params.get("payment")} openPayment={(payment) => go({ payment })} filters={filters} setFilters={setFilters} download={download} />}
      {tab === "money-out" && <MoneyOutTab period={period} onLabel={onLabel} />}
      {tab === "statements" && <StatementsTab month={month} setMonth={(m) => go({ month: m })} />}
    </Page>
  );
}
