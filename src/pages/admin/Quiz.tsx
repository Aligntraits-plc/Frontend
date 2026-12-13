import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import {
  closeQuizReport,
  getQuizQuestion,
  getQuizQuestions,
  getQuizReports,
  getQuizSubjects,
  saveQuizQuestion,
  setQuizQuestionActive,
  subjectLabel,
  uploadQuizQuestions,
  type QuizQuestion,
  type QuizQuestionList,
  type QuizReportRow,
  type QuizSubjects,
  type QuizUploadCheck,
} from "../../services/growth";
import { sheetAsCsv } from "../../services/readSheet";
import { Btn, Card, Empty, ErrorNote, Field, inputClass, Loading, Page, PageHead, Pill, Tabs } from "../../components/Admin/kit";

/* Quiz (approved design, 12 December 2026): the practice question bank.
     Subjects   questions, easy / medium / hard, topics, tries, average right, open reports
     Questions  filters, the list with % right (flagged under 30% after 100 answers), editor
     Reports    student reports and questions most students get wrong; names never shown
     Upload     CSV or Excel in the bank's 15 columns, checked before saving */

type Tab = "subjects" | "questions" | "reports" | "upload";
const label = (s: string) => subjectLabel(s, "JAMB");

const Stat = ({ n, text, tone = "#101828" }: { n: string | number; text: string; tone?: string }) => (
  <div className="flex flex-1 flex-col gap-1 rounded-xl border border-[#EAECF0] bg-white px-4 py-3.5">
    <span className="text-[26px] font-bold" style={{ color: tone }}>
      {typeof n === "number" ? n.toLocaleString() : n}
    </span>
    <span className="text-[13px] text-[#475467]">{text}</span>
  </div>
);
const th = "whitespace-nowrap px-4 py-3 text-left text-[13px] font-medium text-[#475467]";
const td = "px-4 py-3 text-[14px] text-[#101828]";

export default function Quiz() {
  const [tab, setTab] = useState<Tab>("subjects");
  const [subject, setSubject] = useState("English");
  const [openId, setOpenId] = useState<{ id: string; code: string } | null>(null);
  const [reportCount, setReportCount] = useState(0);
  useEffect(() => {
    getQuizReports()
      .then((r) => setReportCount(r.reports.length))
      .catch(() => undefined);
  }, [tab]);
  const openQuestion = (subj: string, id: string, code: string) => {
    setSubject(subj);
    setOpenId({ id, code });
    setTab("questions");
  };
  return (
    <Page>
      <PageHead title="Quiz" intro="Practice questions written to the JAMB UTME syllabus. Students see a question at most once until they have seen every question in that subject." />
      <Tabs<Tab>
        value={tab}
        onChange={(t) => {
          setOpenId(null);
          setTab(t);
        }}
        items={[
          { value: "subjects", label: "Subjects" },
          { value: "questions", label: "Questions" },
          { value: "reports", label: "Reports", count: reportCount },
          { value: "upload", label: "Upload" },
        ]}
      />
      {tab === "subjects" && (
        <SubjectsTab
          onPick={(s) => {
            setSubject(s);
            setTab("questions");
          }}
        />
      )}
      {tab === "questions" && <QuestionsTab subject={subject} setSubject={setSubject} open={openId} />}
      {tab === "reports" && <ReportsTab onOpen={openQuestion} onCount={setReportCount} />}
      {tab === "upload" && <UploadTab />}
    </Page>
  );
}

/* ----------------------------- Subjects ----------------------------- */

