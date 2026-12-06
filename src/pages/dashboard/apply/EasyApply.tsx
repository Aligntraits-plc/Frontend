import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ClipLoader } from "react-spinners";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "../../../contexts/useAuth";
import { ui } from "../../../components/careerReport/ui";
import { errorMessage } from "../../../services/roles";
import { getApplyPreview, sendApplication, type ApplyPreview } from "../../../services/university";

/*
  Easy apply (design "2. Student: Easy apply, with consent", built 5 December 2026).
  The student sees exactly what the university will get and agrees to share it. Their own
  consent is enough at any age (Tosin's call, 5 December 2026), so the parent step in the
  design is not built. The full career report goes only when ticked.
*/
export default function EasyApply() {
  const { uniCourseId = "" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setPageDesc } = useAuth();
  const [p, setP] = useState<ApplyPreview | null>(null);
  const [error, setError] = useState("");
  const [consent, setConsent] = useState(false);
  const [shareReport, setShareReport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Easy apply", desc: "" }), []);
  useEffect(() => {
    getApplyPreview(uniCourseId)
      .then(setP)
      .catch((err) => setError(errorMessage(err, "We could not open this application.")));
  }, [uniCourseId]);

  const career = params.get("career");
  const back = career ? `/dashboard/career-pathway?career=${encodeURIComponent(career)}` : "/dashboard/career-pathway";
  const backLink = (
    <button type="button" onClick={() => navigate(back)} className={ui.backLink}>
      ← Back to your courses
    </button>
  );

  if (error)
    return (
      <main className={`${ui.page} max-w-[560px] flex flex-col gap-4`}>
        {backLink}
        <p className={`m-0 p-6 ${ui.card}`}>{error}</p>
      </main>
    );
  if (!p)
    return (
      <div className="flex h-[240px] items-center justify-center">
        <ClipLoader color="#004085" />
      </div>
    );

  const uni = p.course.university;
  if (sent || p.application)
    return (
      <main className={`${ui.page} max-w-[560px] flex flex-col gap-5`}>
        {backLink}
        <section className={`${ui.card} flex flex-col items-start gap-3 p-6`}>
          <CheckCircle2 size={36} className="text-[#1B7F4D]" aria-hidden="true" />
          <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold leading-tight">
            {sent ? `Application sent to ${uni}` : `You applied for ${p.course.title}`}
          </h1>
          <p className={`m-0 ${ui.muted}`}>
            {sent ? `${uni}'s admissions team has your details and will contact you. ` : `Status: ${p.application!.status}. `}
            Applying doesn't mean you'll be admitted; {uni} decides.
          </p>
          <Link to="/dashboard/applications" className={`${ui.btnPrimary} no-underline`}>
            See my applications
          </Link>
        </section>
      </main>
    );

  const s = p.share;
  const jamb = s.jamb ? `JAMB ${s.jamb.total}: ${s.jamb.subjects.map((x) => `${x.subject === "English" ? "English" : x.subject} ${x.score ?? ""}`.trim()).join(", ")}` : s.predictedJamb ? `Predicted JAMB ${s.predictedJamb.low} to ${s.predictedJamb.high}` : "No JAMB results yet";
  const olevel = s.olevel.grades.length ? `${s.olevel.examBody || "O'level"} ${s.olevel.year || ""}: ${s.olevel.grades.map((g) => `${g.subject} ${g.grade}`).join(", ")}` : s.olevel.status === "Awaiting result" ? "O'level: awaiting result" : "No O'level grades yet";
  const lines = [
    { what: "Your name, phone number, email and state", value: [s.name, s.phone || "no phone number yet", s.email, s.state].filter(Boolean).join(" · ") },
    { what: "Your JAMB score and subjects, and your O'level results", value: `${jamb}. ${olevel}` },
    ...(s.personality ? [{ what: "A short summary of your personality and strengths", value: s.personality.headline }] : []),
    ...(s.parent ? [{ what: "Your parent's name and phone number", value: [s.parent.name, s.parent.phone].filter(Boolean).join(" · ") }] : []),
  ];

  const send = async () => {
    if (busy) return;
    setSendError("");
    if (!consent) {
      setSendError("Tick the box to agree to share these details.");
      return;
    }
    setBusy(true);
    try {
      const r = await sendApplication(uniCourseId, { consent: true, shareReport });
      setSent(r.data.status);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setSendError(errorMessage(err, "We could not send your application. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={`${ui.page} max-w-[560px] flex flex-col gap-[18px]`}>
      {backLink}
      <div className="flex flex-col gap-1.5">
        <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[22px] font-bold leading-tight">
          Apply for {p.course.title} at {uni}
        </h1>
        <p className="m-0 text-sm leading-normal text-[#33669D]">We fill the form from your AlignTraits profile. {uni.split(" ")[0]}'s admissions team gets it and contacts you.</p>
      </div>

      {p.missing.length > 0 && (
        <div role="alert" className="flex flex-col gap-2 rounded-[14px] bg-[#FEF3F2] p-3.5 text-sm text-[#7A271A]">
          <strong>Add this first</strong>
          {p.missing.includes("phone") && (
            <span>
              Your phone number, so the university can call you.{" "}
              <Link to="/dashboard/settings/profile" className="font-semibold text-[#004085]">
                Add it in Profile
              </Link>
            </span>
          )}
          {p.missing.includes("results") && (
            <span>
              Your JAMB results.{" "}
              <Link to="/dashboard/settings/records" className="font-semibold text-[#004085]">
                Add them in Academic records
              </Link>
            </span>
          )}
        </div>
      )}

      <section aria-labelledby="ea-share" className="flex flex-col gap-2.5 rounded-[14px] border border-[#DBE4EE] p-3.5">
        <h2 id="ea-share" className="m-0 text-[15px] font-bold">
          What {uni.split(" ")[0]} will see
        </h2>
        <ul className="m-0 flex list-disc flex-col gap-2 pl-[18px] text-sm leading-snug">
          {lines.map((l) => (
            <li key={l.what}>
              {l.what}
              <span className="mt-0.5 block text-[13px] text-[#33669D]">{l.value}</span>
            </li>
          ))}
        </ul>
        {p.hasReport && (
          <label className="flex items-start gap-2.5 pt-1 text-sm leading-snug">
            <input type="checkbox" checked={shareReport} onChange={(e) => setShareReport(e.target.checked)} className="mt-px h-5 w-5 flex-none accent-[#004085]" />
            Also share my full career report (optional)
          </label>
        )}
        <p className="m-0 text-[13px] text-[#33669D]">They won't see your password, payments or community chats.</p>
      </section>

      <label className="flex items-start gap-2.5 text-sm leading-normal">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-[#004085]" />
        I agree to share these details with {uni}'s admissions team for this application.
      </label>

      {sendError && <p className={ui.error} role="alert">{sendError}</p>}
      <div className="flex flex-col gap-2">
        <button type="button" onClick={send} disabled={busy || p.missing.length > 0} className={`${ui.btnPrimary} h-[52px]`}>
          {busy ? <ClipLoader size={18} color="#FFFFFF" /> : "Send my application"}
        </button>
        <button type="button" onClick={() => navigate(back)} className="flex h-12 items-center justify-center bg-transparent text-[15px] font-semibold text-[#004085]">
          Not now
        </button>
      </div>
      <p className="m-0 text-xs leading-normal text-[#33669D]">Applying doesn't mean you'll be admitted; {uni} decides. You can withdraw from My applications until they reply.</p>
    </main>
  );
}
