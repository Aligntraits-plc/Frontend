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

/** A career the student added themselves with "Add a career" (23 December 2026). */
export type AddedCareer = { key: string; label: string };

export type CareerReport = {
  id: string;
  createdAt: number;
  scores: Record<TraitKey, number>;
  ranked: { key: TraitKey; name: string; formal: string; score: number }[];
  strongest: TraitKey[];
  writing: ReportWriting;
  /** Careers the student added, oldest first. Empty on past reports. */
  added?: AddedCareer[];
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
/** Careers the student can still add, A to Z. */
export const getCareersToAdd = () => data<AddedCareer[]>(api.get("/career/report/careers"));
/** Both answer with the updated report. */
export const addCareer = (career: string) => data<CareerReport>(api.post("/career/report/careers", { career }));
export const removeCareer = (career: string) => data<CareerReport>(api.delete("/career/report/careers", { params: { career } }));
/** The name of a career on the report, suggested or added. */
export const careerName = (report: CareerReport | null | undefined, key: string | null) =>
  report?.writing.careers.find((c) => c.key === key)?.label || report?.added?.find((c) => c.key === key)?.label;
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
  /** Why this course suits the student, when Ally on reports picked it (22 Dec 2026). */
  reason?: string;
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
export const startParentUnlock = (token: string, email: string, career?: string | null, plan: "QUARTERLY" | "YEARLY" = "QUARTERLY", extend = false) =>
  data<{ authorization_url: string; reference: string }>(api.post(`/reports/parent/${encodeURIComponent(token)}/unlock`, { email, career: career || undefined, plan, extend: extend || undefined }));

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

/* ---------------- One course page for "View Details" (17 December 2026) ---------------- */

export type FundingType = "loan" | "income_share" | "scholarship";
export type CoursePageChance =
  | { state: "locked" | "noResults" }
  | { state: "notEligible"; reason: string }
  | { state: "ready"; chance: number; chanceLabel: string; tier: Tier | null; tierLabel: string | null; sentence: string; outOfReach: boolean };
/** One line of the subject list. `options` is the full list behind a short name such as "Any other subject". */
export type SubjectLine = { name: string; count: number; grade?: string; options: string[] | null };
export type CoursePage = {
  /** When a university changed this course since the student saved it or it was suggested (22 Dec 2026). */
  changedAt?: string | null;
  changedWhat?: string[];
  course: { id: string; title: string; programLevel: string; duration: string | null; tuition: number | null; acceptanceFee: number | null; yearOneCost: number | null; website: string | null; about: string | null };
  school: { id: string; name: string; type: string; state: string | null; logo: string | null; website: string | null; ranking: { label: string; source: string } | null };
  requirements: {
    jamb: {
      subjects: string[];
      lines?: SubjectLine[];
      schoolCutOff: number | null;
      cutOffIsMinimum: boolean;
      target: number | null;
      estimated: boolean;
      why: string | null;
      scale: { low: number; target: number; high: number } | null;
    } | null;
    olevel: { examType: string; subjects: { name: string; grade: string }[]; lines?: SubjectLine[] }[];
  };
  access: { subscribed: boolean; results: "real" | "predicted" | null };
  chance: CoursePageChance;
  partner: { uniCourseId: string; university: string; closesOn: string | null; applied: string | null; canApply: boolean; reason: string | null } | null;
  saved: { tier: Tier | null; application: string | null };
  savedBy: number | null;
  getReady: { subjects: string[]; workshops: { slug: string; title: string }[] };
  others: { courseId: string; title: string; school: string; schoolType: string; tier: Tier; tierLabel: string; chance: number; yearOneCost: number | null }[];
  funding: Record<FundingType, boolean>;
};
export type TierTaken = { tier: Tier; tierLabel: string; current: { courseId: string; title: string; school: string } | null; this: { courseId: string; title: string; school: string; chance: number } };
/* "This course changed" note (22 Dec 2026). */
export type CourseChanges = { count: number; courses: { courseId: string; title: string; school: string; changedAt: string; what: string[] }[] };
export const getCourseChanges = () => data<CourseChanges>(api.get("/career/changes"));
export const markCourseChangesSeen = () => api.post("/career/changes/seen").then(() => undefined);

export const getCoursePage = (courseId: string) => data<CoursePage>(api.get(`/career/course-page/${courseId}`));
export const saveCourse = (courseId: string, replace?: boolean) =>
  api.post(`/career/course-page/${courseId}/save`, replace === undefined ? {} : { replace }).then((r) => ({ message: r.data.message as string, data: r.data.data as { tier: Tier | null; tierLabel?: string } }));
export const unsaveCourse = (courseId: string) => api.delete(`/career/course-page/${courseId}/save`);
export const setFundingInterest = (courseId: string, type: FundingType, on: boolean) =>
  on ? api.post(`/career/course-page/${courseId}/funding`, { type }) : api.delete(`/career/course-page/${courseId}/funding`, { data: { type } });

/* School tab, Explore courses (20 Dec 2026). */
export type ExploreChance =
  | { state: "locked" | "noResults" | "notFit" }
  | { state: "ready"; tier: Tier; tierLabel: string; chance: number };
export type ExploreItem = {
  courseId: string;
  title: string;
  school: { id: string; name: string; initials: string; logo: string | null; type: string; state: string | null };
  ranking: { label: string; source: string } | null;
  yearOneCost: number | null;
  partner: boolean;
  saved: Tier | null;
  chance: ExploreChance;
};
export type ExploreResult = {
  total: number;
  page: number;
  pageSize: number;
  sort: "chance" | "cost" | "ranking" | "name";
  items: ExploreItem[];
  access: { subscribed: boolean; results: "real" | "predicted" | null };
  options: { fields: string[]; states: string[]; types: string[]; costs: number[] };
};
export type ExploreQuery = {
  q?: string;
  field?: string;
  state?: string;
  type?: string[];
  maxCost?: number | null;
  tier?: Tier[];
  partner?: boolean;
  sort?: string;
  page?: number;
};
export const exploreCourses = (query: ExploreQuery) =>
  data<ExploreResult>(
    api.get(`/career/explore`, {
      params: {
        q: query.q || undefined,
        field: query.field || undefined,
        state: query.state || undefined,
        type: query.type?.length ? query.type.join(",") : undefined,
        maxCost: query.maxCost || undefined,
        tier: query.tier?.length ? query.tier.join(",") : undefined,
        partner: query.partner ? "true" : undefined,
        sort: query.sort || undefined,
        page: query.page || undefined,
      },
    }),
  );
