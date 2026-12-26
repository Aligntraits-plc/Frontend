import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, ShieldCheck, User } from "lucide-react";
import "../styles/dashboard-brand.css"; // colours and fonts (.at-app)
import logo from "../assets/brand/aligntraits-logo.svg";
import appHome from "../assets/app/app-home.webp";
import appIcon from "../assets/app/app-icon.svg";
import appQr from "../assets/app/app-qr.svg";
import s from "../components/app/GetApp.module.css";
import { useAuth } from "../contexts/useAuth";
import { useDocumentMeta } from "../landing/hooks/useDocumentMeta";
import { androidName, appDownloadUrl, getLatestApp, isApple, mb, type LatestApp } from "../services/appRelease";

/* aligntraits.com/app: download the Android app, and how to install it (approved 26 Dec 2026).
   On a computer it shows a code to scan instead of the button. */
const META = { title: "Get the AlignTraits app for Android", description: "Your chances, practice exams and closing dates on your phone. Free to download, with four short steps to install it." };

const Dialog = ({ title, text, left, right, children }: { title: string; text?: string; left?: string; right: string; children?: ReactNode }) => (
  <div className={s.dialog}>
    <b>{title}</b>
    {text}
    {children}
    <div className={s.dialogEnd}>
      {left && <span>{left}</span>}
      <em>{right}</em>
    </div>
  </div>
);

const STEPS: { title: string; text: string; shot: ReactNode }[] = [
  {
    title: "Tap Download",
    text: "If your phone warns that this kind of file can be harmful, tap Download anyway. Phones show this for apps that do not come from Google Play.",
    shot: <Dialog title="File might be harmful" text="Do you want to download AlignTraits.apk anyway?" left="Cancel" right="Download anyway" />,
  },
  { title: "Open the file", text: "Tap Open when it finishes. You can also find it in Files, then Downloads.", shot: <Dialog title="AlignTraits.apk" text="Download complete" right="Open" /> },
  {
    title: "Allow it once",
    text: "Your phone asks before it installs an app from your browser. Tap Settings, switch on Allow from this source, then go back.",
    shot: (
      <Dialog title="Install unknown apps" right="Go back">
        <div className={s.dialogRow}>
          <span>Allow from this source</span>
          <span className={s.switch} />
        </div>
      </Dialog>
    ),
  },
  { title: "Tap Install", text: "If Google Play Protect asks to scan the app, let it. Then open AlignTraits and sign in with the same email.", shot: <Dialog title="Do you want to install this app?" text="AlignTraits" left="Cancel" right="Install" /> },
];

const KNOW = [
  { icon: ShieldCheck, title: "Only download it here", text: "Get the file from aligntraits.com/app. We never send it on WhatsApp or Telegram." },
  { icon: RefreshCw, title: "When there is a new version", text: "The app tells you. Download it here again and install it on top. Your account stays." },
  { icon: User, title: "On an iPhone", text: "Use aligntraits.com in your browser for now." },
];

export default function GetApp() {
  useDocumentMeta(META);
  const { user } = useAuth();
  const [app, setApp] = useState<LatestApp | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getLatestApp()
      .then(setApp)
      .catch(() => setFailed(true));
  }, []);

  const apple = isApple();
  const ready = !!app?.offered;
  const meta = ready ? `Version ${app?.versionName} · ${mb(app?.size)} · ${androidName(app?.minSdk)}` : "";
  const note = failed
    ? "We could not load the download. Check your connection and refresh the page."
    : app && !ready
      ? "The app is not ready to download yet. Everything in it is also on aligntraits.com."
      : apple
        ? "The app is for Android phones. On an iPhone, use aligntraits.com in your browser for now."
        : "";

  return (
    <div className={`at-app ${s.page}`}>
      <header className={s.nav}>
        <Link to="/" aria-label="AlignTraits home">
          <img src={logo} alt="AlignTraits" />
        </Link>
        <nav className={s.navLinks} aria-label="Account">
          {user ? (
            <Link to="/dashboard" className={`${s.btn} ${s.navy}`}>
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={`${s.btn} ${s.line}`}>
                Sign in
              </Link>
              <Link to="/signup" className={`${s.btn} ${s.navy}`}>
                Create account
              </Link>
            </>
          )}
        </nav>
      </header>
      <main>
        <section className={s.hero}>
          <svg className={s.rings} width="900" height="520" viewBox="0 0 900 520" fill="none" aria-hidden="true">
            {[60, 105, 155, 215, 285, 370, 470].map((r, i) => (
              <circle key={r} cx={840} cy={50} r={r} stroke="#668CB6" strokeOpacity={0.5 - i * 0.06} />
            ))}
          </svg>
          <div className={s.heroIn}>
            <img src={appIcon} alt="" className={s.heroIcon} />
            <h1 className={s.heroTitle}>Get the AlignTraits app</h1>
            <p className={s.heroText}>Your chances, practice exams and closing dates on your phone. Free to download.</p>
            {note && (
              <p className={s.heroText} role="status" style={{ color: "#fff" }}>
                {note}
              </p>
            )}
            {ready && !apple && (
              <div className={`${s.heroIn} ${s.phoneOnlyWide}`}>
                <a href={appDownloadUrl()} className={`${s.btn} ${s.goldBtn}`}>
                  Download for Android
                </a>
                <p className={s.meta}>{meta}</p>
              </div>
            )}
            {ready && (
              <div className={s.deskOnly}>
                <div className={s.qr}>
                  <div className={s.code}>
                    <img src={appQr} width={140} height={140} alt="Code that opens aligntraits.com/app" />
                  </div>
                  <div>
                    <strong>Scan with your phone</strong>
                    <p>Open your phone's camera and point it here. The download page opens.</p>
                    <p className={s.meta}>{meta}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className={s.phone}>
            <img src={appHome} alt="The Home page of the AlignTraits app" width={585} height={1266} />
          </div>
        </section>
        <section className={s.body} aria-labelledby="install">
          <div>
            <h2 id="install" className={s.h2}>
              How to install it
            </h2>
            <p className={s.text}>It takes about two minutes. You only do step 3 once.</p>
          </div>
          <ol className={s.steps}>
            {STEPS.map((x, i) => (
              <li key={x.title} className={s.step}>
                <div className={s.shot} aria-hidden="true">
                  {x.shot}
                </div>
                <div className={s.stepText}>
                  <span className={s.num} aria-hidden="true">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className={s.h3}>{x.title}</h3>
                    <p className={s.text}>{x.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className={s.know}>
            <h3 className={s.h3}>Good to know</h3>
            <ul className={s.knowList}>
              {KNOW.map(({ icon: Icon, title, text }) => (
                <li key={title}>
                  <span className={s.tile} aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
    </div>
  );
}
