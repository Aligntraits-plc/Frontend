import api from "../api/axios";

/* API calls for the 3 December 2026 features: referral partners, partner school insights,
   education news, practice exams and ambassador flags. Backend: src/routes/growthRoutes.ts. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);
const msg = (p: Promise<{ data: { message: string } }>) => p.then((r) => r.data.message);

export const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;

/* ----------------------------- Referral partners ----------------------------- */

export type Partner = { id: string; name: string; slug: string; email: string; hasAccount: boolean; active: boolean; createdAt: string; link: string };
export type PartnerRow = Partner & { signedUp: number; paid: number; payments: number; earned: number; paidOut: number; balance: number };
export type PartnerTotals = { signedUp: number; paid: number; payments: number; earned: number; paidOut: number; balance: number };
export type Earning = { student: string; plan: string; amount: number; currency: string; share: number; reference: string; paidAt: string; status?: "owed" | "paid out" };
export type Payout = { id?: string; amount: number; paidOn: string; reference: string | null; recordedBy: string | null };

export const listPartners = () => data<{ partners: PartnerRow[]; totals: { partners: number; signedUp: number; paid: number; balance: number }; share: number }>(api.get("/admin/partners"));
export const createPartner = (body: { name: string; email: string; slug: string }) => msg(api.post("/admin/partners", body));
export const getPartner = (id: string) =>
  data<{ partner: Partner; totals: PartnerTotals; earnings: Earning[]; payouts: Payout[]; share: number }>(api.get(`/admin/partners/${id}`));
export const updatePartner = (id: string, body: { active?: boolean; name?: string }) => msg(api.patch(`/admin/partners/${id}`, body));
export const recordPayout = (id: string, body: { amount: string; paidOn: string; reference: string }) => msg(api.post(`/admin/partners/${id}/payouts`, body));

export type Statement = {
  partner: Partner;
  share: number;
  month: string;
  months: string[];
  opening: number;
  earned: number;
  paidOut: number;
  closing: number;
  payments: number;
  rows: Omit<Earning, "status">[];
  payouts: Payout[];
  generatedAt: string;
};
export const getStatement = (id: string | null, month?: string) =>
  data<Statement>(api.get(id ? `/admin/partners/${id}/statement` : "/partners/me/statement", { params: month ? { month } : {} }));

export type MyPartner = {
  name: string;
  link: string;
  active: boolean;
  share: number;
  totals: { signedUp: number; paid: number; earned: number; paidOut: number; balance: number };
  recent: { kind: "paid" | "signup"; who: string; plan: string | null; amount: number; currency: string; at: string; paidYet?: boolean }[];
};
export const getMyPartner = () => data<MyPartner>(api.get("/partners/me"));
export const claimPartner = (slug: string) => api.post("/partners/claim", { slug });

/* ----------------------------- School insights ----------------------------- */

export type Health = "active" | "slowing" | "attention";
export type SchoolHealth = {
  id: string;
  name: string;
  state: string | null;
  students: number;
  tookSurvey: number;
  surveyPct: number;
  addedResults: number;
  resultsPct: number;
  seats: number;
  seatsUsed: number;
  codeEndsAt: string | null;
  counsellorLastSeen: string | null;
  counsellors: number;
  pendingInvites: number;
  openFlags: number;
  health: Health;
  reasons: string[];
};
export const getSchoolsHealth = () => data<{ schools: SchoolHealth[]; alerts: { id: string; name: string; reasons: string[] }[] }>(api.get("/admin/school-insights"));
export type SchoolDetail = {
  school: { id: string; name: string; state: string | null; contactEmail: string | null; createdAt: string };
  health: SchoolHealth;
  codes: { code: string; seats: number; used: number; expiresAt: string }[];
  counsellors: { name: string; email: string; lastSeen: string | null; joined: boolean }[];
  classes: { level: string; joined: number; surveyed: number }[];
  activity: { at: string; text: string }[];
};
export const getSchoolDetail = (id: string) => data<SchoolDetail>(api.get(`/admin/school-insights/${id}`));

/* ----------------------------- News ----------------------------- */

export type NewsItem = { id: string; title: string; source: string; url: string; summary: string; action: string; topic: string; date: string | null };
export const getLatestNews = () => data<NewsItem[]>(api.get("/news/latest"));
export const getNewsItem = (id: string) => data<NewsItem>(api.get(`/news/${id}`));
export type NewsSource = { id: string; name: string; feedUrl: string; topic: string; active: boolean; lastFetchedAt: string | null; lastError: string | null };
export const getAdminNews = () =>
  data<{ pending: (NewsItem & { excerpt: string })[]; published: (NewsItem & { approvedAt: string })[]; sources: NewsSource[] }>(api.get("/admin/news"));
