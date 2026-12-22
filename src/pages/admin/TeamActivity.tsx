import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { toast } from "react-toastify";
import {
  ACTIVITY_AREAS,
  ACTIVITY_WHEN,
  activityPeople,
  agoText,
  downloadActivityCsv,
  listActivity,
  type ActivityEntry,
  type ActivityFilters,
  type ActivityPerson,
} from "../../services/account";

/*
  Team, Activity (22 Dec 2026, super admins only): everything staff do in the admin panel,
  newest first, with people cards, filters, search and a CSV download.
*/

const AREA_TONE: Record<string, [string, string]> = {
  Students: ["#FEE4E2", "#B42318"],
  Courses: ["#EEF4FB", "#004085"],
  "Review queue": ["#FDF3D7", "#6B4A00"],
  Community: ["#E7F6EC", "#1B7F4D"],
  Team: ["#F2F4F7", "#475467"],
  Automate: ["#EEF4FB", "#004085"],
  "Sign in": ["#F2F4F7", "#475467"],
  Partners: ["#FDF3D7", "#6B4A00"],
  Content: ["#E7F6EC", "#1B7F4D"],
  Website: ["#F2F4F7", "#475467"],
  Requests: ["#FDF3D7", "#6B4A00"],
};
const AVATAR = ["#004085", "#0071ED", "#94772B", "#1B7F4D", "#6941C6", "#B42318"];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "?";

const timeText = (iso: string) =>
  new Date(iso)
    .toLocaleTimeString("en-US", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s?AM$/i, " a.m.")
    .replace(/\s?PM$/i, " p.m.");
const lagosDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
function dayHeading(iso: string) {
  const d = new Date(iso);
  const label = d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long" }).replace(",", "").toUpperCase();
  const today = lagosDay(new Date());
  const yesterday = lagosDay(new Date(Date.now() - 864e5));
  return lagosDay(d) === today ? `TODAY, ${label}` : lagosDay(d) === yesterday ? `YESTERDAY, ${label}` : label;
}
const shortName = (p: ActivityPerson) => {
  const last = (p.lastname || "").trim();
  return last.length <= 2 ? `${p.firstname} ${last}`.trim() : `${p.firstname} ${last}`;
};

const selectClass = "h-11 w-full rounded-xl border border-[#DBE4EE] bg-white px-3 text-[16px] font-medium text-[#002650] outline-none focus:border-[#004085]";

