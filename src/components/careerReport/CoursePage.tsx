import { useCallback, useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Bookmark,
  Check,
  ExternalLink,
  Landmark,
  Lock,
  Share2,
  TrendingUp,
  Trophy,
} from "lucide-react";
import ScholarshipInfo from "../dashboard/TabInfos/ScholarshipInfo";
import PaywallModal from "../Paywall/PaywallModal";
import ShareDialog from "../report/ShareDialog";
import { changedDay, CourseChangedNote, listWords } from "./CourseChangedNote";
import type { Course } from "../../types/course.types";
import {
  getCoursePage,
  nairaShort,
  saveCourse,
  setFundingInterest,
  unsaveCourse,
  type CoursePage as Page,
  type FundingType,
  type TierTaken,
} from "../../services/careerReport";
import { LOCAL_PRICE, TIER_STYLE } from "./shared";
import { ui } from "./ui";

/*
  One course page for "View Details" on Career path and in School (approved 17 December 2026).
  Replaces the old details page (fixed "4.8 (5000 views)" rating, heart, "Save for later" and
  "Add to Schools"):

    top         school, course, ranking with its source, type, state, Partner university,
                course and school websites
    side panel  subscribed: estimated chance, tier and one sentence; otherwise a blurred
                placeholder with Subscribe and "Ask a parent to unlock it".
                Easy apply (partner universities only, greyed out elsewhere with the reason),
                Save (into the tier the chance gives; asks first if that tier has a course),
                applications closing date (partners), Share this course with a parent.
                On a phone, Easy apply and Save sit in a bar at the bottom.
    key facts   duration, year one cost, saved by (from 10 students)
    tabs        School information, Course information (cost, WAEC and JAMB with our target
                and what a score means), Scholarships (unchanged), Funding ("I'm interested")
    below       Get ready for this course (practice exams, workshops); the same course at
                other schools with the student's chance (subscribed)
*/

type Tab = "school" | "course" | "scholarships" | "funding";
const TABS: { value: Tab; label: string }[] = [
  { value: "school", label: "School information" },
  { value: "course", label: "Course information" },
  { value: "scholarships", label: "Scholarships" },
  { value: "funding", label: "Funding" },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("") || "U";
const host = (url: string) =>
  url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
const longDate = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
};
const errorText = (err: unknown, fallback: string) =>
  (err as { response?: { data?: { message?: string } } })?.response?.data
    ?.message || fallback;

const chip =
  "rounded-full bg-[#EAF0F7] px-[11px] py-[5px] text-[13px] font-semibold text-[#004085]";
