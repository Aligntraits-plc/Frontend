import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Btn, Card, CardTitle, Empty, ErrorNote, Field, Loading, Page, PageHead, Pill, inputClass } from "../../components/Admin/kit";
import { useAuth } from "../../contexts/useAuth";
import { errorMessage } from "../../services/roles";
import {
  PLAN_CARDS,
  adminCatalogueCourses,
  adminCatalogueSchools,
  adminCreateUniversity,
  adminInviteToUniversity,
  adminListUniversities,
  adminRemindUniversity,
  adminResendUniversityInvite,
  adminReviewCourse,
  adminSetUniversityStatus,
  adminStartPlan,
  adminUniversity,
  type CatalogueSchool,
  naira,
  shortDate,
  type AdminUniAlert,
  type AdminUniDetail,
  type AdminUniRow,
} from "../../services/university";

/*
  Admin: Partner universities (design "7. AlignTraits admin: monitoring universities", built
  5 December 2026). The list shows plan use, applicants, applicants waiting 7+ days, typical
  reply, profiles opened, last active and status, with "Needs you" alerts on top.
  /admin/partner-universities/:id is one university: courses to check, plans, team.
*/
export default function PartnerUniversities() {
  const { id } = useParams();
  const { setPageDesc } = useAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Partner universities", desc: "" }), []);
  return id ? <Detail id={id} /> : <List />;
}

