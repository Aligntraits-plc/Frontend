import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "react-toastify";
import { FiCopy, FiSearch } from "react-icons/fi";
import {
  adminCreateSchool,
  adminArchiveSchool,
  adminCreateSchoolCode,
  adminDeleteSchool,
  adminListSchools,
  adminUpdateSchool,
  errorMessage,
  listInvites,
  sendInvite,
  type Invite,
  type PartnerSchool,
} from "../../services/roles";
import { Btn, Card, CardTitle, copyText, Empty, ErrorNote, Field, inputClass, Loading, Page, PageHead, Pill } from "../../components/Admin/kit";
import { Link } from "react-router-dom";
import { getSchoolsHealth, type SchoolHealth } from "../../services/growth";
import { HealthPill, lastSeenText } from "../../components/Admin/schoolHealth";
import InviteList from "../../components/Admin/InviteList";

const STATES = ["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];

/* Partner schools (admins): add a school, invite its counsellors, and give it a
   free code when needed. Schools normally buy seats themselves in the school portal. */
export default function PartnerSchools() {
  const [schools, setSchools] = useState<PartnerSchool[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [form, setForm] = useState({ name: "", state: "Lagos", contactEmail: "" });
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  // School insights (3 Dec 2026): health per school and alerts. Loaded on the side; if it
  // fails, the page works as before without them.
  const [health, setHealth] = useState<Map<string, SchoolHealth>>(new Map());
  const [alerts, setAlerts] = useState<{ id: string; name: string; reasons: string[] }[]>([]);
  const [onlyAttention, setOnlyAttention] = useState(false);

  useEffect(() => {
    getSchoolsHealth()
      .then((h) => {
        setHealth(new Map(h.schools.map((x) => [x.id, x])));
        setAlerts(h.alerts);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    Promise.all([adminListSchools(), listInvites()])
      .then(([s, i]) => {
        setSchools(s);
        setInvites(i.filter((x) => x.role === "COUNSELLOR"));
      })
      .catch((err) => setLoadError(errorMessage(err, "We could not load partner schools.")));
  }, []);

  const shown = useMemo(
    () =>
      (schools || [])
        .filter((s) => !query.trim() || s.name.toLowerCase().includes(query.trim().toLowerCase()))
        .filter((s) => !onlyAttention || health.get(s.id)?.health === "attention"),
    [schools, query, onlyAttention, health]
  );

  const onAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setFormError("Enter the school name.");
    if (form.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) return setFormError("The school email is not valid.");
    setFormError("");
    setAdding(true);
    try {
      const s = await adminCreateSchool({ name: form.name.trim(), state: form.state, contactEmail: form.contactEmail.trim() });
      setSchools((prev) => [s, ...(prev || [])]);
      setForm({ name: "", state: form.state, contactEmail: "" });
      setOpenId(s.id);
      toast.success(`${s.name} added. Its private Community channel is ready.`);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const update = (s: PartnerSchool) => setSchools((prev) => prev?.map((x) => (x.id === s.id ? s : x)) || null);

  return (
    <Page>
      <PageHead
        title="Partner schools"
        intro="Secondary schools that work with AlignTraits. Each school gets a school portal for its counsellors and a private Community channel for its students. Schools pay ₦2,600 per student in the portal; you can also give a school a free code here."
      />

      <Card>
        <CardTitle>Add a partner school</CardTitle>
        <form onSubmit={onAdd} noValidate className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_180px_minmax(0,1fr)_auto] md:items-end">
          <Field label="School name">
            <input className={inputClass} value={form.name} maxLength={120} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Kings College, Lagos" />
          </Field>
          <Field label="State">
            <select className={inputClass} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })}>
              {STATES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </Field>
          <Field label="School email (optional)">
            <input className={inputClass} type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="office@school.edu.ng" />
          </Field>
          <Btn type="submit" busy={adding}>
            Add school
          </Btn>
        </form>
        <div className="mt-3">
          <ErrorNote>{formError}</ErrorNote>
        </div>
      </Card>

      {alerts.length > 0 && (
        <section aria-label="Alerts" className="flex flex-col gap-2 rounded-2xl border border-[#FEDF89] bg-[#FFFAEB] px-4 py-3.5">
          <h2 className="text-[15px] font-bold text-[#7A2E0E]">
            {alerts.length} {alerts.length === 1 ? "school needs" : "schools need"} attention
          </h2>
          {alerts.map((a) => (
            <div key={a.id} className="flex flex-col gap-1 text-[14px] text-[#344054] sm:flex-row sm:items-center sm:justify-between">
              <span>
                <strong>{a.name}</strong> · {a.reasons.join(" · ")}
              </span>
              <Link to={`/admin/partner-schools/${a.id}/insights`} className="shrink-0 font-semibold text-[#0071ED]">
                Open
              </Link>
            </div>
          ))}
        </section>
      )}

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-[16px] font-semibold text-[#101828]">Schools {schools ? `(${schools.length})` : ""}</h2>
          {health.size > 0 && (
            <div className="flex gap-2" role="group" aria-label="Filter schools">
              <button type="button" aria-pressed={!onlyAttention} onClick={() => setOnlyAttention(false)} className={`h-9 rounded-lg px-3 text-[13px] font-semibold ${!onlyAttention ? "bg-[#004085] text-white" : "border border-[#D0D5DD] bg-white text-[#344054]"}`}>
                All
              </button>
              <button type="button" aria-pressed={onlyAttention} onClick={() => setOnlyAttention(true)} className={`h-9 rounded-lg px-3 text-[13px] font-semibold ${onlyAttention ? "bg-[#004085] text-white" : "border border-[#D0D5DD] bg-white text-[#344054]"}`}>
                Needs attention
              </button>
            </div>
          )}
          <label className="relative sm:w-[280px]">
            <span className="sr-only">Search schools</span>
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#98A2B3]" aria-hidden="true" />
            <input className={`${inputClass} pl-9`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search schools" />
          </label>
        </div>
        {loadError ? (
          <ErrorNote>{loadError}</ErrorNote>
        ) : !schools ? (
          <Loading />
        ) : shown.length === 0 ? (
          <Empty title={schools.length ? "No school matches your search" : "No partner schools yet"}>
            {schools.length ? "Try another name." : "Add the first school above. Requests from schools arrive in Requests."}
          </Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {shown.map((s) => (
              <SchoolRow
                key={s.id}
                school={s}
                health={health.get(s.id)}
                open={openId === s.id}
                onToggle={() => setOpenId(openId === s.id ? null : s.id)}
                onUpdate={update}
                onRemoved={(id) => {
                  setSchools((prev) => (prev ? prev.filter((p) => p.id !== id) : prev));
                  setOpenId(null);
                }}
                invites={invites.filter((i) => i.schoolId === s.id)}
                onInvite={(i) => setInvites((prev) => [i, ...prev.filter((p) => p.id !== i.id)])}
                onInviteChange={(i) => setInvites((prev) => prev.map((p) => (p.id === i.id ? i : p)))}
              />
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}

function SchoolRow({
  school: s,
  health,
  open,
  onToggle,
  onUpdate,
  onRemoved,
  invites,
  onInvite,
  onInviteChange,
}: {
  school: PartnerSchool;
  health?: SchoolHealth;
  open: boolean;
  onToggle: () => void;
  onUpdate: (s: PartnerSchool) => void;
  onRemoved: (id: string) => void;
  invites: Invite[];
  onInvite: (i: Invite) => void;
  onInviteChange: (i: Invite) => void;
}) {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");
  const [seats, setSeats] = useState("20");
  const [days, setDays] = useState("30");
  const [making, setMaking] = useState(false);
  const [madeCode, setMadeCode] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [removing, setRemoving] = useState(false);

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setErr("Enter the counsellor's email address.");
    setErr("");
    setSending(true);
    try {
      const r = await sendInvite({ email: email.trim(), role: "COUNSELLOR", partnerSchoolId: s.id });
      onInvite(r.data);
      setEmail("");
      toast.success(r.message);
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setSending(false);
    }
  };

  const makeCode = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(seats);
    const d = Number(days);
    if (!Number.isInteger(n) || n < 1 || n > 500) return setErr("Students must be 1 to 500.");
    if (!Number.isInteger(d) || d < 1 || d > 366) return setErr("Days must be 1 to 366.");
    setErr("");
    setMaking(true);
    try {
      const c = await adminCreateSchoolCode({ partnerSchoolId: s.id, seats: n, days: d });
      setMadeCode(c.code);
      onUpdate({ ...s, seats: s.seats + c.seats });
      toast.success(`Free code ${c.code} made for ${s.name}`);
    } catch (error) {
      setErr(errorMessage(error));
    } finally {
      setMaking(false);
    }
  };

  const toggleActive = async () => {
    setToggling(true);
    try {
      onUpdate(await adminUpdateSchool(s.id, { active: !s.active }));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setToggling(false);
    }
  };

  return (
    <li className="rounded-xl border border-[#EAECF0]">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full flex-col gap-2 p-4 text-left sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-[#101828]">{s.name}</p>
          <p className="text-[13px] text-[#667085]">
            {[s.state, `${s.students} ${s.students === 1 ? "student" : "students"}`, `${s.counsellors.length} ${s.counsellors.length === 1 ? "counsellor" : "counsellors"}`]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {health && (
            <p className="text-[13px] text-[#667085]">
              Took survey {health.surveyPct}% · Added results {health.resultsPct}% · Counsellor last seen {lastSeenText(health.counsellorLastSeen)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {health && <HealthPill health={health.health} />}
          <Pill tone={s.seats ? "green" : "grey"}>{s.seats ? `${s.seatsUsed} of ${s.seats} seats used` : "No live seats"}</Pill>
          {!s.active && <Pill tone="red">Switched off</Pill>}
          <span className="text-[13px] font-semibold text-[#004085]">{open ? "Close" : "Manage"}</span>
        </div>
      </button>

      {open && (
        <div className="border-t border-[#EAECF0] px-4 pt-3">
          <Link to={`/admin/partner-schools/${s.id}/insights`} className="text-[14px] font-semibold text-[#0071ED]">
            See this school's insights
          </Link>
        </div>
      )}
      {open && (
        <div className="grid gap-5 p-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h3 className="text-[14px] font-semibold text-[#101828]">Counsellors</h3>
            {s.counsellors.length ? (
              <ul className="flex flex-col gap-1">
                {s.counsellors.map((c) => (
                  <li key={c.id} className="text-[14px] text-[#344054]">
                    {c.name} <span className="text-[#667085]">· {c.email}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[14px] text-[#667085]">No counsellor has joined yet.</p>
            )}
            <form onSubmit={invite} noValidate className="flex flex-col gap-2 sm:flex-row">
              <label className="flex-1">
                <span className="sr-only">Counsellor email</span>
                <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="counsellor@school.edu.ng" />
              </label>
              <Btn type="submit" busy={sending}>
                Invite counsellor
              </Btn>
            </form>
            {invites.length > 0 && <InviteList invites={invites} onChange={onInviteChange} emptyText="" />}
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="text-[14px] font-semibold text-[#101828]">Give a free code</h3>
            <p className="text-[13px] leading-[20px] text-[#667085]">
              The school does not pay for this code. It covers up to the number of students you set, for 30 days unless you change it.
            </p>
            <form onSubmit={makeCode} noValidate className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
              <Field label="Students">
                <input className={inputClass} inputMode="numeric" value={seats} onChange={(e) => setSeats(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <Field label="Days">
                <input className={inputClass} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ""))} />
              </Field>
              <div className="col-span-2 sm:col-span-1">
                <Btn type="submit" tone="secondary" busy={making}>
                  Make code
                </Btn>
              </div>
            </form>
            {madeCode && (
              <div className="flex items-center justify-between rounded-lg bg-[#F5F8FF] p-3">
                <span className="font-mono text-[18px] font-bold tracking-[0.2em] text-[#004085]">{madeCode}</span>
                <Btn small tone="ghost" onClick={async () => toast.success((await copyText(madeCode)) ? "Copied" : `The code is ${madeCode}`)}>
                  <FiCopy aria-hidden="true" /> Copy
                </Btn>
              </div>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <Btn small tone={s.active ? "danger" : "secondary"} busy={toggling} onClick={toggleActive}>
                {s.active ? "Switch school off" : "Switch school back on"}
              </Btn>
              <span className="text-[12px] text-[#667085]">{s.active ? "Hides it from the student school list." : "Students can pick it again."}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Btn small tone="ghost" onClick={() => setRemoving(true)}>
                Remove school
              </Btn>
              <span className="text-[12px] text-[#667085]">Archive it, or delete it if it was made by mistake.</span>
            </div>
          </div>
          <div className="lg:col-span-2">
            <ErrorNote>{err}</ErrorNote>
          </div>
        </div>
      )}
      {removing && <RemoveSchoolDialog school={s} onClose={() => setRemoving(false)} onRemoved={onRemoved} />}
    </li>
  );
}

/* Archive (default) keeps students, results and payments; delete is only for a school
   made by mistake. Both ask for the school's name, typed, before anything happens. */
function RemoveSchoolDialog({ school: s, onClose, onRemoved }: { school: PartnerSchool; onClose: () => void; onRemoved: (id: string) => void }) {
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState<"" | "archive" | "delete">("");
  const [err, setErr] = useState("");
  const matches = confirm.trim().toLowerCase() === s.name.trim().toLowerCase();
  const payments = s.payments ?? 0;
  const facts = [
    s.students ? `${s.students} ${s.students === 1 ? "student" : "students"}` : "",
    payments ? `${payments} ${payments === 1 ? "payment" : "payments"}` : "",
  ].filter(Boolean);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const run = async (action: "archive" | "delete") => {
    if (!matches) return setErr(`Type ${s.name} exactly to confirm.`);
    setErr("");
    setBusy(action);
    try {
      const r = action === "archive" ? await adminArchiveSchool(s.id, confirm.trim()) : await adminDeleteSchool(s.id, confirm.trim());
      toast.success(`${s.name} ${action === "archive" ? "archived" : "deleted"}${r.counsellorsRemoved ? `. ${r.counsellorsRemoved} counsellor ${r.counsellorsRemoved === 1 ? "account" : "accounts"} removed.` : "."}`);
      onRemoved(s.id);
    } catch (error) {
      setErr(errorMessage(error));
      setBusy("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#002650]/55 px-4 py-16" onClick={() => !busy && onClose()}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="remove-school-title"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[560px] flex-col gap-5 rounded-2xl bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col gap-1.5">
          <h2 id="remove-school-title" className="text-[22px] font-bold text-[#101828]">
            {s.canDelete ? `Remove ${s.name}?` : `Archive ${s.name}?`}
          </h2>
          <p className="text-[15px] leading-6 text-[#667085]">
            {s.canDelete
              ? "This school has no students and no payments, so you can archive it or delete it completely."
              : `${s.name} has ${facts.join(" and ") || "history on AlignTraits"}, so it can be archived but not deleted.`}
          </p>
        </div>
        <ul className="flex flex-col gap-2 rounded-xl bg-[#F2F5F9] p-4 text-[14px] leading-6 text-[#344054]">
          <li>• The school is hidden and its school code stops working.</li>
          <li>• Counsellor accounts are removed, so their emails can be used again.</li>
          <li>• Students keep their accounts and results.</li>
          <li>• Payment records stay in Finance.</li>
        </ul>
        <Field label="Type the school's name to confirm">
          <input className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={s.name} autoFocus />
        </Field>
        <ErrorNote>{err}</ErrorNote>
        <div className="flex flex-wrap justify-end gap-2">
          <Btn tone="secondary" onClick={onClose} disabled={!!busy}>
            Cancel
          </Btn>
          <Btn tone="danger" busy={busy === "archive"} disabled={!!busy && busy !== "archive"} onClick={() => run("archive")}>
            Archive school
          </Btn>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] pt-4">
          <span className="text-[13px] leading-5 text-[#667085]">
            {s.canDelete ? "Delete removes the school, its code and invites for good." : "Delete permanently is only for schools with no students and no payments."}
          </span>
          <Btn small tone="ghost" busy={busy === "delete"} disabled={!s.canDelete || (!!busy && busy !== "delete")} onClick={() => run("delete")}>
            Delete permanently
          </Btn>
        </div>
      </section>
    </div>
  );
}
