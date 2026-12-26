import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, BookOpen, Compass, X } from "lucide-react";
import appIcon from "../../assets/app/app-icon.svg";
import appQr from "../../assets/app/app-qr.svg";
import { getLatestApp, isApple, setAppOfferState, takeAppOffer } from "../../services/appRelease";
import s from "./GetApp.module.css";

/*
  The Android app, offered on the dashboard (approved 26 Dec 2026).
    - Right after a new student finishes signing up: one message, with a code to scan on a computer.
    - After that: a small card, until the student hides it or has opened the app once.
  Nothing shows on an iPhone, when no app is live, or when Admin, Website, Android app is switched off.
*/
const HIDE_KEY = "at.app.cardHidden";
const HIDE_DAYS = 30;
const hidden = () => {
  try {
    return Date.now() - Number(localStorage.getItem(HIDE_KEY) || 0) < HIDE_DAYS * 24 * 3600 * 1000;
  } catch {
    return false;
  }
};

const WHY = [
  { icon: Bell, title: "Hear about closing dates", text: "Even when the app is closed." },
  { icon: BookOpen, title: "Practise anywhere", text: "Your paper keeps its place if you leave." },
  { icon: Compass, title: "Everything you have here", text: "Same account, same results, same plan." },
];

function OfferSheet({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [onClose]);
  return (
    <div className={s.back} onClick={onClose}>
      <div ref={box} tabIndex={-1} style={{ outline: "none" }} className={s.sheet} role="dialog" aria-modal="true" aria-labelledby="app-offer" onClick={(e) => e.stopPropagation()}>
        <div className={s.main}>
          <div className={s.head}>
            <img src={appIcon} alt="" />
            <h2 id="app-offer" className={s.title}>
              AlignTraits is better in the app
            </h2>
          </div>
          <p className={s.text}>Your account is ready. Download the app and sign in with the same email.</p>
          <ul className={s.why}>
            {WHY.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className={s.tile} aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link to="/app" className={`${s.btn} ${s.navy} ${s.phoneOnly}`}>
            Download the Android app
          </Link>
          <button type="button" className={`${s.btn} ${s.plain}`} onClick={onClose}>
            Continue on the website
          </button>
        </div>
        <div className={s.scan}>
          <div className={s.code}>
            <img src={appQr} width={150} height={150} alt="Code that opens aligntraits.com/app" />
          </div>
          <strong>Scan with your phone</strong>
          For Android phones
        </div>
      </div>
    </div>
  );
}

export default function AppOffer() {
  const [show, setShow] = useState<"none" | "sheet" | "card">("none");
  useEffect(() => {
    if (isApple()) return;
    let on = true;
    getLatestApp()
      .then((a) => {
        if (!on) return;
        if (!a.offered || a.hasApp) return setAppOfferState("none");
        const fresh = takeAppOffer();
        setShow(fresh ? "sheet" : hidden() ? "none" : "card");
        setAppOfferState(fresh ? "shown" : "none");
      })
      .catch(() => setAppOfferState("none")); // the dashboard works the same without it
    return () => {
      on = false;
    };
  }, []);

  if (show === "none") return null;
  if (show === "sheet") return <OfferSheet onClose={() => setShow("card")} />;
  return (
    <section className={s.card} aria-label="Get the app">
      <img src={appIcon} alt="" />
      <p className={s.cardText} style={{ margin: 0 }}>
        <strong>Get the app</strong>
        For Android
      </p>
      <Link to="/app" className={`${s.btn} ${s.navy}`}>
        Download
      </Link>
      <button
        type="button"
        className={s.hide}
        aria-label="Hide"
        onClick={() => {
          try {
            localStorage.setItem(HIDE_KEY, String(Date.now()));
          } catch {
            /* storage may be blocked */
          }
          setShow("none");
        }}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </section>
  );
}
