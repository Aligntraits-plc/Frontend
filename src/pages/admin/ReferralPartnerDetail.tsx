import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import { getPartner, naira, recordPayout, updatePartner } from "../../services/growth";
import { Btn, Card, CardTitle, Empty, ErrorNote, Field, Loading, Page, Pill, copyText, inputClass } from "../../components/Admin/kit";

/* Admin, one referral partner: totals, each student's first payment (owed or paid out,
   oldest paid first), record a payout made by bank transfer, pause the link. */

type Data = Awaited<ReturnType<typeof getPartner>>;
const shortDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const today = () => new Date().toISOString().slice(0, 10);

export default function ReferralPartnerDetail() {
  const { id = "" } = useParams();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [payout, setPayout] = useState({ amount: "", paidOn: today(), reference: "" });
  const [busy, setBusy] = useState<"" | "payout" | "pause">("");

  const load = () =>
    getPartner(id)
      .then((d) => {
        setData(d);
        setPayout((p) => ({ ...p, amount: p.amount || (d.totals.balance ? String(d.totals.balance) : "") }));
      })
      .catch((err) => setError(errorMessage(err)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async () => {
    setBusy("payout");
    try {
      toast.success(await recordPayout(id, payout));
      setPayout({ amount: "", paidOn: today(), reference: "" });
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  const togglePause = async () => {
    if (!data) return;
    setBusy("pause");
    try {
      toast.success(await updatePartner(id, { active: !data.partner.active }));
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  if (error) return <Page><ErrorNote>{error}</ErrorNote></Page>;
  if (!data) return <Page><Loading /></Page>;
  const { partner, totals, earnings, payouts } = data;
  const rows = showAll ? earnings : earnings.slice(0, 8);
  const share = Math.round(data.share * 100);

  return (
    <Page>
      <Link to="/admin/referral-partners" className="text-[14px] font-semibold text-[#0071ED]">
        Back to Referral partners
      </Link>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-[22px] font-bold text-[#101828]">{partner.name}</h1>
          <p className="mt-1 text-[14px] text-[#475467]">
            Account: {partner.email} {partner.hasAccount ? "" : "(not created yet)"} · Partner since {shortDate(partner.createdAt)} ·{" "}
            <span className={partner.active ? "font-semibold text-[#067647]" : "font-semibold text-[#B54708]"}>{partner.active ? "Link active" : "Link paused"}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn tone="secondary" onClick={() => copyText(partner.link).then(() => toast.success("Link copied"))}>
            Copy link
          </Btn>
          <Btn tone="secondary" onClick={togglePause} busy={busy === "pause"}>
            {partner.active ? "Pause link" : "Turn link back on"}
          </Btn>
          <Link to={`/admin/referral-partners/${id}/statement`} className="inline-flex h-11 items-center rounded-lg bg-[#004085] px-4 text-[14px] font-semibold text-white">
            Download statement
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile label="Signed up" value={String(totals.signedUp)} />
        <Tile label="Paid (live plan)" value={String(totals.paid)} />
        <Tile label={`Owed in total (${share}%)`} value={naira(totals.earned)} />
        <Tile label="Paid out" value={naira(totals.paidOut)} />
        <Tile label="Balance to pay" value={naira(totals.balance)} gold />
      </div>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card>
          <CardTitle hint="Each student counts once: their first monthly payment. School codes and renewals never count.">First payments by their students</CardTitle>
          {earnings.length === 0 ? (
            <Empty title="No payments yet">When a student who joined with this link pays for the first time, it shows here.</Empty>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-[14px]">
                  <thead className="text-[13px] text-[#475467]">
                    <tr>
                      <th className="px-2 py-2 font-semibold">Date</th>
                      <th className="px-2 py-2 font-semibold">Student</th>
                      <th className="px-2 py-2 font-semibold">Plan</th>
                      <th className="px-2 py-2 text-right font-semibold">Paid</th>
                      <th className="px-2 py-2 text-right font-semibold">{share}%</th>
                      <th className="px-2 py-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((e) => (
                      <tr key={e.reference} className="border-t border-[#EAECF0]">
                        <td className="px-2 py-2.5">{shortDate(e.paidAt)}</td>
                        <td className="px-2 py-2.5">{e.student}</td>
                        <td className="px-2 py-2.5">{e.plan}, first payment</td>
                        <td className="px-2 py-2.5 text-right">{e.currency === "NGN" ? naira(e.amount) : `${e.currency} ${e.amount}`}</td>
                        <td className="px-2 py-2.5 text-right">{e.currency === "NGN" ? naira(e.share) : `${e.currency} ${e.share}`}</td>
                        <td className="px-2 py-2.5">
                          {e.currency !== "NGN" ? <Pill tone="grey">Not in naira totals</Pill> : e.status === "paid out" ? <Pill tone="green">Paid out</Pill> : <Pill tone="amber">Owed</Pill>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {earnings.length > 8 && !showAll && (
                <button type="button" className="mt-2 py-1.5 text-[14px] font-semibold text-[#0071ED]" onClick={() => setShowAll(true)}>
                  Show all {earnings.length} students who paid
                </button>
              )}
            </>
          )}
          <p className="mt-3 text-[13px] text-[#475467]">Students stay with the partner whose link they signed up with, for good. Renewals and later payments don't count.</p>
        </Card>

        <div className="flex flex-col gap-5">
          <Card>
            <CardTitle hint="After you pay them by bank transfer. This only keeps the record; no money moves from here.">Record a payout</CardTitle>
            <div className="flex flex-col gap-3">
              <Field label="Amount (₦)">
                <input className={inputClass} inputMode="numeric" value={payout.amount} onChange={(e) => setPayout({ ...payout, amount: e.target.value.replace(/[^0-9]/g, "") })} />
              </Field>
              <Field label="Date paid">
                <input className={inputClass} type="date" max={today()} value={payout.paidOn} onChange={(e) => setPayout({ ...payout, paidOn: e.target.value })} />
              </Field>
              <Field label="Transfer reference">
                <input className={inputClass} value={payout.reference} onChange={(e) => setPayout({ ...payout, reference: e.target.value })} placeholder="From your bank app" />
              </Field>
              <Btn onClick={save} busy={busy === "payout"} disabled={!payout.amount || totals.balance === 0}>
                Save payout
              </Btn>
            </div>
          </Card>
          <Card>
            <CardTitle>Payouts</CardTitle>
            {payouts.length === 0 ? (
              <p className="text-[14px] text-[#475467]">None yet.</p>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {payouts.map((p) => (
                  <li key={p.id} className="flex justify-between gap-3 border-t border-[#EAECF0] py-2 text-[14px]">
                    <span>
                      {shortDate(p.paidOn)}
                      {p.reference ? ` · ref ${p.reference}` : ""}
                      {p.recordedBy ? <span className="block text-[12px] text-[#667085]">Recorded by {p.recordedBy}</span> : null}
                    </span>
                    <span className="font-semibold">{naira(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </Page>
  );
}

const Tile = ({ label, value, gold }: { label: string; value: string; gold?: boolean }) => (
  <div className={`rounded-2xl border p-4 ${gold ? "border-[#F6C648] bg-[#FFF8E6]" : "border-[#EAECF0] bg-white"}`}>
    <p className={`m-0 text-[13px] ${gold ? "text-[#6B4E00]" : "text-[#475467]"}`}>{label}</p>
    <p className="m-0 mt-1 text-[22px] font-bold text-[#101828]">{value}</p>
  </div>
);
