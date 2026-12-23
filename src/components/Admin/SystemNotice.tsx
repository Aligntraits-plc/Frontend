import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getSystemNotice } from "../../services/system";

/* The red notice for super admins while emails are not going out: an alert email could not reach them. */
export default function SystemNotice() {
  const { pathname } = useLocation();
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getSystemNotice()
        .then((n) => alive && setNotice(n && n.title ? n : null))
        .catch(() => undefined);
    load();
    const t = setInterval(load, 5 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  if (!notice || pathname.startsWith("/admin/system")) return null;
  return (
    <div role="alert" className="mx-4 mt-4 flex max-w-[1160px] flex-col gap-2 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 sm:mx-5 sm:flex-row sm:items-center sm:justify-between xl:mx-6">
      <span className="text-[14px] leading-[21px] text-[#344054]">
        <strong className="text-[#B42318]">{notice.title}.</strong> {notice.text}
      </span>
      <Link to="/admin/system" className="inline-flex min-h-[44px] shrink-0 items-center text-[14px] font-bold text-[#004085] sm:min-h-0">
        Open System
      </Link>
    </div>
  );
}
