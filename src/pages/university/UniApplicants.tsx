import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Loading, Tabs } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getApplicant, getApplicantReport, getApplicants, shortDate, updateApplicant, type Applicant, type ApplicantRow, type SharedReport } from "../../services/university";
import { useUni } from "./UniContext";

/* Design "6. University: applicants" (built 5 December 2026): the list on the left, the
   chosen student on the right (below on phones). Opening a profile is recorded. */
type TabKey = "NEW" | "CONTACTED" | "OFFERED" | "NOT_SUITABLE";

export default function UniApplicants() {
  const { refresh } = useUni();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<TabKey>("NEW");
  const [list, setList] = useState<{ counts: Record<string, number>; total: number; rows: ApplicantRow[] } | null>(null);
  const [error, setError] = useState("");
  const id = params.get("id");

  const load = useCallback(() => {
    getApplicants(tab)
      .then(setList)
      .catch((err) => setError(errorMessage(err, "We could not load your applicants.")));
  }, [tab]);
  useEffect(() => {
    load();
  }, [load]);

  const choose = (x: string | null) => setParams(x ? { id: x } : {}, { replace: true });

  return (
    <>
      <h1 className="m-0 text-[24px] font-bold">Applicants ({list?.total ?? 0})</h1>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <section aria-label="Applicant list" className="flex min-w-0 flex-1 flex-col gap-3.5">
          <Tabs<TabKey>
            value={tab}
            onChange={(v) => {
              setTab(v);
              choose(null);
            }}
            items={[
              { value: "NEW", label: "New", count: list?.counts.NEW },
              { value: "CONTACTED", label: "Contacted", count: list?.counts.CONTACTED },
              { value: "OFFERED", label: "Offered", count: list?.counts.OFFERED },
              { value: "NOT_SUITABLE", label: "Closed", count: list?.counts.CLOSED },
            ]}
          />
          {error && <p className="m-0 text-[14px] text-[#B42318]">{error}</p>}
          {!list && !error && <Loading />}
          {list && list.rows.length === 0 && <p className="m-0 rounded-2xl border border-dashed border-[#D0D5DD] bg-white px-4 py-8 text-center text-[14px] text-[#475467]">No applicants here.</p>}
          {list && list.rows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="bg-[#F9FAFB] text-[13px] text-[#475467]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Student</th>
                    <th className="p-2.5 font-semibold">Course</th>
                    <th className="p-2.5 text-right font-semibold">JAMB</th>
                    <th className="p-2.5 font-semibold">Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {list.rows.map((r) => (
                    <tr key={r.id} className={`border-t border-[#EAECF0] ${r.id === id ? "bg-[#F0F5FB]" : ""}`}>
                      <td className="px-3.5 py-3">
                        <button type="button" onClick={() => choose(r.id)} className="text-left font-semibold text-[#101828] underline-offset-2 hover:underline">
                          {r.name}
                        </button>
                        {!r.opened && r.status === "NEW" && <span className="ml-2 text-[12px] font-semibold text-[#B42318]">Not opened</span>}
                      </td>
                      <td className="px-2.5 py-3">{r.course}</td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-right">{r.jamb ?? r.predicted ?? "None"}</td>
                      <td className="whitespace-nowrap px-2.5 py-3 text-[#475467]">
                        {shortDate(r.appliedAt)}
                        {r.waitingDays !== null && r.waitingDays >= 7 && <span className="ml-1.5 font-semibold text-[#B42318]">({r.waitingDays} days)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="m-0 text-[13px] leading-normal text-[#475467]">Please reply within 7 days. Students see when you've opened and answered their application.</p>
        </section>
        {id && (
          <Profile
            key={id}
            id={id}
            onClose={() => choose(null)}
            onChanged={() => {
              load();
              refresh();
            }}
          />
        )}
      </div>
    </>
  );
}

function Profile({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [a, setA] = useState<Applicant | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("NEW");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<SharedReport | null>(null);
  useEffect(() => {
    getApplicant(id)
      .then((x) => {
        setA(x);
        setStatus(x.status);
        setNotes(x.notes);
        onChanged(); // opening marks it as seen
      })
      .catch((err) => setError(errorMessage(err, "We could not open this application.")));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async (patch: { status?: string; notes?: string }) => {
    setSaving(true);
    try {
      const r = await updateApplicant(id, patch);
      toast.success(r.message);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  const openReport = async () => {
    try {
      setReport(await getApplicantReport(id));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const box = "w-full shrink-0 rounded-2xl border border-[#EAECF0] bg-white p-5 lg:w-[440px]";
  if (error) return <aside className={box}>{error}</aside>;
  if (!a) return <aside className={box}><Loading /></aside>;
  const s = a.student;
  const first = s.name.split(" ")[0];
  return (
    <aside aria-labelledby="pf-name" className={`${box} flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h2 id="pf-name" className="m-0 text-[20px] font-bold">
            {s.name}
          </h2>
          <p className="m-0 text-[14px] text-[#475467]">
            {a.course} · {[s.state, s.classLevel].filter(Boolean).join(", ")} · applied {shortDate(a.appliedAt)}
          </p>
        </div>
        <button type="button" onClick={onClose} className="h-9 rounded-lg px-2 text-[14px] font-semibold text-[#004085] hover:bg-[#EEF4FF]">
          Close
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <a href={`tel:${s.phone}`} className="flex h-11 items-center justify-center rounded-lg bg-[#004085] px-2 text-center text-[15px] font-semibold text-white no-underline">
          Call {s.phone}
        </a>
        <a href={`mailto:${s.email}`} className="flex h-11 items-center justify-center rounded-lg border border-[#D0D5DD] text-[15px] font-semibold text-[#344054] no-underline">
          Email
        </a>
      </div>
      <p className="m-0 -mt-2 break-all text-[13px] text-[#475467]">{s.email}</p>

      <Part title="Results">
        {s.jamb ? (
          <span>
            JAMB {s.jamb.total}: {s.jamb.subjects.map((x) => `${x.subject} ${x.score ?? ""}`.trim()).join(", ")}
          </span>
        ) : s.predictedJamb ? (
          <span>
            Predicted JAMB {s.predictedJamb.low} to {s.predictedJamb.high}, from school results (no JAMB yet)
          </span>
        ) : (
          <span>No JAMB results</span>
        )}
        {s.olevel.grades.length ? (
          <span>
            {s.olevel.examBody || "O'level"} {s.olevel.year || ""}
            {s.olevel.sittings === 2 ? " (two sittings)" : ""}: {s.olevel.grades.map((g) => `${g.subject} ${g.grade}`).join(", ")}
          </span>
        ) : (
          <span>O'level: {s.olevel.status === "Awaiting result" ? "awaiting result" : "not added"}</span>
        )}
      </Part>
      {s.personality && (
        <Part title="Personality summary">
          <span>{s.personality.headline}</span>
          {s.personality.strengths.length > 0 && <span>Strengths: {s.personality.strengths.join(" ")}</span>}
          {a.sharedReport &&
            (report ? (
              <div className="mt-1 flex flex-col gap-2 rounded-xl bg-[#F9FAFB] p-3 text-[14px]">
                {report.writing.who.filter(Boolean).map((p, i) => (
                  <p key={i} className="m-0 leading-relaxed">
                    {p}
                  </p>
                ))}
                <p className="m-0 font-semibold">Growth points</p>
                <ul className="m-0 list-disc pl-5">
                  {report.writing.growth.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
                <p className="m-0 font-semibold">Careers</p>
                <ul className="m-0 list-disc pl-5">
                  {report.writing.careers.map((c) => (
                    <li key={c.label}>
                      {c.label}: {c.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <button type="button" onClick={openReport} className="self-start text-[14px] font-semibold text-[#004085] underline">
                Full career report (shared by {first})
              </button>
            ))}
        </Part>
      )}
      {(s.dob || s.stateOfOrigin) && (
        <Part title="Personal details">
          {s.dob && <span>Date of birth: {shortDate(s.dob)}</span>}
          {s.stateOfOrigin && <span>State of origin: {s.stateOfOrigin}</span>}
        </Part>
      )}
      {s.parent && (
        <Part title="Parent">
          <span>
            {[s.parent.name, s.parent.relation].filter(Boolean).join(", ")}
            {s.parent.phone ? ` · ${s.parent.phone}` : ""}
          </span>
        </Part>
      )}
      {a.canEdit ? (
        <>
          <label className="flex flex-col gap-1.5 border-t border-[#EAECF0] pt-3.5 text-[14px] font-semibold">
            Status
            <select
              value={status}
              disabled={saving}
              onChange={(e) => {
                setStatus(e.target.value);
                save({ status: e.target.value });
              }}
              className="h-11 rounded-lg border border-[#D0D5DD] bg-white px-2.5 text-[15px] font-normal"
            >
              <option value="NEW">New</option>
              <option value="CONTACTED">Contacted</option>
              <option value="OFFERED">Offered</option>
              <option value="NOT_SUITABLE">Not suitable</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-[14px] font-semibold">
            Notes for your team
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== a.notes && save({ notes })} rows={3} className="rounded-lg border border-[#D0D5DD] p-2.5 text-[14px] font-normal" />
          </label>
        </>
      ) : (
        <p className="m-0 border-t border-[#EAECF0] pt-3.5 text-[14px]">Status: {a.statusLabel}</p>
      )}
      <p className="m-0 text-[12px] leading-normal text-[#475467]">Use these details only for this application. Each time your team opens a profile it is recorded.</p>
    </aside>
  );
}

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-1.5 border-t border-[#EAECF0] pt-3.5 text-[14px] leading-normal">
    <h3 className="m-0 text-[14px] font-semibold">{title}</h3>
    {children}
  </section>
);
