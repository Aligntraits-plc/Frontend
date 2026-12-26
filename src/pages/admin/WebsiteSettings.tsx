import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { adminGetSiteSettings, adminSetSiteSettings, type SiteSettingsAdmin } from "../../services/siteSettings";
import { errorMessage } from "../../services/roles";
import { Card, ErrorNote, Loading, Page, PageHead } from "../../components/Admin/kit";
import { useSearchParams } from "react-router-dom";
import Switch from "./automate/Switch";
import AutomateTab from "./automate/AutomateTab";
import AndroidAppTab from "./AndroidAppTab";
import { useAuth } from "../../contexts/useAuth";
import ReviewQueue from "./automate/ReviewQueue";
import { getDrafts } from "../../services/automation";

/*
  Admin, Website (20 Dec 2026): sections of the public website an admin can turn on or off.
  Today: Finances (Loans, Income-Share Plan, Scholarships and Awards, For Investors).
  21 Dec 2026: three tabs, Website sections, Automate (Claude) and Review queue.
  26 Dec 2026: Android app, for super admins.
*/
type Tab = "sections" | "app" | "automate" | "review";

function TabBar({ tab, onChange, waiting, withApp }: { tab: Tab; onChange: (t: Tab) => void; waiting: number; withApp: boolean }) {
  const item = (t: Tab, label: string, extra?: React.ReactNode) => (
    <button
      key={t}
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => onChange(t)}
      className={`-mb-px inline-flex min-h-[44px] shrink-0 items-center gap-2 border-b-[3px] px-1 text-[15px] ${tab === t ? "border-[#004085] font-bold text-[#004085]" : "border-transparent font-medium text-[#4A5565] hover:text-[#004085]"}`}
    >
      {label}
      {extra}
    </button>
  );
  return (
    <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-[#DBE4EE] sm:gap-7">
      {item("sections", "Website sections")}
      {withApp && item("app", "Android app")}
      {item("automate", "Automate")}
      {item("review", "Review queue", waiting ? <span className="min-w-[22px] rounded-full bg-[#F6C648] px-1.5 text-center text-[12px] font-bold text-[#002650]">{waiting}</span> : null)}
    </div>
  );
}
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" });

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
  const [params, setParams] = useSearchParams();
  const { admin } = useAuth();
  const superAdmin = (admin as { role?: string } | null)?.role === "SUPER_ADMIN"; // the server checks this too
  const tab: Tab = params.get("tab") === "app" && superAdmin ? "app" : params.get("tab") === "automate" ? "automate" : params.get("tab") === "review" ? "review" : "sections";
  const setTab = (t: Tab) => setParams(t === "sections" ? {} : { tab: t }, { replace: true });
  const [waiting, setWaiting] = useState(0);
  useEffect(() => {
    getDrafts("pending")
      .then((l) => setWaiting(l.total))
      .catch(() => undefined);
  }, []);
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
        intro="Choose what shows on the public website, and what AlignTraits automates with Claude."
      />
      <TabBar tab={tab} onChange={setTab} waiting={waiting} withApp={superAdmin} />
      {tab === "app" && <AndroidAppTab />}
      {tab === "automate" && <AutomateTab onWaiting={setWaiting} />}
      {tab === "review" && <ReviewQueue onWaiting={setWaiting} />}
      {tab === "sections" && (
        <p className="text-[15px] leading-[23px] text-[#33669D]">
          Turn sections of the public website on or off. Changes show on aligntraits.com within a minute. Nothing is deleted, so you can turn a section back on at any time.
        </p>
      )}
      {tab === "sections" && error && <ErrorNote>{error}</ErrorNote>}
      {tab === "sections" && !data && !error && <Loading />}
      {tab === "sections" && data && (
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
      {tab === "sections" && data && (
        <Card className="opacity-60">
          <h2 className="text-[15px] font-semibold text-[#101828]">More sections later</h2>
          <p className="mt-1 text-[14px] text-[#667085]">Tutorial centers and For Investors can get their own switch when you need one.</p>
        </Card>
      )}
    </Page>
  );
}
