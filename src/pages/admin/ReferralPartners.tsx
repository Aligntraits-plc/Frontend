import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import { createPartner, listPartners, naira, type PartnerRow } from "../../services/growth";
import { Btn, Card, CardTitle, Empty, ErrorNote, Field, Loading, Page, PageHead, Pill, copyText, inputClass } from "../../components/Admin/kit";

/* Admin, Referral partners (approved design, 3 December 2026): add a partner, see each
   partner's sign ups, first payments and what is owed. Payouts are recorded on a partner's
   own page. Rules: backend src/services/partnerService.ts. */

type Data = Awaited<ReturnType<typeof listPartners>>;

export default function ReferralPartners() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", slug: "" });
  const [busy, setBusy] = useState(false);

  const load = () =>
    listPartners()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    setBusy(true);
    try {
      toast.success(await createPartner(form));
      setForm({ name: "", email: "", slug: "" });
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const share = Math.round((data?.share ?? 0.3) * 100);
  return (
    <Page>
      <PageHead
        title="Referral partners"
        intro={`People and organisations who bring students with their own link. ${share}% of each student's first monthly payment on the Local (₦3,700) or Global (₦5,500) plan is owed to them. Students are tied for good to the link they signed up with and never see it. School code students never count. Payouts are made by hand.`}
      />

      <Card>
        <CardTitle hint="No account with that email yet? We email them an invitation to create one. Their Referral tab appears once they sign in.">Add a partner</CardTitle>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.2fr_1.2fr_0.8fr_auto] md:items-end">
          <Field label="Partner name">
            <input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Bright Minds Tutorial Centre" />
          </Field>
          <Field label="Their AlignTraits email">
            <input className={inputClass} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
          </Field>
          <Field label="Link name">
            <input
              className={inputClass}
              value={form.slug}
              onChange={(e) => setForm({ ...form, slug: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
              placeholder="BRIGHTMINDS"
              maxLength={20}
            />
          </Field>
          <Btn onClick={add} busy={busy} disabled={!form.name || !form.email || form.slug.length < 3}>
            Add partner
          </Btn>
        </div>
      </Card>

      <ErrorNote>{error}</ErrorNote>
      {!data && !error && <Loading />}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Tile label="Partners" value={String(data.totals.partners)} />
            <Tile label="Signed up through a link" value={String(data.totals.signedUp)} />
            <Tile label="Paid on a live plan" value={String(data.totals.paid)} />
            <Tile label="Still to pay partners" value={naira(data.totals.balance)} />
          </div>
          <Card>
            <CardTitle>Partners ({data.partners.length})</CardTitle>
            {data.partners.length === 0 ? (
              <Empty title="No partners yet">Add a partner above. They get a link to share with students.</Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[920px] text-left text-[14px]">
                  <thead className="text-[13px] text-[#475467]">
                    <tr>
                      <th className="px-2.5 py-2 font-semibold">Partner</th>
                      <th className="px-2.5 py-2 font-semibold">Link</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Signed up</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Paid</th>
                      <th className="px-2.5 py-2 text-right font-semibold">First payments</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Owed ({share}%)</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Paid out</th>
                      <th className="px-2.5 py-2 text-right font-semibold">Balance</th>
                      <th className="px-2.5 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.partners.map((p) => (
                      <PartnerLine key={p.id} p={p} />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </Page>
  );
}

const Tile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl border border-[#EAECF0] bg-white p-4">
    <p className="m-0 text-[13px] text-[#475467]">{label}</p>
    <p className="m-0 mt-1 text-[24px] font-bold text-[#101828]">{value}</p>
  </div>
);

function PartnerLine({ p }: { p: PartnerRow }) {
  return (
    <tr className="border-t border-[#EAECF0] align-middle">
      <td className="px-2.5 py-3">
        <Link to={`/admin/referral-partners/${p.id}`} className="font-semibold text-[#101828] hover:underline">
          {p.name}
        </Link>
        <span className="ml-2 inline-flex gap-1.5">
          {!p.active && <Pill tone="amber">Paused</Pill>}
          {!p.hasAccount && <Pill tone="grey">No account yet</Pill>}
        </span>
      </td>
      <td className="px-2.5 py-3">
        <button type="button" className="text-[#475467] hover:text-[#004085]" onClick={() => copyText(p.link).then(() => toast.success("Link copied"))} title="Copy link">
          {p.link.replace(/^https?:\/\//, "")}
        </button>
      </td>
      <td className="px-2.5 py-3 text-right">{p.signedUp}</td>
      <td className="px-2.5 py-3 text-right">{p.paid}</td>
      <td className="px-2.5 py-3 text-right">{naira(p.payments)}</td>
      <td className="px-2.5 py-3 text-right">{naira(p.earned)}</td>
      <td className="px-2.5 py-3 text-right">{naira(p.paidOut)}</td>
      <td className="px-2.5 py-3 text-right font-bold">{naira(p.balance)}</td>
      <td className="px-2.5 py-3">
        <Link to={`/admin/referral-partners/${p.id}/statement`} className="font-semibold text-[#0071ED]">
          Statement
        </Link>
      </td>
    </tr>
  );
}
