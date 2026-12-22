import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "react-toastify";
import { useAuth } from "../../contexts/useAuth";
import { keepMyAccount, requestDeletion, useMyDeletion } from "../../services/account";

/*
  Delete your account (22 Dec 2026): the last section of Settings, Password and security,
  the confirm sheet, and the banner shown on every page during the 3 days.
*/

const RED = "#B42318";
const DARK_RED = "#912018";
const NAVY = "#004085";

const PLAN_LABEL: Record<string, string> = { YEARLY: "Full Year", QUARTERLY: "Quarterly", LOCAL_MONTHLY: "Monthly", GLOBAL_MONTHLY: "Monthly", BASIC_ONETIME: "Basic" };

/** Adds a full stop unless the text already ends with one ("6:11 a.m."). */
const dot = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);

/** "3 Sep 2027" (Chrome writes "Sept" in en-GB). */
const shortDate = (d: Date, year = true) => {
  const o = { timeZone: "Africa/Lagos" } as const;
  return `${d.toLocaleDateString("en-GB", { ...o, day: "numeric" })} ${d.toLocaleDateString("en-US", { ...o, month: "short" })}${year ? ` ${d.toLocaleDateString("en-GB", { ...o, year: "numeric" })}` : ""}`;
};

const errorText = (e: any) => e?.response?.data?.message || e?.response?.data?.errors?.[0]?.message || "Something went wrong. Please try again.";

