import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../../contexts/useAuth";
import { getStudentSettings, saveAcademicDetails, type StudentSettings } from "../../../services/settings";
import { getMyResults, isJamb, isOlevel, saveMyResults, type Exam } from "../../../services/results";
import { deletePredicted, getPredicted, type Predicted } from "../../../services/careerReport";
import { errorMessage } from "../../../services/roles";
import { Loading, Problem, SettingsPage } from "../../../components/profile-settings/parts";

/*
  Settings, Academic records (approved design "Settings: results", built 8 December 2026).

  Each result is a card with Edit and Remove: JAMB, each O'level sitting, predicted results and
  Direct Entry. Edit opens the same results editor as "Edit results" on the course page
  (/dashboard/settings/records/edit). Remove always asks first and says what happens to the
  student's matches. Results live in the academic record (as on the course page); the JAMB year,
  O'level year and Direct Entry live in the student's settings.
*/

const EDIT = "/dashboard/settings/records/edit";
const PREDICTED = "/dashboard/career-pathway/predicted?from=settings";

type Removal = { kind: "jamb" } | { kind: "olevel"; index: number; label: string } | { kind: "predicted" } | { kind: "de" };

export default function AcademicSettings() {
  const { setPageDesc } = useAuth();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<StudentSettings | null>(null);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [exams, setExams] = useState<Exam[] | null>(null);
  const [predicted, setPredicted] = useState<Predicted | null>(null);
  const [failed, setFailed] = useState(false);
  const [removing, setRemoving] = useState<Removal | null>(null);
  const [busy, setBusy] = useState(false);
  const [deOpen, setDeOpen] = useState(false);
  const [deType, setDeType] = useState("");

  const load = useCallback(() => {
    setFailed(false);
    Promise.all([getStudentSettings(), getMyResults().catch(() => ({ recordId: null, exams: [] as Exam[] })), getPredicted().catch(() => null)])
      .then(([s, r, p]) => {
        setSettings(s);
        setRecordId(r.recordId);
        setExams(r.exams);
        setPredicted(p);
        setDeType(s.academics.directEntry.type || "");
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(() => {
    setPageDesc({ title: "Profile and settings", desc: "" });
    load();
  }, [setPageDesc, load]);

  const sub = "Your course matches use these results. Change them any time; your matches update straight away.";
  if (failed)
    return (
      <SettingsPage icon={<GraduationCap size={28} strokeWidth={2} />} title="Academic records" sub={sub}>
        <Problem retry={load} />
      </SettingsPage>
    );
  if (!settings || !exams) return <Loading />;

  const a = settings.academics;
  const jamb = exams.find(isJamb) || null;
  const olevels = exams.filter(isOlevel);
  const jambTotal = jamb ? jamb.subjects.reduce((t, s) => t + (Number(s.grade) || 0), 0) : 0;
  const empty = !jamb && olevels.length === 0 && !predicted && !a.directEntry.on;

  const confirm = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      if (removing.kind === "jamb") {
        await saveMyResults(
          recordId,
          exams.filter((e) => !isJamb(e)),
        );
        await saveAcademicDetails({ utmeYear: null });
      } else if (removing.kind === "olevel") {
        const target = olevels[removing.index];
        await saveMyResults(
          recordId,
          exams.filter((e) => e !== target),
        );
        if (olevels.length === 1) await saveAcademicDetails({ olevelYear: null });
      } else if (removing.kind === "predicted") {
        await deletePredicted();
      } else {
        await saveAcademicDetails({ directEntry: { on: false, type: "" } });
      }
      toast.success("Removed");
      setRemoving(null);
      load();
    } catch (err) {
      toast.error(errorMessage(err, "We could not remove it. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const saveDe = async () => {
    if (!deType) return toast.error("Choose your qualification.");
    setBusy(true);
    try {
      await saveAcademicDetails({ directEntry: { on: true, type: deType } });
      toast.success("Saved");
      setDeOpen(false);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  // What removing does to the student's matches, said before they confirm.
  const removalText = (r: Removal) => {
    if (r.kind === "jamb")
      return predicted
        ? "Your course matches will use your predicted results until you add JAMB again. Your saved courses stay saved."
        : "You'll need to add JAMB results, or predicted results, to see course matches again. Your saved courses stay saved.";
    if (r.kind === "olevel") return "Courses that need O'level credits will be checked without this sitting. Your saved courses stay saved.";
    if (r.kind === "predicted")
      return jamb ? "Your matches already use your JAMB results, so nothing else changes." : "You'll need to add JAMB results, or predicted results again, to see course matches.";
    return "Your matches stop looking at Direct Entry courses.";
  };
  const removalTitle = (r: Removal) =>
    r.kind === "jamb" ? "Remove your JAMB results?" : r.kind === "olevel" ? `Remove ${r.label}?` : r.kind === "predicted" ? "Remove your predicted results?" : "Remove Direct Entry?";
  const removalButton = (r: Removal) =>
    r.kind === "jamb" ? "Remove JAMB results" : r.kind === "olevel" ? "Remove this sitting" : r.kind === "predicted" ? "Remove predicted results" : "Remove Direct Entry";

  return (
    <SettingsPage icon={<GraduationCap size={28} strokeWidth={2} />} title="Academic records" sub={sub}>
      <div className="flex flex-col gap-3.5 text-[#002650]">
        {empty ? (
          <div className="flex flex-col gap-4">
            <h3 className="m-0 font-['Fira_Sans',sans-serif] text-[24px] font-bold">No results yet</h3>
            <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">Add your JAMB and O'level results to see the courses you can realistically get into.</p>
            <Link to={EDIT} className="flex h-[52px] items-center justify-center rounded-xl bg-[#004085] text-base font-bold text-white no-underline hover:bg-[#003366]">
              Add my results
            </Link>
            <Link to={PREDICTED} className="flex flex-col gap-0.5 rounded-xl border border-[#FADD91] bg-[#FEF9ED] p-4 text-[#002650] no-underline">
              <span className="text-[15px] font-bold">I don't have my results yet</span>
              <span className="text-sm text-[#33669D]">Use your last two school terms. We'll mark every match as predicted.</span>
            </Link>
          </div>
        ) : (
          <>
            {jamb ? (
              <ResultCard
                title="JAMB (UTME)"
                meta={`${a.utme.year ? `${a.utme.year} · ` : ""}${jambTotal} out of 400`}
                rows={jamb.subjects.map((s) => [s.subject, s.grade])}
                onEdit={() => navigate(EDIT)}
                onRemove={() => setRemoving({ kind: "jamb" })}
              />
            ) : (
              <AddCard text="Add your JAMB results" to={EDIT} />
            )}
            {olevels.map((o, i) => {
              const label = olevels.length > 1 ? `O'level, sitting ${i + 1}` : "O'level";
              return (
                <ResultCard
                  key={i}
                  title={label}
                  meta={`${o.examType}${i === 0 && a.olevel.year ? ` ${a.olevel.year}` : ""}`}
                  rows={o.subjects.map((s) => [s.subject === "English" ? "English Language" : s.subject, s.grade])}
                  onEdit={() => navigate(EDIT)}
                  onRemove={() => setRemoving({ kind: "olevel", index: i, label: label === "O'level" ? "your O'level results" : `${label.replace("O'level, s", "s")} (${o.examType})` })}
                />
              );
            })}
            {olevels.length === 0 && <AddCard text={a.olevel.status === "AWAITING" ? "O'level: awaiting result. Add it when it's out" : "Add your O'level results"} to={EDIT} />}
            {predicted && (
              <ResultCard
                title="Predicted results"
                meta="From your last two school terms"
                rows={[["Predicted JAMB", `${predicted.utme.low} to ${predicted.utme.high}`]]}
                tag={jamb ? null : "USED UNTIL JAMB"}
                note={jamb ? "Not used now: your matches use your JAMB results." : undefined}
                onEdit={() => navigate(PREDICTED)}
                onRemove={() => setRemoving({ kind: "predicted" })}
              />
            )}
            {a.directEntry.on ? (
              <ResultCard title="Direct Entry" meta={a.directEntry.type || "Qualification not chosen"} rows={[]} onEdit={() => setDeOpen(true)} onRemove={() => setRemoving({ kind: "de" })} />
            ) : (
              <button
                type="button"
                onClick={() => setDeOpen(true)}
                className="flex h-12 items-center justify-center rounded-xl border border-dashed border-[#99B3CE] bg-transparent text-[15px] font-semibold text-[#004085]"
              >
                Add Direct Entry results
              </button>
            )}
          </>
        )}
      </div>

      {deOpen && (
        <Sheet title="Direct Entry" onClose={() => setDeOpen(false)}>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Your qualification
            <select value={deType} onChange={(e) => setDeType(e.target.value)} className="h-12 rounded-xl border border-[#DBE4EE] bg-white px-3 text-[15px] font-normal text-[#002650]">
              <option value="">Choose one</option>
              {settings.options.directEntryTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={saveDe} disabled={busy} className="h-[52px] rounded-xl border-0 bg-[#004085] text-base font-bold text-white disabled:opacity-60">
            Save
          </button>
          <button type="button" onClick={() => setDeOpen(false)} className="h-12 rounded-xl border border-[#DBE4EE] bg-white text-[15px] font-semibold text-[#002650]">
            Cancel
          </button>
        </Sheet>
      )}

      {removing && (
        <Sheet title={removalTitle(removing)} onClose={() => setRemoving(null)}>
          <p className="m-0 text-[15px] leading-relaxed text-[#33669D]">{removalText(removing)}</p>
          <button type="button" onClick={confirm} disabled={busy} className="h-[52px] rounded-xl border-0 bg-[#B42318] text-base font-bold text-white disabled:opacity-60">
            {busy ? "Removing..." : removalButton(removing)}
          </button>
          <button type="button" onClick={() => setRemoving(null)} className="h-12 rounded-xl border border-[#DBE4EE] bg-white text-[15px] font-semibold text-[#002650]">
            Keep {removing.kind === "olevel" || removing.kind === "de" ? "it" : "them"}
          </button>
        </Sheet>
      )}
    </SettingsPage>
  );
}

function ResultCard({
  title,
  meta,
  rows,
  tag,
  note,
  onEdit,
  onRemove,
}: {
  title: string;
  meta: string;
  rows: string[][];
  tag?: string | null;
  note?: string;
  onEdit: () => void;
  onRemove: () => void;
}) {
  return (
    <article className="flex flex-col gap-2.5 rounded-2xl border border-[#DBE4EE] bg-white p-4" aria-label={title}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="m-0 font-['Fira_Sans',sans-serif] text-[19px] font-bold">{title}</h3>
          <span className="text-sm text-[#33669D]">{meta}</span>
        </div>
        {tag && <span className="whitespace-nowrap rounded-full bg-[#FEF6DD] px-2.5 py-[3px] text-xs font-bold text-[#6B4E00]">{tag}</span>}
      </div>
      {rows.length > 0 && (
        <div>
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between border-t border-[#EEF2F7] py-2 text-[15px]">
              <span>{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
        </div>
      )}
      {note && <p className="m-0 text-[13px] text-[#33669D]">{note}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onEdit} className="h-11 rounded-[10px] border border-[#DBE4EE] bg-white text-sm font-semibold text-[#002650] hover:bg-[#F2F5F9]">
          Edit
        </button>
        <button type="button" onClick={onRemove} className="h-11 rounded-[10px] border border-[#FECDCA] bg-white text-sm font-semibold text-[#B42318] hover:bg-[#FEF3F2]">
          Remove
        </button>
      </div>
    </article>
  );
}

const AddCard = ({ text, to }: { text: string; to: string }) => (
  <Link to={to} className="flex min-h-[48px] items-center justify-center rounded-xl border border-dashed border-[#99B3CE] px-4 text-center text-[15px] font-semibold text-[#004085] no-underline">
    {text}
  </Link>
);

/** A bottom sheet on phones, a centred box on wider screens. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 border-0 bg-[rgba(0,38,80,0.45)]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex w-full max-w-[480px] flex-col gap-3.5 rounded-t-[20px] bg-white px-4 pb-7 pt-6 text-[#002650] sm:rounded-[20px] sm:p-6"
      >
        <span aria-hidden="true" className="h-1 w-10 self-center rounded-full bg-[#DBE4EE] sm:hidden" />
        <h2 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
