import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { FiCalendar, FiChevronDown, FiClipboard, FiKey, FiLogOut, FiLock, FiMenu, FiMessageSquare, FiSend, FiUsers, FiX } from "react-icons/fi";
import Logo from "../../assets/logo.svg";
import LogoReversed from "../../assets/brand/aligntraits-logo-reversed.svg";
import "../../styles/dashboard-brand.css";
import { useAuth } from "../../contexts/useAuth";
import { errorMessage, getStaffDetails, portalOverview, type PortalOverview } from "../../services/roles";
import { PortalContext } from "./PortalContext";
import { Loading } from "../../components/Admin/kit";
import ConnectionTrouble from "../../components/ConnectionTrouble";
import { isRefused, troubleOf, type Trouble } from "../../services/session";

const TABS = [
  { to: "/school-portal", label: "Students", end: true, icon: FiUsers, hint: "Your students and their matches" },
  { to: "/school-portal/invite", label: "Invite", icon: FiSend, hint: "Share the link or send emails" },
  { to: "/school-portal/seats", label: "Seats and code", icon: FiKey, hint: "Your school code and seats" },
  { to: "/school-portal/survey", label: "Run the survey", icon: FiClipboard, hint: "A survey link for any device" },
  { to: "/school-portal/community", label: "School channel", icon: FiMessageSquare, hint: "Messages to your students" },
  { to: "/school-portal/events", label: "Events", icon: FiCalendar, hint: "Exam dates and deadlines" },
];

/* The school portal for counsellors of a partner school. Everything here is about
   their own students only; the server checks that on every request. */
