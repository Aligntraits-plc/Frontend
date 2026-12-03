import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import {
  fetchNewsNow,
  getAdminNews,
  publishNews,
  saveNewsSource,
  setNewsStatus,
  TOPIC_LABEL,
  type NewsItem,
  type NewsSource,
} from "../../services/growth";
import { Btn, Card, CardTitle, Empty, ErrorNote, Field, Loading, inputClass } from "./kit";

/* Admin, Community, News (approved design, 3 December 2026). Headlines come in from the
   approved sources every 6 hours. Nothing reaches students until an admin writes a summary
   in our own words and presses Publish. Published items hide from the carousel after 30 days. */

type Data = Awaited<ReturnType<typeof getAdminNews>>;
const day = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "");
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export default function NewsTab({ onCount }: { onCount: (n: number) => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [fetching, setFetching] = useState(false);
  const [source, setSource] = useState({ name: "", feedUrl: "", topic: "education" });

  const load = () =>
    getAdminNews()
      .then((d) => {
        setData(d);
        onCount(d.pending.length);
      })
      .catch((err) => setError(errorMessage(err)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async (fn: () => Promise<string>) => {
    try {
      toast.success(await fn());
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <Card>
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-semibold text-[#101828]">Waiting for a yes ({data.pending.length})</h2>
              <p className="mt-1 text-[13px] text-[#667085]">
                Fetched every 6 hours from the approved sources, about education, careers and some tech. Students see only what you publish, with the summary you approve.
              </p>
            </div>
            <Btn tone="secondary" small busy={fetching} onClick={async () => { setFetching(true); await run(fetchNewsNow); setFetching(false); }}>
              Fetch now
            </Btn>
          </div>
          {data.pending.length === 0 ? (
            <Empty title="Nothing waiting">New headlines from the sources appear here.</Empty>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {data.pending.map((n) => (
                <PendingItem key={n.id} item={n} onDone={load} />
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle hint="Shown in the Community carousel for 30 days from the story's date.">Published ({data.published.length})</CardTitle>
          {data.published.length === 0 ? (
            <p className="text-[14px] text-[#667085]">Nothing published yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {data.published.map((n) => (
                <li key={n.id} className="flex flex-col gap-2 border-t border-[#EAECF0] py-3 first:border-t-0 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-[#101828]">{n.title}</p>
                    <p className="text-[13px] text-[#667085]">
                      {n.source} · {TOPIC_LABEL[n.topic] || n.topic} · {day(n.date)}
                    </p>
                  </div>
                  <Btn tone="secondary" small onClick={() => run(() => setNewsStatus(n.id, "pending"))}>
                    Unpublish
                  </Btn>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle hint="Only official bodies and education desks you trust. Fake JAMB news is common, so nothing is published automatically.">Approved sources</CardTitle>
        <ul className="m-0 flex list-none flex-col p-0">
          {data.sources.map((s) => (
            <SourceRow key={s.id} s={s} onChange={(body) => run(() => saveNewsSource({ id: s.id, ...body }))} />
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-2.5 border-t border-[#EAECF0] pt-4">
          <p className="text-[14px] font-semibold text-[#101828]">Add a source</p>
          <Field label="Name">
            <input className={inputClass} value={source.name} onChange={(e) => setSource({ ...source, name: e.target.value })} placeholder="JAMB news" />
          </Field>
          <Field label="RSS feed address" hint="Most news sites have one. It usually ends in /feed or .rss">
            <input className={inputClass} value={source.feedUrl} onChange={(e) => setSource({ ...source, feedUrl: e.target.value })} placeholder="https://..." />
          </Field>
          <Field label="Topic">
            <select className={inputClass} value={source.topic} onChange={(e) => setSource({ ...source, topic: e.target.value })}>
              <option value="education">Education</option>
              <option value="careers">Careers</option>
              <option value="tech">Tech (only stories about students, skills or jobs are kept)</option>
            </select>
          </Field>
          <Btn
            tone="secondary"
            disabled={!source.name || !source.feedUrl}
            onClick={() =>
              run(async () => {
                const m = await saveNewsSource(source);
                setSource({ name: "", feedUrl: "", topic: "education" });
                return m;
              })
            }
          >
            Add source
          </Btn>
        </div>
      </Card>
    </div>
  );
}

function SourceRow({ s, onChange }: { s: NewsSource; onChange: (body: Partial<NewsSource>) => void }) {
  return (
    <li className="flex flex-col gap-1 border-t border-[#EAECF0] py-2.5 first:border-t-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[14px] font-medium text-[#101828]">{s.name}</span>
        <button type="button" onClick={() => onChange({ active: !s.active })} className={`text-[13px] font-semibold ${s.active ? "text-[#067647]" : "text-[#667085]"}`} aria-pressed={s.active}>
          {s.active ? "On" : "Off"}
        </button>
      </div>
      <span className="text-[12px] text-[#667085]">
        {TOPIC_LABEL[s.topic] || s.topic}
        {s.lastFetchedAt ? ` · checked ${day(s.lastFetchedAt)}` : " · not checked yet"}
      </span>
      {s.lastError && <span className="text-[12px] text-[#B42318]">Last check failed: {s.lastError}</span>}
    </li>
  );
}

function PendingItem({ item, onDone }: { item: NewsItem & { excerpt: string }; onDone: () => void }) {
  const [title, setTitle] = useState(item.title);
  const [summary, setSummary] = useState(item.summary);
  const [action, setAction] = useState(item.action);
  const [topic, setTopic] = useState(item.topic);
  const [busy, setBusy] = useState<"" | "publish" | "skip">("");
  const n = words(summary);

  const go = async (kind: "publish" | "skip") => {
    setBusy(kind);
    try {
      toast.success(kind === "publish" ? await publishNews(item.id, { summary, action, topic, title }) : await setNewsStatus(item.id, "skipped"));
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <li className="flex flex-col gap-2.5 border-t border-[#EAECF0] py-4 first:border-t-0">
      <Field label="Headline">
        <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <p className="text-[13px] text-[#667085]">
        {item.source} · {day(item.date)} ·{" "}
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0071ED]">
          Open article
        </a>
      </p>
      {item.excerpt && <p className="rounded-lg bg-[#F9FAFB] p-2.5 text-[13px] text-[#475467]">From the source: {item.excerpt}</p>}
      <Field label={`Summary students read, in our own words (${n} words; 25 to 200)`}>
        <textarea className={`${inputClass} h-auto min-h-[110px] py-2 leading-relaxed`} value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="What happened, who it affects and what students should know. Leave a blank line between paragraphs." />
      </Field>
      <Field label="What to do (optional)">
        <input className={inputClass} value={action} onChange={(e) => setAction(e.target.value)} placeholder="For example: check with your school that you are registered." />
      </Field>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Topic">
          <select className={inputClass} value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="education">Education</option>
            <option value="careers">Careers</option>
            <option value="tech">Tech</option>
          </select>
        </Field>
        <Btn tone="secondary" onClick={() => go("skip")} busy={busy === "skip"}>
          Skip
        </Btn>
        <Btn onClick={() => go("publish")} busy={busy === "publish"} disabled={n < 25}>
          Publish
        </Btn>
      </div>
    </li>
  );
}