export default function TeamActivity({ initialPerson }: { initialPerson?: string }) {
  const [people, setPeople] = useState<ActivityPerson[] | null>(null);
  const [filters, setFilters] = useState<ActivityFilters>({ person: initialPerson || "all", area: "all", when: "7d", search: "" });
  const [search, setSearch] = useState("");
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [more, setMore] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    activityPeople().then(setPeople).catch(() => setPeople([]));
  }, []);
  useEffect(() => {
    if (initialPerson) setFilters((f) => ({ ...f, person: initialPerson }));
  }, [initialPerson]);
  // Search waits for a pause in typing.
  useEffect(() => {
    const id = setTimeout(() => setFilters((f) => (f.search === search ? f : { ...f, search })), 350);
    return () => clearTimeout(id);
  }, [search]);
  useEffect(() => {
    const mine = ++seq.current;
    setEntries(null);
    setError("");
    listActivity(filters)
      .then((r) => {
        if (mine !== seq.current) return;
        setEntries(r.entries);
        setMore(r.more);
        setNext(r.next);
      })
      .catch(() => mine === seq.current && setError("We could not load the activity. Refresh to try again."));
  }, [filters]);

  const loadMore = async () => {
    if (!next) return;
    setBusy(true);
    try {
      const r = await listActivity(filters, next);
      setEntries((prev) => [...(prev || []), ...r.entries]);
      setMore(r.more);
      setNext(r.next);
    } catch {
      toast.error("We could not load more. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const download = async () => {
    setDownloading(true);
    try {
      await downloadActivityCsv(filters);
    } catch {
      toast.error("The download did not work. Try again.");
    } finally {
      setDownloading(false);
    }
  };

  const groups = useMemo(() => {
    const out: { day: string; rows: ActivityEntry[] }[] = [];
    for (const e of entries || []) {
      const day = dayHeading(e.createdAt);
      if (!out.length || out[out.length - 1].day !== day) out.push({ day, rows: [] });
      out[out.length - 1].rows.push(e);
    }
    return out;
  }, [entries]);
  const colourOf = useMemo(() => {
    const m = new Map<string, string>();
    (people || []).forEach((p, i) => m.set(p.id, AVATAR[i % AVATAR.length]));
    return m;
  }, [people]);

  const set = (k: keyof ActivityFilters) => (e: React.ChangeEvent<HTMLSelectElement>) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="flex flex-col gap-5">
      <p className="m-0 text-[14px] text-[#475467]">
        Everything staff do in the admin panel, newest first. Only super admins see this. Entries can't be edited or deleted, and are kept for 12 months.
      </p>

      {people && people.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {people.map((p) => {
            const active = filters.person === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilters((f) => ({ ...f, person: active ? "all" : p.id }))}
                className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-[14px] text-left ${active ? "border-[#004085]" : "border-[#DBE4EE] hover:border-[#98A2B3]"}`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-bold text-white" style={{ background: colourOf.get(p.id) }}>
                  {initials(`${p.firstname} ${p.lastname}`)}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-[15px] font-semibold text-[#101828]">{shortName(p)}</span>
                  <span className="text-[13px] text-[#667085]">
                    {p.roleLabel}
                    {p.alsoStudent ? ", also a student" : ""} · active {agoText(p.lastActive)}
                  </span>
                </span>
                <span className="ml-auto text-right">
                  <span className="block text-[20px] font-extrabold text-[#002650]">{p.week}</span>
                  <span className="block whitespace-nowrap text-[12px] text-[#667085]">this week</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 items-end gap-[14px] sm:grid-cols-2 lg:grid-cols-[220px_220px_180px_minmax(220px,1fr)_auto]">
        <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#002650]">
          Person
          <select className={selectClass} value={filters.person} onChange={set("person")}>
            <option value="all">Everyone</option>
            {(people || []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.firstname} {p.lastname}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#002650]">
          Area
          <select className={selectClass} value={filters.area} onChange={set("area")}>
            <option value="all">All areas</option>
            {ACTIVITY_AREAS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#002650]">
          When
          <select className={selectClass} value={filters.when} onChange={set("when")}>
            {ACTIVITY_WHEN.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#002650]">
          Search
          <span className="relative">
            <Search aria-hidden size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#667085]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Course, school, student or email"
              className="h-11 w-full rounded-xl border border-[#DBE4EE] bg-white pl-10 pr-3 text-[16px] text-[#002650] outline-none placeholder:text-[#98A2B3] focus:border-[#004085]"
            />
          </span>
        </label>
        <button
          type="button"
          onClick={download}
          disabled={downloading}
          className="inline-flex h-11 items-center justify-center whitespace-nowrap rounded-xl border-[1.5px] border-[#004085] bg-white px-[18px] text-[15px] font-bold text-[#004085] disabled:opacity-60"
        >
          {downloading ? "Preparing…" : "Download CSV"}
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white">
        {error ? (
          <p role="alert" className="m-0 p-5 text-[14px] text-[#B42318]">
            {error}
          </p>
        ) : entries === null ? (
          <p className="m-0 p-5 text-[14px] text-[#667085]" role="status">
            Loading…
          </p>
        ) : entries.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="m-0 text-[15px] font-semibold text-[#101828]">Nothing here yet</p>
            <p className="mx-auto mt-1 max-w-[460px] text-[14px] text-[#667085]">
              {filters.search || filters.person !== "all" || filters.area !== "all"
                ? "No activity matches these filters. Try another person, area or time."
                : "Staff actions appear here from the day this was switched on."}
            </p>
          </div>
        ) : (
          <>
            {groups.map((g) => (
              <div key={g.day}>
                <div className="border-t border-[#EAECF0] bg-[#F7F9FC] px-[18px] py-2.5 text-[12px] font-bold tracking-[0.4px] text-[#475467] first:border-t-0">{g.day}</div>
                <ul className="m-0 list-none p-0">
                  {g.rows.map((e) => {
                    const [bg, ink] = AREA_TONE[e.area] || AREA_TONE.Team;
                    return (
                      <li key={e.id} className="grid grid-cols-[64px_1fr] items-start gap-x-3 gap-y-2 border-t border-[#EAECF0] px-[18px] py-[14px] md:grid-cols-[84px_36px_1fr_150px_70px] md:items-center md:gap-[14px]">
                        <span className="pt-0.5 text-[13px] text-[#667085] md:pt-0">{timeText(e.createdAt)}</span>
                        <span aria-hidden className="hidden h-8 w-8 items-center justify-center rounded-full bg-[#EEF4FB] text-[12px] font-bold text-[#004085] md:flex">
                          {initials(e.actorName)}
                        </span>
                        <span className="text-[15px] leading-[1.45] text-[#344054]">
                          <strong className="text-[#101828]">{e.actorName}</strong> {e.summary}
                        </span>
                        <span className="col-start-2 flex items-center gap-3 md:col-start-auto md:contents">
                          <span>
                            <span className="inline-flex h-[26px] items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold" style={{ background: bg, color: ink }}>
                              {e.area}
                            </span>
                          </span>
                          {e.link ? (
                            <Link to={e.link} className="whitespace-nowrap text-[14px] font-semibold text-[#004085] hover:underline">
                              Open
                            </Link>
                          ) : (
                            <span />
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
            {more && (
              <div className="border-t border-[#EAECF0] p-3 text-center">
                <button type="button" onClick={loadMore} disabled={busy} className="min-h-[44px] px-4 text-[14px] font-semibold text-[#004085] disabled:opacity-60">
                  {busy ? "Loading…" : "Show more"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