export default function PortalLayout() {
  const { token, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => {
    portalOverview()
      .then(setOverview)
      .catch((err) => setError(errorMessage(err, "We could not load your school.")));
  }, []);

  // Not reachable: they stay signed in and see why (23 Dec 2026). Any other refusal: sign in page.
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const loadRole = useCallback(
    () =>
      getStaffDetails()
        .then((d) => {
          setTrouble(null);
          setRole(d.role);
          if (d.role === "COUNSELLOR") refresh();
        })
        .catch((err) => (isRefused(err) ? setRole("NONE") : setTrouble(troubleOf(err)))),
    [refresh],
  );
  useEffect(() => {
    if (token) loadRole();
  }, [token, loadRole]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  // Close the phone menu when the page changes, and stop the page behind it from scrolling.
  useEffect(() => setDrawer(false), [location.pathname]);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const isOn = (t: (typeof TABS)[number]) =>
    t.end ? location.pathname === t.to || location.pathname.startsWith("/school-portal/students") : location.pathname.startsWith(t.to);
  const current = TABS.find(isOn)?.label || "My account";

  if (!(isAuthenticated && token)) return <Navigate to="/school-portal/login" state={{ from: location }} replace />;
  // Only counsellors use the portal. Anyone else signed in (admin staff or a student) sees the
  // portal sign-in page instead of being sent to another area (agreed 1 December 2026).
  if (trouble && !role) return <ConnectionTrouble kind={trouble} retry={loadRole} />;
  if (role && role !== "COUNSELLOR") return <Navigate to="/school-portal/login" replace />;

  const onLogout = async () => {
    try {
      await logout();
    } finally {
      try {
        localStorage.removeItem("admin");
      } catch {
        /* ignore */
      }
      window.location.href = "/school-portal/login";
    }
  };

  // The printable report has no frame around it.
  if (location.pathname.endsWith("/report")) {
    return (
      <PortalContext.Provider value={{ overview, refresh }}>
        <Outlet />
      </PortalContext.Provider>
    );
  }

  return (
    <PortalContext.Provider value={{ overview, refresh }}>
      <div className="at-app min-h-screen bg-[#F2F5F9] md:flex" style={{ fontFamily: "'AT Inter', Inter, system-ui, sans-serif" }}>
        {/* Side menu on tablets and computers. Phones use the menu button instead. */}
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col bg-[#004085] text-white md:flex lg:w-[264px]" aria-label="School portal menu">
          <div className="px-5 pb-4 pt-6">
            <img src={LogoReversed} alt="AlignTraits" className="w-[150px]" />
            <p className="mt-3 line-clamp-2 text-[14px] font-semibold leading-5 text-white/90">{overview?.school.name || "School portal"}</p>
            <p className="mt-0.5 text-[12px] text-white/60">Counsellor portal</p>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 pb-3" aria-label="School portal">
            {TABS.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                end={t.end}
                className={() =>
                  `mb-1 flex min-h-[48px] items-center gap-3 rounded-xl px-3 py-2 text-[15px] font-semibold transition-colors ${
                    isOn(t) ? "bg-white !text-[#004085]" : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <t.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 truncate">{t.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-white/15 p-3">
            <NavLink
              to="/school-portal/account"
              className={({ isActive }) =>
                `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[14px] font-semibold ${isActive ? "bg-white !text-[#004085]" : "text-white/85 hover:bg-white/10 hover:text-white"}`
              }
            >
              <FiLock className="h-5 w-5" aria-hidden="true" /> My account
            </NavLink>
            <button type="button" onClick={onLogout} className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-white/85 hover:bg-white/10 hover:text-white">
              <FiLogOut className="h-5 w-5" aria-hidden="true" /> Log out
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-[#E4E9F0] bg-white">
            <div className="flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                aria-label="Open menu"
                aria-expanded={drawer}
                className="-ml-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#002650] hover:bg-[#F2F4F7] md:hidden"
              >
                <FiMenu className="h-6 w-6" aria-hidden="true" />
              </button>
              <img src={Logo} alt="AlignTraits" className="w-[108px] shrink-0 sm:w-[136px] md:hidden" />
              <span className="hidden h-6 w-px bg-[#E4E9F0] sm:block md:hidden" aria-hidden="true" />
              <p className="min-w-0 flex-1 truncate text-[14px] font-semibold text-[#002650] md:hidden">{overview?.school.name || "School portal"}</p>
              <h1 className="hidden min-w-0 flex-1 truncate text-[18px] font-bold text-[#002650] md:block">{current}</h1>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenu((v) => !v)}
                  aria-expanded={menu}
                  className="flex items-center gap-2 rounded-full border border-[#E4E9F0] py-1 pl-1 pr-2 hover:bg-[#F9FAFB]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#004085] text-[13px] font-bold text-white" aria-hidden="true">
                    {(overview?.me.name || "C").slice(0, 1)}
                  </span>
                  <span className="hidden max-w-[160px] truncate text-[13px] font-semibold text-[#344054] lg:block">{overview?.me.name}</span>
                  <span className="sr-only">Account menu</span>
                  <FiChevronDown className="text-[#475467]" aria-hidden="true" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-[240px] rounded-xl border border-[#E4E9F0] bg-white p-2 shadow-lg">
                    <div className="px-3 py-2">
                      <p className="truncate text-[14px] font-semibold text-[#101828]">{overview?.me.name}</p>
                      <p className="truncate text-[12px] text-[#667085]">{overview?.me.email}</p>
                    </div>
                    <NavLink to="/school-portal/account" onClick={() => setMenu(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] text-[#344054] hover:bg-[#F2F4F7]">
                      <FiLock aria-hidden="true" /> Password
                    </NavLink>
                    <button type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-[14px] text-[#B42318] hover:bg-[#FEF3F2]">
                      <FiLogOut aria-hidden="true" /> Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
            <p className="border-t border-[#F2F4F7] px-4 py-2 text-[13px] font-semibold text-[#475467] md:hidden">{current}</p>
          </header>
          <main className="mx-auto max-w-[1180px] px-4 py-5 sm:px-6 sm:py-6">
            {error ? <p className="rounded-xl bg-[#FEF3F2] p-4 text-[14px] text-[#B42318]">{error}</p> : !role ? <Loading /> : <Outlet />}
          </main>
        </div>
        {drawer && (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="School portal menu">
            <button type="button" className="absolute inset-0 bg-[#002650]/50" aria-label="Close menu" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[86%] max-w-[320px] flex-col bg-white shadow-xl">
              <div className="flex items-center justify-between gap-3 border-b border-[#E4E9F0] px-4 py-3">
                <div className="min-w-0">
                  <img src={Logo} alt="AlignTraits" className="w-[112px]" />
                  <p className="mt-1 truncate text-[13px] font-semibold text-[#002650]">{overview?.school.name || "School portal"}</p>
                </div>
                <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#344054] hover:bg-[#F2F4F7]">
                  <FiX className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto p-3" aria-label="School portal">
                {TABS.map((t) => (
                  <NavLink
                    key={t.to}
                    to={t.to}
                    end={t.end}
                    onClick={() => setDrawer(false)}
                    className={() =>
                      `mb-1 flex min-h-[56px] items-center gap-3 rounded-xl px-3 py-2 ${
                        isOn(t) ? "bg-[#004085] !text-white" : "text-[#344054] hover:bg-[#F2F4F7]"
                      }`
                    }
                  >
                    <t.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-[15px] font-semibold leading-5">{t.label}</span>
                      <span className="block truncate text-[12px] leading-4 opacity-80">{t.hint}</span>
                    </span>
                  </NavLink>
                ))}
              </nav>
              <div className="border-t border-[#E4E9F0] p-3">
                <NavLink to="/school-portal/account" onClick={() => setDrawer(false)} className="flex min-h-[48px] items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-[#344054] hover:bg-[#F2F4F7]">
                  <FiLock className="h-5 w-5" aria-hidden="true" /> My account
                </NavLink>
                <button type="button" onClick={onLogout} className="flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-[15px] font-semibold text-[#B42318] hover:bg-[#FEF3F2]">
                  <FiLogOut className="h-5 w-5" aria-hidden="true" /> Log out
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalContext.Provider>
  );
}
