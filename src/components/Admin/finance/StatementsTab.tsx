import { useEffect, useState, type ReactNode } from "react";
import { getStatement, getStatementMonths, type Statement, type StatementLine, type StatementMonth } from "../../../services/adminFinance";
import { errorMessage } from "../../../services/roles";
import Logo from "../../../assets/logo.svg";
import { Card, CardTitle, ErrorNote, inputClass, Loading } from "../kit";
import { count, naira } from "./shared";

const PRINT_CSS = `@media print {
  @page { size: A4; margin: 14mm; }
  body * { visibility: hidden !important; }
  html, body, #root, .at-admin { height: auto !important; overflow: visible !important; }
  #finance-statement, #finance-statement * { visibility: visible !important; }
  #finance-statement { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; padding: 0 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;

export default function StatementsTab({ month, setMonth }: { month: string | null; setMonth: (m: string) => void }) {
  const [months, setMonths] = useState<StatementMonth[] | null>(null);
  const [s, setS] = useState<Statement | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStatementMonths()
      .then((m) => {
        setMonths(m);
        if (!month && m[0]) setMonth(m[0].month);
      })
      .catch((e) => setError(errorMessage(e)));
    // Once, when the tab opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!month) return;
    let alive = true;
    setS(null);
    setError("");
    getStatement(month)
      .then((r) => alive && setS(r))
      .catch((e) => alive && setError(errorMessage(e)));
    return () => {
      alive = false;
    };
  }, [month]);

  if (!months) return error ? <ErrorNote>{error}</ErrorNote> : <Loading />;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <style>{PRINT_CSS}</style>
      <select aria-label="Month" className={`${inputClass} lg:hidden`} value={month || ""} onChange={(e) => setMonth(e.target.value)}>
        {months.map((m) => (
          <option key={m.month} value={m.month}>
            {m.label}
            {m.finished ? "" : ", so far"}
          </option>
        ))}
      </select>
      <Card className="hidden w-[280px] shrink-0 lg:block">
        <CardTitle>Months</CardTitle>
        <div className="max-h-[560px] overflow-y-auto">
          {months.map((m) => (
            <button
              key={m.month}
              type="button"
              aria-pressed={m.month === month}
              onClick={() => setMonth(m.month)}
              className={`flex w-full items-center justify-between rounded-lg p-3 text-left text-[14px] ${m.month === month ? "bg-[#EEF4FF] text-[#004085]" : "text-[#101828] hover:bg-[#F9FAFB]"}`}
            >
              <span className="font-semibold">{m.label}</span>
              <span className="text-[#475467]">{m.finished ? "Ready" : "So far"}</span>
            </button>
          ))}
        </div>
      </Card>
      <div className="min-w-0 flex-1">
        <ErrorNote>{error}</ErrorNote>
        {!s && !error && <Loading />}
        {s && <Sheet s={s} />}
      </div>
    </div>
  );
}

function Sheet({ s }: { s: Statement }) {
  return (
    <article id="finance-statement" className="flex flex-col rounded-xl border border-[#EAECF0] bg-white px-5 py-6 text-[#101828] sm:px-12 sm:py-10">
      <div className="flex items-start justify-between gap-4">
        <img src={Logo} alt="AlignTraits" className="w-[130px] sm:w-[150px]" />
        <p className="m-0 text-right text-[12px] leading-[20px] text-[#475467] sm:text-[13px]">
          <strong className="text-[#101828]">ALIGNTRAITS LIMITED</strong>
          <br />
          Printed {s.printed}
        </p>
      </div>
      <h2 className="m-0 pt-7 text-[22px] font-bold text-[#002650] sm:text-[26px]" style={{ fontFamily: "'Fira Sans', sans-serif" }}>
        Statement, {s.title}
      </h2>
      <p className="m-0 pt-1 text-[14px] text-[#475467]">
        {s.range}.{s.finished ? "" : " The month is not finished."}
      </p>
      <Section title="Money in" lines={s.in}>
        <Line label="Total in" amount={s.totalIn} bold />
      </Section>
      <Section title="Fees and refunds" lines={s.back} />
      <Section title="Money out" lines={s.out} />
      <div className="mt-[18px] flex justify-between rounded-[10px] bg-[#EEF4FF] px-4 py-3.5 text-[16px] font-bold text-[#004085]">
        <span>Left over</span>
        <span>{naira(s.leftOver)}</span>
      </div>
      <p className="m-0 pt-4 text-[12px] leading-[18px] text-[#667085]">
        Made from AlignTraits payment records and the costs entered by the team. It is not an audited account, and tax is not worked out here.
        {s.feesMissing > 0 ? ` Paystack has no fee for ${count(s.feesMissing, "older payment")}, so the fees may be a little low.` : ""}
      </p>
    </article>
  );
}

const Section = ({ title, lines, children }: { title: string; lines: StatementLine[]; children?: ReactNode }) => (
  <section>
    <h3 className="m-0 pt-[18px] text-[13px] font-bold text-[#004085]">{title}</h3>
    <div className="divide-y divide-[#EAECF0]">
      {lines.map((l) => (
        <Line key={l.label} {...l} />
      ))}
      {children}
    </div>
  </section>
);
const Line = ({ label, amount, minus, bold }: StatementLine & { bold?: boolean }) => (
  <div className={`flex justify-between gap-4 py-2.5 text-[14px] ${bold ? "font-bold" : ""}`}>
    <span>{label}</span>
    <span className="shrink-0">
      {minus && amount > 0 ? "− " : ""}
      {naira(amount)}
    </span>
  </div>
);
