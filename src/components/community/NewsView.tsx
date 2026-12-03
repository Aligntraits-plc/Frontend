import { useEffect, useState } from "react";
import { useAuth } from "../../contexts/useAuth";
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { getNewsItem, TOPIC_LABEL, type NewsItem } from "../../services/growth";
import { errorMessage } from "../../services/roles";

/* One news story's summary on AlignTraits (approved 3 December 2026). The summary is
   written by an admin in our own words; the full story opens on the publisher's site. */

const longDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "");

export default function NewsView() {
  const { id = "" } = useParams();
  const [n, setN] = useState<NewsItem | null>(null);
  const [error, setError] = useState("");
  const { setPageDesc } = useAuth();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setPageDesc({ title: "Community", desc: "" }), []);
  useEffect(() => {
    getNewsItem(id)
      .then(setN)
      .catch((err) => setError(errorMessage(err, "We could not open this story.")));
  }, [id]);

  const back = (
    <Link to="/dashboard/community" className="inline-flex items-center gap-1 self-start text-sm font-semibold text-[#0071ED] no-underline">
      <ChevronLeft size={18} aria-hidden="true" /> Back to Community
    </Link>
  );
  if (error)
    return (
      <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4 px-4 py-6">
        {back}
        <p className="m-0 rounded-2xl border border-[#DBE4EE] bg-white p-6 text-[#002650]">{error}</p>
      </div>
    );
  if (!n) return <p className="px-4 py-6 text-sm text-[#33669D]">Loading...</p>;

  return (
    <article className="mx-auto flex w-full max-w-[680px] flex-col gap-4 px-4 pb-24 pt-6 text-[#002650]">
      {back}
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-[#FEF6DD] px-2.5 py-0.5 text-xs font-bold text-[#6B4E00]">{TOPIC_LABEL[n.topic] || "Education"}</span>
        <span className="text-[13px] text-[#33669D]">{longDate(n.date)}</span>
      </div>
      <h1 className="m-0 font-['Fira_Sans',sans-serif] text-[24px] font-bold leading-tight sm:text-[28px]">{n.title}</h1>
      <p className="m-0 text-sm text-[#33669D]">Source: {n.source}</p>
      <section aria-label="Summary" className="flex flex-col gap-3 text-base leading-relaxed">
        {n.summary
          .split(/\n{2,}/)
          .filter(Boolean)
          .map((p, i) => (
            <p key={i} className="m-0">
              {p}
            </p>
          ))}
      </section>
      {n.action && (
        <div className="flex flex-col gap-1 rounded-xl bg-[#F2F5F9] p-3.5">
          <span className="text-sm font-bold">What to do</span>
          <span className="text-sm leading-normal">{n.action}</span>
        </div>
      )}
      <a href={n.url} target="_blank" rel="noopener noreferrer" className="flex h-[52px] items-center justify-center gap-2 rounded-xl bg-[#004085] text-[15px] font-bold text-white no-underline">
        Read the full story on {n.source.split(",")[0]} <ExternalLink size={16} aria-hidden="true" />
      </a>
      <p className="m-0 text-xs leading-normal text-[#33669D]">Summary written by AlignTraits. The full story belongs to its publisher and opens on their site.</p>
    </article>
  );
}
