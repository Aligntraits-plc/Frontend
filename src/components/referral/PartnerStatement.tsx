import { useEffect, useState } from "react";
import { errorMessage } from "../../services/roles";
import { getStatement, naira, type Statement } from "../../services/growth";

/* A partner's monthly payout statement, for admins (partnerId given) and for the partner
   themselves (partnerId null). "Download PDF" opens the browser's print dialog with only
   the A4 statement on the page; "Download CSV" saves the same rows for a spreadsheet. */

const monthName = (m: string) => {
  const [y, mo] = m.split("-").map(Number);
  return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
};
const day = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

const PRINT_CSS = `@media print {
  @page { size: A4; margin: 14mm; }
  body * { visibility: hidden !important; }
  #partner-statement, #partner-statement * { visibility: visible !important; }
  #partner-statement { position: absolute; left: 0; top: 0; width: 100%; border: 0 !important; box-shadow: none !important; }
}`;

function toCsv(s: Statement) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    ["AlignTraits partner payout statement", s.partner.name, monthName(s.month)],
    [],
    ["Opening balance", s.opening],
    ["Earned this month", s.earned],
    ["Paid out this month", s.paidOut],
    ["Closing balance", s.closing],
    [],
    ["Date", "Student", "Plan", "Paystack reference", "Paid", "Currency", `${Math.round(s.share * 100)}%`],
    ...s.rows.map((r) => [new Date(r.paidAt).toISOString().slice(0, 10), r.student, `${r.plan}, first payment`, r.reference, r.amount, r.currency, r.share]),
    [],
    ["Payout date", "Transfer reference", "Recorded by", "Amount"],
    ...s.payouts.map((p) => [new Date(p.paidOn).toISOString().slice(0, 10), p.reference || "", p.recordedBy || "", p.amount]),
  ];
  return lines.map((l) => l.map(esc).join(",")).join("\n");
}

