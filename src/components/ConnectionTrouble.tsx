import { useCallback, useEffect, useRef, useState } from "react";
import Logo from "../assets/logo.svg";
import type { Trouble } from "../services/session";
import StatusCard, { mainButton, Said } from "./StatusCard";

/*
  Shown when a signed in person's account cannot be loaded (approved designs, 23 Dec 2026). They
  stay signed in. The page tries again by itself, at once when the phone is back online, and
  the button tries again straight away.
*/
const WAITS = [4, 8, 15, 30]; // seconds

export default function ConnectionTrouble({ kind, retry }: { kind: Trouble; retry: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const latest = useRef(retry);
  latest.current = retry;
  const running = useRef(false);

  const again = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await latest.current();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(async () => {
        await again();
        next();
      }, WAITS[Math.min(tries++, WAITS.length - 1)] * 1000);
    };
    next();
    window.addEventListener("online", again);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", again);
    };
  }, [again]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F2F5F9]" style={{ fontFamily: "Inter, sans-serif" }}>
      <header className="flex h-16 items-center border-b border-[#EEF2F7] bg-white px-4">
        <img src={Logo} alt="AlignTraits" className="h-5 w-auto" />
      </header>
      <main className="flex flex-1 items-center justify-center p-4">
        <StatusCard icon={kind} title={kind === "offline" ? "No connection" : "Something went wrong on our side"}>
          <Said>
            {kind === "offline"
              ? "Check your data or Wi-Fi. We will load your page as soon as you are back online."
              : "Your account and results are safe. Please try again in a moment."}
          </Said>
          <button type="button" onClick={again} disabled={busy} className={mainButton}>
            Try again
          </button>
          <p className="m-0 text-[13px] leading-[1.5] text-[#667085]">You are still signed in.</p>
        </StatusCard>
      </main>
    </div>
  );
}
