import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Btn, Card, Empty, ErrorNote, Loading, Page } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getSystem, setSystemAlerts, type SystemProblem, type SystemState } from "../../services/system";

/*
  System (23 Dec 2026, from the approved design). Super admins only: what is working, what broke in
  the last 30 days, and each super admin's own switch for alert emails.
*/

const TAG = {
  ok: { text: "Working", look: "bg-[#E8F5EE] text-[#1B6B42]" },
  bad: { text: "Needs you", look: "bg-[#FEE4E2] text-[#B42318]" },
  off: { text: "Off", look: "bg-[#EEF2F6] text-[#344054]" },
  fixed: { text: "Fixed", look: "bg-[#EEF2F6] text-[#344054]" },
};
const Tag = ({ kind }: { kind: keyof typeof TAG }) => (
  <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-[11px] py-1 text-[13px] font-bold ${TAG[kind].look}`}>{TAG[kind].text}</span>
);
const people = (p: SystemProblem) => (p.people === null || p.people === 0 ? "Not known" : p.people === 1 ? "1 person" : `${p.people} people`);
const H2 = "m-0 text-[18px] font-bold text-[#101828]";

export default function System() {
  const [state, setState] = useState<SystemState | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () =>
    getSystem()
      .then((s) => {
        setState(s);
        setError("");
      })
      .catch((err) => setError(errorMessage(err, "We could not load this page. Please try again.")));

  useEffect(() => {
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const toggle = async () => {
    if (!state || saving) return;
    const on = !state.alerts;
    setSaving(true);
    setState({ ...state, alerts: on });
    try {
      toast.success((await setSystemAlerts(on)).message);
    } catch (err) {
      setState((s) => (s ? { ...s, alerts: !on } : s));
      toast.error(errorMessage(err, "We could not save that. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  if (!state)
    return (
      <Page>
        {error ? (
          <Card>
            <ErrorNote>{error}</ErrorNote>
            <div className="mt-3">
              <Btn onClick={load}>Try again</Btn>
            </div>
          </Card>
        ) : (
          <Loading />
        )}
      </Page>
    );

  return (
    <Page>
      <ErrorNote>{error}</ErrorNote>
      <Card>
        <h2 className={H2}>Is everything working?</h2>
        <p className="m-0 mt-1 text-[14px] leading-[21px] text-[#475467]">Checked every 5 minutes.</p>
        <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-x-12 p-0 lg:grid-cols-2">
          {state.checks.map((c, i) => (
            <li
              key={c.key}
              className={`flex items-center gap-4 py-[13px] ${i < state.checks.length - 1 ? "border-b border-[#EAECF0]" : ""} ${i === state.checks.length - 2 ? "lg:border-b-0" : ""}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-[#101828]">{c.label}</span>
                <span className="text-[14px] leading-[20px] text-[#475467]">{c.text}</span>
              </span>
              <Tag kind={c.state} />
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <h2 className={`${H2} mb-4`}>Problems in the last 30 days</h2>
        {state.problems.length === 0 ? (
          <Empty title="No problems">Anything that stops working will be listed here.</Empty>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col p-0 md:hidden">
              {state.problems.map((p, i) => (
                <li key={p.id} className={`flex flex-col gap-1.5 py-3.5 ${i ? "border-t border-[#EAECF0]" : "pt-0"}`}>
                  <span className="flex items-center justify-between gap-3 text-[13px] text-[#475467]">
                    {p.started}
                    <Tag kind={p.fixed ? "fixed" : "bad"} />
                  </span>
                  <span className="text-[15px] font-semibold leading-[21px] text-[#101828]">{p.what}</span>
                  <span className="text-[14px] text-[#475467]">Who it affected: {people(p).toLowerCase()}</span>
                </li>
              ))}
            </ul>
            <table className="hidden w-full table-fixed border-collapse text-left md:table">
              <thead>
                <tr className="border-b border-[#EAECF0] text-[13px] text-[#475467]">
                  <th className="w-[190px] pb-2.5 pr-3 font-semibold">Started</th>
                  <th className="pb-2.5 pr-3 font-semibold">What happened</th>
                  <th className="w-[140px] pb-2.5 pr-3 font-semibold">Who it affected</th>
                  <th className="w-[110px] pb-2.5 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {state.problems.map((p) => (
                  <tr key={p.id} className="border-b border-[#EAECF0] text-[14.5px] leading-[21px] text-[#344054] last:border-b-0">
                    <td className="py-3.5 pr-3">{p.started}</td>
                    <td className="py-3.5 pr-3 font-semibold text-[#101828]">{p.what}</td>
                    <td className="py-3.5 pr-3">{people(p)}</td>
                    <td className="py-3.5">
                      <Tag kind={p.fixed ? "fixed" : "bad"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Card>

      <Card className="flex items-center justify-between gap-4">
        <span>
          <h2 id="alerts-title" className={H2}>
            Email me when something breaks
          </h2>
          <p className="m-0 mt-1 text-[14px] leading-[21px] text-[#475467]">Sent to the email you sign in with. Each super admin sets this for themselves.</p>
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={state.alerts}
          aria-labelledby="alerts-title"
          onClick={toggle}
          disabled={saving}
          className={`relative h-[30px] w-[52px] shrink-0 rounded-full p-0 transition-colors ${state.alerts ? "bg-[#004085]" : "bg-[#98A2B3]"}`}
        >
          <span className={`absolute top-[3px] h-6 w-6 rounded-full bg-white transition-all ${state.alerts ? "left-[25px]" : "left-[3px]"}`} />
        </button>
      </Card>
    </Page>
  );
}
