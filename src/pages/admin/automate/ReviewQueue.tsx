import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FiExternalLink } from "react-icons/fi";
import {
  approveDraft,
  getAutomation,
  getDrafts,
  rejectDraft,
  saveAutomation,
  undoDraft,
  type Automation,
  type Draft,
  type DraftList,
  type DataKind,
  type FeatureKey,
} from "../../../services/automation";
import { approveLabel, DataPreview, EDIT_LABEL, editableFields, editsFor, editValue, KIND_LABEL, kindOf, SourceLabel } from "./DataDraft";
import { errorMessage } from "../../../services/roles";
import { Btn, Card, Empty, ErrorNote, Loading, Pill } from "../../../components/Admin/kit";
import Switch from "./Switch";

/*
  Admin, Website, Review queue (21 Dec 2026). Drafts reach students only after someone
  approves them, unless Auto approve is on for that feature. Anything that went live can be
  undone for 30 days under "Auto approved".
*/
const REVIEW_FEATURES: FeatureKey[] = ["dataCheck", "keyDates", "news", "scholarships", "unanswered", "allyChannels", "practiceCheck"];
const WARN: Partial<Record<FeatureKey, { text: string; strong?: boolean }>> = {
  dataCheck: { text: "Only fees, course page links and rankings can go live on their own. Requirement, cut-off, new course and new university drafts always wait for a person.", strong: true },
  unanswered: { text: "Replies go live as Ally, labelled as AI." },
};
const SHORT: Record<FeatureKey, string> = {
  dataCheck: "Course data",
  keyDates: "Key dates",
  news: "News",
  scholarships: "Scholarships",
  unanswered: "Answers",
  allyChannels: "Ally posts",
  practiceCheck: "Practice questions",
  digest: "Digest",
  parentWeekly: "Parent email",
  allyTeam: "Team messages",
  allyReports: "Reports",
};
const TONE: Record<FeatureKey, "blue" | "gold" | "green" | "grey"> = {
  dataCheck: "blue",
  keyDates: "gold",
  news: "green",
  scholarships: "gold",
  unanswered: "grey",
  allyChannels: "green",
  practiceCheck: "blue",
  digest: "grey",
  parentWeekly: "grey",
  allyTeam: "blue",
  allyReports: "blue",
};
const LABELS: Record<string, string> = {
  newValue: "New value",
  title: "Title",
  date: "Date (YYYY-MM-DD)",
  endDate: "End date (YYYY-MM-DD, optional)",
  summary: "Summary",
  action: "What to do (optional)",
  body: "Message",
  name: "Name",
  amountText: "Amount",
  windowText: "When to apply",
  closesAt: "Closes (YYYY-MM-DD, optional)",
  forText: "Who it is for",
  explanation: "Explanation",
};
const LONG = new Set(["summary", "body", "explanation"]);
const age = (iso: string) => {
  const h = Math.floor((Date.now() - new Date(iso).getTime()) / 3600000);
  return h < 24 ? "Today" : h < 48 ? "Yesterday" : `${Math.floor(h / 24)} days`;
};

function Preview({ d, rankingsLive }: { d: Draft; rankingsLive: boolean }) {
  const p = d.payload;
  if (d.feature === "dataCheck") return <DataPreview d={d} rankingsLive={rankingsLive} />;
  const text = p.summary || p.body || p.explanation || "";
  return (
    <div className="flex flex-col gap-2">
      {d.feature === "keyDates" && (
        <p className="text-[14px] text-[#344054]">
          <strong>{p.kind === "EXAM" ? "Exam" : "Deadline"}</strong> on {p.date}
          {p.endDate ? ` to ${p.endDate}` : ""}
        </p>
      )}
      {d.feature === "scholarships" && (
        <p className="text-[14px] leading-[21px] text-[#344054]">
          {p.funder} · {p.amountText} · {p.windowText} · {p.forText}
        </p>
      )}
      {text && <p className="whitespace-pre-line rounded-xl border border-[#EAECF0] bg-white px-4 py-3 text-[15px] leading-[23px] text-[#1C1C1C]">{text}</p>}
      {d.feature === "unanswered" && p.question && <p className="text-[13px] text-[#667085]">Question: "{p.question}"</p>}
    </div>
  );
}

