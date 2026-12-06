import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { toast } from "react-toastify";
import { useAuth } from "../../../contexts/useAuth";
import { ui } from "../../../components/careerReport/ui";
import { errorMessage } from "../../../services/roles";
import { getMyApplications, shortDate, withdrawApplication, type MyApplication } from "../../../services/university";

/* The student's Easy apply applications and where each stands (5 December 2026). Reached
   from a partner card's "Applied" button and after sending an application. */
export default function MyApplications() {
  const { setPageDesc } = useAuth();
  const [rows, setRows] = useState<MyApplication[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "My applications", desc: "" }), []);
  const load = () =>
    getMyApplications()
      .then(setRows)
      .catch((err) => setError(errorMessage(err, "We could not load your applications.")));
  useEffect(() => {
    load();
  }, []);

  const withdraw = async (a: MyApplication) => {
    if (!window.confirm(`Withdraw your application for ${a.course} at ${a.university}?`)) return;
    setBusy(a.id);
    try {
      const r = await withdrawApplication(a.id);
      toast.success(r.message);
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <main className={`${ui.page} max-w-[720px] flex flex-col gap-4`}>
      <h1 className={ui.h1}>My applications</h1>
      {error && <p className={`m-0 p-6 ${ui.card}`}>{error}</p>}
      {!rows && !error && (
        <div className="flex h-[200px] items-center justify-center">
          <ClipLoader color="#004085" />
        </div>
      )}
      {rows && rows.length === 0 && (
        <p className={`m-0 p-6 ${ui.card} ${ui.muted}`}>
          No applications yet. Partner universities you fit show on your course matches with Easy apply.{" "}
          <Link to="/dashboard/career-pathway" className="font-semibold text-[#0071ED]">
            See your courses
          </Link>
        </p>
      )}
      {rows?.map((a) => (
        <article key={a.id} className={`${ui.card} flex flex-col gap-2 p-4`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <h2 className="m-0 text-[17px] font-bold">{a.course}</h2>
              <p className="m-0 text-sm text-[#33669D]">{a.university}</p>
            </div>
            <span className={`rounded-full px-2.5 py-[3px] text-xs font-semibold ${a.code === "OFFERED" ? "bg-[#E8F5EE] text-[#1B7F4D]" : a.code === "NOT_SUITABLE" || a.code === "WITHDRAWN" ? "bg-[#F2F4F7] text-[#475467]" : "bg-[#E6F2FF] text-[#0062CC]"}`}>
              {a.status}
            </span>
          </div>
          <p className="m-0 text-[13px] text-[#33669D]">
            Applied {shortDate(a.appliedAt)}
            {a.openedAt ? ` · opened ${shortDate(a.openedAt)}` : ""}
            {a.sharedReport ? " · full report shared" : ""}
          </p>
          {a.canWithdraw && (
            <button type="button" onClick={() => withdraw(a)} disabled={busy === a.id} className={`${ui.btnSecondary} self-start`}>
              Withdraw
            </button>
          )}
        </article>
      ))}
    </main>
  );
}
