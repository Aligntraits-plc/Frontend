import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Newspaper } from "lucide-react";
import { getEvents, type CommunityEvent } from "../../services/community";
import { getLatestNews, TOPIC_LABEL, type NewsItem } from "../../services/growth";
import { KIND, dayNumber, placeLabel, relativeWhen, timeRange, weekdayShort } from "./eventUtils";
import s from "./Community.module.css";
import ui from "./ui.module.css";

/* Community "Next up" as a swipe row (approved design, 3 December 2026): up to 3 upcoming
   events and up to 3 news items from the last 30 days, alternating event, news, event, news
   (Tosin, 5 December 2026). When one kind runs out, the rest of the other follows. A news
   card opens its summary on AlignTraits (/dashboard/community/news/:id). Nothing else on the page moves.
   `fallback` is the existing single next-event card, shown while this loads or if it fails. */

/** a1, b1, a2, b2, ... then whatever is left of the longer list. */
export function interleave<T>(a: T[], b: T[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (i < a.length) out.push(a[i]);
    if (i < b.length) out.push(b[i]);
  }
  return out;
}

const shortDate = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");

export default function NextUpCarousel({ fallback }: { fallback: React.ReactNode }) {
  const [events, setEvents] = useState<CommunityEvent[] | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [active, setActive] = useState(0);
  const row = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    Promise.allSettled([getEvents({ from: new Date().toISOString() }), getLatestNews()]).then(([ev, nw]) => {
      if (!live) return;
      const upcoming =
        ev.status === "fulfilled"
          ? ev.value.events
              .filter((e) => e.status === "SCHEDULED" && new Date(e.endsAt || e.startsAt).getTime() > Date.now())
              .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
              .slice(0, 3)
          : [];
      setEvents(upcoming);
      setNews(nw.status === "fulfilled" ? nw.value.slice(0, 3) : []);
    });
    return () => {
      live = false;
    };
  }, []);

  const count = (events?.length ?? 0) + news.length;
  if (events === null || count === 0) return <>{fallback}</>;

  const onScroll = () => {
    const el = row.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth + 12;
    setActive(Math.min(count - 1, Math.round(el.scrollLeft / w)));
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div
        ref={row}
        onScroll={onScroll}
        role="region"
        aria-label="Events and news, swipe for more"
        tabIndex={0}
        className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {interleave(
          events.map((e) => (
            <article key={e.id} className={`${s.nextCard} !flex-col !items-stretch w-[86%] max-w-[340px] flex-none snap-start`}>
              <div className="flex items-center gap-3">
                <div className={s.dateTile} aria-hidden="true">
                  <span>{weekdayShort(e.startsAt)}</span>
                  <span>{dayNumber(e.startsAt)}</span>
                </div>
                <div className={s.nextBody}>
                  <div className={s.nextChips}>
                    <span className={ui[KIND[e.kind].tone]}>{KIND[e.kind].label}</span>
                    {e.reminded && <span className={ui.going}>Reminder set</span>}
                  </div>
                  <p className={s.nextTitle}>{e.title}</p>
                </div>
              </div>
              <p className={s.nextMeta}>
                {relativeWhen(e).replace(/^./, (c) => c.toUpperCase())} · {timeRange(e)} · {placeLabel(e)}
              </p>
              <Link to={`/dashboard/community/events?event=${e.id}`} className={`${ui.primary} justify-center`}>
                See details
              </Link>
            </article>
          )),
          news.map((n) => (
            <article key={n.id} className={`${s.nextCard} !flex-col !items-stretch w-[86%] max-w-[340px] flex-none snap-start`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF6DD] px-2.5 py-0.5 text-xs font-bold text-[#6B4E00]">
                  <Newspaper size={12} aria-hidden="true" />
                  News
                </span>
                <span className="text-xs text-[#33669D]">
                  {TOPIC_LABEL[n.topic] || "Education"} · {shortDate(n.date)}
                </span>
              </div>
              <p className={`${s.nextTitle} !mt-0`}>{n.title}</p>
              <p className={s.nextMeta}>Source: {n.source}</p>
              <Link to={`/dashboard/community/news/${n.id}`} className={`${ui.secondary} justify-center`}>
                Read summary
              </Link>
            </article>
          )),
        )}
      </div>
      {count > 1 && (
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === active ? "w-[18px] bg-[#004085]" : "w-1.5 bg-[#99B3CE]"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
