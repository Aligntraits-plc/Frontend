import { useEffect, useState } from "react";
import { useAuth } from "../../../contexts/useAuth";
import { Link, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { ClipLoader } from "react-spinners";
import { getMyPartner, naira, type MyPartner } from "../../../services/growth";
import { errorMessage } from "../../../services/roles";
import { ui } from "../../../components/careerReport/ui";
import PartnerStatement from "../../../components/referral/PartnerStatement";

/* The partner's Referral tab (approved design, 3 December 2026): their link, sign ups,
   students who paid, what they have earned and what is waiting to be paid, with recent
   activity (first names and an initial only). /dashboard/referral/statement shows the
   monthly statement. The tab only appears in the menu for partners. */

const shortDay = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function ReferralPage() {
  const statement = useLocation().pathname.endsWith("/statement");
  const [data, setData] = useState<MyPartner | null>(null);
  const [error, setError] = useState("");
  const { setPageDesc } = useAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Referral", desc: "" }), []);

  useEffect(() => {
    getMyPartner()
      .then(setData)
      .catch((err) => setError(err?.response?.status === 404 ? "This account isn't a referral partner." : errorMessage(err)));
  }, []);

  if (statement)
    return (
      <main className={`${ui.page} max-w-[900px] flex flex-col gap-4`}>
        <Link to="/dashboard/referral" className={`${ui.backLink} no-underline print:hidden`}>
          ← Back to Referral
        </Link>
        <PartnerStatement partnerId={null} />
      </main>
    );

  if (error)
    return (
      <main className={`${ui.page} max-w-[720px]`}>
        <p className={`m-0 p-6 ${ui.card}`}>{error}</p>
      </main>
    );
  if (!data)
    return (
      <div className="flex h-[240px] items-center justify-center">
        <ClipLoader color="#004085" />
      </div>
    );

  const share = Math.round(data.share * 100);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(data.link);
      toast.success("Link copied");
    } catch {
      toast.error("Copy didn't work. Press and hold the link to copy it.");
    }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`Find courses you can realistically get into, with AlignTraits: ${data.link}`)}`;

  return (
    <main className={`${ui.page} max-w-[720px] flex flex-col gap-4`}>
      <div className="flex items-center justify-between gap-3">
        <h1 className={ui.h1}>{data.name}</h1>
        {data.active ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#027A48]">
            <span className="h-2 w-2 rounded-full bg-[#12B76A]" aria-hidden="true" />
            Live
          </span>
        ) : (
          <span className="text-[13px] font-semibold text-[#B54708]">Link paused</span>
        )}
      </div>

      <section aria-labelledby="ref-link" className={`${ui.card} flex flex-col gap-2.5 p-4`}>
        <h2 id="ref-link" className="m-0 text-[15px] font-bold">
          Your link
        </h2>
        <p className="m-0 flex h-11 items-center overflow-hidden text-ellipsis whitespace-nowrap rounded-[10px] bg-[#F2F5F9] px-3 text-[15px] font-semibold">{data.link.replace(/^https?:\/\//, "")}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={ui.btnSecondary} onClick={copy}>
            Copy link
          </button>
          <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#004085] text-sm font-semibold text-white no-underline">
            Share on WhatsApp
          </a>
        </div>
        <p className="m-0 text-[13px] leading-relaxed text-[#33669D]">
          Students who create an account with this link are counted for you. You earn {share}% of each student's first monthly payment on the Local or Global plan.
        </p>
      </section>

      <div className="grid grid-cols-2 gap-2.5">
        <Tile label="Signed up" value={String(data.totals.signedUp)} />
        <Tile label="Paid" value={String(data.totals.paid)} />
        <Tile label="Earned so far" value={naira(data.totals.earned)} />
        <Tile label="Waiting to be paid" value={naira(data.totals.balance)} gold />
      </div>
      <p className="m-0 -mt-1.5 text-[13px] text-[#33669D]">{naira(data.totals.paidOut)} paid to you so far. Payouts are made by bank transfer by the AlignTraits team.</p>

      <section aria-labelledby="ref-recent" className={`${ui.card} flex flex-col p-4`}>
        <h2 id="ref-recent" className="m-0 mb-2 text-[15px] font-bold">
          Recent
        </h2>
        {data.recent.length === 0 && <p className="m-0 py-2 text-sm text-[#33669D]">Nothing yet. Share your link to get started.</p>}
        {data.recent.map((r, i) => (
          <div key={i} className="flex justify-between gap-3 border-t border-[#EEF2F7] py-2.5">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold">{r.kind === "paid" ? `${r.who} paid ${r.plan}` : `${r.who} signed up`}</span>
              <span className="text-[13px] text-[#33669D]">
                {shortDay(r.at)}
                {r.kind === "signup" && !r.paidYet ? " · not paid yet" : ""}
              </span>
            </div>
            <span className={`text-sm ${r.kind === "paid" ? "font-bold" : "text-[#33669D]"}`}>{r.kind === "paid" ? `+${r.currency === "NGN" ? naira(r.amount) : `${r.currency} ${r.amount}`}` : "₦0"}</span>
          </div>
        ))}
        <p className="m-0 mt-1.5 text-xs text-[#33669D]">You see first names and an initial only, never emails, phone numbers or results.</p>
      </section>

      <Link to="/dashboard/referral/statement" className={`${ui.btnSecondary} h-12 no-underline`}>
        Download my statement
      </Link>
    </main>
  );
}

const Tile = ({ label, value, gold }: { label: string; value: string; gold?: boolean }) => (
  <div className={`rounded-[14px] border p-3.5 ${gold ? "border-[#F6C648] bg-[#FEF6DD]" : "border-[#DBE4EE] bg-white"}`}>
    <p className={`m-0 text-[13px] ${gold ? "text-[#6B4E00]" : "text-[#33669D]"}`}>{label}</p>
    <p className="m-0 mt-1 font-['Fira_Sans',sans-serif] text-[26px] font-bold">{value}</p>
  </div>
);
