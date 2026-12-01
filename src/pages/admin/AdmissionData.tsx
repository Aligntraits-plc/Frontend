import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { errorMessage, shortDate } from "../../services/roles";
import {
  getFeedbackSummary,
  listAdmissionData,
  uploadAdmissionData,
  type AdmissionPreview,
  type AdmissionRow,
  type FeedbackSummary,
} from "../../services/careerReport";
import { Btn, Card, CardTitle, Empty, ErrorNote, Loading, Page, PageHead, Pill, Tabs } from "../../components/Admin/kit";

/* Admission data: rankings and applicants per place for each university, uploaded from
   the research spreadsheets as they are. Rankings show on course cards with their source;
   applicants per place adds a demand margin to a school's cut-off. Also: how students
   rate their career reports. */

type Tab = "data" | "feedback";

export default function AdmissionData() {
  const [tab, setTab] = useState<Tab>("data");
  return (
    <Page>
      <PageHead
        title="Admission data"
        intro="Rankings and applicants per place for each university. These shape the estimated chance and the ranking line on every course card."
      />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "data", label: "Rankings and demand" },
          { value: "feedback", label: "Report feedback" },
        ]}
      />
      {tab === "data" ? <DataTab /> : <FeedbackTab />}
    </Page>
  );
}

function DataTab() {
  const [rows, setRows] = useState<AdmissionRow[] | null>(null);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<AdmissionPreview | null>(null);
  const [busy, setBusy] = useState<"" | "preview" | "save">("");
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const load = () =>
    listAdmissionData()
      .then(setRows)
      .catch((err) => setError(errorMessage(err)));
  useEffect(() => {
    load();
  }, []);

  const check = async (f: File) => {
    setFile(f);
    setPreview(null);
    setError("");
    setBusy("preview");
    try {
      setPreview(await uploadAdmissionData(f, false));
    } catch (err) {
      setError(errorMessage(err, "This file could not be read."));
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    if (!file) return;
    setBusy("save");
    try {
      const r = await uploadAdmissionData(file, true);
      toast.success(`Saved admission data for ${r.saved} universities`);
      setPreview(null);
      setFile(null);
      if (input.current) input.current.value = "";
      load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const shown = (rows || []).filter((r) => r.schoolName.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardTitle hint='Accepted as shared: sheets named "Ranking THE 2027", "Ranking uniRank 2026" or "Admission Demand". Other sheets are ignored.'>
          Upload a spreadsheet
        </CardTitle>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-[#D0D5DD] bg-white px-4 text-[14px] font-semibold text-[#344054] hover:bg-[#F9FAFB]">
            {file ? "Choose another file" : "Choose .xlsx file"}
            <input
              ref={input}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              className="sr-only"
              onChange={(e) => e.target.files?.[0] && check(e.target.files[0])}
            />
          </label>
          {file && <span className="text-[14px] text-[#475467]">{file.name}</span>}
          {busy === "preview" && <span className="text-[14px] text-[#475467]">Checking the file...</span>}
        </div>
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
        {preview && (
          <div className="mt-4 flex flex-col gap-4">
            <p className="m-0 text-[14px] text-[#344054]">
              Read {preview.sheets.join(", ")}. <strong>{preview.matched.length}</strong> universities matched a school on AlignTraits
              {preview.unmatched.length ? (
                <>
                  , <strong>{preview.unmatched.length}</strong> did not
                </>
              ) : null}
              . Nothing is saved until you confirm.
            </p>
            {preview.matched.length > 0 && (
              <div className="max-h-[320px] overflow-y-auto rounded-lg border border-[#EAECF0]">
                <table className="w-full text-left text-[14px]">
                  <thead className="sticky top-0 bg-[#F9FAFB] text-[13px] text-[#475467]">
                    <tr>
                      <th className="px-3 py-2 font-semibold">In the file</th>
                      <th className="px-3 py-2 font-semibold">Matched to</th>
                      <th className="px-3 py-2 font-semibold">Will save</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.matched.map((m) => (
                      <tr key={m.schoolId + m.name} className="border-t border-[#EAECF0] align-top">
                        <td className="px-3 py-2">{m.name}</td>
                        <td className="px-3 py-2">{m.school}</td>
                        <td className="px-3 py-2 text-[#475467]">{m.changes.join(" · ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {preview.unmatched.length > 0 && (
              <details className="text-[14px] text-[#475467]">
                <summary className="cursor-pointer font-semibold text-[#344054]">Not matched ({preview.unmatched.length})</summary>
                <p className="mt-2">Add these schools first, or check the spelling matches the school's name on AlignTraits.</p>
                <p className="mt-1">{preview.unmatched.join(" · ")}</p>
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <Btn onClick={save} busy={busy === "save"} disabled={preview.matched.length === 0}>
                Save {preview.matched.length} universities
              </Btn>
              <Btn tone="secondary" onClick={() => setPreview(null)}>
                Cancel
              </Btn>
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle hint="Applicants per place: 10 or more adds 40 marks to a course's cut-off, 5 to 10 adds 25, 2 to 5 adds 10.">On record</CardTitle>
        {rows === null ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty title="No admission data yet">Upload the public universities file or the cut-offs and demand file to add rankings and demand.</Empty>
        ) : (
          <>
            <input
              type="search"
              placeholder="Search universities"
              aria-label="Search universities"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="mt-3 h-11 w-full max-w-[360px] rounded-lg border border-[#D0D5DD] px-3 text-[14px]"
            />
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-[14px]">
                <thead className="text-[13px] text-[#475467]">
                  <tr>
                    <th className="px-3 py-2 font-semibold">University</th>
                    <th className="px-3 py-2 font-semibold">Ranking shown</th>
                    <th className="px-3 py-2 font-semibold">Applicants per place</th>
                    <th className="px-3 py-2 font-semibold">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.schoolId} className="border-t border-[#EAECF0]">
                      <td className="px-3 py-2 font-medium text-[#101828]">{r.schoolName}</td>
                      <td className="px-3 py-2">{r.ranking || <span className="text-[#98A2B3]">None</span>}</td>
                      <td className="px-3 py-2">{r.applicantsPerPlace ?? <span className="text-[#98A2B3]">None</span>}</td>
                      <td className="px-3 py-2 text-[#475467]">{shortDate(new Date(r.updatedAt).toISOString())}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}

function FeedbackTab() {
  const [data, setData] = useState<FeedbackSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getFeedbackSummary()
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);
  if (error) return <ErrorNote>{error}</ErrorNote>;
  if (!data) return <Loading />;
  if (data.count === 0) return <Empty title="No feedback yet">Students see a three question pop-up 45 seconds after reaching the careers on their report, on up to three visits.</Empty>;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <p className="m-0 text-[13px] text-[#475467]">Answers</p>
          <p className="m-0 mt-1 text-[28px] font-bold text-[#101828]">{data.count}</p>
        </Card>
        <Card>
          <p className="m-0 text-[13px] text-[#475467]">How well it describes them</p>
          <p className="m-0 mt-1 text-[28px] font-bold text-[#101828]">{data.average ?? "–"} <span className="text-[15px] font-medium text-[#475467]">out of {data.scale}</span></p>
        </Card>
        <Card>
          <p className="m-0 text-[13px] text-[#475467]">Helped most</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(data.parts).map(([k, v]) => (
              <Pill key={k} tone="blue">
                {k}: {v}
              </Pill>
            ))}
          </div>
        </Card>
      </div>
      <Card>
        <CardTitle>What felt wrong</CardTitle>
        {data.recent.length === 0 ? (
          <p className="mt-2 text-[14px] text-[#475467]">No comments yet.</p>
        ) : (
          <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
            {data.recent.map((r, i) => (
              <li key={i} className="rounded-lg border border-[#EAECF0] p-3">
                <div className="flex items-center gap-2 text-[13px] text-[#475467]">
                  {/* 1 to 4: 4 is green, 3 amber, 1 and 2 red. */}
                  <Pill tone={r.rating >= 4 ? "green" : r.rating === 3 ? "amber" : "red"}>{r.rating} out of {data.scale}</Pill>
                  {shortDate(new Date(r.createdAt).toISOString())}
                </div>
                <p className="m-0 mt-2 text-[14px] text-[#101828]">{r.wrong}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
