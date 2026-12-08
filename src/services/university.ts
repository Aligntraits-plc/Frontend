import api from "../api/axios";

/* API calls for university partners (5 December 2026). Backend: src/routes/universityRoutes.ts. */

const data = <T,>(p: Promise<{ data: { data: T } }>) => p.then((r) => r.data.data);
const full = <T,>(p: Promise<{ data: { data: T; message: string } }>) => p.then((r) => ({ data: r.data.data, message: r.data.message }));

export const naira = (n: number | null | undefined) => (n == null ? "" : `₦${Math.round(n).toLocaleString("en-NG")}`);
export const shortDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

/* ------------------------------ Students ------------------------------ */

export type PartnerTag = { uniCourseId: string; university: string; applied: string | null; applicationId: string | null };

export const markPartnersSeen = (uniCourseIds: string[]) => api.post("/university-partners/seen", { uniCourseIds }).catch(() => undefined);
export const markPartnerOpened = (uniCourseId: string) => api.post("/university-partners/opened", { uniCourseId }).catch(() => undefined);

export type ApplyPreview = {
  course: { id: string; title: string; university: string; state: string | null };
  share: Snapshot;
  hasReport: boolean;
  missing: ("phone" | "results")[];
  application: { id: string; status: string; at: string } | null;
};
export type Snapshot = {
  name: string;
  phone: string;
  email: string;
  state: string;
  stateOfOrigin: string;
  dob: string | null;
  classLevel: string;
  jamb: { year: number | null; total: number; subjects: { subject: string; score: number | null }[] } | null;
  predictedJamb: { low: number; high: number } | null;
  olevel: { status: string; examBody: string; year: number | null; sittings: number; grades: { subject: string; grade: string }[] };
  personality: { headline: string; strengths: string[]; topTraits: string[] } | null;
  parent: { name: string; relation: string; phone: string } | null;
};
export const getApplyPreview = (uniCourseId: string) => data<ApplyPreview>(api.get(`/university-partners/apply/${uniCourseId}`));
export const sendApplication = (uniCourseId: string, body: { consent: boolean; shareReport: boolean }) =>
  full<{ id: string; status: string }>(api.post(`/university-partners/apply/${uniCourseId}`, body));

export type MyApplication = { id: string; course: string; university: string; status: string; code: string; appliedAt: string; openedAt: string | null; sharedReport: boolean; canWithdraw: boolean };
export const getMyApplications = () => data<MyApplication[]>(api.get("/university-partners/applications"));
export const withdrawApplication = (id: string) => full(api.post(`/university-partners/applications/${id}/withdraw`));

/* --------------------------- University portal --------------------------- */

export type UniPlan = { id: string; plan: string; label: string; quota: number; used: number; left: number; priceNaira: number; courseLimit: number | null; status: string; startsAt: string | null; endsAt: string | null };
export type UniMe = {
  university: { id: string; name: string; state: string | null; agreementAt: string | null };
  me: { name: string; role: "OWNER" | "OFFICER" | "VIEWER"; roleLabel: string };
  live: { live: boolean; reason: string | null; reasonText: string | null };
  plan: UniPlan | null;
  requestedPlan: UniPlan | null;
  courses: { live: number; inReview: number; draft: number; paused: number };
  newApplicants: number;
  setup: { agreement: boolean; courses: boolean; plan: boolean };
};
export const getUniMe = () => data<UniMe>(api.get("/university/me"));
export const acceptAgreement = () => full(api.post("/university/agreement", { agree: true }));
export const requestPlan = (plan: string) => full<UniPlan>(api.post("/university/plan", { plan }));

export type UniOverview = {
  plan: UniPlan | null;
  tiles: { used: number; quota: number; opened: number; applied: number; replyDays: number | null; waiting: number };
  courses: { id: string; title: string; status: string; pending: boolean; reached: number; opened: number; applied: number }[];
  reach: { students: number; topStates: { state: string; count: number }[]; scores: { label: string; count: number }[] };
};
export const getUniOverview = () => data<UniOverview>(api.get("/university/overview"));

export type ReachRow = { id: string; email: string; state: string | null; course: string; courseId: string; tier: string; score: number | null; shownAt: string };
export const getUniReach = (course?: string) => data<{ courses: { id: string; title: string }[]; rows: ReachRow[] }>(api.get("/university/reach", { params: course ? { course } : {} }));

export type ApplicantRow = { id: string; name: string; course: string; jamb: number | null; predicted: string | null; state: string; status: string; statusLabel: string; appliedAt: string; waitingDays: number | null; opened: boolean };
export const getApplicants = (status: string) => data<{ counts: Record<string, number>; total: number; rows: ApplicantRow[] }>(api.get("/university/applicants", { params: { status } }));
export type Applicant = { id: string; course: string; status: string; statusLabel: string; appliedAt: string; consentAt: string; notes: string; sharedReport: boolean; student: Snapshot; canEdit: boolean };
export const getApplicant = (id: string) => data<Applicant>(api.get(`/university/applicants/${id}`));
export const updateApplicant = (id: string, body: { status?: string; notes?: string }) => full<{ status: string; statusLabel: string; notes: string }>(api.patch(`/university/applicants/${id}`, body));
export type SharedReport = {
  traits: { key: string; name: string; score: number }[];
  writing: { heroLine: string; who: string[]; strengths: string[]; growth: string[]; careers: { label: string; reason: string }[] };
};
export const getApplicantReport = (id: string) => data<SharedReport>(api.get(`/university/applicants/${id}/report`));

