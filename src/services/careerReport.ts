import api from "../api/axios";
import type { TraitKey } from "../data/personality";

/* The personality report on the Career path page. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);

export type ReportWriting = {
  heroLine: string;
  who: [string, string];
  strengths: string[];
  growth: string[];
  careers: { key: string; label: string; tag: string; reason: string }[];
};

export type CareerReport = {
  id: string;
  createdAt: number;
  scores: Record<TraitKey, number>;
  ranked: { key: TraitKey; name: string; formal: string; score: number }[];
  strongest: TraitKey[];
  writing: ReportWriting;
  chosenCareer: string | null;
  feedbackDue: boolean;
};

export type MyReport = {
  report: CareerReport | null;
  hasOldResult: boolean;
  retakeAt: number | null;
  student: { firstname: string; name: string; region: string | null; classLevel: string | null };
};

export type PastReport = {
  id: string;
  createdAt: number;
  current: boolean;
  strongest: string;
  chosenCareer: string | null;
  old?: boolean;
  careers?: string[];
};

export const getMyReport = () => data<MyReport>(api.get("/career/report"));
export const getMyReports = () => data<PastReport[]>(api.get("/career/reports"));
export const getPastReport = (id: string) => data<CareerReport>(api.get(`/career/reports/${id}`));
export const chooseCareer = (career: string) => data<{ career: string; label: string }>(api.post("/career/report/choose", { career }));
/** Feedback answers: rating 1 to 4, the part that helped most, and an optional note. */
export const sendReportFeedback = (body: { rating: number; part: string | null; wrong: string }) => api.post("/career/report/feedback", body).then((r) => r.data);
/** The feedback pop-up opened on this visit. The server stops asking after 3 visits. */
export const markFeedbackShown = () => api.post("/career/report/feedback/shown").then((r) => r.data);

/** Both survey parts for the signed-in student. Resolves with the reply body, including a refused retake. */
export const submitMySurvey = (body: { answers: { question: string; answer: string }[]; personality: { id: string; value: number }[] }) =>
  api
    .post("/career/survey", body)
    .then((r) => r.data)
    .catch((e) => {
      if (e?.response?.data) return e.response.data;
      throw e;
    });

export const longDate = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
export const shortDate = (ms: number) => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/* ---------------- Course matches for one career ---------------- */

export type Tier = "reach" | "realistic" | "safety";

export type CourseMatch = {
  courseId: string;
  title: string;
  school: string;
  schoolId: string;
  schoolType: string;
  region: string | null;
  tier: Tier;
  tierLabel: string;
  chance: number;
  chanceLabel: string;
  score: number;
  cutOff: number;
  estimated: boolean;
  explanation: string;
  ranking: { label: string; source: string } | null;
  yearOneCost: number | null;
  career: string;
  careerLabel: string;
  fromCareer: string | null;
  ambitious?: boolean;
  /** A partner university course (5 December 2026): always labelled "Partner university". */
  partner?: { uniCourseId: string; university: string; applied: string | null; applicationId: string | null };
};

export type CourseMatches = {
  career: string;
  careerLabel: string;
  mode: "real" | "predicted";
  score: number;
  predictedRange: { low: number; high: number } | null;
  /** Above the cut-off of every course found: the page says so, and the Reach is the most competitive. */
  highScorer?: boolean;
  locked: boolean;
  counts: { top: number; others: number };
  top: { tier: Tier; tierLabel: string; match: CourseMatch | null; plan?: { title: string; steps: string[] } }[];
  others: CourseMatch[];
  savedTiers: Tier[];
  /** Partner universities the student fits, at most one per tier (own course page only). */
  partners?: (CourseMatch & { partner: NonNullable<CourseMatch["partner"]> })[];
  /** The student's yearly budget, when they set one in Financing. */
  budget?: number | null;
};

/** Resolves with the matches, or with the error body ({ code: "NO_RESULTS" | "NO_REPORT" }) so the page can react. */
const withCode = <T,>(p: Promise<{ data: { data: T } }>) =>
  p
    .then((r) => ({ ok: true as const, data: r.data.data }))
    .catch((e) => {
      const body = e?.response?.data;
      if (body) return { ok: false as const, code: (body.code as string) || "", message: (body.message as string) || "Something went wrong. Please try again." };
      throw e;
    });

