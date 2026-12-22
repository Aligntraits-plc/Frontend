import type { Draft } from "../../../services/automation";

/*
  How a course and university data check draft reads in the Review queue (22 Dec 2026, from the
  approved design): what AlignTraits has next to what was found, the kind of source, and a note
  when a person must decide.
*/

export const FIELD_LABEL: Record<string, string> = {
  price: "Tuition (100 level)",
  acceptanceFee: "Acceptance fee",
  cutOff: "Cut-off (subject total)",
  utmeSubjects: "UTME subjects",
  olevel: "O'level",
  courseUrl: "Course page",
  notOffered: "Still offered",
};
const WATCHED = new Set(["price", "acceptanceFee", "cutOff", "utmeSubjects", "olevel"]);
const naira = (n: number | null | undefined) => (n ? `₦${Math.round(Number(n)).toLocaleString("en-NG")}` : "Not found");
const showList = (l: unknown) => (Array.isArray(l) && l.length ? l.map((s) => String(s).split("/").join(" or ")).join(", ") : "Not found");
const showOlevel = (l: unknown) =>
  Array.isArray(l) && l.length ? l.map((x: any) => `${String(x.subject).split("/").join(" or ")} (${x.grade})`).join(", ") : "Not found";

/** The kind of draft, for chips and buttons. Drafts from before 22 Dec have no kind. */
export const kindOf = (d: Draft) => (d.payload?.kind as string) || "change";
export const KIND_LABEL: Record<string, string> = { change: "Course data", newCourse: "New course", newSchool: "New university", ranking: "Ranking" };

export function approveLabel(d: Draft) {
  const k = kindOf(d);
  if (k === "newCourse") return "Add the course";
  if (k === "newSchool") return "Add with its courses";
  if (k === "ranking") return "Approve";
  if (d.payload?.field === "notOffered") return "Mark as checked";
  return "Approve and update the course";
}

/** Fields an admin may change before approving this draft. */
export function editableFields(d: Draft): string[] {
  const k = kindOf(d);
  if (k === "change" && ["price", "acceptanceFee", "cutOff", "courseUrl"].includes(d.payload?.field)) return ["newValue"];
  if (k === "newCourse") return ["tuition", "acceptanceFee", "cutOff", "courseUrl"];
  return [];
}
export const EDIT_LABEL: Record<string, string> = {
  newValue: "New value",
  tuition: "Tuition (naira, 100 level)",
  acceptanceFee: "Acceptance fee (naira)",
  cutOff: "Cut-off (subject total)",
  courseUrl: "Course page (https://)",
};
export const editValue = (d: Draft, k: string) => String((kindOf(d) === "newCourse" ? d.payload?.course?.[k] : d.payload?.[k]) ?? "");
/** Turns the edit boxes into what the server expects. */
export function editsFor(d: Draft, edits: Record<string, string>) {
  const changed = Object.fromEntries(Object.entries(edits).filter(([k, v]) => editValue(d, k) !== v));
  if (!Object.keys(changed).length) return undefined;
  if (kindOf(d) === "newCourse") {
    const course = { ...(d.payload.course || {}) };
    for (const [k, v] of Object.entries(changed)) course[k] = k === "courseUrl" ? v.trim() : v.trim() === "" ? null : Number(v.replace(/[^0-9.]/g, ""));
    return { course };
  }
  const v = changed.newValue;
  return { newValue: d.payload.field === "courseUrl" ? v.trim() : Number(String(v).replace(/[^0-9.]/g, "")) };
}

function SourceLabel({ source }: { source?: string }) {
  const [text, tone] =
    source === "university"
      ? ["Official university site", "green"]
      : source === "body"
        ? ["JAMB or NUC", "green"]
        : source === "ranking"
          ? ["The ranking body's own site", "green"]
          : source === "unofficial"
            ? ["Unofficial source: check before approving", "gold"]
            : ["", ""];
  if (!text) return null;
  return (
    <span className={`inline-flex h-[26px] items-center rounded-full px-2.5 text-[13px] font-semibold ${tone === "green" ? "bg-[#E7F6EC] text-[#1B7F4D]" : "bg-[#FDF3D7] text-[#6B4A00]"}`}>{text}</span>
  );
}
export { SourceLabel };

