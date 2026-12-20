import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Bookmark, ChevronDown, Lock, Search, SlidersHorizontal, Trophy, X } from "lucide-react";
import { useAuth } from "../../contexts/useAuth";
import CoursePage from "../../components/careerReport/CoursePage";
import PaywallModal from "../../components/Paywall/PaywallModal";
import { TIER_STYLE } from "../../components/careerReport/shared";
import { exploreCourses, saveCourse, type ExploreItem, type ExploreQuery, type ExploreResult, type Tier } from "../../services/careerReport";
import type { Course } from "../../types/course.types";

/*
  School tab: Explore courses (agreed 20 December 2026). Search every course we list,
  filter with affordability first, and see the student's chance on each course.
  The server does the searching (GET /career/explore), 12 courses at a time.
*/

const TYPES = ["Federal", "State", "Private"] as const;
const COSTS: { label: string; short: string; value: number | null }[] = [
  { label: "Up to ₦250,000", short: "Up to ₦250k", value: 250000 },
  { label: "Up to ₦500,000", short: "Up to ₦500k", value: 500000 },
  { label: "Up to ₦1,000,000", short: "Up to ₦1m", value: 1000000 },
  { label: "Any", short: "Any", value: null },
];
const TIERS: { key: Tier; label: string }[] = [
  { key: "safety", label: "Safety net" },
  { key: "realistic", label: "Realistic match" },
  { key: "reach", label: "Reach" },
];
const SORTS = [
  { key: "chance", label: "Best chance for me" },
  { key: "cost", label: "Lowest cost" },
  { key: "ranking", label: "Ranking" },
  { key: "name", label: "A to Z" },
];
const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

type Filters = { field: string; state: string; type: string[]; maxCost: number | null; tier: Tier[]; partner: boolean };
const EMPTY: Filters = { field: "", state: "", type: [], maxCost: null, tier: [], partner: false };
const countFilters = (f: Filters) => [f.field, f.state, f.type.length, f.maxCost, f.tier.length, f.partner].filter(Boolean).length;

const chipBase = "inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-sm font-semibold";
const chipOn = "border-[#004085] bg-[#EAF0F7] text-[#004085]";
const chipOff = "border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F7F9FC]";

/** A filter chip that opens a small menu (computer). */
function MenuChip({ label, active, children }: { label: string; active: boolean; children: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${chipBase} ${active ? chipOn : chipOff}`}>
        {label}
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1.5 max-h-80 min-w-56 overflow-y-auto rounded-xl border border-[#DBE4EE] bg-white p-1.5 shadow-[0_12px_32px_rgba(0,38,80,0.14)]">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

function MenuOption({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={on}
      onClick={onClick}
      className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm ${on ? "bg-[#EAF0F7] font-semibold text-[#004085]" : "text-[#002650] hover:bg-[#F7F9FC]"}`}
    >
      {children}
      {on && <span aria-hidden="true">✓</span>}
    </button>
  );
}

