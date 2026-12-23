import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useAuth } from "../../contexts/useAuth";
import { removeProfilePhoto, saveProfilePhoto, showPhotoInCommunity, type ProfilePhoto } from "../../services/settings";
import { Toggle } from "./parts";
import s from "./Settings.module.css";
import p from "./Photo.module.css";

/*
  Settings, Profile: the student's photo (23 Dec 2026, approved design).
  Add, fit, change or remove it. It takes the place of the initials in the top bar and menu,
  and in Community while "Show my photo in Community" is on.
*/

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const OUT = 640; // saved size, in pixels
const MAX_ZOOM = 4;

const message = (e: unknown, fallback: string) => (e as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback;

export default function PhotoSection({ photo, initials, onChange }: { photo?: ProfilePhoto; initials: string; onChange: (next: ProfilePhoto) => void }) {
  const { setUser } = useAuth();
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "remove" | "toggle">("");
  const [error, setError] = useState("");
  const [said, setSaid] = useState("");
  const file = useRef<HTMLInputElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const url = photo?.url || null;

  useEffect(() => () => void (picked && URL.revokeObjectURL(picked)), [picked]);

  // The menu, top bar and settings page read the photo from the signed in user.
  const keep = (next: ProfilePhoto) => {
    onChange(next);
    setUser((u) => (u ? ({ ...u, image: next.url } as typeof u) : u));
    try {
      const saved = JSON.parse(localStorage.getItem("user") || "null");
      if (saved) localStorage.setItem("user", JSON.stringify({ ...saved, image: next.url }));
    } catch {
      /* storage is off: the page still updates */
    }
  };

  const choose = () => file.current?.click();
  const onFile = (f?: File) => {
    if (file.current) file.current.value = "";
    if (!f) return;
    setSaid("");
    if (!TYPES.includes(f.type)) return setError("Choose a JPG or PNG photo.");
    if (f.size > 25 * 1024 * 1024) return setError("That photo is too big. Choose a smaller one.");
    setError("");
    setPicked(URL.createObjectURL(f));
  };
  const close = useCallback(() => {
    setPicked(null);
    setTimeout(() => opener.current?.focus(), 0);
  }, []);

  const remove = async () => {
    setBusy("remove");
    setError("");
    setSaid("");
    try {
      keep(await removeProfilePhoto());
      setSaid("Photo removed.");
      setTimeout(() => opener.current?.focus(), 0);
    } catch (e) {
      setError(message(e, "Your photo could not be removed. Please try again."));
    } finally {
      setBusy("");
    }
  };
  const toggle = async (show: boolean) => {
    if (!photo || busy) return;
    setBusy("toggle");
    setError("");
    onChange({ ...photo, inCommunity: show });
    try {
      onChange(await showPhotoInCommunity(show));
    } catch (e) {
      onChange(photo);
      setError(message(e, "That could not be changed. Please try again."));
    } finally {
      setBusy("");
    }
  };

  return (
    <section className={s.section} aria-labelledby="pf-photo-title">
      <div className={p.row}>
        <div className={p.top}>
          <span className={p.avatar} aria-hidden="true">
            {url ? <img src={url} alt="" /> : initials}
          </span>
          <div className={p.words}>
            <h3 className={s.h2} id="pf-photo-title">
              Profile photo
            </h3>
            <p className={p.hint}>{url ? "JPG or PNG, up to 5 MB." : "JPG or PNG, up to 5 MB. Other students see it in Community. You can turn that off."}</p>
          </div>
        </div>
        <div className={p.actions}>
          <button type="button" ref={opener} className={url ? p.second : p.main} onClick={choose} disabled={busy === "remove"}>
            {url ? "Change photo" : "Add a photo"}
          </button>
          {url && (
            <button type="button" className={p.remove} onClick={remove} disabled={busy === "remove"}>
              {busy === "remove" ? "Removing…" : "Remove"}
            </button>
          )}
        </div>
      </div>
      <input ref={file} type="file" accept={TYPES.join(",")} hidden aria-label="Choose a profile photo" onChange={(e) => onFile(e.target.files?.[0])} />
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <span className="sr-only" role="status">
        {said}
      </span>
      {url && (
        <div className={s.toggleRow}>
          <span>Show my photo in Community</span>
          <Toggle checked={!!photo?.inCommunity} onChange={toggle} label="Show my photo in Community" />
        </div>
      )}
      {picked && (
        <FitDialog
          key={picked}
          src={picked}
          onClose={close}
          onAnother={choose}
          onUnreadable={() => {
            close();
            setError("We could not read that photo. Try another one, JPG or PNG.");
          }}
          onSaved={(next) => {
            keep(next);
            setSaid("Photo saved.");
            close();
          }}
        />
      )}
    </section>
  );
}

function FitDialog({ src, onClose, onAnother, onSaved, onUnreadable }: { src: string; onClose: () => void; onAnother: () => void; onSaved: (p: ProfilePhoto) => void; onUnreadable: () => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [circle, setCircle] = useState(252);
  const [zoom, setZoom] = useState(1);
  const [at, setAt] = useState({ x: 0, y: 0 }); // how far the photo has moved from the middle, in circles
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const measure = () => stage.current && setCircle(Math.round(Math.min(stage.current.clientWidth, stage.current.clientHeight) * 0.84));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  useEffect(() => {
    dialog.current?.focus();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => void (document.body.style.overflow = before);
  }, []);

  // At zoom 1 the photo's short side fills the circle.
  const short = size ? Math.min(size.w, size.h) : 1;
  const w = size ? (size.w / short) * zoom : 1; // in circles
  const h = size ? (size.h / short) * zoom : 1;
  // The circle always stays inside the photo.
  const hold = (x: number, y: number, z = zoom) => {
    const mx = Math.max(0, ((size ? size.w / short : 1) * z - 1) / 2);
    const my = Math.max(0, ((size ? size.h / short : 1) * z - 1) / 2);
    return { x: Math.min(mx, Math.max(-mx, x)), y: Math.min(my, Math.max(-my, y)) };
  };
  const zoomTo = (z: number) => {
    const next = Math.min(MAX_ZOOM, Math.max(1, z));
    setAt((a) => hold((a.x * next) / zoom, (a.y * next) / zoom, next));
    setZoom(next);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && !busy) return onClose();
    if (e.key !== "Tab" || !dialog.current) return;
    const items = [...dialog.current.querySelectorAll<HTMLElement>("button:not(:disabled), input, [tabindex='0']")];
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  const onArrows = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-0.04, 0], ArrowRight: [0.04, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04] }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((a) => hold(a.x + step[0], a.y + step[1]));
  };

  const save = async () => {
    if (!size || !img.current) return;
    setBusy(true);
    setError("");
    try {
      const side = short / zoom; // the circle, in the photo's own pixels
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = OUT;
      const g = canvas.getContext("2d");
      if (!g) throw new Error("no canvas");
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, OUT, OUT);
      g.imageSmoothingQuality = "high";
      g.drawImage(img.current, size.w / 2 - side / 2 - at.x * side, size.h / 2 - side / 2 - at.y * side, side, side, 0, 0, OUT, OUT);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
      if (!blob) throw new Error("no photo");
      onSaved(await saveProfilePhoto(blob));
    } catch (e) {
      setError(message(e, "Your photo could not be saved. Check your connection and try again."));
      setBusy(false);
    }
  };

  return (
    <div className={p.overlay} onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div ref={dialog} className={p.dialog} role="dialog" aria-modal="true" aria-labelledby="fit-title" tabIndex={-1} onKeyDown={onKey}>
        <div className={p.dialogHead}>
          <h3 id="fit-title">Fit your photo</h3>
          <button type="button" className={p.close} onClick={onClose} disabled={busy} aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div
          ref={stage}
          className={p.stage}
          tabIndex={0}
          role="group"
          aria-label="Your photo. Use the arrow keys to move it."
          onKeyDown={onArrows}
          onPointerDown={(e) => {
            if (busy || drag.current) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            const dx = (e.clientX - d.x) / circle;
            const dy = (e.clientY - d.y) / circle;
            drag.current = { id: d.id, x: e.clientX, y: e.clientY };
            setAt((a) => hold(a.x + dx, a.y + dy));
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <img
            ref={img}
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth || 1, h: e.currentTarget.naturalHeight || 1 })}
            onError={onUnreadable}
            style={{ width: w * circle, height: h * circle, transform: `translate(calc(-50% + ${at.x * circle}px), calc(-50% + ${at.y * circle}px))`, visibility: size ? "visible" : "hidden" }}
          />
          <span className={p.ring} style={{ width: circle, height: circle }} aria-hidden="true" />
        </div>
        <p className={p.tip}>Drag to move. Slide to zoom.</p>
        <input
          type="range"
          className={`${s.range} ${p.zoom}`}
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          disabled={busy}
          aria-label="Zoom"
          style={{ ["--fill" as string]: `${((zoom - 1) / (MAX_ZOOM - 1)) * 100}%` }}
          onChange={(e) => zoomTo(Number(e.target.value))}
        />
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}
        <div className={p.dialogActions}>
          <button type="button" className={p.main} onClick={save} disabled={busy || !size}>
            {busy ? "Saving…" : "Save photo"}
          </button>
          <button type="button" className={p.second} onClick={onAnother} disabled={busy}>
            Choose another
          </button>
        </div>
      </div>
    </div>
  );
}
