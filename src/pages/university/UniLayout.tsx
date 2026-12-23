import { useCallback, useEffect, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { FiBookOpen, FiCreditCard, FiGrid, FiInbox, FiLock, FiLogOut, FiMenu, FiUsers, FiX, FiEye } from "react-icons/fi";
import Logo from "../../assets/logo.svg";
import { useAuth } from "../../contexts/useAuth";
import { errorMessage, getStaffDetails } from "../../services/roles";
import { getUniMe, type UniMe } from "../../services/university";
import { Loading } from "../../components/Admin/kit";
import { UniContext } from "./UniContext";
import ConnectionTrouble from "../../components/ConnectionTrouble";
import { isRefused, troubleOf, type Trouble } from "../../services/session";

/* The university portal (designs 4 to 6, built 5 December 2026): a white side menu with the
   page in navy, the university's own data only. Phones get a menu button. */
const TABS = [
  { to: "/university", label: "Overview", end: true, icon: FiGrid },
  { to: "/university/applicants", label: "Applicants", icon: FiInbox, badge: true },
  { to: "/university/reached", label: "Students reached", icon: FiEye },
  { to: "/university/courses", label: "Courses", icon: FiBookOpen },
  { to: "/university/plan", label: "Plan", icon: FiCreditCard },
  { to: "/university/team", label: "Team", icon: FiUsers },
];

export default function UniLayout() {
  const { token, isAuthenticated, logout } = useAuth();
  const location = useLocation();
  const [role, setRole] = useState<string | null>(null);
  const [me, setMe] = useState<UniMe | null>(null);
  const [error, setError] = useState("");
  const [drawer, setDrawer] = useState(false);

  const refresh = useCallback(() => {
    getUniMe()
      .then(setMe)
      .catch((err) => setError(errorMessage(err, "We could not load your university.")));
  }, []);
  // Not reachable: they stay signed in and see why (23 Dec 2026). Any other refusal: sign in page.
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const loadRole = useCallback(
    () =>
      getStaffDetails()
        .then((d) => {
          setTrouble(null);
          setRole(d.role);
          if (d.role === "UNIVERSITY") refresh();
        })
        .catch((err) => (isRefused(err) ? setRole("NONE") : setTrouble(troubleOf(err)))),
    [refresh],
  );
  useEffect(() => {
    if (token) loadRole();
  }, [token, loadRole]);
  useEffect(() => setDrawer(false), [location.pathname]);

  if (!(isAuthenticated && token)) return <Navigate to="/university/login" state={{ from: location }} replace />;
  if (trouble && !role) return <ConnectionTrouble kind={trouble} retry={loadRole} />;
  if (role && role !== "UNIVERSITY") return <Navigate to="/university/login" replace />;

  const onLogout = async () => {
    try {
      await logout();
    } finally {
      try {
        localStorage.removeItem("admin");
      } catch {
        /* ignore */
      }
      window.location.href = "/university/login";
    }
  };

  const nav = (
    <>
      {TABS.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) =>
            `flex min-h-[44px] items-center justify-between gap-3 rounded-lg px-3 text-[15px] font-semibold no-underline ${isActive ? "bg-[#004085] !text-white" : "text-[#344054] hover:bg-[#F2F4F7]"}`
          }
        >
          <span className="flex items-center gap-3">
            <t.icon className="h-[18px] w-[18px]" aria-hidden="true" />
            {t.label}
          </span>
          {t.badge && me && me.newApplicants > 0 && <span className="rounded-full bg-[#FEF3F2] px-2 py-px text-xs text-[#B42318]">{me.newApplicants} new</span>}
        </NavLink>
      ))}
      <div className="mt-auto flex flex-col gap-1 border-t border-[#EAECF0] pt-3">
        <NavLink to="/university/account" className={({ isActive }) => `flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-[14px] font-semibold no-underline ${isActive ? "bg-[#004085] !text-white" : "text-[#344054] hover:bg-[#F2F4F7]"}`}>
          <FiLock aria-hidden="true" /> My account
        </NavLink>
        <button type="button" onClick={onLogout} className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-left text-[14px] font-semibold text-[#344054] hover:bg-[#F2F4F7]">
          <FiLogOut aria-hidden="true" /> Log out
        </button>
      </div>
    </>
  );
  const brand = (
    <div className="flex flex-col gap-1 px-2 pb-4">
      <img src={Logo} alt="AlignTraits" className="w-[140px]" />
      <span className="text-[13px] text-[#475467]">for universities</span>
      {me && <span className="mt-2 line-clamp-2 text-[14px] font-semibold text-[#101828]">{me.university.name}</span>}
    </div>
  );

  return (
    <UniContext.Provider value={{ me, refresh }}>
      <div className="min-h-screen bg-[#F9FAFB] text-[#101828] md:flex" style={{ fontFamily: "'AT Inter', Inter, system-ui, sans-serif" }}>
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col gap-1 border-r border-[#EAECF0] bg-white px-4 py-6 md:flex" aria-label="University menu">
          {brand}
          <nav className="flex flex-1 flex-col gap-1" aria-label="University portal">
            {nav}
          </nav>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-[#EAECF0] bg-white px-3 py-2 md:hidden">
            <button type="button" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-[#F2F4F7]">
              <FiMenu className="h-6 w-6" aria-hidden="true" />
            </button>
            <img src={Logo} alt="AlignTraits" className="w-[110px]" />
            <span className="min-w-0 flex-1 truncate text-right text-[13px] font-semibold">{me?.university.name}</span>
          </header>
          <main className="mx-auto flex max-w-[1180px] flex-col gap-5 px-4 py-6 sm:px-7">{error ? <p className="rounded-xl bg-[#FEF3F2] p-4 text-[14px] text-[#B42318]">{error}</p> : !me ? <Loading /> : <Outlet />}</main>
        </div>
        {drawer && (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="University menu">
            <button type="button" className="absolute inset-0 bg-[#101828]/50" aria-label="Close menu" onClick={() => setDrawer(false)} />
            <div className="absolute inset-y-0 left-0 flex w-[84%] max-w-[300px] flex-col gap-1 bg-white px-4 py-5 shadow-xl">
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close menu" className="mb-2 flex h-11 w-11 items-center justify-center self-end rounded-lg hover:bg-[#F2F4F7]">
                <FiX className="h-6 w-6" aria-hidden="true" />
              </button>
              {brand}
              <nav className="flex flex-1 flex-col gap-1" aria-label="University portal">
                {nav}
              </nav>
            </div>
          </div>
        )}
      </div>
    </UniContext.Provider>
  );
}
