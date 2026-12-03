import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import { getPortalFlags, resolveFlag, type SchoolFlag } from "../../services/growth";

/* "Flagged by your ambassador" on the portal's Students page (approved 3 December 2026).
   Keep leaves the account in the school; Remove works like "Not our student?": the account
   leaves the school channel and any seat from the school's code comes back. Hidden when
   nothing is flagged. */
export default function FlaggedBox({ onRemoved }: { onRemoved: () => void }) {
  const [flags, setFlags] = useState<SchoolFlag[]>([]);
  const [busy, setBusy] = useState<string>("");
  useEffect(() => {
    getPortalFlags()
      .then(setFlags)
      .catch(() => setFlags([]));
  }, []);

  if (!flags.length) return null;
  const decide = async (f: SchoolFlag, decision: "keep" | "remove") => {
    setBusy(f.id + decision);
    try {
      toast.success(await resolveFlag(f.id, decision));
      setFlags((x) => x.filter((y) => y.id !== f.id));
      if (decision === "remove") onRemoved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <section aria-labelledby="flagged-title" className="flex flex-col gap-3 rounded-2xl border-2 border-[#F6C648] bg-white p-4">
      <h2 id="flagged-title" className="text-[16px] font-bold text-[#002650]">
        Flagged by your ambassador ({flags.length})
      </h2>
      {flags.map((f) => (
        <div key={f.id} className="flex flex-col gap-2.5 border-t border-[#EEF2F7] pt-3 first:border-t-0 first:pt-0">
          <div className="flex flex-col gap-1">
            <span className="text-[15px] font-semibold text-[#002650]">{f.name}</span>
            <span className="text-[13px] text-[#33669D]">
              {f.joinedBy} · {f.usedCode ? "used your school code" : "no school code"} · flagged {new Date(f.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </span>
            {f.reason && <span className="text-[14px] text-[#002650]">"{f.reason}"</span>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!!busy} onClick={() => decide(f, "keep")} className="h-11 rounded-[10px] border border-[#DBE4EE] bg-white text-[14px] font-semibold text-[#002650] disabled:opacity-60">
              Keep, they're ours
            </button>
            <button type="button" disabled={!!busy} onClick={() => decide(f, "remove")} className="h-11 rounded-[10px] bg-[#004085] text-[14px] font-bold text-white disabled:opacity-60">
              Remove from school
            </button>
          </div>
        </div>
      ))}
      <p className="text-[12px] leading-relaxed text-[#33669D]">Remove works like "Not our student?": they leave your school channel, and if they used your code, the seat comes back to you.</p>
    </section>
  );
}