function SubjectsTab({ onPick }: { onPick: (s: string) => void }) {
  const [d, setD] = useState<QuizSubjects | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getQuizSubjects()
      .then(setD)
      .catch((err) => setError(errorMessage(err)));
  }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!d) return <Loading />;
  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Stat n={d.totals.live} text="subjects live" />
        <Stat n={d.totals.questions} text="questions" />
        <Stat n={d.totals.comingSoon} text="subjects coming soon" />
        <Stat n={d.totals.openReports} text="reports to check" tone="#B42318" />
      </div>
      <section className="overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#F9FAFB]">
              {["Subject", "Questions", "Easy / Medium / Hard", "Topics", "Tries, last 30 days", "Average right", "Open reports", "Status"].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.subjects.map((s) => (
              <tr key={s.subject} className="border-t border-[#EAECF0]">
                <td className={`${td} font-semibold`}>
                  <button type="button" onClick={() => onPick(s.subject)} className="bg-transparent p-0 text-left font-semibold text-[#004085] hover:underline">
                    {label(s.subject)}
                  </button>
                </td>
                <td className={td}>{s.questions || "0"}</td>
                <td className={td}>{s.questions ? `${s.easy} / ${s.medium} / ${s.hard}` : "Not uploaded"}</td>
                <td className={td}>{s.topics || ""}</td>
                <td className={td}>{s.tries30 || ""}</td>
                <td className={td}>{s.averageRight == null ? "" : `${s.averageRight}%`}</td>
                <td className={`${td} ${s.openReports ? "font-bold text-[#B42318]" : "text-[#475467]"}`}>{s.openReports || ""}</td>
                <td className={td}>{s.live ? <Pill tone="green">Live</Pill> : <Pill>Coming soon</Pill>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

/* ----------------------------- Questions ----------------------------- */

const SHOW = [
  { value: "all", label: "All" },
  { value: "wrong", label: "Most get wrong" },
  { value: "reported", label: "Reported" },
  { value: "hidden", label: "Hidden" },
];

function QuestionsTab({ subject, setSubject, open }: { subject: string; setSubject: (s: string) => void; open: { id: string; code: string } | null }) {
  const [subjects, setSubjects] = useState<string[]>([]);
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState(0);
  const [show, setShow] = useState("all");
  const [q, setQ] = useState(open?.code ?? "");
  const [query, setQuery] = useState(open?.code ?? "");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<QuizQuestionList | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(open?.id ?? null);

  useEffect(() => {
    getQuizSubjects()
      .then((d) => setSubjects(d.subjects.filter((s) => s.questions > 0).map((s) => s.subject)))
      .catch(() => undefined);
  }, []);
  const load = useCallback(() => {
    setError("");
    getQuizQuestions({ subject, topic: topic || undefined, difficulty: difficulty || undefined, show, q: query || undefined, page })
      .then((d) => {
        setList(d);
        setSelected((cur) => cur ?? d.questions[0]?.id ?? null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [subject, topic, difficulty, show, query, page]);
  useEffect(load, [load]);
  // Search a moment after typing stops.
  useEffect(() => {
    const t = window.setTimeout(() => {
      setPage(1);
      setQuery(q.trim());
    }, 350);
    return () => window.clearTimeout(t);
  }, [q]);

  const sel = (fn: (v: string) => void) => (e: React.ChangeEvent<HTMLSelectElement>) => {
    fn(e.target.value);
    setPage(1);
    setSelected(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-[200px]">
          <Field label="Subject">
            <select className={inputClass} value={subject} onChange={sel((v) => (setSubject(v), setTopic("")))}>
              {(subjects.length ? subjects : [subject]).map((s) => (
                <option key={s} value={s}>
                  {label(s)}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="w-full sm:w-[220px]">
          <Field label="Topic">
            <select className={inputClass} value={topic} onChange={sel(setTopic)}>
              <option value="">All topics</option>
              {(list?.topics ?? []).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="w-full sm:w-[140px]">
          <Field label="Difficulty">
            <select className={inputClass} value={difficulty} onChange={sel((v) => setDifficulty(Number(v)))}>
              <option value={0}>All</option>
              <option value={1}>Easy</option>
              <option value={2}>Medium</option>
              <option value={3}>Hard</option>
            </select>
          </Field>
        </div>
        <div className="w-full sm:w-[170px]">
          <Field label="Show">
            <select className={inputClass} value={show} onChange={sel(setShow)}>
              {SHOW.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div className="min-w-[200px] flex-1">
          <Field label="Search">
            <input type="search" className={inputClass} placeholder="Words in the question or an ID" value={q} onChange={(e) => setQ(e.target.value)} />
          </Field>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-[#EAECF0] bg-white">
          {!list ? (
            <Loading />
          ) : list.questions.length === 0 ? (
            <div className="p-4">
              <Empty title="No questions match" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-[#F9FAFB]">
                      {["ID", "Topic", "Answered", "Right", "Status"].map((h) => (
                        <th key={h} className={th}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {list.questions.map((r) => (
                      <tr
                        key={r.id}
                        onClick={() => setSelected(r.id)}
                        className={`cursor-pointer border-t border-[#EAECF0] ${selected === r.id ? "bg-[#EAF0F7]" : "bg-white hover:bg-[#F9FAFB]"}`}
                      >
                        <td className={`${td} whitespace-nowrap font-semibold`}>
                          <button type="button" onClick={() => setSelected(r.id)} className="bg-transparent p-0 font-semibold text-[#004085]">
                            {r.code}
                          </button>
                          {r.reports > 0 && (
                            <span className="ml-1.5 rounded-full bg-[#FEE4E2] px-[7px] py-px text-[12px] text-[#B42318]" aria-label={`${r.reports} open reports`}>
                              {r.reports}
                            </span>
                          )}
                        </td>
                        <td className={td}>{r.topic}</td>
                        <td className={`${td} whitespace-nowrap`}>{r.answered}</td>
                        <td className={`${td} whitespace-nowrap ${r.low ? "font-bold text-[#B42318]" : ""}`}>
                          {r.rightPct == null ? "" : `${r.rightPct}%`}
                          {r.low ? " ⚑" : ""}
                        </td>
                        <td className={`${td} whitespace-nowrap`}>{r.active ? "Live" : "Hidden"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EAECF0] px-4 py-3">
                <p className="text-[13px] text-[#475467]">⚑ fewer than 30% right after 100 answers: check the marked answer.</p>
                {list.pages > 1 && (
                  <div className="flex items-center gap-2 text-[13px] text-[#475467]">
                    <Btn small tone="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                      Previous
                    </Btn>
                    {page} of {list.pages}
                    <Btn small tone="secondary" disabled={page >= list.pages} onClick={() => setPage((p) => p + 1)}>
                      Next
                    </Btn>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
        {selected && <Editor key={selected} id={selected} onSaved={load} />}
      </div>
    </>
  );
}

function Editor({ id, onSaved }: { id: string; onSaved: () => void }) {
  const [q, setQ] = useState<QuizQuestion | null>(null);
  const [draft, setDraft] = useState<QuizQuestion | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "hide">("");
  const [error, setError] = useState("");
  useEffect(() => {
    getQuizQuestion(id)
      .then((d) => {
        setQ(d);
        setDraft(d);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [id]);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!q || !draft) return <Loading />;
  const set = <K extends keyof QuizQuestion>(k: K, v: QuizQuestion[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  const warn = q.low || q.openReports > 0;
  const parts = [
    q.low ? `Only ${q.rightPct}% right after ${q.answered} answers.` : "",
    q.low && q.topWrong ? `${q.topWrong.pct}% picked ${q.topWrong.letter} (${q.topWrong.text}).` : "",
    q.low ? "Check the marked answer is right." : "",
    q.openReports ? `${q.openReports} student ${q.openReports === 1 ? "report" : "reports"}.` : "",
  ].filter(Boolean);
  const save = async () => {
    setBusy("save");
    try {
      const d = await saveQuizQuestion(id, {
        stem: draft.stem,
        passage: draft.passage,
        options: draft.options,
        answer: draft.answer,
        explanation: draft.explanation,
        trap: draft.trap,
        topic: draft.topic,
        difficulty: draft.difficulty,
      });
      setQ(d);
      setDraft(d);
      toast.success("Saved");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  const toggle = async () => {
    setBusy("hide");
    try {
      toast.success(await setQuizQuestionActive(id, !q.active));
      setQ({ ...q, active: !q.active });
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  return (
    <Card className="flex flex-col gap-3.5">
      <section aria-label={`Edit question ${q.code}`} className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-semibold text-[#101828]">{q.code}</h2>
          <span className="text-[13px] text-[#475467]">
            {label(q.subject)} · {q.section || q.topic}
          </span>
        </div>
        {warn && <div className="rounded-[10px] border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2.5 text-[14px] leading-normal text-[#7A271A]">{parts.join(" ")}</div>}
        {(q.passage || draft.passage) && (
          <Field label="Passage">
            <textarea className={`${inputClass} h-auto py-2.5`} rows={4} value={draft.passage} onChange={(e) => set("passage", e.target.value)} />
          </Field>
        )}
        <Field label="Question">
          <textarea className={`${inputClass} h-auto py-2.5`} rows={2} value={draft.stem} onChange={(e) => set("stem", e.target.value)} />
        </Field>
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="mb-1.5 p-0 text-[14px] font-medium text-[#344054]">Options (tick the right one)</legend>
          {draft.options.map((o, i) => (
            <label key={i} className={`flex items-center gap-2 rounded-lg ${draft.answer === i ? "border-2 border-[#027A48]" : "border border-[#D0D5DD]"} px-3`}>
              <input type="radio" name={`ans-${q.id}`} checked={draft.answer === i} onChange={() => set("answer", i)} className="h-[18px] w-[18px] accent-[#027A48]" aria-label={`Option ${"ABCD"[i]} is right`} />
              <span className="text-[14px] font-semibold text-[#344054]">{"ABCD"[i]}.</span>
              <input
                className="h-10 min-w-0 flex-1 border-0 bg-transparent text-[14px] text-[#101828] focus:outline-none"
                value={o}
                onChange={(e) => set("options", draft.options.map((x, j) => (j === i ? e.target.value : x)))}
                aria-label={`Option ${"ABCD"[i]}`}
              />
            </label>
          ))}
        </fieldset>
        <Field label="Working">
          <textarea className={`${inputClass} h-auto py-2.5`} rows={2} value={draft.explanation} onChange={(e) => set("explanation", e.target.value)} />
        </Field>
        <Field label="Common trap">
          <input className={inputClass} value={draft.trap} onChange={(e) => set("trap", e.target.value)} />
        </Field>
        <div className="flex gap-3">
          <div className="flex-[1.4]">
            <Field label="Topic">
              <select className={inputClass} value={draft.topic} onChange={(e) => set("topic", e.target.value)}>
                {q.topics.map((t) => (
                  <option key={`${t.section}-${t.topic}`} value={t.topic}>
                    {t.topic}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Difficulty">
              <select className={inputClass} value={draft.difficulty} onChange={(e) => set("difficulty", e.target.value)}>
                {["Easy", "Medium", "Hard"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <div className="mt-1 flex flex-wrap gap-2.5">
          <Btn onClick={save} busy={busy === "save"}>
            Save changes
          </Btn>
          <Btn tone="danger" onClick={toggle} busy={busy === "hide"}>
            {q.active ? "Hide from students" : "Show to students"}
          </Btn>
        </div>
      </section>
    </Card>
  );
}

/* ----------------------------- Reports ----------------------------- */

function ReportsTab({ onOpen, onCount }: { onOpen: (subject: string, id: string, code: string) => void; onCount: (n: number) => void }) {
  const [rows, setRows] = useState<QuizReportRow[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    getQuizReports()
      .then((d) => {
        setRows(d.reports);
        onCount(d.reports.length);
      })
      .catch((err) => setError(errorMessage(err)));
  }, [onCount]);
  useEffect(load, [load]);
  const close = async (id: string) => {
    try {
      toast.success(await closeQuizReport(id));
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!rows) return <Loading />;
  return (
    <>
      {rows.length === 0 ? (
        <Empty title="Nothing to check" />
      ) : (
        <section className="overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#F9FAFB]">
                {["Question", "Problem", "Student's note", "So far", ""].map((h, i) => (
                  <th key={i} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-[#EAECF0]">
                  <td className={`${td} whitespace-nowrap font-semibold`}>{r.code}</td>
                  <td className={td}>{r.problem}</td>
                  <td className={`${td} text-[#475467]`}>{r.note ? `"${r.note}"` : ""}</td>
                  <td className={`${td} whitespace-nowrap text-[#475467]`}>
                    {[r.reports ? `${r.reports} ${r.reports === 1 ? "report" : "reports"}` : "", r.rightPct == null ? "" : `${r.rightPct}% right`].filter(Boolean).join(" · ")}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <button type="button" onClick={() => onOpen(r.subject, r.questionId, r.code)} className="bg-transparent p-0 text-[14px] font-semibold text-[#004085] hover:underline">
                      Open question
                    </button>
                    {r.kind === "report" && (
                      <>
                        {" · "}
                        <button type="button" onClick={() => close(r.id)} className="bg-transparent p-0 text-[14px] font-semibold text-[#004085] hover:underline">
                          Close report
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <p className="text-[13px] text-[#475467]">
        Reports and questions most students get wrong both show here. Fixing a question closes its reports. Names of reporting students are never shown on the report list.
      </p>
    </>
  );
}

/* ----------------------------- Upload ----------------------------- */

function UploadTab() {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; rows: number; csv: string } | null>(null);
  const [check, setCheck] = useState<QuizUploadCheck | null>(null);
  const [busy, setBusy] = useState<"" | "check" | "save">("");
  const [error, setError] = useState("");
  const pick = async (f: File) => {
    setError("");
    setCheck(null);
    setBusy("check");
    try {
      const { csv, rows } = await sheetAsCsv(f);
      setFile({ name: f.name, rows, csv });
      setCheck(await uploadQuizQuestions(csv, false));
    } catch (err) {
      setError(errorMessage(err, err instanceof Error ? err.message : "This file could not be read."));
    } finally {
      setBusy("");
    }
  };
  const save = async () => {
    if (!file) return;
    setBusy("save");
    try {
      const r = await uploadQuizQuestions(file.csv, true);
      toast.success(`${r.saved.toLocaleString()} questions saved`);
      setFile(null);
      setCheck(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };
  return (
    <>
      <Card className="flex flex-col gap-3">
        <h2 className="text-[16px] font-semibold text-[#101828]">Upload questions</h2>
        <p className="text-[14px] leading-[22px] text-[#475467]">
          A CSV or Excel file with these columns: Question ID, Subject, Section, Topic, Syllabus objective, Difficulty, Passage (if any), Question, Option A to D, Answer, Working / explanation, Common trap. A
          question with an ID that already exists is updated, not added twice.
        </p>
        <input
          ref={input}
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) pick(f);
            e.target.value = "";
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-dashed border-[#D0D5DD] p-[18px]">
          {file ? (
            <span className="text-[14px] text-[#101828]">
              <strong>{file.name}</strong> · {file.rows.toLocaleString()} rows
            </span>
          ) : (
            <span className="text-[14px] text-[#475467]">No file chosen</span>
          )}
          <Btn tone={file ? "ghost" : "primary"} busy={busy === "check"} onClick={() => input.current?.click()}>
            {file ? "Choose another file" : "Choose a file"}
          </Btn>
        </div>
        <ErrorNote>{error}</ErrorNote>
      </Card>
      {check && (
        <Card className="flex flex-col gap-4">
          <h2 className="text-[16px] font-semibold text-[#101828]">Check before saving</h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Stat n={check.ready} text={`ready: ${check.added.toLocaleString()} new, ${check.updated.toLocaleString()} ${check.updated === 1 ? "update" : "updates"}`} tone="#027A48" />
            <Stat n={check.skipped} text="need fixing, will be skipped" tone="#B42318" />
            <Stat n={check.subjects} text="subjects" />
          </div>
          {check.issues.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-[#EAECF0]">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#F9FAFB]">
                    <th className={th}>Row</th>
                    <th className={th}>What to fix</th>
                  </tr>
                </thead>
                <tbody>
                  {check.issues.map((i) => (
                    <tr key={`${i.row}-${i.code}`} className="border-t border-[#EAECF0]">
                      <td className={`${td} whitespace-nowrap font-semibold`}>{i.code}</td>
                      <td className={td}>{i.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Btn onClick={save} busy={busy === "save"} disabled={!check.ready}>
              Save {check.ready.toLocaleString()} questions
            </Btn>
            <Btn
              tone="secondary"
              onClick={() => {
                setFile(null);
                setCheck(null);
              }}
            >
              Cancel
            </Btn>
          </div>
        </Card>
      )}
    </>
  );
}
