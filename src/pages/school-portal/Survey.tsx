import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import QRCode from "qrcode";
import { FiCopy, FiExternalLink, FiPlay, FiX } from "react-icons/fi";
import {
  errorMessage,
  portalEndSurveySession,
  portalStartSurveySession,
  portalSurveySessions,
  SURVEY_SESSION_MINUTES,
  type SurveySession,
} from "../../services/roles";
import { Btn, Card, CardTitle, copyText, Empty, ErrorNote, Field, inputClass, Loading, Pill } from "../../components/Admin/kit";
import { usePortal } from "./PortalContext";

const STATUS: Record<SurveySession["status"], { label: string; tone: "green" | "amber" | "grey" }> = {
  open: { label: "Open", tone: "green" },
  full: { label: "Full", tone: "amber" },
  ended: { label: "Ended", tone: "grey" },
  expired: { label: "Closed", tone: "grey" },
};

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true });
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/* Opens the survey in a new tab. The tab is opened straight away (before the link
   exists) so the browser does not block it as a pop-up. */
function openTab() {
  const w = window.open("", "_blank");
  if (w) w.opener = null;
  return w;
}

/* Run the survey: the counsellor starts a short-lived survey link, then uses it on
   this device (a new tab) and shares it with others. Nobody signs in on those devices. */
