import api from "../api/axios";

/*
  A student's exam results (JAMB, WAEC, NECO and others), as the Career path pages use them.

  The server keeps results in one "academic record" with up to 10 numbered exam slots:
    ExamCountry1, ExamType1, ExamType1Subjects [..], ExamType1SubGrades [..]  ...  slot 10
  For JAMB the "grade" of a subject is its score out of 100; for O'level it is A1 to F9.
  These helpers turn that shape into a plain list of exams and back again.
*/

export type ExamSubject = { subject: string; grade: string };
export type Exam = { examType: string; country: string; subjects: ExamSubject[] };
export type MyResults = { recordId: string | null; exams: Exam[] };

const SLOTS = 10;

export const JAMB_TYPES = ["JAMB", "UTME"];
export const OLEVEL_TYPES = ["WAEC", "NECO", "GCE", "NABTEB"];
export const OLEVEL_GRADES = ["A1", "B2", "B3", "C4", "C5", "C6", "D7", "E8", "F9"];

export const isJamb = (e: Exam) => JAMB_TYPES.includes(e.examType.toUpperCase());
export const isOlevel = (e: Exam) => OLEVEL_TYPES.includes(e.examType.toUpperCase());

/** Reads the numbered slots of a saved record into a list of exams. */
export function examsFromRecord(record: Record<string, unknown> | null | undefined): Exam[] {
  if (!record) return [];
  const exams: Exam[] = [];
  for (let i = 1; i <= SLOTS; i++) {
    const examType = String(record[`ExamType${i}`] || "").trim();
    const subjects = record[`ExamType${i}Subjects`];
    const grades = record[`ExamType${i}SubGrades`];
    if (!examType || !Array.isArray(subjects) || !Array.isArray(grades)) continue;
    exams.push({
      examType,
      country: String(record[`ExamCountry${i}`] || "Nigeria"),
      subjects: subjects.map((s, j) => ({ subject: String(s), grade: String(grades[j] ?? "") })),
    });
  }
  return exams;
}

/** Writes a list of exams into the numbered slots, clearing the slots not used. */
export function recordFromExams(exams: Exam[]): Record<string, unknown> {
  const record: Record<string, unknown> = {};
  for (let i = 0; i < SLOTS; i++) {
    const exam = exams[i];
    record[`ExamCountry${i + 1}`] = exam ? exam.country : "";
    record[`ExamType${i + 1}`] = exam ? exam.examType : "";
    record[`ExamType${i + 1}Subjects`] = exam ? exam.subjects.map((s) => s.subject) : null;
    record[`ExamType${i + 1}SubGrades`] = exam ? exam.subjects.map((s) => s.grade) : null;
  }
  return record;
}

/** The student's saved results. Students have one record; the first one is used. */
export async function getMyResults(): Promise<MyResults> {
  const res = await api.get("/admission-logic/academic-records");
  const first = Array.isArray(res.data?.data) ? res.data.data[0] : null;
  return { recordId: first?.id ?? null, exams: examsFromRecord(first) };
}

/** Saves the results: updates the existing record, or creates the first one. */
export async function saveMyResults(recordId: string | null, exams: Exam[]): Promise<void> {
  const body = recordFromExams(exams);
  if (recordId) await api.put(`/admission-logic/academic-records/${recordId}`, body);
  else await api.post("/admission-logic/academic-records", body);
}
