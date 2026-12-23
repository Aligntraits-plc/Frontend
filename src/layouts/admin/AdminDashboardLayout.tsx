import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/useAuth";
import Sidebar from "../../components/Admin/Sidebar";
import Header from "../../components/Admin/Header";
import SystemNotice from "../../components/Admin/SystemNotice";
import { getStaffDetails } from "../../services/roles";
import { PANEL } from "../../services/roles";
import ConnectionTrouble from "../../components/ConnectionTrouble";
import { isRefused, troubleOf, type Trouble } from "../../services/session";

/* The admin panel frame. It loads the signed-in account fresh on every visit, so a
   role change shows straight away, and sends people who are not admin panel staff
   to their own area (school counsellors to the school portal, students to their dashboard). */
export default function AdminDashboardLayout() {
  const { token, isAuthenticated, admin, setAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  // Not reachable: they stay signed in and see why (23 Dec 2026).
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [again, setAgain] = useState<{ done: () => void } | null>(null);
  const location = useLocation();

  useEffect(() => {
    if (!token) return;
    let alive = true;
    // Show what we had last time while the fresh copy loads.
    try {
      const cached = JSON.parse(localStorage.getItem("admin") || "null");
      if (cached?.role && !admin) setAdmin(cached);
    } catch {
      /* ignore a broken cache */
    }
    getStaffDetails()
      .then((d) => {
        if (!alive) return;
        setTrouble(null);
        const next = { ...d, username: d.username || [d.firstname, d.lastname].filter(Boolean).join(" "), image: null };
        setAdmin(next as any);
        try {
          localStorage.setItem("admin", JSON.stringify(next));
        } catch {
          /* storage can be unavailable */
        }
      })
      .catch((err) => alive && (isRefused(err) ? setFailed(true) : setTrouble(troubleOf(err))))
      .finally(() => again?.done());
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, again]);

  if (!(isAuthenticated && token)) return <Navigate to="/admin/login" state={{ from: location }} replace />;
  if (trouble && !admin) return <ConnectionTrouble kind={trouble} retry={() => new Promise<void>((done) => setAgain({ done }))} />;
  if (failed && !admin) return <Navigate to="/dashboard" replace />; // a student account, or the login ran out
  const role = (admin as any)?.role as string | undefined;
  // A counsellor's session doesn't open the admin panel, and doesn't send them to the school
  // portal either: they see the admin sign-in page (agreed 1 December 2026).
  if (role === "COUNSELLOR" || role === "UNIVERSITY") return <Navigate to="/admin/login" replace />;
  if (role && !PANEL.includes(role as any)) return <Navigate to="/dashboard" replace />;

  return (
    <div className="at-admin h-screen flex relative overflow-y-scroll bg-[#F9FAFB]">
      <Sidebar open={open} setOpen={setOpen} />
      <div className="flex-1 min-w-0 relative">
        <Header setOpen={setOpen} />
        {role === "SUPER_ADMIN" && <SystemNotice />}
        <Outlet />
      </div>
    </div>
  );
}