export default function Survey() {
  const { overview } = usePortal();
  const [sessions, setSessions] = useState<SurveySession[] | null>(null);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(false);

  const load = useCallback(() => {
    portalSurveySessions()
      .then(setSessions)
      .catch((err) => setError(errorMessage(err)));
  }, []);
  useEffect(() => load(), [load]);

  // Keep the "done" counts fresh while a link is open.
  const anyOpen = !!sessions?.some((s) => s.status === "open");
  useEffect(() => {
    if (!anyOpen && !modal) return;
    const t = window.setInterval(load, 15000);
    return () => window.clearInterval(t);
  }, [anyOpen, modal, load]);

  const end = async (s: SurveySession) => {
    try {
      await portalEndSurveySession(s.id);
      toast.success("Link closed. Students already answering can still finish.");
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const seatsLeft = overview ? Math.max(0, overview.seats - overview.seatsUsed) : null;

  return (
    <div className="mx-auto grid max-w-[980px] gap-5">
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-[620px]">
            <h2 className="text-[18px] font-bold text-[#002650]">Run the career survey</h2>
            <p className="mt-1 text-[14px] leading-[22px] text-[#475467]">
              Start a survey link and use it on any device: your phone, the school's computers or students' phones. Nobody needs to sign in. Each student
              enters their name and email, answers 14 quick questions, and gets an email to set up their account and see their results.
            </p>
          </div>
          <Btn onClick={() => setModal(true)}>
            <FiPlay aria-hidden="true" /> Start survey
          </Btn>
        </div>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            ["Start a link", "Choose how long it stays open and how many students."],
            ["Share it or open it here", "Copy the link, show the QR code, or start the survey on this device."],
            ["Results by email", "Each student gets an email to set up their account and see their results."],
          ].map(([title, body], i) => (
            <li key={title} className="flex gap-3 rounded-xl bg-[#F5F8FF] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#004085] text-[13px] font-bold text-white">{i + 1}</span>
              <span>
                <span className="block text-[14px] font-semibold text-[#101828]">{title}</span>
                <span className="block text-[13px] leading-[19px] text-[#475467]">{body}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Card>
        <CardTitle hint="Links close on their own when the time is up or the number of students is reached. You can end one early.">Survey links</CardTitle>
        <ErrorNote>{error}</ErrorNote>
        {!sessions && !error ? (
          <Loading />
        ) : sessions && sessions.length === 0 ? (
          <Empty title="No survey links yet">Press Start survey to make your first link.</Empty>
        ) : (
          <ul className="flex flex-col gap-3">
            {sessions?.map((s) => (
              <li key={s.id} className="rounded-xl border border-[#E4E9F0] p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Pill tone={STATUS[s.status].tone}>{STATUS[s.status].label}</Pill>
                  <span className="text-[15px] font-semibold text-[#101828]">
                    {s.done} of {s.maxStudents} done
                  </span>
                  <span className="text-[13px] text-[#667085]">
                    {s.status === "open" ? `Open until ${clock(s.endsAt)}` : `Closed ${clock(s.endsAt)}, ${day(s.endsAt)}`}
                  </span>
                </div>
                {s.status === "open" && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Btn small tone="secondary" onClick={async () => toast.success((await copyText(s.link)) ? "Link copied" : s.link)}>
                      <FiCopy aria-hidden="true" /> Copy link
                    </Btn>
                    <a
                      href={s.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white px-3 text-[13px] font-semibold text-[#344054] hover:bg-[#F9FAFB] sm:h-9"
                    >
                      <FiExternalLink aria-hidden="true" /> Open survey
                    </a>
                    <Btn small tone="danger" onClick={() => end(s)}>
                      End now
                    </Btn>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {modal && (
        <StartModal
          seatsLeft={seatsLeft}
          onClose={() => {
            setModal(false);
            load();
          }}
          onCreated={load}
        />
      )}
    </div>
  );
}

function StartModal({ seatsLeft, onClose, onCreated }: { seatsLeft: number | null; onClose: () => void; onCreated: () => void }) {
  const [minutes, setMinutes] = useState(60);
  const [students, setStudents] = useState("20");
  const [session, setSession] = useState<SurveySession | null>(null);
  const [busy, setBusy] = useState<"" | "copy" | "start">("");
  const [error, setError] = useState("");
  const [qr, setQr] = useState("");
  const dialog = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const n = Number(students) || 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    QRCode.toDataURL(session.link, { margin: 1, width: 264, color: { dark: "#002650", light: "#FFFFFF" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [session]);

  // Makes the link the first time Copy link or Start survey is pressed.
  const ensureSession = async () => {
    if (session) return session;
    if (!Number.isInteger(n) || n < 1 || n > 200) {
      setError("Enter how many students will take the survey, from 1 to 200.");
      return null;
    }
    setError("");
    const s = await portalStartSurveySession({ minutes, maxStudents: n });
    setSession(s);
    onCreated();
    return s;
  };

  const onCopy = async () => {
    setBusy("copy");
    try {
      const s = await ensureSession();
      if (s) toast.success((await copyText(s.link)) ? "Link copied. Share it with your students." : "Copy the link from the box below.");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const onStart = async () => {
    const tab = openTab();
    setBusy("start");
    try {
      const s = await ensureSession();
      if (!s) {
        tab?.close();
        return;
      }
      if (tab) tab.location.href = s.link;
      else window.location.assign(s.link);
    } catch (err) {
      tab?.close();
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="start-survey-title">
      <button type="button" className="absolute inset-0 bg-[#002650]/50" aria-label="Close" onClick={onClose} />
      <div ref={dialog} tabIndex={-1} className="relative max-h-[92vh] w-full max-w-[520px] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl outline-none sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="start-survey-title" className="text-[20px] font-bold text-[#002650]">
              Start a survey
            </h2>
            <p className="mt-1 text-[14px] leading-[21px] text-[#475467]">The link works on any device without signing in, and closes on its own.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#475467] hover:bg-[#F2F4F7]">
            <FiX className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Link open for">
            <select className={inputClass} value={minutes} disabled={!!session} onChange={(e) => setMinutes(Number(e.target.value))}>
              {SURVEY_SESSION_MINUTES.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Number of students">
            <input
              className={inputClass}
              inputMode="numeric"
              value={students}
              disabled={!!session}
              onChange={(e) => setStudents(e.target.value.replace(/\D/g, "").slice(0, 3))}
            />
          </Field>
        </div>
        <p className="mt-2 text-[13px] leading-[19px] text-[#667085]">
          {session ? "To change these, end this link and start a new one." : "The link stops taking new students after this many have finished."}
        </p>
        {!session && seatsLeft !== null && n > seatsLeft && (
          <p className="mt-3 rounded-lg bg-[#FFFAEB] px-3 py-2 text-[13px] leading-[19px] text-[#B54708]">
            {seatsLeft === 0
              ? "You have no seats left. Students can still take the survey, but your school will not cover them."
              : `You have ${seatsLeft} ${seatsLeft === 1 ? "seat" : "seats"} left. Students after that can still take the survey, but your school will not cover them.`}
          </p>
        )}

        {session && (
          <div className="mt-4 rounded-xl border border-[#D1E0FF] bg-[#F5F8FF] p-4">
            <p className="text-[13px] font-semibold text-[#004085]">
              Open until {clock(session.endsAt)} · up to {session.maxStudents} students
            </p>
            <input readOnly value={session.link} aria-label="Survey link" onFocus={(e) => e.currentTarget.select()} className={`${inputClass} mt-2 font-mono text-[13px]`} />
            {qr && (
              <div className="mt-3 flex items-center gap-4">
                <img src={qr} alt="QR code for the survey link" className="h-[132px] w-[132px] shrink-0 rounded-lg border border-[#E4E9F0] bg-white p-1" />
                <p className="text-[13px] leading-[19px] text-[#475467]">Students can scan this with their phone camera. Show it on a projector or print it.</p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mt-3">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <Btn tone="secondary" busy={busy === "copy"} disabled={!!busy} onClick={onCopy}>
            <FiCopy aria-hidden="true" /> Copy link
          </Btn>
          <Btn busy={busy === "start"} disabled={!!busy} onClick={onStart}>
            <FiPlay aria-hidden="true" /> Start survey
          </Btn>
        </div>
        <p className="mt-3 text-center text-[12px] leading-[18px] text-[#667085]">Start survey opens the survey in a new tab on this device. Hand it to a student, or share the link.</p>
      </div>
    </div>
  );
}