type Row = [string, string, string, boolean];
function Compare({ rows }: { rows: Row[] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#DBE4EE] bg-white">
      <div className="hidden grid-cols-[200px_1fr_1fr] bg-[#F7F9FC] px-3.5 py-2.5 text-[12px] font-bold tracking-[0.4px] text-[#475467] sm:grid">
        <span />
        <span>WE HAVE</span>
        <span>FOUND</span>
      </div>
      {rows.map(([label, have, found, changed]) => (
        <div key={label} className="grid grid-cols-1 gap-1 border-t border-[#EAECF0] px-3.5 py-3 text-[14px] leading-[21px] first:border-t-0 sm:grid-cols-[200px_1fr_1fr] sm:gap-0 sm:first:border-t">
          <span className="font-semibold text-[#002650]">{label}</span>
          <span className={changed && have ? "text-[#667085] line-through" : "text-[#344054]"}>
            <span className="sr-only">We have: </span>
            {have}
          </span>
          <span className={changed ? "font-bold text-[#002650]" : "text-[#344054]"}>
            <span className="sr-only">Found: </span>
            {found}
          </span>
        </div>
      ))}
    </div>
  );
}

export function DataPreview({ d, rankingsLive }: { d: Draft; rankingsLive: boolean }) {
  const p = d.payload || {};
  const k = kindOf(d);
  let rows: Row[] = [];
  let note = "";
  if (k === "newCourse") {
    const c = p.course || {};
    rows = [
      ["Tuition (100 level)", "Not in AlignTraits", naira(c.tuition), true],
      ["Acceptance fee", "", naira(c.acceptanceFee), true],
      ["Duration", "", `${c.durationYears || 4} years`, true],
      ["UTME subjects", "", showList(c.utmeSubjects), true],
      ["O'level", "", showOlevel(c.olevel), true],
      ["Cut-off (subject total)", "", c.cutOff ? String(c.cutOff) : "Not found", true],
      ["Course page", "", c.courseUrl ? String(c.courseUrl).replace(/^https?:\/\/(www\.)?/, "") : "Not found", true],
    ];
    note = p.source === "unofficial" ? "Fees came from an unofficial site. Check the university's fee page before you add it." : "New courses always need a person to approve them.";
  } else if (k === "newSchool") {
    rows = [
      ["University", "Not in AlignTraits", p.name, true],
      ["Type", "", p.schoolType === "FEDERAL_UNIVERSITY" ? "Federal" : p.schoolType === "PRIVATE_UNIVERSITY" ? "Private" : "State", true],
      ["State", "", p.region || "Not stated", true],
      ["Website", "", String(p.websiteUrl || "").replace(/^https?:\/\/(www\.)?/, ""), true],
    ];
    note = "Its courses are looked for as soon as you add it, and arrive here as New course drafts.";
  } else if (k === "ranking") {
    rows = [["Ranking", p.oldText || "None on record", p.newText, true]];
    note = rankingsLive
      ? "Approved rankings show on course cards with the ranking body and year."
      : "Students keep seeing the current ranking until the first full round ends. After that, approved rankings show on course cards with the ranking body and year.";
  } else if (p.oldText !== undefined) {
    rows = [[FIELD_LABEL[p.field] || p.field, p.oldText, p.newText, true]];
    if (WATCHED.has(p.field)) rows.push(["Students affected", "", `${p.followers ?? 0} saved it or were suggested it. They see "This course changed" after you approve.`, false]);
    if (["utmeSubjects", "olevel", "cutOff"].includes(p.field)) note = "Requirement changes always need a person to approve them.";
    else if (p.field === "notOffered") note = "Approving only marks this as checked. Edit or remove the course in Schools and courses.";
    else if (p.source === "unofficial") note = "This came from an unofficial site. Check the university's own page first.";
  } else {
    // A draft from the 21 Dec fee check.
    rows = [[p.field === "jambCutOffMark" ? "Cut-off" : "Fee", String(p.oldValue ?? ""), String(p.newValue ?? ""), true]];
  }
  return (
    <div className="flex flex-col gap-3">
      <Compare rows={rows} />
      {note && <p className="text-[13px] leading-[19px] text-[#B54708]">{note}</p>}
    </div>
  );
}
