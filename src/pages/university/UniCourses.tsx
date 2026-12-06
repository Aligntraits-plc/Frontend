import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Btn, Card, Field, Loading, inputClass } from "../../components/Admin/kit";
import { errorMessage } from "../../services/roles";
import { getUniCourses, naira, saveUniCourse, setUniCourseStatus, type UniCourse } from "../../services/university";
import { CourseStatus } from "./UniOverview";
import { useUni } from "./UniContext";

/* Design "5. University: add a course" (built 5 December 2026), with the list of courses it
   belongs to. Every new course and every change is checked by AlignTraits before students
   see it; a live course keeps showing what was approved while a change is checked. */
type Data = { rows: UniCourse[]; limit: number | null; used: number; canEdit: boolean };

export default function UniCourses() {
  const { refresh } = useUni();
  const [params, setParams] = useSearchParams();
  const [d, setD] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const edit = params.get("edit");
  const load = () =>
    getUniCourses()
      .then(setD)
      .catch((err) => setError(errorMessage(err, "We could not load your courses.")));
  useEffect(() => {
    load();
  }, []);

  if (error) return <p className="rounded-xl bg-[#FEF3F2] p-4 text-[14px] text-[#B42318]">{error}</p>;
  if (!d) return <Loading />;
  if (edit && d.canEdit) {
    const course = edit === "new" ? null : d.rows.find((r) => r.id === edit) || null;
    return (
      <Editor
        course={course}
        d={d}
        onDone={() => {
          setParams({});
          load();
          refresh();
        }}
      />
    );
  }

  const act = async (c: UniCourse, action: "pause" | "resume" | "delete") => {
    if (action === "delete" && !window.confirm(`Remove the draft "${c.title}"?`)) return;
    try {
      const r = await setUniCourseStatus(c.id, action);
      toast.success(r.message);
      load();
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[24px] font-bold">Courses</h1>
          <p className="m-0 text-[15px] text-[#475467]">{d.limit === null ? `${d.used} in use` : `${d.used} of ${d.limit} course slots used`}</p>
        </div>
        {d.canEdit && <Btn onClick={() => setParams({ edit: "new" })}>Add a course</Btn>}
      </div>
      {d.rows.length === 0 && <p className="m-0 rounded-2xl border border-dashed border-[#D0D5DD] bg-white px-4 py-8 text-center text-[14px] text-[#475467]">No courses yet. Add the courses you want students to see.</p>}
      <div className="flex flex-col gap-3">
        {d.rows.map((c) => (
          <Card key={c.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 text-[17px] font-semibold">{c.title}</h2>
                  <CourseStatus status={c.status} pending={c.pending} />
                </div>
                <p className="m-0 text-[14px] text-[#475467]">
                  {[c.faculty, c.cutOff ? `JAMB cut-off ${c.cutOff}` : null, c.yearCost ? `${naira(c.yearCost)} a year` : null].filter(Boolean).join(" · ")}
                </p>
                {c.reviewNote && <p className="m-0 mt-1 rounded-lg bg-[#FEF3F2] px-3 py-2 text-[14px] text-[#B42318]">AlignTraits: {c.reviewNote}</p>}
              </div>
              {d.canEdit && (
                <div className="flex flex-wrap gap-2">
                  <Btn tone="secondary" small onClick={() => setParams({ edit: c.id })}>
                    {c.status === "DRAFT" || c.status === "REJECTED" ? "Edit" : "Change"}
                  </Btn>
                  {c.status === "LIVE" && (
                    <Btn tone="secondary" small onClick={() => act(c, "pause")}>
                      Pause
                    </Btn>
                  )}
                  {c.status === "PAUSED" && (
                    <Btn tone="secondary" small onClick={() => act(c, "resume")}>
                      Resume
                    </Btn>
                  )}
                  {(c.status === "DRAFT" || c.status === "REJECTED") && (
                    <Btn tone="danger" small onClick={() => act(c, "delete")}>
                      Remove
                    </Btn>
                  )}
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

const split = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

function Editor({ course, d, onDone }: { course: UniCourse | null; d: Data; onDone: () => void }) {
  const { me } = useUni();
  const [f, setF] = useState({
    title: course?.title || "",
    faculty: course?.faculty || "",
    lengthYears: course?.lengthYears ? String(course.lengthYears) : "",
    closesOn: course?.closesOn || "",
    cutOff: course?.cutOff ? String(course.cutOff) : "",
    jamb: course?.jambSubjects.join(", ") || "",
    olevel: course?.olevelSubjects.join(", ") || "",
    tuition: course?.tuition != null ? String(course.tuition) : "",
    otherFees: course?.otherFees != null ? String(course.otherFees) : "",
    hostel: course?.hostel != null ? String(course.hostel) : "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"draft" | "submit" | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const num = (v: string) => Number(v.replace(/[^\d]/g, "")) || 0;
  const yearCost = num(f.tuition) + num(f.otherFees);
  const live = course && (course.status === "LIVE" || course.status === "PAUSED");

  const save = async (submit: boolean) => {
    setBusy(submit ? "submit" : "draft");
    setErrors({});
    try {
      const r = await saveUniCourse(course?.id || null, {
        title: f.title,
        faculty: f.faculty,
        lengthYears: f.lengthYears,
        closesOn: f.closesOn,
        cutOff: f.cutOff,
        jambSubjects: split(f.jamb),
        olevelSubjects: split(f.olevel),
        tuition: f.tuition,
        otherFees: f.otherFees,
        hostel: f.hostel,
        submit,
      });
      toast.success(r.message);
      onDone();
    } catch (err) {
      const fields = (err as { response?: { data?: { fields?: Record<string, string> } } })?.response?.data?.fields;
      if (fields) setErrors(fields);
      toast.error(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };
  const err = (k: string) => (errors[k] ? <span className="text-[12px] font-normal text-[#B42318]">{errors[k]}</span> : null);

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
      <form className="flex min-w-0 flex-1 flex-col gap-4" onSubmit={(e) => e.preventDefault()}>
        <div className="flex flex-col gap-1">
          <button type="button" onClick={onDone} className="self-start text-[14px] font-semibold text-[#004085]">
            ← Back to courses
          </button>
          <h1 className="m-0 text-[24px] font-bold">{course ? `Change ${course.title}` : "Add a course"}</h1>
          {d.limit !== null && <p className="m-0 text-[15px] text-[#475467]">{`${d.used} of ${d.limit} course slots used.`}</p>}
        </div>

        <Card>
          <h2 className="m-0 mb-3.5 text-[16px] font-semibold">The course</h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="Course name">
              <input className={inputClass} value={f.title} onChange={set("title")} />
              {err("title")}
            </Field>
            <Field label="Faculty">
              <input className={inputClass} value={f.faculty} onChange={set("faculty")} />
            </Field>
            <Field label="Length in years">
              <input className={inputClass} inputMode="numeric" value={f.lengthYears} onChange={set("lengthYears")} />
              {err("lengthYears")}
            </Field>
            <Field label="Applications close">
              <input className={inputClass} type="date" value={f.closesOn} onChange={set("closesOn")} />
            </Field>
          </div>
        </Card>

        <Card>
          <h2 className="m-0 mb-3.5 text-[16px] font-semibold">Who can get in</h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <Field label="JAMB cut-off for this course">
              <input className={inputClass} inputMode="numeric" value={f.cutOff} onChange={set("cutOff")} />
              {err("cutOff")}
            </Field>
            <Field label="JAMB subjects" hint="4 subjects, separated by commas">
              <input className={inputClass} value={f.jamb} onChange={set("jamb")} placeholder="English, Biology, Chemistry, Physics" />
              {err("jambSubjects")}
            </Field>
            <div className="sm:col-span-2">
              <Field label="O'level credits needed" hint="Separated by commas">
                <input className={inputClass} value={f.olevel} onChange={set("olevel")} placeholder="English, Mathematics, Biology, Chemistry, Physics" />
                {err("olevelSubjects")}
              </Field>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="m-0 mb-3.5 text-[16px] font-semibold">What it costs a year</h2>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <Field label="Tuition (₦)">
              <input className={inputClass} inputMode="numeric" value={f.tuition} onChange={set("tuition")} />
              {err("tuition")}
            </Field>
            <Field label="Other compulsory fees (₦)">
              <input className={inputClass} inputMode="numeric" value={f.otherFees} onChange={set("otherFees")} />
            </Field>
            <Field label="Hostel, if any (₦)">
              <input className={inputClass} inputMode="numeric" value={f.hostel} onChange={set("hostel")} />
            </Field>
          </div>
          <p className="m-0 mt-3 text-[13px] text-[#475467]">Students compare tuition plus compulsory fees{yearCost ? ` (${naira(yearCost)})` : ""} with their budget. Hostel is shown separately.</p>
        </Card>

        <div className="flex flex-wrap items-center gap-2.5">
          <Btn onClick={() => save(true)} busy={busy === "submit"} disabled={!!busy}>
            Send for checking
          </Btn>
          {!live && (
            <Btn tone="secondary" onClick={() => save(false)} busy={busy === "draft"} disabled={!!busy}>
              Save draft
            </Btn>
          )}
          <span className="text-[13px] text-[#475467]">
            {live ? "Students keep seeing the approved version until AlignTraits checks your change. " : ""}AlignTraits checks every course and fee change before students see it, usually within 2 working days.
          </span>
        </div>
      </form>

      <aside aria-labelledby="ce-prev" className="flex w-full shrink-0 flex-col gap-2.5 lg:w-[340px]">
        <h2 id="ce-prev" className="m-0 text-[14px] font-semibold text-[#475467]">
          How a student who fits sees it
        </h2>
        <div className="flex flex-col gap-2.5 rounded-2xl border-2 border-[#004085] bg-white p-4 text-[#002650]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#E6F2FF] px-2.5 py-[3px] text-[12px] font-bold text-[#0062CC]">REALISTIC</span>
            <span className="rounded-full border border-[#D0D5DD] px-2.5 py-[3px] text-[12px] font-semibold text-[#344054]">Partner university</span>
          </div>
          <span className="text-[17px] font-bold">{f.title || "Course name"}</span>
          <span className="text-[14px] text-[#33669D]">{[me?.university.name, me?.university.state].filter(Boolean).join(", ")}</span>
          <span className="text-[14px]">{f.cutOff ? `Your score clears the ${f.cutOff} cut-off` : "Cut-off not set yet"}</span>
          <span className="text-[14px]">{yearCost ? `${naira(yearCost)} a year, inside the student's budget` : "Fees not set yet"}</span>
          <span className="flex h-11 items-center justify-center rounded-xl bg-[#004085] text-[15px] font-bold text-white">Easy apply</span>
        </div>
        <p className="m-0 text-[13px] leading-normal text-[#475467]">Shown only to students who meet the cut-off, subjects and budget. Its group (Reach, Realistic, Safety net) comes from the student's chances, not from your plan.</p>
      </aside>
    </div>
  );
}