export default function PartnerStatement({ partnerId }: { partnerId: string | null }) {
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [s, setS] = useState<Statement | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setError("");
    getStatement(partnerId, month)
      .then(setS)
      .catch((err) => setError(errorMessage(err)));
  }, [partnerId, month]);

  const downloadCsv = () => {
    if (!s) return;
    const blob = new Blob([toCsv(s)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `aligntraits-statement-${s.partner.slug}-${s.month}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (error) return <p role="alert" className="text-[14px] text-[#B42318]">{error}</p>;
  if (!s) return <p className="text-[14px] text-[#475467]">Loading the statement...</p>;
  const share = Math.round(s.share * 100);

  return (
    <div className="flex flex-col gap-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-end gap-3 print:hidden">
        <label className="flex flex-col gap-1.5 text-[14px] font-medium text-[#344054]">
          Month
          <select className="h-11 rounded-lg border border-[#D0D5DD] bg-white px-3 text-[15px]" value={s.month} onChange={(e) => setMonth(e.target.value)}>
            {(s.months.includes(s.month) ? s.months : [s.month, ...s.months]).map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => window.print()} className="h-11 rounded-lg bg-[#004085] px-4 text-[14px] font-semibold text-white">
          Download PDF
        </button>
        <button type="button" onClick={downloadCsv} className="h-11 rounded-lg border border-[#D0D5DD] bg-white px-4 text-[14px] font-semibold text-[#344054]">
          Download CSV
        </button>
      </div>

      <article id="partner-statement" className="mx-auto w-full max-w-[794px] rounded-xl border border-[#DBE4EE] bg-white p-6 text-[#002650] sm:p-12">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <span className="font-['Fira_Sans',sans-serif] text-[22px] font-extrabold tracking-[0.04em] text-[#004085]">ALIGNTRAITS</span>
          <div className="sm:text-right">
            <p className="m-0 font-['Fira_Sans',sans-serif] text-[20px] font-bold">Partner payout statement</p>
            <p className="m-0 text-[13px] text-[#33669D]">{monthName(s.month)}</p>
            <p className="m-0 text-[12px] text-[#33669D]">
              Statement {s.partner.slug}-{s.month}
            </p>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-lg bg-[#F2F5F9] p-4 text-[13px] leading-relaxed sm:grid-cols-2">
          <div>
            <strong>Partner</strong>
            <br />
            {s.partner.name}
            <br />
            {s.partner.email}
          </div>
          <div>
            <strong>Terms</strong>
            <br />
            {share}% of the first monthly Local (₦3,700) or Global (₦5,500) payment of each student who signed up with the link. Renewals and school code students excluded.
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 overflow-hidden rounded-lg border border-[#DBE4EE] sm:grid-cols-4">
          <Box label="Opening balance" value={naira(s.opening)} />
          <Box label="Earned this month" value={naira(s.earned)} />
          <Box label="Paid out this month" value={naira(s.paidOut)} />
          <Box label="Closing balance" value={naira(s.closing)} gold />
        </div>

        <h2 className="mt-7 text-[14px] font-bold">First payments by referred students ({s.rows.length})</h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[12px]">
            <thead>
              <tr className="border-b border-[#DBE4EE] text-[#33669D]">
                <th className="px-1 py-1.5 font-semibold">Date</th>
                <th className="px-1 py-1.5 font-semibold">Student</th>
                <th className="px-1 py-1.5 font-semibold">Plan</th>
                <th className="px-1 py-1.5 font-semibold">Paystack reference</th>
                <th className="px-1 py-1.5 text-right font-semibold">Paid</th>
                <th className="px-1 py-1.5 text-right font-semibold">{share}%</th>
              </tr>
            </thead>
            <tbody>
              {s.rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-1 py-2 text-[#33669D]">
                    No first payments this month.
                  </td>
                </tr>
              )}
              {s.rows.map((r) => (
                <tr key={r.reference} className="border-b border-[#EEF2F7]">
                  <td className="px-1 py-1.5">{day(r.paidAt)}</td>
                  <td className="px-1 py-1.5">{r.student}</td>
                  <td className="px-1 py-1.5">{r.plan}, first</td>
                  <td className="px-1 py-1.5">{r.reference.slice(0, 18)}</td>
                  <td className="px-1 py-1.5 text-right">{r.currency === "NGN" ? naira(r.amount) : `${r.currency} ${r.amount}`}</td>
                  <td className="px-1 py-1.5 text-right">{r.currency === "NGN" ? naira(r.share) : `${r.currency} ${r.share}`}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-[#002650]">
                <td colSpan={4} className="px-1 py-2 font-bold">
                  Total
                </td>
                <td className="px-1 py-2 text-right font-bold">{naira(s.payments)}</td>
                <td className="px-1 py-2 text-right font-bold">{naira(s.earned)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h2 className="mt-7 text-[14px] font-bold">Payouts</h2>
        <table className="mt-2 w-full text-left text-[12px]">
          <thead>
            <tr className="border-b border-[#DBE4EE] text-[#33669D]">
              <th className="px-1 py-1.5 font-semibold">Date</th>
              <th className="px-1 py-1.5 font-semibold">Transfer reference</th>
              <th className="px-1 py-1.5 font-semibold">Recorded by</th>
              <th className="px-1 py-1.5 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {s.payouts.length === 0 && (
              <tr>
                <td colSpan={4} className="px-1 py-2 text-[#33669D]">
                  No payouts this month.
                </td>
              </tr>
            )}
            {s.payouts.map((p, i) => (
              <tr key={i}>
                <td className="px-1 py-1.5">{day(p.paidOn)}</td>
                <td className="px-1 py-1.5">{p.reference || "None given"}</td>
                <td className="px-1 py-1.5">{p.recordedBy || "AlignTraits admin"}</td>
                <td className="px-1 py-1.5 text-right">{naira(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-10 border-t border-[#DBE4EE] pt-3 text-[11px] leading-relaxed text-[#33669D]">
          Generated on {new Date(s.generatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} from AlignTraits records. Student names are shortened for privacy. Questions about this
          statement: support@aligntraits.com.
        </p>
      </article>
    </div>
  );
}

const Box = ({ label, value, gold }: { label: string; value: string; gold?: boolean }) => (
  <div className={`border-[#DBE4EE] p-3 [&:not(:last-child)]:border-r ${gold ? "bg-[#FEF6DD]" : ""}`}>
    <span className={`text-[12px] ${gold ? "text-[#6B4E00]" : "text-[#33669D]"}`}>{label}</span>
    <br />
    <strong className="text-[17px]">{value}</strong>
  </div>
);
