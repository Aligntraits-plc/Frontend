import { useCallback, useEffect, useRef, useState } from "react";
import { FiChevronDown, FiDownload, FiFilter, FiSearch } from "react-icons/fi";
import { toast } from "react-toastify";
import { downloadPayments, getPayments, type PayFilters, type PayList, type PayRow, type Period } from "../../../services/adminFinance";
import { errorMessage } from "../../../services/roles";
import { Btn, Empty, ErrorNote, Loading } from "../kit";
import PaymentPanel from "./PaymentPanel";
import { count, money, paidWith, StatePill, SyncNote, whenText } from "./shared";

const TYPES = [
  ["", "All types"],
  ["quarterly", "3 month plan"],
  ["yearly", "Full year plan"],
  ["older", "Older plans"],
  ["school", "School seats"],
  ["university", "University plans"],
];
const STATUSES = [
  ["", "All statuses"],
  ["paid", "Paid"],
  ["stuck", "Paid, plan not on"],
  ["waiting", "Waiting"],
  ["refunded", "Refunded"],
  ["not_paid", "Not paid"],
  ["unmatched", "Not in our records"],
];
const CHANNELS = [
  ["", "Card and transfer"],
  ["card", "Card"],
  ["transfer", "Bank transfer"],
];

type Filters = Omit<PayFilters, "period">;

