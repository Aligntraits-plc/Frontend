import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { cancelStudentDeletion, DELETE_REASONS, deleteStudentNow, getStudentAccount, StudentAccount as Account } from "../../services/account";

/*
  Admin, Students, a student's profile (22 Dec 2026): the Account section under Profile
  Information. Admins see a pending deletion and can cancel it. Super admins can delete
  the account straight away, with a reason and the student's email typed to confirm.
*/

const errorText = (e: any) => e?.response?.data?.message || e?.response?.data?.errors?.[0]?.message || "Something went wrong. Please try again.";
/** "3 Sep 2027" (Chrome writes "Sept" in en-GB). */
const shortDate = (d: Date, year = true) => {
  const o = { timeZone: "Africa/Lagos" } as const;
  return `${d.toLocaleDateString("en-GB", { ...o, day: "numeric" })} ${d.toLocaleDateString("en-US", { ...o, month: "short" })}${year ? ` ${d.toLocaleDateString("en-GB", { ...o, year: "numeric" })}` : ""}`;
};
const day = (iso: string | null) => (iso ? shortDate(new Date(iso)) : "");
const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

const outline = "inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 text-[15px] font-bold disabled:opacity-60";

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-[13px] text-[#667085]">{label}</span>
      <span className="text-[15px] font-semibold text-[#101828]">{value}</span>
    </div>
  );
}

function DeleteDialog({ name, email, onClose, onDone, id }: { name: string; email: string; id: string; onClose: () => void; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const first = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    first.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  const matches = typed.trim().toLowerCase() === email.trim().toLowerCase();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!reason) return setError("Pick a reason.");
    if (!matches) return setError("The email doesn't match this student's email.");
    setBusy(true);
    try {
      toast.success((await deleteStudentNow(id, reason, typed.trim())).message);
      onDone();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(16,24,40,0.45)] p-4" onClick={() => !busy && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="adm-del-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[568px] flex-col gap-4 rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="adm-del-title" className="m-0 text-[20px] font-bold text-[#101828]">
          Delete {name}'s account now?
        </h2>
        <p className="m-0 text-[15px] leading-[1.55] text-[#344054]">
          This deletes it straight away, with no 3 days to change their mind, and it can't be undone. Their results, reports, saved courses, applications and private chats are deleted. Community posts show as "Deleted student". Payment records are kept without their name.
        </p>
        <label className="flex flex-col gap-2 text-[14px] font-semibold text-[#002650]">
          Reason
          <select
            ref={first}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="h-[52px] rounded-xl border border-[#DBE4EE] bg-white px-[14px] text-[16px] font-medium text-[#002650] outline-none focus:border-[#004085]"
          >
            <option value="">Choose a reason</option>
            {DELETE_REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-2 text-[14px] font-semibold text-[#002650]">
          Type their email to confirm
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder={email}
            className="h-[52px] rounded-xl border border-[#DBE4EE] bg-white px-[14px] text-[16px] font-medium text-[#002650] outline-none placeholder:text-[#98A2B3] focus:border-[#004085]"
          />
        </label>
        {error && (
          <p role="alert" className="m-0 text-[14px] text-[#B42318]">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-[10px]">
          <button type="button" onClick={onClose} disabled={busy} className={`${outline} min-h-[48px] rounded-xl border-[1.5px] border-[#004085] bg-white text-[#004085]`}>
            Cancel
          </button>
          <button type="submit" disabled={busy || !reason || !matches} className={`${outline} min-h-[48px] rounded-xl bg-[#B42318] text-white`}>
            {busy ? "Deleting…" : "Delete now"}
          </button>
        </div>
        <p className="m-0 text-[13px] text-[#667085]">The deletion shows in Team, Activity with your name and the reason. Afterwards you go back to Students.</p>
      </form>
    </div>
  );
}

export default function StudentAccount({ userId, name, email, onDeleted }: { userId: string; name: string; email: string; onDeleted: () => void }) {
  const [acc, setAcc] = useState<Account | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setFailed(false);
    getStudentAccount(userId)
      .then(setAcc)
      .catch(() => setFailed(true));
  };
  useEffect(load, [userId]);

  const cancel = async () => {
    setBusy(true);
    try {
      toast.success((await cancelStudentDeletion(userId)).message);
      load();
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="acc-title" className="mt-6 flex w-full flex-col gap-4 rounded-xl border border-[#EAECF0] bg-white p-5 shadow-md">
      <h2 id="acc-title" className="m-0 flex items-center gap-2 text-[18px] font-bold text-[#212529]">
        Account <span className="rounded-full bg-[#FEF6DD] px-2 py-0.5 text-[11px] font-bold text-[#6B4E00]">NEW</span>
      </h2>
      {failed ? (
        <p className="m-0 text-[14px] text-[#B42318]">
          Could not load the account details.{" "}
          <button type="button" className="font-semibold text-[#004085] underline" onClick={load}>
            Try again
          </button>
        </p>
      ) : !acc ? (
        <p className="m-0 text-[14px] text-[#667085]">Loading…</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Fact label="Joined" value={day(acc.joined)} />
            <Fact label="Plan" value={acc.planLabel ? `${acc.planLabel}${acc.planUntil ? `, until ${day(acc.planUntil)}` : ""}` : "No plan"} />
            <Fact label="Payments" value={`${acc.payments} on record`} />
            <Fact label="School" value={acc.school || "None"} />
          </div>
          {acc.deletion ? (
            <div className="flex flex-col gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-[14px] md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-[15px] font-bold text-[#912018]">
                  Deletion requested by {acc.deletion.requestedBy === "student" ? "the student" : "an admin"} on {shortDate(new Date(acc.deletion.requestedAt), false)}
                </span>
                <span className="text-[14px] text-[#912018]">{dot(`Their account will be deleted on ${acc.deletion.when}`)}</span>
              </div>
              <div className="flex flex-wrap gap-[10px]">
                <button type="button" onClick={cancel} disabled={busy} className={`${outline} border-[1.5px] border-[#004085] bg-white text-[#004085]`}>
                  Cancel deletion
                </button>
                {acc.canDelete && (
                  <button type="button" onClick={() => setOpen(true)} className={`${outline} border-[1.5px] border-[#B42318] bg-white text-[#B42318]`}>
                    Delete now
                  </button>
                )}
              </div>
            </div>
          ) : acc.canDelete ? (
            <div className="flex flex-col gap-3 rounded-xl border border-[#FECDCA] px-4 py-[14px] md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col gap-1">
                <span className="text-[15px] font-bold text-[#101828]">Delete account</span>
                <span className="text-[14px] text-[#475467]">Deletes the account straight away. It can't be undone. Only super admins see this.</span>
              </div>
              <button type="button" onClick={() => setOpen(true)} className={`${outline} border-[1.5px] border-[#B42318] bg-white text-[#B42318]`}>
                Delete account
              </button>
            </div>
          ) : acc.onTeam ? (
            <p className="m-0 text-[14px] text-[#475467]">This student is also on the team. Remove them from the team before deleting the student account.</p>
          ) : null}
        </>
      )}
      {open && <DeleteDialog id={userId} name={name} email={email} onClose={() => setOpen(false)} onDone={onDeleted} />}
    </section>
  );
}