/** practice: a practice exam score to try instead of the saved JAMB score (nothing is saved). */
export const getCourseMatches = (career: string, practice?: number | null) =>
  withCode<CourseMatches>(api.get(`/career/courses`, { params: practice ? { career, practice } : { career } }));
export const getResultsStatus = () => data<{ mode: "real" | "predicted" | null }>(api.get("/career/results-status"));

/* ---------------- Predicted results ---------------- */

export type PredictedSubject = { name: string; t1: number; t2: number; average: number; grade: string };
export type Predicted = {
  classLevel: string | null;
  terms: string[];
  subjects: PredictedSubject[];
  createdAt: number;
  utme: { total: number; low: number; high: number; subjects: string[] };
};
export const getPredicted = () => data<Predicted | null>(api.get("/career/predicted"));
export const deletePredicted = () => api.delete("/career/predicted");
export const savePredicted = (body: { classLevel: string; terms: string[]; subjects: { name: string; t1: number; t2: number }[] }) =>
  data<Predicted>(api.post("/career/predicted", body));

/** Same bands the server uses, for the live preview in the form. */
export const waecGrade = (avg: number) =>
  avg >= 75 ? "A1" : avg >= 70 ? "B2" : avg >= 65 ? "B3" : avg >= 60 ? "C4" : avg >= 55 ? "C5" : avg >= 50 ? "C6" : avg >= 45 ? "D7" : avg >= 40 ? "E8" : "F9";

/* ---------------- Parent link ---------------- */

export const getParentCourses = (token: string, career: string) =>
  withCode<CourseMatches>(api.get(`/reports/parent/${encodeURIComponent(token)}/courses`, { params: { career } }));
export const startParentUnlock = (token: string, email: string, career?: string | null) =>
  data<{ authorization_url: string; reference: string }>(api.post(`/reports/parent/${encodeURIComponent(token)}/unlock`, { email, career: career || undefined }));

/* ---------------- Admin: admission data ---------------- */

export type AdmissionPreview = {
  sheets: string[];
  matched: { name: string; school: string; schoolId: string; changes: string[] }[];
  unmatched: string[];
  saved: number;
};
export type AdmissionRow = { schoolId: string; schoolName: string; ranking: string | null; applicantsPerPlace: number | null; updatedAt: number };
export type FeedbackSummary = { count: number; average: number | null; scale: number; parts: Record<string, number>; recent: { rating: number; wrong: string; createdAt: number }[] };

export const uploadAdmissionData = (file: File, confirm: boolean) => {
  const form = new FormData();
  form.append("file", file);
  return data<AdmissionPreview>(api.post(`/admission-data/upload${confirm ? "?confirm=1" : ""}`, form, { headers: { "Content-Type": "multipart/form-data" } }));
};
export const listAdmissionData = () => data<AdmissionRow[]>(api.get("/admission-data"));
export const getFeedbackSummary = () => data<FeedbackSummary>(api.get("/admission-data/report-feedback"));

/* ---------------- The Admission report: the three saved courses ---------------- */

export type SavedCourse = {
  tier: Tier;
  tierLabel: string;
  courseId: string;
  title: string;
  school: string;
  schoolType: string;
  region: string | null;
  chance: number | null;
  chanceLabel: string | null;
  explanation: string | null;
  ranking: { label: string; source: string } | null;
  yearOneCost: number | null;
};
/**
 * noResults: no JAMB or predicted results; locked: results but not subscribed (count only);
 * noneSaved: subscribed but no dashboard slot filled yet; ready: up to three courses.
 */
export type SavedCourses = {
  status: "noResults" | "locked" | "noneSaved" | "ready";
  mode: "real" | "predicted" | null;
  savedCount: number;
  items: SavedCourse[];
};
export const getSavedCourses = () => data<SavedCourses>(api.get("/career/saved-courses"));

export const nairaShort = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
