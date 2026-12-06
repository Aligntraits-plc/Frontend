import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, Loading, Pill } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getUniOverview, shortDate, type UniOverview as Data } from "../../services/university";
import { useUni } from "./UniContext";

/* Design "4. University: overview" (built 5 December 2026). Until the university is live,
   the top of the page lists what is left to set up. */
export default function UniOverview() {
  const { me } = useUni();
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    getUniOverview()
      .then(setD)
      .catch((err) => setError(errorMessage(err, "We could not load your overview.")));
  }, []);
  if (!me) return null;
  if (error) return <p className="rounded-xl bg-[#FEF3F2] p-4 text-[14px] text-[#B42318]">{error}</p>;
  if (!d) return <Loading />;

  const plan = d.plan;
  const pct = plan && plan.quota ? Math.round((plan.used / plan.quota) * 100) : 0;
  const steps = [
    { done: me.setup.agreement, text: "Accept the data agreement", to: "/university/plan" },
    { done: me.setup.courses, text: "Add a course and send it for checking", to: "/university/courses" },
    { done: me.setup.plan, text: "Choose a plan", to: "/university/plan" },
  ];

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[24px] font-bold">{me.university.name}</h1>
          <p className="m-0 text-[15px] text-[#475467]">
            {plan ? `${plan.label} plan · ${shortDate(plan.startsAt)} to ${shortDate(plan.endsAt)}` : "No active plan yet"}
            {!me.live.live && me.live.reasonText ? ` · ${me.live.reasonText}` : ""}
          </p>
        </div>
        {me.newApplicants > 0 && (
          <Link to="/university/applicants" className="inline-flex h-11 items-center rounded-lg bg-[#004085] px-[18px] text-[15px] font-semibold text-white no-underline">
            See {me.newApplicants} new {me.newApplicants === 1 ? "applicant" : "applicants"}
          </Link>
        )}
      </div>

      {steps.some((s) => !s.done) && (
        <Card>
          <h2 className="m-0 mb-3 text-[16px] font-semibold">Finish setting up</h2>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {steps.map((s, i) => (
              <li key={s.text} className="flex items-center gap-3 text-[15px]">
                <span className={`flex h-7 w-7 flex-none items-center justify-center rounded-full text-[13px] font-bold ${s.done ? "bg-[#ECFDF3] text-[#027A48]" : "bg-[#F2F4F7] text-[#344054]"}`}>{s.done ? "✓" : i + 1}</span>
                {s.done ? (
                  <span className="text-[#475467] line-through">{s.text}</span>
                ) : (
                  <Link to={s.to} className="font-semibold text-[#004085]">
                    {s.text}
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </Card>
      )}

      {d.tiles.waiting > 0 && (
        <p role="alert" className="m-0 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 text-[14px] text-[#B42318]">
          {d.tiles.waiting} {d.tiles.waiting === 1 ? "applicant has" : "applicants have"} waited more than 7 days for a reply. Your listing pauses if anyone waits more than 9 days.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-2 rounded-[14px] border border-[#EAECF0] bg-white p-4">
          <p className="m-0 text-[13px] text-[#475467]">Qualified recommendations used</p>
          <p className="m-0 text-[26px] font-bold">
            {d.tiles.used} <span className="text-[15px] font-medium text-[#475467]">of {d.tiles.quota || "0"}</span>
          </p>
          <div className="h-2 rounded-full bg-[#EAECF0]" role="img" aria-label={`${pct} percent used`}>
            <div className="h-2 rounded-full bg-[#004085]" style={{ width: `${Math.min(100, pct)}%` }} />
          </div>
        </div>
        <Tile label="Opened your course page" value={String(d.tiles.opened)} />
        <Tile label="Applied with Easy apply" value={String(d.tiles.applied)} />
        <Tile label="Your first reply, typical" value={d.tiles.replyDays === null ? "None yet" : `${d.tiles.replyDays} ${d.tiles.replyDays === 1 ? "day" : "days"}`} />
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.6fr_1fr]">
        <section aria-labelledby="ud-courses" className="flex min-w-0 flex-col gap-2.5 rounded-2xl border border-[#EAECF0] bg-white px-5 py-[18px]">
          <h2 id="ud-courses" className="m-0 text-[16px] font-semibold">
            Your courses
          </h2>
          {d.courses.length === 0 ? (
            <p className="m-0 text-[14px] text-[#475467]">
              No courses yet.{" "}
              <Link to="/university/courses" className="font-semibold text-[#004085]">
                Add a course
              </Link>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="text-[13px] text-[#475467]">
                  <tr>
                    <th className="p-2.5 font-semibold">Course</th>
                    <th className="p-2.5 text-right font-semibold">Recommended to</th>
                    <th className="p-2.5 text-right font-semibold">Opened</th>
                    <th className="p-2.5 text-right font-semibold">Applied</th>
                    <th className="p-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {d.courses.map((c) => (
                    <tr key={c.id} className="border-t border-[#EAECF0]">
                      <td className="px-2.5 py-3 font-semibold">{c.title}</td>
                      <td className="px-2.5 py-3 text-right">{c.reached}</td>
                      <td className="px-2.5 py-3 text-right">{c.opened}</td>
                      <td className="px-2.5 py-3 text-right">{c.applied}</td>
                      <td className="whitespace-nowrap px-2.5 py-3">
                        <CourseStatus status={c.status} pending={c.pending} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="m-0 text-[13px] text-[#475467]">A recommendation counts once per student per course, only when they meet your cut-off, subjects and fees.</p>
        </section>

        <section aria-labelledby="ud-reach" className="flex flex-col gap-3 rounded-2xl border border-[#EAECF0] bg-white px-5 py-[18px]">
          <h2 id="ud-reach" className="m-0 text-[16px] font-semibold">
            Who you're reaching
          </h2>
          {d.reach.students === 0 ? (
            <p className="m-0 text-[14px] text-[#475467]">No students reached yet. Students see your courses once a course is live and your plan has started.</p>
          ) : (
            <>
              <Breakdown title="Top states" rows={d.reach.topStates.map((s) => ({ label: s.state, count: s.count }))} />
              <Breakdown title="JAMB scores" rows={d.reach.scores} />
              <Link to="/university/reached" className="text-[14px] font-semibold text-[#004085]">
                See all {d.reach.students} students reached
              </Link>
            </>
          )}
        </section>
      </div>
    </>
  );
}

const Tile = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-[14px] border border-[#EAECF0] bg-white p-4">
    <p className="m-0 text-[13px] text-[#475467]">{label}</p>
    <p className="m-0 mt-1 text-[26px] font-bold">{value}</p>
  </div>
);

const Breakdown = ({ title, rows }: { title: string; rows: { label: string; count: number }[] }) =>
  rows.length ? (
    <div className="flex flex-col gap-1.5 border-t border-[#EAECF0] pt-2.5 text-[14px] first:border-t-0 first:pt-0">
      <span className="text-[13px] text-[#475467]">{title}</span>
      {rows.map((r) => (
        <div key={r.label} className="flex justify-between">
          <span>{r.label}</span>
          <span className="font-semibold">{r.count}</span>
        </div>
      ))}
    </div>
  ) : null;

export const CourseStatus = ({ status, pending }: { status: string; pending?: boolean }) => {
  if (status === "LIVE") return pending ? <Pill tone="amber">Change in review</Pill> : <Pill tone="green">Live</Pill>;
  if (status === "IN_REVIEW") return <Pill tone="amber">In review</Pill>;
  if (status === "REJECTED") return <Pill tone="red">Needs changes</Pill>;
  if (status === "PAUSED") return <Pill tone="grey">Paused</Pill>;
  return <Pill tone="grey">Draft</Pill>;
};