function Pick({ label, value, options, onChange }: { label: string; value: string; options: string[][]; onChange: (v: string) => void }) {
  return (
    <span className="relative inline-flex min-w-0">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full appearance-none rounded-lg border border-[#D0D5DD] bg-white pl-3 pr-9 text-[14px] text-[#344054] focus:border-[#004085] focus:outline-none focus:ring-2 focus:ring-[#004085]/15"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <FiChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#344054]" aria-hidden="true" />
    </span>
  );
}

export default function PaymentsTab({
  period,
  onLabel,
  payment,
  openPayment,
  filters,
  setFilters,
  download,
}: {
  period: Period;
  onLabel: (s: string) => void;
  payment: string | null;
  openPayment: (reference: string | null) => void;
  filters: Filters;
  setFilters: (f: Filters) => void;
  /** The Download CSV button, shown beside Filters on a phone. */
  download: { busy: boolean; run: () => void };
}) {
  const [list, setList] = useState<PayList | null>(null);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [typed, setTyped] = useState(filters.search);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const asked = useRef(0);

  // Search a moment after typing stops.
  useEffect(() => {
    if (typed.trim() === filters.search) return;
    const t = setTimeout(() => setFilters({ ...filters, search: typed.trim() }), 400);
    return () => clearTimeout(t);
  }, [typed, filters, setFilters]);
  useEffect(() => setPage(1), [filters, period]);

  const load = useCallback(() => {
    const mine = ++asked.current;
    setLoading(true);
    return getPayments({ period, ...filters }, page)
      .then((r) => {
        if (mine !== asked.current) return;
        setList(r);
        setError("");
        onLabel(r.period.label);
      })
      .catch((e) => mine === asked.current && setError(errorMessage(e)))
      .finally(() => mine === asked.current && setLoading(false));
  }, [period, filters, page, onLabel]);
  useEffect(() => {
    load();
  }, [load]);
  const reading = !!list?.sync.reading;
  useEffect(() => {
    if (!reading) return;
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [reading, load]);

  const picks = (
    <>
      <Pick label="Type" value={filters.type} options={TYPES} onChange={(type) => setFilters({ ...filters, type })} />
      <Pick label="Status" value={filters.status} options={STATUSES} onChange={(status) => setFilters({ ...filters, status })} />
      <Pick label="Paid with" value={filters.channel} options={CHANNELS} onChange={(channel) => setFilters({ ...filters, channel })} />
    </>
  );
  const on = [filters.type, filters.status, filters.channel].filter(Boolean).length;
  const from = list && list.total ? (list.page - 1) * list.pageSize + 1 : 0;
  const to = list ? Math.min(list.total, list.page * list.pageSize) : 0;

  return (
    <>
      <SyncNote sync={list?.sync} />
      <div className="flex flex-col gap-2.5 lg:flex-row">
        <label className="flex h-11 min-w-0 shrink-0 items-center lg:flex-1 lg:shrink gap-2.5 rounded-lg border border-[#D0D5DD] bg-white px-3 focus-within:border-[#004085] focus-within:ring-2 focus-within:ring-[#004085]/15">
          <FiSearch className="h-[18px] w-[18px] shrink-0 text-[#0062CC]" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search payments"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            maxLength={100}
            placeholder="Name, email, school or reference"
            className="min-w-0 flex-1 border-0 bg-transparent text-[15px] text-[#101828] outline-none placeholder:text-[#98A2B3]"
          />
        </label>
        <div className="grid grid-cols-2 gap-2 lg:hidden">
          <Btn tone="secondary" onClick={() => setOpen(!open)}>
            <FiFilter className="h-4 w-4" aria-hidden="true" />
            Filters{on ? ` (${on})` : ""}
          </Btn>
          <Btn tone="secondary" busy={download.busy} onClick={download.run}>
            <FiDownload className="h-4 w-4" aria-hidden="true" />
            CSV
          </Btn>
        </div>
        {open && <div className="grid gap-2 sm:grid-cols-3 lg:hidden">{picks}</div>}
        <div className="hidden gap-2.5 lg:flex">{picks}</div>
      </div>

      <ErrorNote>{error}</ErrorNote>
      {!list && !error && <Loading />}
      {list && list.total === 0 && (
        <Empty title="No payments here">{on || filters.search ? "Try another search, or clear the filters." : "Payments show here as soon as someone opens Paystack."}</Empty>
      )}
      {list && list.total > 0 && (
        <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"} aria-busy={loading}>
          <section className="hidden overflow-hidden rounded-2xl border border-[#EAECF0] bg-white lg:block">
            <table className="w-full table-fixed text-left text-[14px]">
              <thead className="bg-[#F9FAFB] text-[13px] text-[#475467]">
                <tr>
                  <th className="w-[17%] py-3 pl-5 font-semibold">Date</th>
                  <th className="w-[26%] py-3 pr-3 font-semibold">Who</th>
                  <th className="w-[16%] py-3 pr-3 font-semibold">For</th>
                  <th className="w-[13%] py-3 pr-3 font-semibold">Paid with</th>
                  <th className="w-[11%] py-3 pr-6 text-right font-semibold">Amount</th>
                  <th className="w-[17%] py-3 pr-5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((p) => (
                  <tr key={p.reference} onClick={() => openPayment(p.reference)} className={`cursor-pointer border-t border-[#EAECF0] text-[#101828] hover:bg-[#F9FAFB] ${payment === p.reference ? "bg-[#F5F8FF]" : ""}`}>
                    <td className="py-[13px] pl-5 pr-3 text-[#475467]">{whenText(p.at)}</td>
                    <td className="py-[13px] pr-3">
                      <button type="button" className="block max-w-full truncate text-left font-semibold hover:underline" onClick={(e) => (e.stopPropagation(), openPayment(p.reference))}>
                        {p.who}
                      </button>
                      {p.sub && <span className="block truncate text-[13px] text-[#667085]">{p.sub}</span>}
                    </td>
                    <td className="py-[13px] pr-3">{p.forLabel}</td>
                    <td className="py-[13px] pr-3 text-[#475467]">{paidWith(p.channel)}</td>
                    <td className="py-[13px] pr-6 text-right font-semibold">{money(p)}</td>
                    <td className="py-[13px] pr-5">
                      <StatePill p={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <div className="flex flex-col gap-3 lg:hidden">
            {list.rows.map((p) => (
              <PayCard key={p.reference} p={p} onOpen={() => openPayment(p.reference)} />
            ))}
          </div>
          <div className="flex items-center justify-between gap-3 pt-4 text-[14px] text-[#475467]">
            <span>
              {from.toLocaleString("en-NG")} to {to.toLocaleString("en-NG")} of {count(list.total, "payment")}
            </span>
            {list.total > list.pageSize && (
              <span className="flex gap-2">
                <Btn tone="secondary" small disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>
                  Back
                </Btn>
                <Btn tone="secondary" small disabled={to >= list.total || loading} onClick={() => setPage(page + 1)}>
                  Next
                </Btn>
              </span>
            )}
          </div>
        </div>
      )}
      {payment && <PaymentPanel key={payment} reference={payment} onClose={() => openPayment(null)} onChanged={load} />}
    </>
  );
}

const PayCard = ({ p, onOpen }: { p: PayRow; onOpen: () => void }) => (
  <button type="button" onClick={onOpen} className="flex w-full flex-col items-start gap-2 rounded-[14px] border border-[#EAECF0] bg-white p-[14px] text-left">
    <span className="flex w-full justify-between gap-2.5 text-[15px] font-semibold text-[#101828]">
      <span className="min-w-0 break-words">{p.who}</span>
      <span className="shrink-0">{money(p)}</span>
    </span>
    <span className="text-[13px] leading-[19px] text-[#667085]">
      {p.forLabel} · {paidWith(p.channel)} · {whenText(p.at)}
    </span>
    <StatePill p={p} />
  </button>
);

/** The CSV of what the filters show. */
export function useDownload(period: Period, filters: Filters) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await downloadPayments({ period, ...filters });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}