export type UniCourse = {
  id: string;
  title: string;
  faculty: string;
  lengthYears: number | null;
  closesOn: string | null;
  cutOff: number | null;
  jambSubjects: string[];
  olevelSubjects: string[];
  tuition: number | null;
  otherFees: number | null;
  hostel: number | null;
  yearCost: number | null;
  status: "DRAFT" | "IN_REVIEW" | "LIVE" | "REJECTED" | "PAUSED";
  pending: boolean;
  reviewNote: string | null;
  submittedAt: string | null;
  linked: boolean;
};
export const getUniCourses = () => data<{ rows: UniCourse[]; limit: number | null; used: number; canEdit: boolean }>(api.get("/university/courses"));
export type CourseInput = {
  title: string;
  faculty: string;
  lengthYears: string;
  closesOn: string;
  cutOff: string;
  jambSubjects: string[];
  olevelSubjects: string[];
  tuition: string;
  otherFees: string;
  hostel: string;
  submit: boolean;
};
export const saveUniCourse = (id: string | null, body: CourseInput) => full<UniCourse>(id ? api.patch(`/university/courses/${id}`, body) : api.post("/university/courses", body));
export const setUniCourseStatus = (id: string, action: "pause" | "resume" | "delete") => full(api.post(`/university/courses/${id}/status`, { action }));

export type UniTeam = {
  canManage: boolean;
  people: { userId: string; name: string; email: string; role: string; roleLabel: string; lastSeen: string | null; you: boolean }[];
  invites: { id: string; email: string; role: string; roleLabel: string; expiresAt: string; expired: boolean }[];
};
export const getUniTeam = () => data<UniTeam>(api.get("/university/team"));
export const inviteUniMember = (email: string, role: string) => full(api.post("/university/team/invite", { email, role }));
export const resendUniInvite = (id: string) => full(api.post(`/university/team/invites/${id}/resend`));
export const removeUniMember = (userId: string) => full(api.delete(`/university/team/${userId}`));

export const PLAN_CARDS = [
  { key: "PILOT", label: "Pilot", price: 50000, quota: 100, each: 500, courses: "Up to 3 courses", extra: "Weekly report", start: true },
  { key: "GROWTH", label: "Growth", price: 200000, quota: 500, each: 400, courses: "Up to 10 courses", extra: "Weekly report", start: false },
  { key: "PARTNER", label: "Partner", price: 525000, quota: 1500, each: 350, courses: "All your courses", extra: "Weekly report and a termly review", start: false },
] as const;

/* ------------------------------ AlignTraits admin ------------------------------ */

export type AdminUniRow = {
  id: string;
  name: string;
  state: string | null;
  plan: string | null;
  used: number;
  quota: number;
  applicants: number;
  waiting: number;
  replyDays: number | null;
  profilesOpened: number;
  lastActive: string | null;
  status: string;
  live: boolean;
  liveReason: string | null;
  health: "live" | "attention" | "setup";
  team: number;
};
export type AdminUniAlert = { kind: string; universityId: string; text: string; action: "remind" | "open" };
export const adminListUniversities = () => data<{ rows: AdminUniRow[]; alerts: AdminUniAlert[] }>(api.get("/admin/universities"));
export const adminCreateUniversity = (body: { name: string; schoolId: string; state: string; ownerEmail: string }) => full(api.post("/admin/universities", body));
export type CatalogueSchool = { id: string; name: string; region: string; schoolType: string; partner: boolean };
export const adminCatalogueSchools = (q: string) => data<{ rows: CatalogueSchool[]; total: number }>(api.get("/admin/universities/catalogue", { params: { q } }));
export type AdminUniDetail = {
  university: { id: string; name: string; state: string | null; schoolId: string | null; status: string; pausedReason: string | null; agreementAt: string | null; contactEmail: string | null };
  live: { live: boolean; reasonText: string | null };
  team: { userId: string; name: string; email: string; role: string }[];
  invites: { id: string; email: string; role: string; expired: boolean }[];
  plans: { id: string; label: string; plan: string; quota: number; used: number; priceNaira: number; status: string; startsAt: string | null; endsAt: string | null; reference: string | null; createdAt: string }[];
  courses: {
    id: string;
    title: string;
    faculty: string;
    status: string;
    pending: boolean;
    reviewNote: string | null;
    submittedAt: string | null;
    proposed: { cutOff: number | null; jambSubjects: string[]; olevelSubjects: string[]; tuition: number | null; otherFees: number | null; hostel: number | null; lengthYears: number | null; closesOn: string | null };
    catalogue: { id: string; title: string; price: number | null; acceptanceFee: number } | null;
  }[];
};
export const adminUniversity = (id: string) => data<AdminUniDetail>(api.get(`/admin/universities/${id}`));
export const adminCatalogueCourses = (id: string, q: string) => data<{ rows: { id: string; title: string; price: number; currency: string }[]; note?: string }>(api.get(`/admin/universities/${id}/catalogue-courses`, { params: { q } }));
export const adminStartPlan = (id: string, body: { planId?: string; plan?: string; reference: string; startsOn: string; days: number }) => full(api.post(`/admin/universities/${id}/plan`, body));
export const adminReviewCourse = (id: string, courseId: string, body: { decision: "approve" | "reject"; catalogueCourseId?: string; note?: string }) =>
  full(api.post(`/admin/universities/${id}/courses/${courseId}/review`, body));
export const adminSetUniversityStatus = (id: string, status: string, reason = "") => full(api.patch(`/admin/universities/${id}`, { status, reason }));
export const adminRemindUniversity = (id: string) => full(api.post(`/admin/universities/${id}/remind`));
export const adminInviteToUniversity = (id: string, email: string, role: string) => full(api.post(`/admin/universities/${id}/invites`, { email, role }));
export const adminResendUniversityInvite = (id: string, inviteId: string) => full(api.post(`/admin/universities/${id}/invites/${inviteId}/resend`));
