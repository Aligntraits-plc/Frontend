import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Btn, Card, Field, Loading, Pill, inputClass } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getUniTeam, inviteUniMember, removeUniMember, resendUniInvite, shortDate, type UniTeam as Team } from "../../services/university";

/* The university's team (5 December 2026). The owner invites admissions officers (who handle
   applicants and courses) and viewers (read only), and can remove them. */
export default function UniTeam() {
  const [t, setT] = useState<Team | null>(null);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("OFFICER");
  const [busy, setBusy] = useState(false);
  const load = () =>
    getUniTeam()
      .then(setT)
      .catch((err) => setError(errorMessage(err, "We could not load your team.")));
  useEffect(() => {
    load();
  }, []);

  const invite = async () => {
    setBusy(true);
    try {
      const r = await inviteUniMember(email.trim(), role);
      toast.success(r.message);
      setEmail("");
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const run = async (p: Promise<{ message: string }>) => {
    try {
      toast.success((await p).message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (error) return <p className="rounded-xl bg-[#FEF3F2] p-4 text-[14px] text-[#B42318]">{error}</p>;
  if (!t) return <Loading />;
  return (
    <>
      <h1 className="m-0 text-[24px] font-bold">Team</h1>
      <Card>
        <ul className="m-0 flex list-none flex-col p-0">
          {t.people.map((p) => (
            <li key={p.userId} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] py-3 first:border-t-0 first:pt-0">
              <div className="flex min-w-0 flex-col">
                <span className="font-semibold">
                  {p.name || p.email} {p.you && <span className="text-[13px] font-normal text-[#475467]">(you)</span>}
                </span>
                <span className="break-all text-[13px] text-[#475467]">
                  {p.email} · {p.lastSeen ? `last seen ${shortDate(p.lastSeen)}` : "not signed in yet"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Pill tone={p.role === "OWNER" ? "navy" : "grey"}>{p.roleLabel}</Pill>
                {t.canManage && !p.you && (
                  <Btn tone="danger" small onClick={() => window.confirm(`Remove ${p.name || p.email} from your team?`) && run(removeUniMember(p.userId))}>
                    Remove
                  </Btn>
                )}
              </div>
            </li>
          ))}
          {t.invites.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAECF0] py-3">
              <div className="flex min-w-0 flex-col">
                <span className="break-all font-semibold">{i.email}</span>
                <span className="text-[13px] text-[#475467]">{i.expired ? "Invitation expired" : `Invited, link works until ${shortDate(i.expiresAt)}`}</span>
              </div>
              <div className="flex items-center gap-2">
                <Pill tone="amber">{i.roleLabel}</Pill>
                {t.canManage && (
                  <Btn tone="secondary" small onClick={() => run(resendUniInvite(i.id))}>
                    Send again
                  </Btn>
                )}
              </div>
            </li>
          ))}
        </ul>
      </Card>
      {t.canManage ? (
        <Card>
          <h2 className="m-0 mb-3 text-[16px] font-semibold">Invite someone</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_220px_auto] sm:items-end">
            <Field label="Work email">
              <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@youruniversity.edu.ng" />
            </Field>
            <Field label="Role">
              <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="OFFICER">Admissions officer</option>
                <option value="VIEWER">Viewer (read only)</option>
                <option value="OWNER">Owner</option>
              </select>
            </Field>
            <Btn onClick={invite} busy={busy} disabled={!email.trim()}>
              Send invitation
            </Btn>
          </div>
          <p className="m-0 mt-3 text-[13px] text-[#475467]">Admissions officers reply to applicants and add courses. Owners also accept the agreement, choose the plan and manage the team.</p>
        </Card>
      ) : (
        <p className="m-0 text-[14px] text-[#475467]">Your university's owner manages the team.</p>
      )}
    </>
  );
}