function DraftCard({ d, onDone, rankingsLive }: { d: Draft; onDone: () => void; rankingsLive: boolean }) {
  const isData = d.feature === "dataCheck";
  const fields = isData ? editableFields(d) : d.editable;
  const valueOf = (k: string) => (isData ? editValue(d, k) : String(d.payload[k] ?? ""));
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "approve" | "reject" | "undo">("");
  const live = d.status === "approved" || d.status === "auto";

  const act = async (kind: "approve" | "reject" | "undo") => {
    setBusy(kind);
    try {
      if (kind === "approve") {
        if (isData) {
          await approveDraft(d.id, editing ? editsFor(d, edits) : undefined);
        } else {
          const changed = Object.fromEntries(Object.entries(edits).filter(([k, v]) => String(d.payload[k] ?? "") !== v));
          if ("newValue" in changed) (changed as any).newValue = Number(changed.newValue);
          await approveDraft(d.id, editing && Object.keys(changed).length ? changed : undefined);
        }
        toast.success("Approved and live.");
      } else if (kind === "reject") {
        await rejectDraft(d.id);
        toast.success("Rejected.");
      } else {
        await undoDraft(d.id);
        toast.success("Undone.");
      }
      onDone();
    } catch (err) {
      toast.error(errorMessage(err, "That did not work. Try again."));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="border-t border-[#EAECF0] first:border-t-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="grid w-full grid-cols-1 gap-2 px-4 py-4 text-left hover:bg-[#FBFCFE] sm:grid-cols-[150px_minmax(0,1fr)_110px] sm:items-center sm:gap-4 sm:px-5"
      >
        <span>
          <Pill tone={isData && kindOf(d) !== "change" ? (kindOf(d) === "newCourse" || kindOf(d) === "newSchool" ? "green" : "grey") : TONE[d.feature]}>
            {isData ? KIND_LABEL[kindOf(d)] || SHORT[d.feature] : SHORT[d.feature]}
          </Pill>
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[15px] font-semibold text-[#002650]">{d.title}</span>
          <span className="text-[13px] text-[#475467]">
            {live ? `${d.status === "auto" ? "Auto approved" : `Approved by ${d.decidedByName || "an admin"}`}` : d.status === "undone" ? `Undone by ${d.decidedByName || "an admin"}` : d.detail}
          </span>
        </span>
        <span className="text-[13px] text-[#667085] sm:text-right">{age(d.decidedAt || d.createdAt)}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-4 bg-[#FBFCFE] px-4 pb-5 sm:px-5">
          {d.detail && live && <p className="text-[14px] text-[#475467]">{d.detail}</p>}
          {!editing && <Preview d={d} rankingsLive={rankingsLive} />}
          {editing && (
            <div className="flex flex-col gap-3">
              {fields.map((k) => (
                <label key={k} className="flex flex-col gap-1.5 text-[14px] font-semibold text-[#344054]">
                  {(isData ? EDIT_LABEL[k] : LABELS[k]) || k}
                  {LONG.has(k) ? (
                    <textarea
                      rows={k === "summary" ? 7 : 4}
                      value={edits[k] ?? valueOf(k)}
                      onChange={(e) => setEdits({ ...edits, [k]: e.target.value })}
                      className="rounded-lg border border-[#D0D5DD] px-3 py-2 text-[15px] font-normal leading-[22px]"
                    />
                  ) : (
                    <input
                      value={edits[k] ?? valueOf(k)}
                      onChange={(e) => setEdits({ ...edits, [k]: e.target.value })}
                      className="h-11 rounded-lg border border-[#D0D5DD] px-3 text-[15px] font-normal"
                    />
                  )}
                </label>
              ))}
            </div>
          )}
          {d.sourceUrl && (
            <div className="flex flex-col gap-1.5">
              <span className="flex flex-wrap items-center gap-2.5">
                <span className="text-[12px] font-bold tracking-[0.5px] text-[#475467]">SOURCE</span>
                {isData && <SourceLabel source={d.payload?.source} />}
              </span>
              <a href={d.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 break-all text-[14px] font-semibold text-[#0071ED]">
                {d.sourceUrl.replace(/^https?:\/\/(www\.)?/, "")} <FiExternalLink size={13} className="shrink-0" aria-hidden="true" />
              </a>
              {d.sourceQuote && <span className="border-l-[3px] border-[#F6C648] bg-white px-3 py-2 text-[14px] leading-[21px] text-[#344054]">"{d.sourceQuote}"</span>}
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            {d.status === "pending" && (
              <>
                <Btn busy={busy === "approve"} onClick={() => act("approve")}>
                  {isData ? (editing ? "Save and approve" : approveLabel(d)) : editing ? "Save and approve" : "Approve"}
                </Btn>
                {fields.length > 0 && !editing && (
                  <Btn tone="secondary" onClick={() => setEditing(true)}>
                    Edit first
                  </Btn>
                )}
                <Btn tone="danger" busy={busy === "reject"} onClick={() => act("reject")}>
                  Reject
                </Btn>
              </>
            )}
            {live && (
              <Btn tone="secondary" busy={busy === "undo"} onClick={() => act("undo")}>
                Undo
              </Btn>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReviewQueue({ onWaiting }: { onWaiting?: (n: number) => void }) {
  const [auto, setAuto] = useState<Automation | null>(null);
  const [list, setList] = useState<DraftList | null>(null);
  const [view, setView] = useState<"pending" | "auto">("pending");
  const [feature, setFeature] = useState<FeatureKey | "">("");
  const [kind, setKind] = useState<DataKind | "">("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => {
    getDrafts(view, feature || undefined, kind || undefined)
      .then((l) => {
        setList(l);
        onWaiting?.(l.total);
      })
      .catch((err) => setError(errorMessage(err, "We could not load the review queue.")));
  };
  useEffect(() => {
    getAutomation()
      .then(setAuto)
      .catch(() => undefined);
  }, []);
  useEffect(load, [view, feature, kind]); // eslint-disable-line react-hooks/exhaustive-deps

  const setAutoFor = async (k: FeatureKey, on: boolean) => {
    setBusy(true);
    try {
      setAuto(await saveAutomation({ features: { [k]: { auto: on } } }));
      toast.success(on ? "Auto approve is on. New drafts from it go live straight away." : "Auto approve is off. New drafts wait for review.");
    } catch (err) {
      toast.error(errorMessage(err, "We could not save that change."));
    } finally {
      setBusy(false);
    }
  };

  const chip = (label: string, active: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-[40px] items-center rounded-full border px-3.5 text-[14px] font-semibold ${active ? "border-[#004085] bg-[#004085] text-white" : "border-[#DBE4EE] bg-white text-[#344054] hover:bg-[#F9FAFB]"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[15px] leading-[23px] text-[#33669D]">
        Drafts here reach students only after someone approves them, unless Auto approve is on for that feature. Each draft shows its source. Drafts older than 14 days are
        removed, except data check drafts, which wait 90 days.
      </p>
      {auto && (
        <Card>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
              <span className="text-[18px] font-bold text-[#002650]">Auto approve</span>
              <span className="text-[13px] text-[#667085]">On: drafts from that feature go live without review</span>
            </div>
            <div className="grid grid-cols-1 gap-x-10 md:grid-cols-2">
              {REVIEW_FEATURES.map((k) => {
                const f = auto.features.find((x) => x.key === k);
                if (!f) return null;
                const w = WARN[k];
                return (
                  <div key={k} className="flex items-center justify-between gap-4 border-t border-[#EAECF0] py-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[15px] font-semibold text-[#002650]">{f.label}</span>
                      {w && <span className={`text-[13px] leading-[19px] ${w.strong ? "text-[#B54708]" : "text-[#667085]"}`}>{w.text}</span>}
                    </div>
                    <Switch on={f.auto} busy={busy} onChange={(v) => setAutoFor(k, v)} label={`Auto approve ${f.label}`} />
                  </div>
                );
              })}
            </div>
            <span className="pt-2 text-[13px] leading-[20px] text-[#475467]">
              Everything that goes live on its own is listed under Auto approved for 30 days, where you can undo it. The weekly digest only uses items that are already live.
            </span>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        {chip(`All ${list?.total ?? ""}`.trim(), view === "pending" && !feature, () => {
          setView("pending");
          setFeature("");
          setKind("");
        })}
        {(
          [
            ["change", "Course data"],
            ["newCourse", "New courses"],
            ["newSchool", "New universities"],
            ["ranking", "Rankings"],
          ] as [DataKind, string][]
        )
          .filter(([k]) => list?.kinds?.[k])
          .map(([k, label]) =>
            chip(`${label} ${list?.kinds?.[k]}`, view === "pending" && feature === "dataCheck" && kind === k, () => {
              setView("pending");
              setFeature("dataCheck");
              setKind(k);
            }),
          )}
        {REVIEW_FEATURES.filter((k) => k !== "dataCheck" && list?.counts[k]).map((k) =>
          chip(`${SHORT[k]} ${list?.counts[k]}`, view === "pending" && feature === k, () => {
            setView("pending");
            setFeature(k);
            setKind("");
          }),
        )}
        {chip(`Auto approved${list?.autoCount ? ` ${list.autoCount}` : ""}`, view === "auto", () => {
          setView("auto");
          setFeature("");
          setKind("");
        })}
      </div>

      {error && <ErrorNote>{error}</ErrorNote>}
      {!list && !error && <Loading />}
      {list && list.drafts.length === 0 && (
        <Empty title={view === "auto" ? "Nothing went live in the last 30 days" : "Nothing waiting for review"}>
          {view === "auto" ? "Approved and auto approved drafts show here for 30 days, so you can undo them." : "New drafts show here after each run."}
        </Empty>
      )}
      {list && list.drafts.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white">
          {list.drafts.map((d) => (
            <DraftCard key={d.id} d={d} onDone={load} rankingsLive={!!auto?.features.find((f) => f.key === "dataCheck")?.round?.rankings.live} />
          ))}
        </div>
      )}
    </div>
  );
}