function SheetChips<T extends string | number | null>({ options, isOn, onPick }: { options: { label: string; value: T }[]; isOn: (v: T) => boolean; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={String(o.label)} type="button" aria-pressed={isOn(o.value)} onClick={() => onPick(o.value)} className={`${chipBase} ${isOn(o.value) ? chipOn : chipOff}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CourseCard({ item, onOpen, onSave, onUnlock, saving }: { item: ExploreItem; onOpen: () => void; onSave: () => void; onUnlock: () => void; saving: boolean }) {
  const c = item.chance;
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[#DBE4EE] bg-white p-[18px]" aria-label={`${item.title} at ${item.school.name}`}>
      <div className="flex min-w-0 items-center gap-3">
        {item.school.logo ? (
          <img src={item.school.logo} alt="" className="h-11 w-11 flex-none rounded-xl object-contain" />
        ) : (
          <span aria-hidden="true" className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-[#004085] font-bold text-white">
            {item.school.initials || "U"}
          </span>
        )}
        <span className="flex min-w-0 flex-col gap-0.5">
          <h3 className="m-0 font-['Fira_Sans',sans-serif] text-[19px] font-bold leading-tight text-[#002650]">{item.title}</h3>
          <span className="truncate text-[13px] text-[#33669D]">{item.school.name}</span>
        </span>
      </div>
      {item.ranking && (
        <span className="flex items-center gap-2 text-[13px] text-[#002650]">
          <span aria-hidden="true" className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-[7px] bg-[#FEF9ED]">
            <Trophy size={15} color="#94772B" />
          </span>
          <span className="min-w-0">
            {item.ranking.label} <span className="text-[#33669D]">· {item.ranking.source}</span>
          </span>
        </span>
      )}
      <span className="flex flex-wrap gap-1.5">
        {(item.school.type || item.school.state) && (
          <span className="rounded-full bg-[#EAF0F7] px-[10px] py-[4px] text-xs font-semibold text-[#004085]">{[item.school.type, item.school.state].filter(Boolean).join(" · ")}</span>
        )}
        {item.partner && <span className="rounded-full border border-[#D0D5DD] bg-white px-[9px] py-[3px] text-xs font-semibold text-[#344054]">Partner university</span>}
      </span>
      <span className="mt-auto flex justify-between gap-3 border-t border-[#EEF2F7] pt-2.5 text-sm">
        <span className="text-[#33669D]">Year one cost</span>
        <strong className="text-[#002650]">{item.yearOneCost ? naira(item.yearOneCost) : "Not listed"}</strong>
      </span>
      {c.state === "ready" ? (
        <span className="flex items-center justify-between gap-2">
          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${TIER_STYLE[c.tier].pill}`}>{c.tierLabel}</span>
          <strong className="text-[15px] text-[#002650]">{c.chance}% chance</strong>
        </span>
      ) : c.state === "locked" ? (
        <button type="button" onClick={onUnlock} className="flex items-center gap-2 bg-transparent p-0 text-left text-sm font-semibold text-[#6B4E00]">
          <Lock size={16} aria-hidden="true" /> Your chance: subscribe to see
        </button>
      ) : c.state === "noResults" ? (
        <Link to="/dashboard/settings/records/edit" className="text-sm font-semibold text-[#0071ED] no-underline hover:underline">
          Add your results to see your chance
        </Link>
      ) : (
        <span className="text-sm text-[#33669D]">Your results don't fit this course yet</span>
      )}
      <span className="flex gap-2">
        <button type="button" onClick={onOpen} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#004085] text-[15px] font-bold text-white hover:bg-[#003366]">
          View Details
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          aria-pressed={!!item.saved}
          aria-label={item.saved ? `Saved: ${item.title}` : `Save ${item.title}`}
          className={`flex h-11 w-11 flex-none items-center justify-center rounded-xl border-[1.5px] ${item.saved ? "border-[#004085] bg-[#EAF0F7]" : "border-[#DBE4EE] bg-white"} text-[#004085] disabled:opacity-50`}
        >
          <Bookmark size={18} aria-hidden="true" fill={item.saved ? "#004085" : "none"} />
        </button>
      </span>
    </article>
  );
}