export const publishNews = (id: string, body: { summary: string; action: string; topic: string; title: string }) => msg(api.post(`/admin/news/${id}/publish`, body));
export const setNewsStatus = (id: string, status: "skipped" | "pending") => msg(api.post(`/admin/news/${id}/status`, { status }));
export const saveNewsSource = (body: Partial<NewsSource>) => msg(api.post("/admin/news/sources", body));
export const fetchNewsNow = () => msg(api.post("/admin/news/fetch"));
export const TOPIC_LABEL: Record<string, string> = { education: "Education", careers: "Careers", tech: "Tech" };

/* ----------------------------- Practice exams ----------------------------- */

export type ExamKind = "JAMB" | "WAEC";
export type ExamMode = "warmup" | "prepared" | "often" | "exam";
export type ExamOptions = {
  exams: { value: ExamKind; label: string; maxSubjects: number; secondsPerQuestion: number }[];
  subjects: Record<ExamKind, { subject: string; questions: number }[]>;
  modes: { value: ExamMode; perSubject: { JAMB: number; WAEC: number; englishJamb: number } }[];
};
export const getExamOptions = () => data<ExamOptions>(api.get("/exams/options"));
export const startAttempt = (body: { exam: ExamKind; subjects: string[]; mode: ExamMode }) => data<{ id: string }>(api.post("/exams/attempts", body));

export type AttemptQuestion = { id: string; subject: string; topic: string; stem: string; options: string[]; chosen?: number | null; correct?: number; explanation?: string; flagged?: boolean };
export type AttemptResult = {
  correct: number;
  total: number;
  perSubject: { subject: string; correct: number; total: number; score100: number }[];
  practiceScore: number;
  scaleMax: number;
  weakTopics: { subject: string; topic: string; correct: number; total: number }[];
  usedSeconds: number;
};
export type Attempt = {
  id: string;
  exam: ExamKind;
  mode: ExamMode;
  subjects: string[];
  total: number;
  startedAt: string;
  endsAt: string | null;
  serverNow: string;
  status: "running" | "finished";
  questions: AttemptQuestion[];
  answers?: Record<string, number>;
  flags?: string[];
  finishedAt?: string;
  result?: AttemptResult;
};
export const getAttempt = (id: string) => data<Attempt>(api.get(`/exams/attempts/${id}`));
export const saveAttempt = (id: string, body: { answers: Record<string, number | null>; flags: string[] }) => api.put(`/exams/attempts/${id}`, body);
export const checkAnswer = (id: string, questionId: string) => data<{ correct: number; explanation: string }>(api.post(`/exams/attempts/${id}/check`, { questionId }));
export const finishAttempt = (id: string) => data<Attempt>(api.post(`/exams/attempts/${id}/finish`));

export const MODE_INFO: Record<ExamMode, { label: string; text: string }> = {
  warmup: { label: "Warm up", text: "Easier questions to get going. See the answer after each one." },
  prepared: { label: "Prepared", text: "A mix of easy and hard questions from every topic in the syllabus. Timed." },
  often: { label: "Often tested", text: "Topics that came up in most of the last 4 years' papers." },
  exam: { label: "Exam", text: "The full paper, timed like the real exam. Answers only at the end." },
};
/** How a subject is named on screen for each exam. */
export const subjectLabel = (subject: string, exam: ExamKind) =>
  subject === "English" ? (exam === "JAMB" ? "Use of English" : "English Language") : subject === "Financial Accounting" && exam === "JAMB" ? "Principles of Accounts" : subject;

/* ----------------------------- Ambassador flags ----------------------------- */

export const getFlagPower = () => data<{ canFlag: boolean; schoolId: string | null; schoolName: string | null }>(api.get("/community/flag-power"));
/** Flags the author of a message in the school channel (ambassadors only). */
export const flagAccount = (messageId: string, reason: string) => msg(api.post("/community/flags", { messageId, reason }));
export type SchoolFlag = { id: string; studentId: string; name: string; joinedBy: string; usedCode: boolean; reason: string; createdAt: string };
export const getPortalFlags = () => data<SchoolFlag[]>(api.get("/school-portal/flags"));
export const resolveFlag = (id: string, decision: "keep" | "remove") => msg(api.post(`/school-portal/flags/${id}`, { decision }));
