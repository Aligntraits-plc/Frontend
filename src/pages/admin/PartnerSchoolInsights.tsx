import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { errorMessage } from "../../services/roles";
import { getSchoolDetail, type SchoolDetail } from "../../services/growth";
import { Card, CardTitle, ErrorNote, Loading, Page, copyText } from "../../components/Admin/kit";
import { HealthPill, lastSeenText } from "../../components/Admin/schoolHealth";

/* Admin, one partner school's insights (approved design, 3 December 2026): students so far,
   code and seats, counsellors with last seen, classes and activity. Managing the school
   (invites, codes, archive) stays on the Partner schools page. */

const longDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const shortDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default function PartnerSchoolInsights() {
  const { id = "" } = useParams();
  const [data, setData] = useState<SchoolDetail | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getSchoolDetail(id)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  if (error) return <Page><ErrorNote>{error}</ErrorNote></Page>;
  if (!data) return <Page><Loading /></Page>;
  const { school, health: h } = data;
  const covered = data.codes.reduce((a, c) => a + c.used, 0);
  const funnel = [
    { label: "Joined the school", value: h.students, pct: 100 },
    { label: "Took the survey", value: h.tookSurvey, pct: h.surveyPct },
    { label: "Added results", value: h.addedResults, pct: h.resultsPct },
    { label: "Covered by a seat", value: covered, pct: h.students ? Math.round((covered / h.students) * 100) : 0 },
  ];
  const counsellor = data.counsellors.find((c) => c.joined);

  return (
    <Page>
      <Link to="/admin/partner-schools" className="text-[14px] font-semibold text-[#0071ED]">
        Back to Partner schools
      </Link>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[22px] font-bold text-[#101828]">{school.name}</h1>
            <HealthPill health={h.health} />
          </div>
          <p className="mt-1 text-[14px] text-[#475467]">{[school.state, school.contactEmail, `Partner since ${longDate(school.createdAt)}`].filter(Boolean).join(" · ")}</p>
        </div>
        {counsellor && (
          <a href={`mailto:${counsellor.email}`} className="inline-flex h-11 items-center rounded-lg bg-[#004085] px-4 text-[14px] font-semibold text-white">
            Email the counsellor
          </a>
        )}
      </div>

      {h.reasons.length > 0 && (
        <p className="rounded-xl bg-[#FFFAEB] px-4 py-3 text-[14px] text-[#7A2E0E]">
          <strong>Why:</strong> {h.reasons.join(" · ")}
        </p>
      )}

      <Card>
        <CardTitle>Students so far</CardTitle>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {funnel.map((f) => (
            <div key={f.label} className="flex flex-col gap-2">
              <span className="text-[13px] text-[#475467]">{f.label}</span>
              <span className="text-[24px] font-bold text-[#101828]">
                {f.value} {f.label !== "Joined the school" && <span className="text-[14px] font-medium text-[#475467]">{f.pct}%</span>}
              </span>
              <div className="h-2.5 rounded-full bg-[#EAECF0]" aria-hidden="true">
                <div className="h-2.5 rounded-full bg-[#004085]" style={{ width: `${Math.min(100, f.pct)}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card>
          <CardTitle>Code and seats</CardTitle>
          {data.codes.length === 0 ? (
            <p className="text-[14px] text-[#475467]">No live code. Give a free code on the Partner schools page, or the school buys seats in its portal.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {data.codes.map((c) => (
                <li key={c.code} className="flex flex-col gap-1">
                  <button type="button" onClick={() => copyText(c.code).then(() => toast.success("Code copied"))} className="self-start text-[20px] font-bold tracking-[0.08em] text-[#101828]" title="Copy code">
                    {c.code}
                  </button>
                  <span className="text-[14px] text-[#475467]">
                    {c.used} of {c.seats} seats used · ends {longDate(c.expiresAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle>Counsellors</CardTitle>
          {data.counsellors.length === 0 ? (
            <p className="text-[14px] text-[#475467]">No counsellor invited yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {data.counsellors.map((c) => (
                <li key={c.email} className="flex flex-col gap-0.5 border-t border-[#EAECF0] py-2 first:border-t-0">
                  <span className="text-[14px] font-semibold text-[#101828]">{c.name}</span>
                  <span className="text-[13px] text-[#475467]">{c.joined ? `Last signed in ${lastSeenText(c.lastSeen)}` : "Invited, not joined yet"}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <CardTitle>By class</CardTitle>
          {data.classes.length === 0 ? (
            <p className="text-[14px] text-[#475467]">No students yet.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col p-0">
              {data.classes.map((c) => (
                <li key={c.level} className="flex justify-between gap-3 border-t border-[#EAECF0] py-2 text-[14px] first:border-t-0">
                  <span>{c.level}</span>
                  <span>
                    {c.joined} joined · {c.surveyed} {c.surveyed === 1 ? "survey" : "surveys"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <CardTitle hint="What staff and counsellors did, not what students wrote. Last seen is tracked from 3 December 2026.">Activity</CardTitle>
        <ul className="m-0 flex list-none flex-col p-0">
          {data.activity.map((a, i) => (
            <li key={i} className="flex gap-4 border-t border-[#EAECF0] py-2.5 text-[14px] first:border-t-0">
              <span className="w-[90px] shrink-0 text-[#475467]">{shortDate(a.at)}</span>
              <span className="text-[#101828]">{a.text}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Page>
  );
}
