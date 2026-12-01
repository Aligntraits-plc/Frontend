import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { FaWhatsapp } from "react-icons/fa";
import { Copy, Info, X } from "lucide-react";
import { errorMessage, getParentLink } from "../../services/roles";
import h from "../home/Home.module.css";

/*
  "Share with a parent": makes the student's private report link (it works for 30 days)
  and offers WhatsApp or copy. Used on the dashboard, the career report and the locked
  course page ("Ask a parent to unlock it").
*/
export default function ShareDialog({ onClose }: { onClose: () => void }) {
  const [link, setLink] = useState<{ link: string; days: number; whatsappText: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getParentLink()
      .then(setLink)
      .catch((err) => setError(errorMessage(err)));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const copy = async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.link);
      toast.success("Link copied");
    } catch {
      toast.info(link.link);
    }
  };
  return (
    <div className={h.modalBack} onClick={onClose}>
      <div className={h.modal} role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <h2 id="share-title" className={h.modalTitle}>
            Share your report with your parents
          </h2>
          <button type="button" className={h.iconBtn} onClick={onClose} aria-label="Close">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p style={{ margin: 0, color: "var(--at-slate)", fontSize: 15, lineHeight: 1.55 }}>
          They can open it without an account. It shows your personality report, your careers, your three options, why each one fits and what year one costs.
        </p>
        {error ? (
          <p style={{ color: "var(--at-error)" }}>{error}</p>
        ) : !link ? (
          <p style={{ color: "var(--at-slate)" }}>Making your link...</p>
        ) : (
          <>
            <a className={h.wa} href={`https://wa.me/?text=${encodeURIComponent(link.whatsappText)}`} target="_blank" rel="noopener noreferrer">
              <FaWhatsapp size={20} aria-hidden="true" /> Send on WhatsApp
            </a>
            <div className={h.linkBox}>
              <span>{link.link}</span>
              <button type="button" className={h.iconBtn} onClick={copy} aria-label="Copy link">
                <Copy size={16} aria-hidden="true" />
              </button>
            </div>
            <a className={h.ghost} style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }} href={link.link} target="_blank" rel="noopener noreferrer">
              Preview the report
            </a>
            <p style={{ margin: 0, display: "flex", gap: 8, color: "var(--at-slate)", fontSize: 13 }}>
              <Info size={15} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} /> The link works for {link.days} days. Anyone with it can see the report, so only send it to your family.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