function List() {
  const navigate = useNavigate();
  const [d, setD] = useState<{ rows: AdminUniRow[]; alerts: AdminUniAlert[] } | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => {
    adminListUniversities()
      .then(setD)
      .catch((err) => setError(errorMessage(err, "We could not load partner universities.")));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const remind = async (id: string) => {
    try {
      toast.success((await adminRemindUniversity(id)).message);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Page>
      <PageHead
        title="Partner universities"
        intro="Courses waiting for checks, plan use, and how fast each university answers students."
        actions={<Btn onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "Invite a university"}</Btn>}
      />
      {adding && (
        <AddUniversity
          onDone={() => {
            setAdding(false);
            load();
          }}
        />
      )}
      <ErrorNote>{error}</ErrorNote>
      {!d && !error && <Loading />}
      {d && d.alerts.length > 0 && (
        <section aria-labelledby="mn-alerts" className="flex flex-col gap-2">
          <h2 id="mn-alerts" className="text-[16px] font-semibold text-[#101828]">
            Needs you
          </h2>
          {d.alerts.map((a, i) => (
            <div
              key={i}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-[14px] ${a.kind === "waiting" ? "border-[#FECDCA] bg-[#FEF3F2]" : "border-[#FEDF89] bg-[#FFFAEB]"}`}
            >
              <span>{a.text}</span>
              {a.action === "remind" ? (
                <button type="button" onClick={() => remind(a.universityId)} className="font-semibold text-[#004085]">
                  Remind them
                </button>
              ) : (
                <button type="button" onClick={() => navigate(`/admin/partner-universities/${a.universityId}`)} className="font-semibold text-[#004085]">
                  Open
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      {d && (
        <Card>
          <CardTitle>Universities ({d.rows.length})</CardTitle>
          {d.rows.length === 0 ? (
            <Empty title="No partner universities yet">Invite the first university with "Invite a university".</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="text-[13px] text-[#475467]">
                  <tr>
                    {["University", "Plan", "Used", "Applicants", "Waiting 7+ days", "Typical reply", "Profiles opened", "Last active", "Status"].map((h, i) => (
                      <th key={h} className={`whitespace-nowrap p-2.5 font-semibold ${i >= 2 && i <= 6 ? "text-right" : ""}`}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map((r) => (
                    <tr key={r.id} className="border-t border-[#EAECF0]">
                      <td className="p-2.5">
                        <button type="button" onClick={() => navigate(`/admin/partner-universities/${r.id}`)} className="text-left font-semibold text-[#004085] hover:underline">
                          {r.name}
                        </button>
                      </td>
                      <td className="p-2.5">{r.plan || "None"}</td>
                      <td className="whitespace-nowrap p-2.5 text-right">{r.quota ? `${r.used} / ${r.quota}` : "0"}</td>
                      <td className="p-2.5 text-right">{r.applicants}</td>
                      <td className={`p-2.5 text-right ${r.waiting ? "font-bold text-[#B42318]" : ""}`}>{r.waiting}</td>
                      <td className="whitespace-nowrap p-2.5 text-right">{r.replyDays === null ? "None yet" : `${r.replyDays} days`}</td>
                      <td className="p-2.5 text-right">{r.profilesOpened}</td>
                      <td className="whitespace-nowrap p-2.5 text-[#475467]">{r.lastActive ? shortDate(r.lastActive) : r.team ? "Not yet" : "No team yet"}</td>
                      <td className="p-2.5">
                        <Pill tone={r.health === "live" ? "green" : r.health === "attention" ? "red" : "grey"}>{r.health === "live" ? "Live" : r.health === "attention" ? "Needs attention" : r.liveReason || "Setting up"}</Pill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-[13px] leading-[20px] text-[#667085]">
            A listing pauses on its own when an applicant waits more than 9 days or the plan runs out. Profiles opened counts every time a university's team opened an applicant.
          </p>
        </Card>
      )}
    </Page>
  );
}

function AddUniversity({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState("");
  const [q, setQ] = useState("");
  const [list, setList] = useState<{ rows: CatalogueSchool[]; total: number } | null>(null);
  const [listError, setListError] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [state, setState] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // The catalogue list loads straight away and narrows as you type (fixed 7 December 2026:
  // it used to sit in a closed dropdown and hide load errors).
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      setListError("");
      adminCatalogueSchools(q)
        .then((r) => live && setList(r))
        .catch((err) => {
          if (!live) return;
          setList({ rows: [], total: 0 });
          setListError(errorMessage(err, "The course catalogue could not load. Try again in a moment."));
        });
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const pick = (o: CatalogueSchool) => {
    setSchoolId(o.id);
    setName(o.name);
    setState(o.region || "");
  };
  const chosen = list?.rows.find((r) => r.id === schoolId);

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await adminCreateUniversity({ name, schoolId, state, ownerEmail: email });
      toast.success(r.message);
      onDone();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <CardTitle hint="The owner gets an email to set up their account. Link the university to the course catalogue so its courses can be matched.">Invite a university</CardTitle>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        <div className="flex flex-col gap-1.5 md:row-span-3">
          <label htmlFor="cat-search" className="text-[14px] font-semibold text-[#344054]">
            Find it in the course catalogue
          </label>
          <input id="cat-search" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type part of the name" />
          <div role="listbox" aria-label="Catalogue universities" className="flex max-h-[264px] flex-col overflow-y-auto rounded-lg border border-[#D0D5DD] bg-white">
            {!list && <p className="m-0 px-3 py-3 text-[14px] text-[#475467]">Loading universities...</p>}
            {listError && <p className="m-0 px-3 py-3 text-[14px] text-[#B42318]">{listError}</p>}
            {list && !listError && list.rows.length === 0 && <p className="m-0 px-3 py-3 text-[14px] text-[#475467]">{q ? `No university matches "${q}".` : "The course catalogue has no universities yet."}</p>}
            {list?.rows.map((o) => (
              <button
                key={o.id}
                type="button"
                role="option"
                aria-selected={o.id === schoolId}
                disabled={o.partner}
                onClick={() => pick(o)}
                className={`flex min-h-[44px] items-center justify-between gap-3 border-t border-[#EAECF0] px-3 text-left text-[14px] first:border-t-0 disabled:text-[#98A2B3] ${o.id === schoolId ? "bg-[#EEF4FF] font-semibold text-[#004085]" : "hover:bg-[#F9FAFB]"}`}
              >
                <span>
                  {o.name}
                  {o.region ? <span className="text-[#475467]">, {o.region}</span> : null}
                </span>
                {o.partner ? <span className="text-[12px]">Already a partner</span> : o.id === schoolId ? <span className="text-[12px]">Chosen</span> : null}
              </button>
            ))}
          </div>
          {list && list.total > list.rows.length && <span className="text-[12px] text-[#475467]">Showing {list.rows.length} of {list.total}. Type to narrow the list.</span>}
          {chosen && <span className="text-[13px] text-[#027A48]">Linked to {chosen.name} in the catalogue.</span>}
        </div>
        <Field label="Name students see">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="State">
          <input className={inputClass} value={state} onChange={(e) => setState(e.target.value)} />
        </Field>
        <Field label="Owner's work email">
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Btn onClick={save} busy={busy}>
          Add and send invitation
        </Btn>
        <ErrorNote>{error}</ErrorNote>
      </div>
    </Card>
  );
}

function Detail({ id }: { id: string }) {
  const navigate = useNavigate();
  const [d, setD] = useState<AdminUniDetail | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    adminUniversity(id)
      .then(setD)
      .catch((err) => setError(errorMessage(err, "We could not load this university.")));
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);
  const run = async (p: Promise<{ message: string }>) => {
    try {
      toast.success((await p).message);
      load();
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    }
  };

  if (error)
    return (
      <Page>
        <ErrorNote>{error}</ErrorNote>
      </Page>
    );
  if (!d)
    return (
      <Page>
        <Loading />
      </Page>
    );
  const u = d.university;
  const toCheck = d.courses.filter((c) => c.status === "IN_REVIEW" || c.pending);
  const requested = d.plans.find((p) => p.status === "REQUESTED");

  return (
    <Page>
      <button type="button" onClick={() => navigate("/admin/partner-universities")} className="self-start text-[14px] font-semibold text-[#004085]">
        ← All partner universities
      </button>
      <PageHead
        title={u.name}
        intro={`${u.state || "State not set"} · ${d.live.live ? "Live: students can see its courses" : d.live.reasonText || "Not live"}${u.agreementAt ? ` · agreement accepted ${shortDate(u.agreementAt)}` : ""}`}
        actions={
          <>
            <Btn tone="secondary" onClick={() => run(adminRemindUniversity(id))}>
              Send reminder
            </Btn>
            {u.status === "ACTIVE" ? (
              <Btn
                tone="danger"
                onClick={() => {
                  const reason = window.prompt("Why are you pausing this university? They will see this.");
                  if (reason) run(adminSetUniversityStatus(id, "PAUSED", reason));
                }}
              >
                Pause
              </Btn>
            ) : (
              <Btn onClick={() => run(adminSetUniversityStatus(id, "ACTIVE"))}>Make active</Btn>
            )}
          </>
        }
      />
      {u.status === "PAUSED" && u.pausedReason && <p className="rounded-xl bg-[#FEF3F2] px-4 py-3 text-[14px] text-[#B42318]">Paused: {u.pausedReason}</p>}

      <Card>
        <CardTitle hint="Approve links the course to the catalogue, so students are matched on its requirements, and sets the catalogue's yearly price to tuition plus compulsory fees.">
          Courses to check ({toCheck.length})
        </CardTitle>
        {toCheck.length === 0 ? <Empty title="Nothing to check" /> : toCheck.map((c) => <Review key={c.id} uniId={id} c={c} onDone={load} />)}
      </Card>

      <Card>
        <CardTitle hint="Universities pay by bank transfer against an invoice. Start the plan when the money arrives.">Plan</CardTitle>
        <StartPlan uniId={id} requested={requested} onDone={load} />
        {d.plans.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-[14px]">
              <thead className="text-[13px] text-[#475467]">
                <tr>
                  <th className="p-2 font-semibold">Plan</th>
                  <th className="p-2 font-semibold">Status</th>
                  <th className="p-2 text-right font-semibold">Used</th>
                  <th className="p-2 font-semibold">Dates</th>
                  <th className="p-2 font-semibold">Reference</th>
                </tr>
              </thead>
              <tbody>
                {d.plans.map((p) => (
                  <tr key={p.id} className="border-t border-[#EAECF0]">
                    <td className="p-2">
                      {p.label} · {naira(p.priceNaira)}
                    </td>
                    <td className="p-2">{p.status.toLowerCase()}</td>
                    <td className="p-2 text-right">
                      {p.used} / {p.quota}
                    </td>
                    <td className="whitespace-nowrap p-2">{p.startsAt ? `${shortDate(p.startsAt)} to ${shortDate(p.endsAt)}` : `asked ${shortDate(p.createdAt)}`}</td>
                    <td className="p-2">{p.reference || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>All courses ({d.courses.length})</CardTitle>
        {d.courses.length === 0 ? (
          <Empty title="No courses yet" />
        ) : (
          <ul className="flex flex-col">
            {d.courses.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECF0] py-2.5 text-[14px] first:border-t-0">
                <span className="font-semibold">{c.title}</span>
                <span className="text-[#475467]">
                  {c.status.replace("_", " ").toLowerCase()}
                  {c.pending ? ", change waiting" : ""}
                  {c.catalogue ? ` · catalogue: ${c.catalogue.title}` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Team</CardTitle>
        <ul className="flex flex-col">
          {d.team.map((t) => (
            <li key={t.userId} className="flex flex-wrap justify-between gap-2 border-t border-[#EAECF0] py-2.5 text-[14px] first:border-t-0">
              <span>
                <strong>{t.name || t.email}</strong> · {t.email}
              </span>
              <Pill>{t.role}</Pill>
            </li>
          ))}
          {d.invites.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECF0] py-2.5 text-[14px]">
              <span>
                {i.email} · {i.role} · {i.expired ? "invitation expired" : "invited"}
              </span>
              <Btn tone="secondary" small onClick={() => run(adminResendUniversityInvite(id, i.id))}>
                Send again
              </Btn>
            </li>
          ))}
        </ul>
        <InviteMore uniId={id} onDone={load} />
      </Card>
    </Page>
  );
}

function Review({ uniId, c, onDone }: { uniId: string; c: AdminUniDetail["courses"][number]; onDone: () => void }) {
  const [q, setQ] = useState(c.title);
  const [options, setOptions] = useState<{ id: string; title: string; price: number; currency: string }[]>([]);
  const [note, setNote] = useState("");
  const [pick, setPick] = useState(c.catalogue?.id || "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      adminCatalogueCourses(uniId, q)
        .then((r) => {
          setOptions(r.rows);
          setMsg(r.note || "");
        })
        .catch((err) => {
          setOptions([]);
          setMsg(errorMessage(err, "The catalogue courses could not load. Try again in a moment."));
        });
    }, 250);
    return () => clearTimeout(t);
  }, [uniId, q]);
  const p = c.proposed;
  const decide = async (decision: "approve" | "reject") => {
    setBusy(true);
    try {
      const r = await adminReviewCourse(uniId, c.id, { decision, catalogueCourseId: pick, note });
      toast.success(r.message);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mb-4 rounded-xl border border-[#EAECF0] p-4 last:mb-0">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-[15px] font-semibold">{c.title}</h3>
        <Pill tone="amber">{c.status === "IN_REVIEW" ? "New course" : "Change to a live course"}</Pill>
      </div>
      <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-[14px] sm:grid-cols-2">
        <div>
          <dt className="inline text-[#475467]">JAMB cut-off: </dt>
          <dd className="inline">{p.cutOff ?? "not given"}</dd>
        </div>
        <div>
          <dt className="inline text-[#475467]">JAMB subjects: </dt>
          <dd className="inline">{p.jambSubjects.join(", ") || "not given"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="inline text-[#475467]">O'level credits: </dt>
          <dd className="inline">{p.olevelSubjects.join(", ") || "not given"}</dd>
        </div>
        <div>
          <dt className="inline text-[#475467]">Tuition plus fees: </dt>
          <dd className="inline">
            {naira((p.tuition ?? 0) + (p.otherFees ?? 0)) || "not given"}
            {c.catalogue?.price ? ` (catalogue now ${naira(c.catalogue.price)})` : ""}
          </dd>
        </div>
        <div>
          <dt className="inline text-[#475467]">Hostel: </dt>
          <dd className="inline">{p.hostel ? naira(p.hostel) : "none given"}</dd>
        </div>
      </dl>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Field label="Catalogue course" hint="Check the cut-off and subjects match the catalogue's requirements before approving.">
          <input className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search catalogue courses" />
          <select className={inputClass} value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Catalogue course">
            <option value="">Pick the catalogue course</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
                {o.currency === "NGN" && o.price ? ` · ${naira(o.price)}` : ""}
              </option>
            ))}
          </select>
          {msg && <span className="text-[12px] text-[#B54708]">{msg}</span>}
        </Field>
        <Field label="Note to the university (needed to send back)">
          <textarea className={`${inputClass} h-[88px] py-2`} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn onClick={() => decide("approve")} busy={busy}>
          Approve
        </Btn>
        <Btn tone="danger" onClick={() => decide("reject")} disabled={busy}>
          Send back
        </Btn>
      </div>
    </div>
  );
}

function StartPlan({ uniId, requested, onDone }: { uniId: string; requested?: AdminUniDetail["plans"][number]; onDone: () => void }) {
  const [plan, setPlan] = useState(requested?.plan || "PILOT");
  const [reference, setReference] = useState("");
  const [startsOn, setStartsOn] = useState(new Date().toISOString().slice(0, 10));
  const [days, setDays] = useState("90");
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      const r = await adminStartPlan(uniId, { ...(requested && requested.plan === plan ? { planId: requested.id } : { plan }), reference, startsOn, days: Number(days) || 90 });
      toast.success(r.message);
      setReference("");
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      {requested && (
        <p className="rounded-xl bg-[#FFFAEB] px-4 py-3 text-[14px] text-[#B54708]">
          They asked for {requested.label} ({naira(requested.priceNaira)}) on {shortDate(requested.createdAt)}.
        </p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end">
        <Field label="Plan">
          <select className={inputClass} value={plan} onChange={(e) => setPlan(e.target.value)}>
            {PLAN_CARDS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} · {naira(p.price)} · {p.quota}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Bank transfer reference">
          <input className={inputClass} value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Starts on">
          <input className={inputClass} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </Field>
        <Field label="Length in days">
          <input className={inputClass} inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
        </Field>
      </div>
      <div>
        <Btn onClick={start} busy={busy} disabled={!reference.trim()}>
          Start plan
        </Btn>
      </div>
    </div>
  );
}

function InviteMore({ uniId, onDone }: { uniId: string; onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("OWNER");
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const r = await adminInviteToUniversity(uniId, email.trim(), role);
      toast.success(r.message);
      setEmail("");
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#EAECF0] pt-4 sm:grid-cols-[1fr_200px_auto] sm:items-end">
      <Field label="Invite someone">
        <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Work email" />
      </Field>
      <Field label="Role">
        <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="OWNER">Owner</option>
          <option value="OFFICER">Admissions officer</option>
          <option value="VIEWER">Viewer</option>
        </select>
      </Field>
      <Btn onClick={send} busy={busy} disabled={!email.trim()}>
        Send invitation
      </Btn>
    </div>
  );
}