/** "Friday 25 December, 6:11 a.m." for a moment 3 days from now, in Lagos time. */
function inThreeDays() {
  const d = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const day = d.toLocaleDateString("en-GB", { timeZone: "Africa/Lagos", weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  const time = d
    .toLocaleTimeString("en-US", { timeZone: "Africa/Lagos", hour: "numeric", minute: "2-digit", hour12: true })
    .replace(/\s?AM$/i, " a.m.")
    .replace(/\s?PM$/i, " p.m.");
  return `${day}, ${time}`;
}

const btn = (tone: "danger" | "dangerOutline" | "navyOutline" | "redOutline") =>
  ({
    danger: { background: RED, color: "#FFFFFF", border: `1.5px solid ${RED}` },
    dangerOutline: { background: "#FFFFFF", color: RED, border: `1.5px solid ${RED}` },
    navyOutline: { background: "#FFFFFF", color: NAVY, border: `1.5px solid ${NAVY}` },
    redOutline: { background: "#FFFFFF", color: DARK_RED, border: `1.5px solid ${DARK_RED}` },
  })[tone];
const btnBase = "inline-flex min-h-[48px] items-center justify-center rounded-[12px] px-[18px] text-[15px] font-bold disabled:opacity-60";

function Dot({ grey }: { grey?: boolean }) {
  return <span aria-hidden className="mt-[9px] h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: grey ? "#475467" : RED }} />;
}

function ConfirmSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const until = useRef(inThreeDays()).current;

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const plan = user?.payment_plan && PLAN_LABEL[user.payment_plan] ? PLAN_LABEL[user.payment_plan] : null;
  const planUntil = user?.payment_plan_expires_at ? new Date(user.payment_plan_expires_at) : null;
  const planLive = !!plan && !!planUntil && planUntil.getTime() > Date.now();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!secret.trim()) return setError("Enter your password, or type DELETE.");
    setBusy(true);
    try {
      const r = await requestDeletion(secret);
      toast.success(r.message);
      onClose();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[rgba(16,24,40,0.55)] sm:items-center" onClick={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="del-title"
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto rounded-t-[22px] bg-white px-[18px] pb-6 pt-[22px] sm:max-w-[460px] sm:rounded-[22px]"
      >
        <span aria-hidden className="h-[5px] w-10 self-center rounded-full bg-[#D0D5DD] sm:hidden" />
        <h2 id="del-title" className="m-0 font-['Fira_Sans',sans-serif] text-[24px] font-extrabold text-[#002650]">
          Delete your account?
        </h2>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold tracking-[0.4px] text-[#475467]">WHAT IS DELETED</span>
          {[
            "Your results, personality report, career and course matches, saved courses and applications",
            "Your profile, parents and guardians, and your school link",
            'Your Community posts show as "Deleted student". Your private chats are deleted',
            "Parent report links stop working",
          ].map((t) => (
            <span key={t} className="flex gap-[10px] text-[15px] leading-[1.5] text-[#344054]">
              <Dot />
              <span>{t}</span>
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-bold tracking-[0.4px] text-[#475467]">WHAT WE KEEP</span>
          <span className="flex gap-[10px] text-[15px] leading-[1.5] text-[#344054]">
            <Dot grey />
            <span>Payment records, without your name or email, because the law requires us to keep them</span>
          </span>
        </div>
        {planLive && planUntil && (
          <div className="rounded-[12px] border border-[#F6E3A8] bg-[#FFFBF0] px-[14px] py-3 text-[14px] leading-[1.5] text-[#344054]">
            <strong>
              Your {plan} plan runs until {shortDate(planUntil)}.
            </strong>{" "}
            It ends when your account is deleted, and unused time is not refunded.
          </div>
        )}
        <div className="rounded-[12px] bg-[#EEF4FB] px-[14px] py-3 text-[14px] leading-[1.5] text-[#002650]">
          You have 3 days to change your mind. Sign in before <strong>{until}</strong> and tap Keep my account.
        </div>
        <label className="flex flex-col gap-[6px] text-[14px] font-semibold text-[#002650]">
          Enter your password to confirm
          <span className="relative flex">
            <input
              ref={input}
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="Your password"
              aria-invalid={!!error}
              aria-describedby="del-error del-google"
              className="h-[52px] w-full rounded-[12px] border border-[#DBE4EE] bg-white pl-[14px] pr-12 text-[16px] font-normal text-[#002650] outline-none placeholder:text-[#98A2B3] focus:border-[#004085]"
            />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-[#33669D]">
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </span>
        </label>
        {error && (
          <p id="del-error" role="alert" className="m-0 text-[14px] text-[#B42318]">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={btnBase} style={btn("danger")}>
          {busy ? "Please wait…" : "Delete in 3 days"}
        </button>
        <button type="button" onClick={onClose} className={btnBase} style={btn("navyOutline")}>
          Keep my account
        </button>
        <p id="del-google" className="m-0 text-center text-[13px] leading-[1.45] text-[#667085]">
          Signed up with Google and never set a password? Type DELETE instead.
        </p>
      </form>
    </div>
  );
}

/** The last section of Password and security. */
export function DeleteAccountSection() {
  const pending = useMyDeletion();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const keep = async () => {
    setBusy(true);
    try {
      toast.success((await keepMyAccount()).message);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-labelledby="del-section" className="mt-6 flex flex-col gap-3 rounded-[16px] border border-[#FECDCA] bg-white p-5">
      <h2 id="del-section" className="m-0 text-[18px] font-bold text-[#101828]">
        Delete your account
      </h2>
      {pending ? (
        <>
          <p className="m-0 text-[15px] leading-[1.55] text-[#912018]">
            <strong>Deletion requested.</strong> {dot(`Your account will be deleted on ${pending.when}`)}
          </p>
          <button type="button" onClick={keep} disabled={busy} className={`${btnBase} self-start`} style={btn("navyOutline")}>
            Keep my account
          </button>
        </>
      ) : (
        <>
          <p className="m-0 text-[15px] leading-[1.55] text-[#344054]">
            This removes your results, reports and saved courses from AlignTraits. You have 3 days to change your mind before it is gone for good.
          </p>
          <button type="button" onClick={() => setOpen(true)} className={`${btnBase} self-start`} style={btn("dangerOutline")}>
            Delete my account
          </button>
        </>
      )}
      {open && <ConfirmSheet onClose={() => setOpen(false)} />}
    </section>
  );
}

/** The banner on every page while a deletion is pending. */
export function DeletionBanner() {
  const pending = useMyDeletion();
  const [busy, setBusy] = useState(false);
  if (!pending) return null;
  const keep = async () => {
    setBusy(true);
    try {
      toast.success((await keepMyAccount()).message);
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="px-4 pt-4 sm:px-6">
      <div role="status" className="flex flex-col gap-2 rounded-[14px] border border-[#FECDCA] bg-[#FEF3F2] px-4 py-[14px] sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-bold text-[#912018]">{dot(`Your account will be deleted on ${pending.when}`)}</span>
          <span className="text-[14px] leading-[1.5] text-[#912018]">Until then, everything works as usual.</span>
        </div>
        <button type="button" onClick={keep} disabled={busy} className="inline-flex min-h-[44px] shrink-0 items-center justify-center self-start rounded-[12px] px-4 text-[15px] font-bold disabled:opacity-60 sm:self-center" style={btn("redOutline")}>
          Keep my account
        </button>
      </div>
    </div>
  );
}