export default function ExploreCourses() {
  const { setPageDesc, searchAllTerm, setSearchAllTerm } = useAuth();
  const [q, setQ] = useState(searchAllTerm || "");
  const [debounced, setDebounced] = useState(q);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [sort, setSort] = useState<string>("");
  const [result, setResult] = useState<ExploreResult | null>(null);
  const [items, setItems] = useState<ExploreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState(false);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [open, setOpen] = useState<ExploreItem | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [preview, setPreview] = useState<number | null>(null);

  useEffect(() => {
    setPageDesc({ title: "School", desc: "" });
  }, [setPageDesc]);

  // The search box in the top bar lands here too.
  useEffect(() => {
    if (searchAllTerm) {
      setQ(searchAllTerm);
      setSearchAllTerm?.("");
    }
  }, [searchAllTerm, setSearchAllTerm]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const query = useMemo<ExploreQuery>(() => ({ q: debounced, ...filters, sort: sort || undefined }), [debounced, filters, sort]);

  const load = useCallback(
    (page = 1) => {
      if (page === 1) setLoading(true);
      else setMore(true);
      setError("");
      exploreCourses({ ...query, page })
        .then((r) => {
          setResult(r);
          setItems((prev) => (page === 1 ? r.items : [...prev, ...r.items]));
          if (!sort) setSort(r.sort);
        })
        .catch(() => setError("We could not load the courses. Check your connection and try again."))
        .finally(() => {
          setLoading(false);
          setMore(false);
        });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query],
  );
  useEffect(() => load(1), [load]);

  // The filters sheet shows how many courses its choices would give.
  useEffect(() => {
    if (!sheet) return;
    let live = true;
    exploreCourses({ q: debounced, ...draft, sort: sort || undefined, page: 1 })
      .then((r) => live && setPreview(r.total))
      .catch(() => live && setPreview(null));
    return () => {
      live = false;
    };
  }, [sheet, draft, debounced, sort]);

  const subscribed = !!result?.access.subscribed;
  const withChance = subscribed && !!result?.access.results;
  const set = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const save = async (item: ExploreItem) => {
    setSavingId(item.courseId);
    try {
      const r = await saveCourse(item.courseId);
      toast.success(r.message);
      setItems((list) => list.map((x) => (x.courseId === item.courseId ? { ...x, saved: r.data.tier || x.saved || "realistic" } : x)));
    } catch (err) {
      const res = (err as { response?: { status?: number; data?: { message?: string } } })?.response;
      if (res?.status === 409) {
        toast.info(`${res.data?.message || "You already have a course in this tier."} Choose which one to keep on the course page.`);
        setOpen(item);
      } else toast.error(res?.data?.message || "We could not save this course. Try again.");
    } finally {
      setSavingId(null);
    }
  };

  if (open)
    return (
      <div className="w-full mx-auto box-border px-4 pt-6 pb-24 sm:px-8 sm:pt-8">
        <CoursePage
          course={{ id: open.courseId, title: open.title, school: open.school.name, university: { name: open.school.name, logo: open.school.logo } } as unknown as Course}
          onBack={() => {
            setOpen(null);
            load(1);
          }}
          backLabel="Explore courses"
        />
      </div>
    );

  const typeLabel = filters.type.length ? `Type: ${filters.type.join(", ")}` : "Type: Federal, State, Private";
  const costLabel = filters.maxCost ? `Year one cost: up to ${naira(filters.maxCost)}` : "Year one cost";
  const tierLabel = filters.tier.length ? `My chance: ${filters.tier.map((t) => TIERS.find((x) => x.key === t)?.label).join(", ")}` : "My chance";
  const n = countFilters(filters);
  const fields = result?.options.fields || [];
  const states = result?.options.states || [];

  return (
    <div className="w-full mx-auto box-border max-w-[1240px] px-4 pt-6 pb-24 text-[#002650] sm:px-8 sm:pt-8">
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[26px] font-extrabold sm:text-[30px]">Explore courses</h1>
        <p className="m-0 hidden max-w-[720px] text-[15px] leading-relaxed text-[#33669D] sm:block">
          Search every course we list at Nigerian universities. Your chance shows on each one, worked out from your JAMB score and results.
        </p>
      </div>

      <label className="relative mt-4 block">
        <span className="sr-only">Search a course or university</span>
        <Search size={20} color="#33669D" aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search a course or university, for example Nursing or UNILAG"
          className="h-[52px] w-full rounded-xl border border-[#DBE4EE] bg-white pl-11 pr-4 text-base text-[#002650] placeholder:text-[#98A2B3] focus:border-[#0071ED] focus:outline-none focus:ring-4 focus:ring-[#0071ED]/15 sm:h-[54px]"
        />
      </label>

      {/* Filters: chips on a computer, a sheet on a phone */}
      <div className="mt-3.5 hidden flex-wrap items-center gap-2 md:flex">
        <MenuChip label={filters.field ? `Field: ${filters.field}` : "Field"} active={!!filters.field}>
          {(close) => (
            <>
              <MenuOption on={!filters.field} onClick={() => (set({ field: "" }), close())}>
                Any field
              </MenuOption>
              {fields.map((f) => (
                <MenuOption key={f} on={filters.field === f} onClick={() => (set({ field: f }), close())}>
                  {f}
                </MenuOption>
              ))}
            </>
          )}
        </MenuChip>
        <MenuChip label={filters.state ? `State: ${filters.state}` : "State"} active={!!filters.state}>
          {(close) => (
            <>
              <MenuOption on={!filters.state} onClick={() => (set({ state: "" }), close())}>
                Any state
              </MenuOption>
              {states.map((st) => (
                <MenuOption key={st} on={filters.state === st} onClick={() => (set({ state: st }), close())}>
                  {st}
                </MenuOption>
              ))}
            </>
          )}
        </MenuChip>
        <MenuChip label={typeLabel} active={filters.type.length > 0}>
          {() =>
            TYPES.map((t) => (
              <MenuOption key={t} on={filters.type.includes(t.toLowerCase())} onClick={() => set({ type: toggle(filters.type, t.toLowerCase()) })}>
                {t}
              </MenuOption>
            ))
          }
        </MenuChip>
        <MenuChip label={costLabel} active={!!filters.maxCost}>
          {(close) =>
            COSTS.map((c) => (
              <MenuOption key={c.label} on={filters.maxCost === c.value} onClick={() => (set({ maxCost: c.value }), close())}>
                {c.label}
              </MenuOption>
            ))
          }
        </MenuChip>
        {withChance && (
          <MenuChip label={tierLabel} active={filters.tier.length > 0}>
            {() =>
              TIERS.map((t) => (
                <MenuOption key={t.key} on={filters.tier.includes(t.key)} onClick={() => set({ tier: toggle(filters.tier, t.key) })}>
                  {t.label}
                </MenuOption>
              ))
            }
          </MenuChip>
        )}
        <button type="button" role="switch" aria-checked={filters.partner} onClick={() => set({ partner: !filters.partner })} className={`${chipBase} ${filters.partner ? chipOn : chipOff}`}>
          Partner universities
          <span className={`flex h-[22px] w-9 items-center rounded-full p-[3px] ${filters.partner ? "justify-end bg-[#1B7F4D]" : "justify-start bg-[#D0D5DD]"}`}>
            <span className="h-4 w-4 rounded-full bg-white" />
          </span>
        </button>
        {n > 0 && (
          <button type="button" onClick={() => setFilters(EMPTY)} className="ml-1 bg-transparent p-0 text-sm font-semibold text-[#0071ED]">
            Clear all
          </button>
        )}
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 md:hidden">
        <button
          type="button"
          onClick={() => {
            setDraft(filters);
            setSheet(true);
          }}
          className={`${chipBase} border-[#004085] bg-[#004085] text-white`}
        >
          <SlidersHorizontal size={18} aria-hidden="true" /> Filters{n ? ` · ${n}` : ""}
        </button>
        {filters.field && (
          <button type="button" onClick={() => set({ field: "" })} className={`${chipBase} ${chipOn}`} aria-label={`Remove ${filters.field}`}>
            {filters.field} <X size={14} aria-hidden="true" />
          </button>
        )}
        {filters.state && (
          <button type="button" onClick={() => set({ state: "" })} className={`${chipBase} ${chipOn}`} aria-label={`Remove ${filters.state}`}>
            {filters.state} <X size={14} aria-hidden="true" />
          </button>
        )}
        {filters.maxCost && (
          <button type="button" onClick={() => set({ maxCost: null })} className={`${chipBase} ${chipOn}`}>
            {COSTS.find((c) => c.value === filters.maxCost)?.short} <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-[15px]">
          {result && (
            <>
              <strong>
                {result.total.toLocaleString("en-NG")} {result.total === 1 ? "course" : "courses"}
              </strong>{" "}
              {n > 0 && <span className="hidden text-[#33669D] sm:inline">match your filters</span>}
            </>
          )}
        </span>
        <label className="relative inline-flex items-center gap-1.5 text-sm font-semibold">
          <span className="hidden sm:inline">Sort:</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-10 cursor-pointer appearance-none rounded-lg bg-transparent pr-6 text-sm font-semibold text-[#002650] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0071ED]/30"
            aria-label="Sort courses"
          >
            {SORTS.filter((s) => s.key !== "chance" || withChance).map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-0" />
        </label>
      </div>

      {error && (
        <div className="mt-6 flex flex-col items-start gap-3">
          <p className="m-0 text-sm text-[#B42318]" role="alert">
            {error}
          </p>
          <button type="button" onClick={() => load(1)} className="h-11 rounded-[10px] border border-[#DBE4EE] bg-white px-4 text-sm font-semibold">
            Try again
          </button>
        </div>
      )}

      {loading && !error ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading courses">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[290px] animate-pulse rounded-2xl border border-[#DBE4EE] bg-white motion-reduce:animate-none" />
          ))}
        </div>
      ) : (
        !error && (
          <>
            {items.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-[#DBE4EE] bg-white p-6 text-[15px] leading-relaxed">
                No courses match. Try a shorter search or fewer filters.
                {n > 0 && (
                  <button type="button" onClick={() => setFilters(EMPTY)} className="ml-2 bg-transparent p-0 font-semibold text-[#0071ED]">
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <CourseCard
                    key={item.courseId}
                    item={item}
                    saving={savingId === item.courseId}
                    onOpen={() => setOpen(item)}
                    onSave={() => save(item)}
                    onUnlock={() => setPaywall(true)}
                  />
                ))}
              </div>
            )}
            {result && items.length < result.total && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() => load(result.page + 1)}
                  disabled={more}
                  className="inline-flex h-12 items-center rounded-xl border-[1.5px] border-[#004085] bg-white px-6 text-[15px] font-bold text-[#004085] disabled:opacity-60"
                >
                  {more ? "Loading..." : `Show ${Math.min(result.pageSize, result.total - items.length)} more courses`}
                </button>
              </div>
            )}
          </>
        )
      )}

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-[#002650]/55 md:hidden" onClick={() => setSheet(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="flex max-h-[88vh] w-full flex-col gap-5 overflow-y-auto rounded-t-[20px] bg-white px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="mx-auto block h-1 w-10 rounded bg-[#D0D5DD]" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <strong className="text-xl">Filters</strong>
              <button type="button" onClick={() => setDraft(EMPTY)} className="bg-transparent p-0 text-[15px] font-semibold text-[#0071ED]">
                Clear all
              </button>
            </div>
            {fields.length > 0 && (
              <section className="flex flex-col gap-2.5">
                <strong className="text-[15px]">Field of study</strong>
                <SheetChips options={fields.map((f) => ({ label: f, value: f }))} isOn={(v) => draft.field === v} onPick={(v) => setDraft((d) => ({ ...d, field: d.field === v ? "" : v }))} />
              </section>
            )}
            <section className="flex flex-col gap-2.5">
              <strong className="text-[15px]">University type</strong>
              <SheetChips
                options={TYPES.map((t) => ({ label: t, value: t.toLowerCase() }))}
                isOn={(v) => draft.type.includes(v)}
                onPick={(v) => setDraft((d) => ({ ...d, type: toggle(d.type, v) }))}
              />
            </section>
            <section className="flex flex-col gap-2.5">
              <strong className="text-[15px]">Year one cost</strong>
              <SheetChips options={COSTS.map((c) => ({ label: c.short, value: c.value }))} isOn={(v) => draft.maxCost === v} onPick={(v) => setDraft((d) => ({ ...d, maxCost: v }))} />
            </section>
            {withChance && (
              <section className="flex flex-col gap-2.5">
                <strong className="text-[15px]">My chance</strong>
                <SheetChips options={TIERS.map((t) => ({ label: t.label, value: t.key }))} isOn={(v) => draft.tier.includes(v)} onPick={(v) => setDraft((d) => ({ ...d, tier: toggle(d.tier, v) }))} />
              </section>
            )}
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              State
              <select
                value={draft.state}
                onChange={(e) => setDraft((d) => ({ ...d, state: e.target.value }))}
                className="h-12 rounded-xl border border-[#DBE4EE] bg-white px-3.5 text-base font-normal text-[#002650]"
              >
                <option value="">Any state</option>
                {states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              role="switch"
              aria-checked={draft.partner}
              onClick={() => setDraft((d) => ({ ...d, partner: !d.partner }))}
              className="flex min-h-11 items-center justify-between bg-transparent p-0 text-[15px] font-semibold text-[#002650]"
            >
              Partner universities only
              <span className={`flex h-7 w-12 items-center rounded-full p-[3px] ${draft.partner ? "justify-end bg-[#1B7F4D]" : "justify-start bg-[#D0D5DD]"}`}>
                <span className="h-[22px] w-[22px] rounded-full bg-white shadow" />
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFilters(draft);
                setSheet(false);
              }}
              className="h-[52px] rounded-xl bg-[#004085] text-base font-bold text-white"
            >
              {preview === null ? "Show courses" : `Show ${preview.toLocaleString("en-NG")} ${preview === 1 ? "course" : "courses"}`}
            </button>
          </div>
        </div>
      )}

      {paywall && (
        <PaywallModal
          onClose={() => setPaywall(false)}
          onUnlocked={() => {
            setPaywall(false);
            load(1);
          }}
        />
      )}
    </div>
  );
}
