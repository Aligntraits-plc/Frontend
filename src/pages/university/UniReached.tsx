import { useEffect, useState } from "react";
import { Loading } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getUniReach, shortDate, type ReachRow } from "../../services/university";

/* Students reached (5 December 2026): every student a course was recommended to, with their
   email, state and the date (Tosin's call). CSV download for the admissions team. */
export default function UniReached() {
  const [course, setCourse] = useState("");
  const [d, setD] = useState<{ courses: { id: string; title: string }[]; rows: ReachRow[] } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    setD(null);
    getUniReach(course || undefined)
      .then(setD)
      .catch((err) => setError(errorMessage(err, "We could not load the students reached.")));
  }, [course]);

  const csv = () => {
    if (!d) return;
    const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [["Email", "State", "Course", "Group", "JAMB", "Recommended on"].map(q).join(",")].concat(
      d.rows.map((r) => [r.email, r.state, r.course, r.tier, r.score, new Date(r.shownAt).toISOString().slice(0, 10)].map(q).join(","))
    );
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `students-reached-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[24px] font-bold">Students reached</h1>
          <p className="m-0 max-w-[640px] text-[15px] text-[#475467]">Students your courses were recommended to. Each counts once per course and plan.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {d && d.courses.length > 1 && (
            <select aria-label="Course" value={course} onChange={(e) => setCourse(e.target.value)} className="h-11 rounded-lg border border-[#D0D5DD] bg-white px-2.5 text-[14px]">
              <option value="">All courses</option>
              {d.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
          <button type="button" onClick={csv} disabled={!d?.rows.length} className="h-11 rounded-lg border border-[#D0D5DD] bg-white px-4 text-[14px] font-semibold text-[#344054] disabled:opacity-50">
            Download CSV
          </button>
        </div>
      </div>
      {error && <p className="m-0 text-[14px] text-[#B42318]">{error}</p>}
      {!d && !error && <Loading />}
      {d && d.rows.length === 0 && <p className="m-0 rounded-2xl border border-dashed border-[#D0D5DD] bg-white px-4 py-8 text-center text-[14px] text-[#475467]">No students reached yet.</p>}
      {d && d.rows.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-[#EAECF0] bg-white">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead className="bg-[#F9FAFB] text-[13px] text-[#475467]">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Email</th>
                <th className="p-2.5 font-semibold">State</th>
                <th className="p-2.5 font-semibold">Course</th>
                <th className="p-2.5 text-right font-semibold">JAMB</th>
                <th className="p-2.5 font-semibold">Recommended</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r) => (
                <tr key={r.id} className="border-t border-[#EAECF0]">
                  <td className="break-all px-3.5 py-3">{r.email}</td>
                  <td className="px-2.5 py-3">{r.state || "Not given"}</td>
                  <td className="px-2.5 py-3">
                    {r.course}
                    <span className="block text-[12px] text-[#475467]">{r.tier}</span>
                  </td>
                  <td className="px-2.5 py-3 text-right">{r.score ?? ""}</td>
                  <td className="whitespace-nowrap px-2.5 py-3 text-[#475467]">{shortDate(r.shownAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
