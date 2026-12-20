import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { adminGetSiteSettings, adminSetSiteSettings, type SiteSettingsAdmin } from "../../services/siteSettings";
import { errorMessage } from "../../services/roles";
import { Card, ErrorNote, Loading, Page, PageHead } from "../../components/Admin/kit";

/*
  Admin, Website (20 Dec 2026): sections of the public website an admin can turn on or off.
  Today: Finances (Loans, Income-Share Plan, Scholarships and Awards, For Investors).
*/
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

function Switch({ on, busy, onChange, label }: { on: boolean; busy: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={busy}
      onClick={() => onChange(!on)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-[3px] transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#004085]/25 disabled:opacity-60 ${on ? "bg-[#1B7F4D]" : "bg-[#D0D5DD]"}`}
    >
      <span className={`h-[22px] w-[22px] rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function MenuPreview({ finances }: { finances: boolean }) {
  const items = ["Students", "Community", "Institutions", ...(finances ? ["Finances"] : [])];
  return (
    <div className="overflow-x-auto rounded-xl border border-[#DBE4EE]">
      <div className="flex min-w-[640px] items-center justify-between gap-6 bg-white px-4 py-3 text-[13px] text-[#4A5565]">
        <span className="font-bold tracking-wide text-[#004085]">
          ALIGN<span className="text-[#0071ED]">TRAITS</span>
        </span>
        <span className="flex flex-1 items-center justify-evenly">
          {items.map((i) => (
            <span key={i} className={i === "Students" ? "font-medium text-[#0071ED]" : ""}>
              {i}
            </span>
          ))}
          <span>Login</span>
        </span>
        <span className="rounded-md bg-[#004085] px-3 py-1.5 font-medium text-white">Check my chances</span>
      </div>
    </div>
  );
}

export default function WebsiteSettings() {
  const [data, setData] = useState<SiteSettingsAdmin | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminGetSiteSettings()
      .then(setData)
      .catch((err) => setError(errorMessage(err, "We could not load the website settings.")));
  }, []);

  const setFinances = async (on: boolean) => {
    setBusy(true);
    try {
      const next = await adminSetSiteSettings({ financesEnabled: on });
      setData(next);
      toast.success(on ? "Finances is back on the website." : "Finances is now hidden from the website.");
    } catch (err) {
      toast.error(errorMessage(err, "We could not save that change. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const on = data?.settings?.financesEnabled ?? true;
  const change = data?.changes?.financesEnabled;

  return (
    <Page>
      <PageHead
        title="Website"
        intro="Turn sections of the public website on or off. Changes show on aligntraits.com within a minute. Nothing is deleted, so you can turn a section back on at any time."
      />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {data && (
        <Card>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-[17px] font-semibold text-[#101828]">Finances section</h2>
                <span className={`flex shrink-0 items-center gap-2.5 text-[14px] font-semibold ${on ? "text-[#1B7F4D]" : "text-[#B42318]"}`}>
                  {on ? "On" : "Off"}
                  <Switch on={on} busy={busy} onChange={setFinances} label="Show the Finances section on the website" />
                </span>
              </div>
              <p className="max-w-[640px] text-[14px] leading-[22px] text-[#475467]">
                Loans, Income-Share Plan, Scholarships and Awards, and For Investors. When off, Finances leaves the top menu, the phone menu, the footer and the home
                page cards, and its pages send visitors to the home page. The other menu items spread out to fill the space.
              </p>
            </div>
            <p className="rounded-xl bg-[#F7F9FC] px-4 py-3 text-[14px] leading-[22px] text-[#475467]">
              <strong className="text-[#101828]">Not affected:</strong> the Funding tab on each course page and Profile and settings, Financing, inside the student app.
            </p>
            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-bold tracking-[0.5px] text-[#475467]">PREVIEW OF THE TOP MENU</span>
              <MenuPreview finances={on} />
            </div>
            {change && (
              <p className="text-[13px] text-[#667085]">
                Last changed{change.by ? ` by ${change.by}` : ""}, {when(change.at)}
              </p>
            )}
          </div>
        </Card>
      )}
      {data && (
        <Card className="opacity-60">
          <h2 className="text-[15px] font-semibold text-[#101828]">More sections later</h2>
          <p className="mt-1 text-[14px] text-[#667085]">Tutorial centers and For Investors can get their own switch when you need one.</p>
        </Card>
      )}
    </Page>
  );
}