const outlineBtn =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] border-[#004085] bg-white text-[15px] font-bold text-[#004085] hover:bg-[#F2F5F9] disabled:opacity-60";

export default function CoursePage({
  course,
  onBack,
  backLabel,
  career,
}: {
  course: Course;
  onBack: () => void;
  backLabel: string;
  career?: string;
}) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("school");
  const [saving, setSaving] = useState(false);
  const [taken, setTaken] = useState<TierTaken | null>(null);
  const [paywall, setPaywall] = useState(false);
  const [share, setShare] = useState(false);

  const load = useCallback(() => {
    setError("");
    getCoursePage(course.id)
      .then(setPage)
      .catch((err) =>
        setError(
          errorText(
            err,
            "We could not load this course. Check your connection and try again.",
          ),
        ),
      );
  }, [course.id]);
  useEffect(load, [load]);

  if (error)
    return (
      <div className="flex flex-col gap-4 text-[#002650]">
        <button type="button" onClick={onBack} className={ui.backLink}>
          ← {backLabel}
        </button>
        <p className={ui.error} role="alert">
          {error}
        </p>
        <button
          type="button"
          onClick={load}
          className={`${ui.btnSecondary} self-start`}
        >
          Try again
        </button>
      </div>
    );
  if (!page) {
    // Shown straight away from the card that was tapped (20 Dec 2026), while the rest loads.
    const schoolName = course.university?.name || course.school || "";
    const bar = "animate-pulse rounded-lg bg-[#E6ECF3] motion-reduce:animate-none";
    return (
      <div className="flex flex-col gap-5 pb-28 text-[#002650] lg:pb-0" aria-busy="true">
        <button type="button" onClick={onBack} className={ui.backLink}>
          ← {backLabel}
        </button>
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-5">
            <section className={`${ui.card} flex flex-col gap-3.5 p-[18px] sm:p-[26px]`} aria-labelledby="cp-title">
              <div className="flex items-center gap-3.5">
                {course.university?.logo ? (
                  <img src={course.university.logo} alt="" className="h-12 w-12 flex-none rounded-[14px] object-contain sm:h-14 sm:w-14" />
                ) : (
                  <span aria-hidden="true" className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-[#004085] text-lg font-bold text-white sm:h-14 sm:w-14">
                    {initials(schoolName)}
                  </span>
                )}
                <span className="flex min-w-0 flex-col gap-1">
                  {schoolName && <span className="text-sm font-semibold text-[#33669D]">{schoolName}</span>}
                  <h1 id="cp-title" className="m-0 font-['Fira_Sans',sans-serif] text-[26px] font-extrabold leading-tight sm:text-[32px]">
                    {course.title}
                  </h1>
                </span>
              </div>
              <span className={`${bar} h-5 w-56 max-w-full`} />
              <span className="flex gap-2">
                <span className={`${bar} h-7 w-24 rounded-full`} />
                <span className={`${bar} h-7 w-20 rounded-full`} />
              </span>
            </section>
            <section className={`${ui.card} flex flex-col gap-3 p-[18px] sm:p-[26px]`}>
              <span className={`${bar} h-10 w-full`} />
              <span className={`${bar} h-4 w-3/4`} />
              <span className={`${bar} h-4 w-2/3`} />
              <span className={`${bar} h-4 w-1/2`} />
            </section>
          </div>
          <aside className={`${ui.card} hidden flex-col gap-3 p-[22px] lg:flex`}>
            <span className={`${bar} h-6 w-40`} />
            <span className={`${bar} h-24 w-full`} />
            <span className={`${bar} h-[52px] w-full rounded-xl`} />
          </aside>
        </div>
        <span className="sr-only" role="status">
          Loading the course...
        </span>
      </div>
    );
  }

  const p = page;
  const ready = p.chance.state === "ready" ? p.chance : null;
  const tier = ready?.tier ?? null;
  const savedHere = !!p.saved.tier || !!p.saved.application;
  const saveLabel = p.saved.tier
    ? `Saved as your ${TIER_LABEL[p.saved.tier]}`
    : p.saved.application
      ? "Saved to Your applications"
      : tier
        ? `Save as my ${TIER_LABEL[tier]}`
        : "Save to Your applications";
  const applyTo = p.partner
    ? `/dashboard/apply/${p.partner.uniCourseId}${career ? `?career=${encodeURIComponent(career)}` : ""}`
    : "";

  const doSave = async (replace?: boolean) => {
    setSaving(true);
    try {
      if (p.saved.tier && replace === undefined) {
        await unsaveCourse(p.course.id);
        toast.success(
          "Removed from your matches. It stays in Your applications.",
        );
      } else {
        const r = await saveCourse(p.course.id, replace);
        toast.success(r.message);
      }
      setTaken(null);
      load();
    } catch (err) {
      const body = (
        err as {
          response?: { status?: number; data?: TierTaken & { code?: string } };
        }
      )?.response;
      if (body?.status === 409 && body.data?.code === "TIER_TAKEN")
        setTaken(body.data);
      else
        toast.error(errorText(err, "Could not save this course. Try again."));
    } finally {
      setSaving(false);
    }
  };

  const facts = [
    { label: "Duration", value: p.course.duration },
    {
      label: "Year one cost",
      value: p.course.yearOneCost ? nairaShort(p.course.yearOneCost) : null,
    },
    {
      label: "Saved by",
      value: p.savedBy ? `${p.savedBy.toLocaleString()} students` : null,
    },
  ].filter((f) => f.value);

  const applyNote = (
    <span className="text-center text-[13px] leading-snug text-[#33669D]">
      {!p.partner ? (
        <>
          Easy apply is only for partner universities.
          {p.school.website || p.course.website ? (
            <>
              {" "}
              Apply on the{" "}
              <a
                href={p.school.website || p.course.website || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#0071ED] underline"
              >
                school's website
              </a>
              .
            </>
          ) : null}
        </>
      ) : p.partner.canApply ? (
        `${p.partner.university} is a partner. You choose what to share before anything is sent.`
      ) : (
        p.partner.reason
      )}
    </span>
  );

  const easyApply = (
    <div className="flex flex-col gap-2">
      {p.partner?.canApply ? (
        p.partner.applied ? (
          <Link
            to="/dashboard/applications"
            className={`${ui.btnPrimary} h-[52px] w-full no-underline`}
          >
            Applied: {p.partner.applied}
          </Link>
        ) : (
          <Link
            to={applyTo}
            className={`${ui.btnPrimary} h-[52px] w-full text-base no-underline`}
          >
            Easy apply
          </Link>
        )
      ) : (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className="h-[52px] w-full cursor-not-allowed rounded-xl bg-[#EEF1F5] text-base font-bold text-[#8A95A6]"
        >
          Easy apply
        </button>
      )}
      {applyNote}
    </div>
  );

  const saveButton = (
    <button
      type="button"
      onClick={() => doSave()}
      disabled={saving}
      className={`${outlineBtn} ${savedHere ? "bg-[#EAF0F7]" : ""}`}
      aria-pressed={savedHere}
    >
      <Bookmark
        size={18}
        aria-hidden="true"
        fill={savedHere ? "#004085" : "none"}
      />
      {saveLabel}
    </button>
  );

  return (
    <div className="flex flex-col gap-5 pb-28 text-[#002650] lg:pb-0">
      <button type="button" onClick={onBack} className={ui.backLink}>
        ← {backLabel}
      </button>

      {p.changedAt && (
        <CourseChangedNote
          compact
          title={`This course changed on ${changedDay(p.changedAt)}`}
          text={`${p.school.name} updated its ${listWords(p.changedWhat || []) || "details"}. Re-check your matches to see if anything moved for you.`}
        />
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Course and school */}
          <section
            className={`${ui.card} flex flex-col gap-3.5 p-[18px] sm:p-[26px]`}
            aria-labelledby="cp-title"
          >
            <div className="flex items-center gap-3.5">
              {p.school.logo ? (
                <img
                  src={p.school.logo}
                  alt=""
                  className="h-12 w-12 flex-none rounded-[14px] object-contain sm:h-14 sm:w-14"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 flex-none items-center justify-center rounded-[14px] bg-[#004085] text-lg font-bold text-white sm:h-14 sm:w-14"
                >
                  {initials(p.school.name)}
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-1">
                <span className="text-sm font-semibold text-[#33669D]">
                  {p.school.name}
                </span>
                <h1
                  id="cp-title"
                  className="m-0 font-['Fira_Sans',sans-serif] text-[26px] font-extrabold leading-tight sm:text-[32px]"
                >
                  {p.course.title}
                </h1>
              </span>
            </div>
            {p.school.ranking && (
              <span className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden="true"
                  className="flex h-[30px] w-[30px] flex-none items-center justify-center rounded-lg bg-[#FEF9ED]"
                >
                  <Trophy size={18} color="#94772B" />
                </span>
                <span>
                  <strong>{p.school.ranking.label}</strong>{" "}
                  <span className="text-[#33669D]">
                    · {p.school.ranking.source}
                  </span>
                </span>
              </span>
            )}
            <div className="flex flex-wrap gap-2">
              {p.school.type && <span className={chip}>{p.school.type}</span>}
              {p.school.state && <span className={chip}>{p.school.state}</span>}
              {p.partner && (
                <span className="rounded-full border border-[#D0D5DD] bg-white px-[9px] py-[3px] text-xs font-semibold text-[#344054]">
                  Partner university
                </span>
              )}
            </div>
            {(p.course.website || p.school.website) && (
              <span className="flex flex-wrap gap-[18px] text-sm font-semibold">
                {p.course.website && (
                  <a
                    href={p.course.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#0071ED] no-underline hover:underline"
                  >
                    Course website <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
                {p.school.website && (
                  <a
                    href={p.school.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#0071ED] no-underline hover:underline"
                  >
                    School website <ExternalLink size={14} aria-hidden="true" />
                  </a>
                )}
              </span>
            )}
          </section>

          {/* Chance panel sits here on a phone */}
          <div className="lg:hidden">
            <ChancePanel
              p={p}
              phone
              onSubscribe={() => setPaywall(true)}
              onShare={() => setShare(true)}
              easyApply={easyApply}
              saveButton={saveButton}
              applyNote={applyNote}
            />
          </div>

          {facts.length > 0 && (
            <section
              className={`${ui.card} grid ${facts.length === 3 ? "grid-cols-2 sm:grid-cols-3" : facts.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}
              aria-label="Key facts"
            >
              {facts.map((f, i) => (
                <div
                  key={f.label}
                  className={`flex flex-col gap-1 px-4 py-3.5 ${i > 0 ? "border-l border-[#EEF2F7]" : ""} ${i === 2 ? "col-span-2 border-l-0 border-t sm:col-span-1 sm:border-l sm:border-t-0" : ""}`}
                >
                  <span className="text-[13px] text-[#33669D]">{f.label}</span>
                  <strong className="text-base">{f.value}</strong>
                </div>
              ))}
            </section>
          )}

          <section className={`${ui.card} px-4 pb-5 pt-1.5 sm:px-6`}>
            <div
              role="tablist"
              aria-label="Course details"
              className="flex gap-4 overflow-x-auto border-b border-[#EAECF0] sm:gap-[22px]"
            >
              {TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.value}
                  onClick={() => setTab(t.value)}
                  className={`whitespace-nowrap border-b-2 bg-transparent px-0.5 py-3 text-sm font-semibold sm:text-base ${tab === t.value ? "border-[#004085] text-[#004085]" : "border-transparent text-[#8A99AD]"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div role="tabpanel">
              {tab === "school" && <SchoolTab p={p} />}
              {tab === "course" && <CourseTab p={p} />}
              {tab === "scholarships" && (
                <ScholarshipInfo courseItem={course} />
              )}
              {tab === "funding" && <FundingTab p={p} onChange={load} />}
            </div>
          </section>
        </div>

        <div className="hidden lg:sticky lg:top-6 lg:block">
          <ChancePanel
            p={p}
            onSubscribe={() => setPaywall(true)}
            onShare={() => setShare(true)}
            easyApply={easyApply}
            saveButton={saveButton}
          />
        </div>
      </div>

      <GetReady p={p} />
      {p.others.length > 0 && <OtherSchools p={p} />}

      {/* Phone: Easy apply and Save stay at the bottom */}
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-[56px_1fr] gap-2.5 border-t border-[#DBE4EE] bg-white px-4 pb-5 pt-3 shadow-[0_-8px_24px_rgba(0,38,80,0.08)] lg:hidden">
        <button
          type="button"
          onClick={() => doSave()}
          disabled={saving}
          aria-label={saveLabel}
          aria-pressed={savedHere}
          className="flex h-[52px] items-center justify-center rounded-xl border-[1.5px] border-[#004085] bg-white text-[#004085]"
        >
          <Bookmark
            size={20}
            aria-hidden="true"
            fill={savedHere ? "#004085" : "none"}
          />
        </button>
        {p.partner?.canApply ? (
          <Link
            to={p.partner.applied ? "/dashboard/applications" : applyTo}
            className={`${ui.btnPrimary} h-[52px] text-base no-underline`}
          >
            {p.partner.applied ? `Applied: ${p.partner.applied}` : "Easy apply"}
          </Link>
        ) : (
          <button
            type="button"
            disabled
            className="h-[52px] cursor-not-allowed rounded-xl bg-[#EEF1F5] text-base font-bold text-[#8A95A6]"
          >
            Easy apply
          </button>
        )}
      </div>

      {taken && (
        <ReplaceSheet
          t={taken}
          busy={saving}
          onReplace={() => doSave(true)}
          onAddOnly={() => doSave(false)}
          onClose={() => setTaken(null)}
        />
      )}
      {paywall && (
        <PaywallModal
          title={`See your chance for ${p.course.title} at ${p.school.name}`}
          onClose={() => setPaywall(false)}
          onUnlocked={() => {
            setPaywall(false);
            toast.success("Your courses are unlocked");
            load();
          }}
        />
      )}
      {share && <ShareDialog onClose={() => setShare(false)} />}
    </div>
  );
}

const TIER_LABEL = {
  reach: "Reach",
  realistic: "Realistic match",
  safety: "Safety net",
} as const;

/* ----------------------------- Side panel ----------------------------- */

function ChancePanel({
  p,
  phone,
  onSubscribe,
  onShare,
  easyApply,
  saveButton,
  applyNote,
}: {
  p: Page;
  phone?: boolean;
  onSubscribe: () => void;
  onShare: () => void;
  easyApply: React.ReactNode;
  saveButton: React.ReactNode;
  applyNote?: React.ReactNode;
}) {
  const c = p.chance;
  const note = p.saved.tier
    ? "It is on your dashboard, in your matches and Your applications, where you update its status."
    : c.state === "ready" && c.tier
      ? `Adds it to your dashboard: your ${TIER_LABEL[c.tier]} and Your applications, where you update its status.`
      : "Adds it to Your applications on your dashboard, where you update its status.";
  return (
    <aside
      className={`${ui.card} flex flex-col gap-3.5 p-[18px] sm:p-[22px]`}
      aria-label="Your chance and actions"
    >
      {c.state === "ready" && (
        <div className="flex flex-col gap-2.5">
          {c.tier && (
            <span
              className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${TIER_STYLE[c.tier].pill}`}
            >
              {TIER_LABEL[c.tier].toUpperCase()}
            </span>
          )}
          <span className="flex items-baseline justify-between">
            <span className="text-sm text-[#33669D]">
              Your estimated chance
            </span>
            <strong className="font-['Fira_Sans',sans-serif] text-[30px] font-extrabold">
              {c.chanceLabel}
            </strong>
          </span>
          <span
            className="flex h-2.5 rounded-md bg-[#E6ECF3]"
            aria-hidden="true"
          >
            <span
              className="rounded-md"
              style={{
                width: `${Math.max(3, c.chance)}%`,
                background: c.tier ? TIER_STYLE[c.tier].bar : "#98A2B3",
              }}
            />
          </span>
          <span className="text-sm leading-normal">{c.sentence}</span>
        </div>
      )}
      {c.state === "locked" && (
        <div className="flex flex-col gap-3">
          <div
            aria-hidden="true"
            className="flex flex-col gap-2 rounded-xl bg-[#F7F9FC] p-3.5 blur-[1.5px]"
          >
            <span className="h-3 w-3/5 rounded-md bg-[#DCE3EC]" />
            <span className="h-2.5 rounded-md bg-[#E6ECF3]" />
            <span className="h-2.5 w-4/5 rounded-md bg-[#E6ECF3]" />
          </div>
          <span className="flex items-center gap-2 text-base font-bold">
            <Lock size={18} color="#94772B" aria-hidden="true" /> See your
            chance of getting in
          </span>
          <span className="text-sm leading-normal text-[#33669D]">
            Subscribe to see your estimated chance for this course, worked out
            from your JAMB score, subjects and grades, and whether it is a
            Reach, Realistic match or Safety net for you.
          </span>
          <button
            type="button"
            onClick={onSubscribe}
            className={`${ui.btnGold} h-12 w-full text-[15px]`}
          >
            Subscribe from {LOCAL_PRICE}
          </button>
          <button
            type="button"
            onClick={onShare}
            className="self-center bg-transparent text-sm font-semibold text-[#0071ED] hover:underline"
          >
            Ask a parent to unlock it
          </button>
        </div>
      )}
      {c.state === "noResults" && (
        <div className="flex flex-col gap-2.5">
          <span className="flex items-center gap-2 text-base font-bold">
            <Lock size={18} color="#94772B" aria-hidden="true" /> See your
            chance of getting in
          </span>
          <span className="text-sm leading-normal text-[#33669D]">
            Add your JAMB and O'level results, or your predicted results, to see
            your chance for this course.
          </span>
          <Link
            to="/dashboard/settings/records"
            className={`${ui.btnSecondary} w-full no-underline`}
          >
            Add my results
          </Link>
        </div>
      )}
      {c.state === "notEligible" && (
        <div className="flex flex-col gap-2">
          <span className="text-base font-bold">
            Your results don't fit this course yet
          </span>
          <span className="text-sm leading-normal text-[#33669D]">
            {c.reason}
          </span>
        </div>
      )}

      <div
        className={`flex flex-col gap-3.5 border-t border-[#EEF2F7] pt-3.5 ${phone ? "hidden" : ""}`}
      >
        {easyApply}
        {saveButton}
        <span className="text-center text-[13px] leading-snug text-[#33669D]">
          {note}
        </span>
      </div>
      {phone && !p.partner?.canApply && applyNote}
      {p.partner?.closesOn && (
        <span className="flex justify-between border-t border-[#EEF2F7] pt-3 text-sm">
          <span className="text-[#33669D]">Applications close</span>
          <strong>{longDate(p.partner.closesOn)}</strong>
        </span>
      )}
      <button
        type="button"
        onClick={onShare}
        className="flex items-center justify-center gap-1.5 bg-transparent text-sm font-semibold text-[#0071ED] hover:underline"
      >
        <Share2 size={16} aria-hidden="true" /> Share this course with a parent
      </button>
    </aside>
  );
}

/* ----------------------------- Tabs ----------------------------- */

function Row({
  label,
  value,
  sub,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 border-b border-[#EEF2F7] py-3.5 sm:grid-cols-[200px_1fr] sm:gap-4">
      <span className="text-sm text-[#33669D]">
        {label}
      </span>
      <span className="flex flex-col gap-[3px]">
        <strong className="text-[15px] font-semibold">{value}</strong>
        {sub && (
          <span className="text-[13px] leading-snug text-[#33669D]">{sub}</span>
        )}
      </span>
    </div>
  );
}

function SchoolTab({ p }: { p: Page }) {
  return (
    <div className="flex flex-col">
      {p.school.ranking && (
        <Row
          label="Ranking"
          value={p.school.ranking.label}
          sub={`${p.school.ranking.source}. Times Higher Education first where the school is ranked there, otherwise uniRank.`}
        />
      )}
      {p.school.type && <Row label="School type" value={p.school.type} />}
      {p.school.state && (
        <Row label="Location" value={`${p.school.state}, Nigeria`} />
      )}
      {p.school.website && (
        <Row
          label="Website"
          value={
            <a
              href={p.school.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0071ED] no-underline hover:underline"
            >
              {host(p.school.website)} ↗
            </a>
          }
        />
      )}
      {p.partner && (
        <Row
          label="Partner university"
          value="Yes, you can apply here with Easy apply"
          sub="Partner universities pay to be listed. They only show you a course when your score, subjects and budget fit."
        />
      )}
    </div>
  );
}

/** Long lists show a short name ("Any other subject"). The full list opens on tap (24 December 2026). */
function ReqList({ items }: { items: { name: string; grade?: string; options?: string[] | null }[] }) {
  const [open, setOpen] = useState<number[]>([]);
  const id = useId();
  return (
    <ul className="m-0 list-none p-0">
      {items.map((s, i) => {
        const shown = open.includes(i);
        return (
          <li
            key={`${s.name}-${i}`}
            className="border-b border-[#F2F4F7] py-[9px] text-sm"
          >
            <div className="flex justify-between gap-3">
              <span>{s.name}</span>
              {s.grade && (
                <strong className="whitespace-nowrap">{s.grade} or better</strong>
              )}
            </div>
            {s.options && (
              <>
                <button
                  type="button"
                  aria-expanded={shown}
                  aria-controls={`${id}-${i}`}
                  onClick={() => setOpen(shown ? open.filter((x) => x !== i) : [...open, i])}
                  className="cursor-pointer border-0 bg-transparent p-0 pt-1 text-[13px] font-semibold text-[#0071ED]"
                >
                  {shown ? "Hide the subjects" : "See the subjects"}
                </button>
                <p
                  id={`${id}-${i}`}
                  hidden={!shown}
                  className="m-0 pt-1.5 text-[13px] leading-relaxed text-[#33669D]"
                >
                  {s.options.join(" / ")}
                </p>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CourseTab({ p }: { p: Page }) {
  const j = p.requirements.jamb;
  const o = p.requirements.olevel[0];
  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-col">
        <Row
          label="Course"
          value={
            p.course.programLevel
              ? `${p.course.title} (${p.course.programLevel})`
              : p.course.title
          }
        />
        {p.course.duration && (
          <Row label="Duration" value={p.course.duration} />
        )}
        {p.course.tuition && (
          <Row
            label="Tuition"
            value={`${nairaShort(p.course.tuition)} a year`}
          />
        )}
        {p.course.acceptanceFee && (
          <Row
            label="Acceptance fee"
            value={`${nairaShort(p.course.acceptanceFee)}, paid once`}
          />
        )}
        {p.course.yearOneCost && (
          <Row
            label="Year one cost"
            value={nairaShort(p.course.yearOneCost)}
            sub="Tuition plus acceptance fee. Hostel and books are extra."
          />
        )}
      </div>
      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
        {o && (
          <section className="flex flex-col gap-1.5 rounded-[14px] border border-[#DBE4EE] p-[18px]">
            <h3 className="m-0 mb-1 text-base font-bold">
              {p.requirements.olevel
                .map((x) => x.examType)
                .join(", ")
                .replace(/, ([^,]*)$/, " or $1")}
            </h3>
            <span className="text-[13px] text-[#33669D]">
              {o.subjects.length}{" "}
              {o.subjects.length === 1 ? "credit" : "credits"}
            </span>
            <ReqList items={o.lines ?? o.subjects} />
          </section>
        )}
        {j && (
          <section className="flex flex-col gap-1.5 rounded-[14px] border border-[#DBE4EE] p-[18px]">
            <h3 className="m-0 mb-1 text-base font-bold">
              JAMB UTME
            </h3>
            <span className="text-[13px] text-[#33669D]">
              {j.subjects.length} subjects
            </span>
            <ReqList items={j.lines ?? j.subjects.map((name) => ({ name }))} />
            {j.schoolCutOff && (
              <span className="flex justify-between pb-0.5 pt-2.5 text-sm">
                <span>
                  {j.cutOffIsMinimum ? "JAMB minimum" : "School cut-off"}
                </span>
                <strong>{j.schoolCutOff}</strong>
              </span>
            )}
            {j.target && (
              <span className="flex justify-between py-1 text-sm">
                <span>AlignTraits target score</span>
                <strong className="text-[#004085]">{j.target}</strong>
              </span>
            )}
            {j.why && (
              <span className="text-[13px] leading-normal text-[#33669D]">
                {j.why}
              </span>
            )}
          </section>
        )}
      </div>
      {j?.scale && (
        <div className="flex flex-col gap-2.5 rounded-xl bg-[#F7F9FC] p-4">
          <span className="text-sm font-bold">
            What your JAMB score means here
          </span>
          <div
            aria-hidden="true"
            className="h-3 rounded-md"
            style={{
              background:
                "linear-gradient(90deg, #C59E3A 0%, #C59E3A 30%, #0071ED 30%, #0071ED 75%, #1B7F4D 75%)",
            }}
          />
          <div className="grid grid-cols-3 text-[13px] leading-snug">
            <span>
              <strong>{j.scale.low}</strong>
              <br />
              <span className="text-[#33669D]">10% chance, lowest we show</span>
            </span>
            <span className="text-center">
              <strong>{j.scale.target}</strong>
              <br />
              <span className="text-[#33669D]">50%, our target score</span>
            </span>
            <span className="text-right">
              <strong>{j.scale.high} or more</strong>
              <br />
              <span className="text-[#33669D]">95%, very likely</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

const FUNDING: {
  type: FundingType;
  title: string;
  text: string;
  icon: React.ReactNode;
  notOpen: boolean;
}[] = [
  {
    type: "loan",
    title: "Student loan",
    text: "Borrow for tuition and upkeep through a licensed financing partner. Repayment is expected to start after you graduate.",
    icon: <Landmark size={20} color="#004085" aria-hidden="true" />,
    notOpen: true,
  },
  {
    type: "income_share",
    title: "Income-share plan",
    text: "Nothing to repay while you study. Once you are earning, you share part of your income for an agreed time. Selective: for students with a strong academic record.",
    icon: <TrendingUp size={20} color="#004085" aria-hidden="true" />,
    notOpen: true,
  },
  {
    type: "scholarship",
    title: "Scholarship",
    text: "Awards from partner universities, sponsors and AlignTraits events. Scholarships open now are in the Scholarships tab. We will tell you when a new one fits this course.",
    icon: <Trophy size={20} color="#94772B" aria-hidden="true" />,
    notOpen: false,
  },
];

function FundingTab({ p, onChange }: { p: Page; onChange: () => void }) {
  const [busy, setBusy] = useState<FundingType | null>(null);
  const toggle = async (type: FundingType, on: boolean) => {
    setBusy(type);
    try {
      await setFundingInterest(p.course.id, type, on);
      onChange();
    } catch (err) {
      toast.error(errorText(err, "Could not save that. Try again."));
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="flex flex-col gap-4 pt-[18px]">
      <div className="flex flex-col gap-1">
        <strong className="text-[17px]">
          Ways to pay for this course
        </strong>
        <span className="text-sm leading-normal text-[#33669D]">
          {p.course.yearOneCost
            ? `Year one cost here is ${nairaShort(p.course.yearOneCost)}. `
            : ""}
          Tell us which options you'd like for this course, and we'll let you
          know first when one opens.
        </span>
      </div>
      {FUNDING.map((f) => {
        const on = p.funding[f.type];
        return (
          <div
            key={f.type}
            className={`flex flex-col gap-2.5 rounded-[14px] border p-[18px] ${on ? "border-[#1B7F4D]" : "border-[#DBE4EE]"}`}
          >
            <span className="flex items-center justify-between gap-2.5">
              <span className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#EAF0F7]">
                  {f.icon}
                </span>
                <strong className="text-base">{f.title}</strong>
              </span>
              {f.notOpen && (
                <span className="rounded-full bg-[#FEF6DD] px-[9px] py-[3px] text-xs font-bold text-[#6B4E00]">
                  NOT OPEN YET
                </span>
              )}
            </span>
            <span className="text-sm leading-normal">{f.text}</span>
            {on ? (
              <>
                <span className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#E8F5EE] px-4 text-sm font-bold text-[#1B7F4D]">
                    <Check size={16} aria-hidden="true" /> You're interested
                  </span>
                  <button
                    type="button"
                    disabled={busy === f.type}
                    onClick={() => toggle(f.type, false)}
                    className="bg-transparent text-sm font-semibold text-[#0071ED] hover:underline"
                  >
                    Undo
                  </button>
                </span>
                <span className="text-[13px] text-[#33669D]">
                  We'll tell you first when{" "}
                  {f.notOpen ? "it opens" : "a new one opens"} for{" "}
                  {p.course.title} at {p.school.name}.
                </span>
              </>
            ) : (
              <button
                type="button"
                disabled={busy === f.type}
                onClick={() => toggle(f.type, true)}
                className="inline-flex h-11 items-center self-start rounded-[10px] border-[1.5px] border-[#004085] bg-white px-[18px] text-sm font-bold text-[#004085] hover:bg-[#F2F5F9] disabled:opacity-60"
              >
                I'm interested
              </button>
            )}
          </div>
        );
      })}
      <span className="text-[13px] leading-normal text-[#33669D]">
        Showing interest is free and doesn't sign you up for anything. You can
        show interest in more than one.
      </span>
    </div>
  );
}

/* ----------------------------- Below the tabs ----------------------------- */

function GetReady({ p }: { p: Page }) {
  const { subjects, workshops } = p.getReady;
  if (!subjects.length && !workshops.length) return null;
  const label = (s: string) => (s === "English" ? "Use of English" : s);
  return (
    <section className="flex flex-col gap-3" aria-labelledby="cp-ready">
      <h2
        id="cp-ready"
        className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-extrabold"
      >
        Get ready for this course
      </h2>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {subjects.length > 0 && (
          <div className={`${ui.card} flex flex-col gap-2.5 p-[18px]`}>
            <strong className="text-base">
              Practise its {subjects.length} JAMB{" "}
              {subjects.length === 1 ? "subject" : "subjects"}
            </strong>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-[#DBE4EE] bg-white px-[11px] py-[5px] text-[13px] font-semibold"
                >
                  {label(s)}
                </span>
              ))}
            </div>
            <span className="text-[13px] text-[#33669D]">
              Practice exams written to the JAMB UTME syllabus, 40 seconds a
              question.
            </span>
            <Link
              to={`/dashboard/workshop/practice?subjects=${encodeURIComponent(subjects.slice(0, 4).join(","))}`}
              className={`${ui.btnPrimary} mt-auto h-11 text-sm no-underline`}
            >
              Start practice
            </Link>
          </div>
        )}
        {workshops.length > 0 && (
          <div className={`${ui.card} flex flex-col gap-2.5 p-[18px]`}>
            <strong className="text-base">Workshops that help</strong>
            {workshops.map((w, i) => (
              <Link
                key={w.slug}
                to={`/dashboard/workshop/${w.slug}`}
                className={`flex justify-between gap-2.5 py-2 text-sm text-[#002650] no-underline hover:underline ${i < workshops.length - 1 ? "border-b border-[#F2F4F7]" : ""}`}
              >
                <span>{w.title}</span>
                <span className="whitespace-nowrap text-[#33669D]">
                  Preview
                </span>
              </Link>
            ))}
            <Link
              to="/dashboard/workshop"
              className="mt-auto text-sm font-semibold text-[#0071ED] no-underline hover:underline"
            >
              See all workshops
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

function OtherSchools({ p }: { p: Page }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby="cp-others">
      <h2
        id="cp-others"
        className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-extrabold"
      >
        {p.course.title} at other schools
      </h2>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        {p.others.map((o) => (
          <div
            key={o.courseId}
            className={`${ui.card} flex flex-col gap-2 p-4`}
          >
            <span className="flex justify-between gap-2.5">
              <span className="flex flex-col gap-0.5">
                <strong className="text-[15px]">{o.title}</strong>
                <span className="text-[13px] text-[#33669D]">
                  {o.school}
                  {o.schoolType ? ` · ${o.schoolType}` : ""}
                </span>
              </span>
              <span
                className={`whitespace-nowrap text-xs font-bold ${TIER_STYLE[o.tier].ink}`}
              >
                {TIER_STYLE[o.tier].short}
              </span>
            </span>
            <span className="grid grid-cols-[1fr_auto_auto] items-center gap-3 text-sm">
              <span
                className="flex h-1.5 rounded bg-[#E6ECF3]"
                aria-hidden="true"
              >
                <span
                  className="rounded"
                  style={{
                    width: `${o.chance}%`,
                    background: TIER_STYLE[o.tier].bar,
                  }}
                />
              </span>
              <strong>{o.chance}%</strong>
              {o.yearOneCost ? (
                <span className="text-[#33669D]">
                  {nairaShort(o.yearOneCost)}/yr
                </span>
              ) : (
                <span />
              )}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------- Save sheet ----------------------------- */

function ReplaceSheet({
  t,
  busy,
  onReplace,
  onAddOnly,
  onClose,
}: {
  t: TierTaken;
  busy: boolean;
  onReplace: () => void;
  onAddOnly: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(0,38,80,0.45)] sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cp-sheet"
        className="flex w-full max-w-[480px] flex-col gap-3.5 rounded-t-[20px] bg-white px-4 pb-7 pt-[22px] text-[#002650] sm:rounded-[20px] sm:px-6"
      >
        <span
          aria-hidden="true"
          className="h-1 w-10 self-center rounded-full bg-[#DBE4EE] sm:hidden"
        />
        <span
          className={`self-start rounded-full px-2.5 py-1 text-xs font-bold ${TIER_STYLE[t.tier].pill}`}
        >
          {t.tierLabel.toUpperCase()}
        </span>
        <h2
          id="cp-sheet"
          className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-extrabold leading-tight"
        >
          You already have a {t.tierLabel}
        </h2>
        <p className="m-0 text-[15px] leading-normal text-[#33669D]">
          Your dashboard keeps one course for each of Reach, Realistic match and
          Safety net.
        </p>
        <div className="flex flex-col gap-2">
          {t.current && (
            <div className="flex flex-col gap-0.5 rounded-xl border border-[#DBE4EE] px-3.5 py-3">
              <span className="text-xs text-[#33669D]">Now</span>
              <strong className="text-[15px]">{t.current.title}</strong>
              <span className="text-[13px] text-[#33669D]">
                {t.current.school}
              </span>
            </div>
          )}
          <div className="flex flex-col gap-0.5 rounded-xl border-2 border-[#004085] bg-[#EAF0F7] px-3.5 py-3">
            <span className="text-xs text-[#33669D]">This course</span>
            <strong className="text-[15px]">{t.this.title}</strong>
            <span className="text-[13px] text-[#33669D]">
              {t.this.school} · {t.this.chance}%
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onReplace}
          disabled={busy}
          className={`${ui.btnPrimary} h-[52px] w-full text-base`}
        >
          Make this my {t.tierLabel}
        </button>
        <button
          type="button"
          onClick={onAddOnly}
          disabled={busy}
          className={outlineBtn}
        >
          Only add it to Your applications
        </button>
        <span className="text-center text-[13px] text-[#33669D]">
          Both courses stay in Your applications either way.
        </span>
      </section>
    </div>
  );
}
