import {
  Navigate,
  RouterProvider,
  createBrowserRouter,
} from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { useAuth } from "./contexts/useAuth";
import { lazy, Suspense } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
// Layouts load on demand too, so a visitor on the home page does not download the
// dashboard and admin code (about 60 KB less on the first visit).
import { FinanceGate } from "./landing/components/FinanceGate";
const DashboardLayout = lazy(() => import("./layouts/DashboardLayout"));
const AdminLayout = lazy(() => import("./layouts/admin/AdminLayout"));
const AdminDashboardLayout = lazy(() => import("./layouts/admin/AdminDashboardLayout"));
import Root from "./layouts/Root";
import AnalyticsTracker from "./components/AnalyticsTracker";

const SettingsLayout = lazy(() => import("./layouts/SettingsLayout"));
import RequireRole from "./components/Admin/RequireRole";
import { ADMINS, CONTENT_TEAM, PANEL } from "./services/roles";
// Lazy imports for code splitting

const ErrorPage = lazy(() => import("./pages/ErrorPage"));
// const Home = lazy(() => import("./pages/Home"));
const Login = lazy(() => import("./pages/auth/Login"));
const SignUp = lazy(() => import("./pages/auth/Register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const Dashboard = lazy(() => import("./pages/dashboard/Dashboard"));
const Pathfinder = lazy(() => import("./pages/dashboard/Pathfinder"));
const Community = lazy(() => import("./pages/dashboard/Community"));
const CommunityHome = lazy(() => import("./components/community/CommunityHome"));
const ChannelView = lazy(() => import("./components/community/ChannelView"));
const TeamChat = lazy(() => import("./components/community/TeamChat"));
const EventsView = lazy(() => import("./components/community/EventsView"));
const Admin = lazy(() => import("./pages/admin/Index"));
const AdminLogin = lazy(() => import("./pages/admin/Login"));
const Schools = lazy(() => import("./pages/admin/Schools"));
const EditSchool = lazy(() => import("./pages/admin/EditSchool"));
const SchoolCourses = lazy(() => import("./pages/admin/SchoolCourses"));
const AddCourse = lazy(() => import("./pages/admin/AddCourse"));
const CourseDetails = lazy(() => import("./pages/admin/CourseDetails"));
const DataManagement = lazy(() => import("./pages/admin/DataManagement"));
const Loans = lazy(() => import("./pages/admin/Loans"));
const BulkCenter = lazy(() => import("./pages/admin/BulkCenter"));
const ProfileManagement = lazy(() => import("./pages/admin/ProfileManagement"));
const SchoolCodes = lazy(() => import("./pages/admin/SchoolCodes"));
const CommunityAdmin = lazy(() => import("./pages/admin/CommunityAdmin"));
const Team = lazy(() => import("./pages/admin/Team"));
const Finance = lazy(() => import("./pages/admin/Finance"));
const System = lazy(() => import("./pages/admin/System"));
const PartnerSchools = lazy(() => import("./pages/admin/PartnerSchools"));
const PartnerUniversities = lazy(() => import("./pages/admin/PartnerUniversities"));
const UniLayout = lazy(() => import("./pages/university/UniLayout"));
const UniLogin = lazy(() => import("./pages/university/UniLogin"));
const UniOverview = lazy(() => import("./pages/university/UniOverview"));
const UniApplicants = lazy(() => import("./pages/university/UniApplicants"));
const UniReached = lazy(() => import("./pages/university/UniReached"));
const UniCourses = lazy(() => import("./pages/university/UniCourses"));
const UniPlan = lazy(() => import("./pages/university/UniPlan"));
const UniTeam = lazy(() => import("./pages/university/UniTeam"));
const UniAccount = lazy(() => import("./pages/university/UniAccount"));
const EasyApply = lazy(() => import("./pages/dashboard/apply/EasyApply"));
const MyApplications = lazy(() => import("./pages/dashboard/apply/MyApplications"));
const Ambassadors = lazy(() => import("./pages/admin/Ambassadors"));
const Requests = lazy(() => import("./pages/admin/Requests"));
const AdmissionData = lazy(() => import("./pages/admin/AdmissionData"));
const Quiz = lazy(() => import("./pages/admin/Quiz"));
const WebsiteSettings = lazy(() => import("./pages/admin/WebsiteSettings"));
const AcceptInvite = lazy(() => import("./pages/invite/AcceptInvite"));
const ParentReport = lazy(() => import("./pages/ParentReport"));
const PortalLayout = lazy(() => import("./pages/school-portal/PortalLayout"));
const PortalLogin = lazy(() => import("./pages/school-portal/PortalLogin"));
const PortalStudents = lazy(() => import("./pages/school-portal/Students"));
const PortalInvite = lazy(() => import("./pages/school-portal/Invite"));
const PortalSeats = lazy(() => import("./pages/school-portal/Seats"));
const PortalSurvey = lazy(() => import("./pages/school-portal/Survey"));
const PortalChannel = lazy(() => import("./pages/school-portal/SchoolChannel"));
const PortalEvents = lazy(() => import("./pages/school-portal/PortalEvents"));
const PortalAccount = lazy(() => import("./pages/school-portal/PortalAccount"));
const PrintReport = lazy(() => import("./pages/school-portal/PrintReport"));
const SurveySession = lazy(() => import("./pages/SurveySession"));
const WorkshopsList = lazy(() => import("./pages/dashboard/workshops/WorkshopsList"));
const WorkshopCoursePage = lazy(() => import("./pages/dashboard/workshops/WorkshopCoursePage"));
const AmbassadorPage2 = lazy(() => import("./pages/dashboard/Ambassador"));
// 3 December 2026: referral partners, school insights, news, practice exams
const ReferralPartners = lazy(() => import("./pages/admin/ReferralPartners"));
const ReferralPartnerDetail = lazy(() => import("./pages/admin/ReferralPartnerDetail"));
const ReferralStatement = lazy(() => import("./pages/admin/ReferralStatement"));
const PartnerSchoolInsights = lazy(() => import("./pages/admin/PartnerSchoolInsights"));
const ReferralPage = lazy(() => import("./pages/dashboard/referral/ReferralPage"));
const PartnerLink = lazy(() => import("./pages/PartnerLink"));
const NewsView = lazy(() => import("./components/community/NewsView"));
const PracticeSetup = lazy(() => import("./pages/dashboard/workshops/practice/PracticeSetup"));
const PracticeAttempt = lazy(() => import("./pages/dashboard/workshops/practice/PracticeAttempt"));
const MySchool = lazy(() => import("./pages/dashboard/MySchool"));
const Classmates = lazy(() => import("./components/community/Classmates"));
const DirectChat = lazy(() => import("./components/community/DirectChat"));
const HomeSearch = lazy(() => import("./pages/HomeSearch"));
const OnboardingPage = lazy(() => import("./pages/auth/OnboardingPage"));
const GoogleAuthSuccess = lazy(() => import("./pages/auth/GoogleAuthSuccess"));
const Recommendation = lazy(() => import("./pages/Recommendation"));
const Questionaire = lazy(() => import("./pages/Questionaire"));
const CheckEligibility = lazy(() => import("./pages/CheckEligibility"));
const SelectPayment = lazy(() => import("./pages/SelectPayment"));
// Career path: the report, a career's courses, and the two pages for adding results.
const CareerPath = lazy(() => import("./pages/dashboard/careerPath/CareerPathPage"));
const AddResults = lazy(() => import("./pages/dashboard/careerPath/AddResultsPage"));
const PredictedResults = lazy(() => import("./pages/dashboard/careerPath/PredictedResultsPage"));
const SchoolPage = lazy(() => import("./pages/dashboard/ExploreCourses"));
const SettingsHub = lazy(() => import("./pages/dashboard/settings/SettingsHub"));
const MyReports = lazy(() => import("./pages/dashboard/settings/MyReports"));
const ProfileSettings = lazy(() => import("./pages/dashboard/settings/ProfileSettings"));
const AcademicSettings = lazy(() => import("./pages/dashboard/settings/AcademicSettings"));
const FinancingSettings = lazy(() => import("./pages/dashboard/settings/FinancingSettings"));
const AdminScholarships = lazy(() => import("./pages/admin/Scholarships"));
const SecuritySettings = lazy(() => import("./pages/dashboard/settings/SettingsFrames").then((m) => ({ default: m.SecuritySettings })));
const BillingSettings = lazy(() => import("./pages/dashboard/settings/SettingsFrames").then((m) => ({ default: m.BillingSettings })));
const PaymentCallback = lazy(() => import("./pages/PaymentCallback"));
const SignUpTwo = lazy(() => import("./pages/auth/RegisterTwo"));
const Page404 = lazy(() => import("./pages/404"));
const SetupPassword = lazy(() => import("./pages/auth/SetupPassword"));
const UsersList = lazy(() => import("./pages/admin/Users"));
const Waitlist = lazy(() => import("./pages/admin/Waitlist"));
const TermsAndCondtion = lazy(() => import("./pages/TermsAndCondiotion"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const GetApp = lazy(() => import("./pages/GetApp")); // the Android app
const LandingPage = lazy(() => import("./landing/LandingPage"));
const LoanPage = lazy(() => import("./landing/loan/LoanPage"));
const ScholarshipsPage = lazy(() => import("./landing/finance/scholarships/ScholarshipsPage"));
const IncomeSharePage = lazy(() => import("./landing/finance/income-share/IncomeSharePage"));
const InvestorsPage = lazy(() => import("./landing/finance/investors/InvestorsPage"));
const CommunityPage = lazy(() => import("./landing/community/CommunityPage"));
const AmbassadorPage = lazy(() => import("./landing/community/ambassador/AmbassadorPage"));
const SchoolsPage = lazy(() => import("./landing/institutions/schools/SchoolsPage"));
const UniversitiesPage = lazy(() => import("./landing/institutions/universities/UniversitiesPage"));
const TutorialCentresPage = lazy(() => import("./landing/institutions/tutorial-centres/TutorialCentresPage"));
const PilotPage = lazy(() => import("./landing/institutions/pilot/PilotPage"));

// The landing page lives at "/". Anyone already signed in (the session lasts 30 days)
// goes straight to their dashboard, as the old home page did.
function LandingOrDashboard() {
  const { token } = useAuth();
  if (token) return <Navigate to="/dashboard" replace />;
  return <LandingPage />;
}

const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/signup", element: <SignUp /> },
  { path: "/p/:slug", element: <PartnerLink /> }, // referral partner link
  { path: "/signup-two", element: <SignUpTwo /> },
  { path: "/forgot-password", element: <ForgotPassword /> },
  { path: "/email-verify", element: <VerifyEmail /> },
  {
    path: "/reset-password",
    element: <ResetPassword title="Reset password" />,
  },
  {
    path: "/setup-password",
    element: <SetupPassword title="Setup password" />,
  },
  { path: "/auth/success", element: <GoogleAuthSuccess /> },
  { path: "/search", element: <HomeSearch /> },
  { path: "/app", element: <GetApp /> },
  // The pre-launch waitlist page is retired. Old links open the home page.
  { path: "/waitlist", element: <Navigate to="/" replace /> },
  { path: "/career-recommedation", element: <Recommendation /> },
  { path: "/questionaire", element: <Questionaire /> },
  { path: "/invite/:token", element: <AcceptInvite /> },
  // Survey link from a counsellor: no sign in needed.
  { path: "/survey/s/:token", element: <SurveySession /> },
  { path: "/report/:token", element: <ParentReport /> },
  // The school portal has its own sign in pages, separate from the admin ones.
  { path: "/school-portal/login", element: <PortalLogin /> },
  // University partners (5 December 2026): the university portal.
  { path: "/university/login", element: <UniLogin /> },
  { path: "/university/forgot-password", element: <ForgotPassword fromAdmin={true} loginPath="/university/login" /> },
  {
    path: "/university",
    element: <UniLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <UniOverview /> },
      { path: "applicants", element: <UniApplicants /> },
      { path: "reached", element: <UniReached /> },
      { path: "courses", element: <UniCourses /> },
      { path: "plan", element: <UniPlan /> },
      { path: "team", element: <UniTeam /> },
      { path: "account", element: <UniAccount /> },
    ],
  },
  { path: "/school-portal/forgot-password", element: <ForgotPassword fromAdmin={true} loginPath="/school-portal/login" /> },
  {
    path: "/school-portal",
    element: <PortalLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <PortalStudents /> },
      { path: "students/:id", element: <PortalStudents /> },
      { path: "students/:id/report", element: <PrintReport /> },
      { path: "invite", element: <PortalInvite /> },
      { path: "seats", element: <PortalSeats /> },
      { path: "survey", element: <PortalSurvey /> },
      { path: "community", element: <PortalChannel /> },
      { path: "events", element: <PortalEvents /> },
      { path: "account", element: <PortalAccount /> },
    ],
  },
  // The old payment page is retired. Old links open the plans.
  { path: "/make-payment", element: <Navigate to="/select-payment" replace /> },
  { path: "/select-payment", element: <SelectPayment /> },
  { path: "/payment/callback", element: <PaymentCallback /> },
  { path: "/check-eligibility/:courseId", element: <CheckEligibility /> },
  { path: "/terms-and-conditions", element: <TermsAndCondtion /> },
  { path: "/privacy-policy", element: <PrivacyPolicy /> },
  { path: "/refund-policy", element: <RefundPolicy /> },
  // { path: "/not-found", element: <Page404 /> },
  // Public course details (protected inside component)
  // { path: "/course-details/:courseId", element: <CourseDetailsPage /> },
  { path: "/landing", element: <Navigate to="/" replace /> },
  { path: "/finances/loans", element: <FinanceGate><LoanPage /></FinanceGate> },
  { path: "/finances/scholarships", element: <FinanceGate><ScholarshipsPage /></FinanceGate> },
  { path: "/finances/income-share-plan", element: <FinanceGate><IncomeSharePage /></FinanceGate> },
  { path: "/finances/investors", element: <FinanceGate><InvestorsPage /></FinanceGate> },
  { path: "/community", element: <CommunityPage /> },
  { path: "/community/ambassadors", element: <AmbassadorPage /> },
  { path: "/institutions/schools", element: <SchoolsPage /> },
  { path: "/institutions/universities", element: <UniversitiesPage /> },
  { path: "/institutions/tutorial-centres", element: <TutorialCentresPage /> },
  { path: "/institutions/request-a-pilot", element: <PilotPage /> },
  { index: true, element: <LandingOrDashboard /> },

  {
    path: "/",
    element: <Root />,
    errorElement: <ErrorPage />,
    children: [{ path: "onboarding-form", element: <OnboardingPage /> }],
  },
  {
    path: "/dashboard",
    element: <DashboardLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "pathfinder", element: <Pathfinder /> },
      {
        path: "community",
        element: <Community />,
        children: [
          { index: true, element: <CommunityHome /> },
          { path: "c/:slug", element: <ChannelView /> },
          { path: "team", element: <TeamChat /> },
          { path: "events", element: <EventsView /> },
          { path: "classmates", element: <Classmates /> },
          { path: "dm/:id", element: <DirectChat /> },
          { path: "news/:id", element: <NewsView /> },
        ],
      },
      { path: "career-pathway", element: <CareerPath /> },
      { path: "career-pathway/results", element: <AddResults /> },
      { path: "career-pathway/predicted", element: <PredictedResults /> },
      { path: "progres-tracker", element: <Navigate to="/dashboard" replace /> },
      { path: "school", element: <SchoolPage /> },
      { path: "skill-roadmap", element: <Navigate to="/dashboard/workshop" replace /> },
      { path: "workshop", element: <WorkshopsList /> },
      { path: "workshop/practice", element: <PracticeSetup /> },
      { path: "workshop/practice/:id", element: <PracticeAttempt /> },
      { path: "workshop/:slug", element: <WorkshopCoursePage /> },
      { path: "ambassador", element: <AmbassadorPage2 /> },
      { path: "referral", element: <ReferralPage /> },
      { path: "referral/statement", element: <ReferralPage /> },
      { path: "apply/:uniCourseId", element: <EasyApply /> },
      { path: "applications", element: <MyApplications /> },

      {
        path: "settings",
        element: <SettingsLayout />, // <-- Add this line
        children: [
          { index: true, element: <SettingsHub /> }, // /dashboard/settings
          { path: "profile", element: <ProfileSettings /> }, // /dashboard/settings/profile
          { path: "records", element: <AcademicSettings /> },
          { path: "records/edit", element: <AddResults mode="settings" /> }, // /dashboard/settings/records/edit
          { path: "reports", element: <MyReports /> },
          { path: "financing", element: <FinancingSettings /> }, // /dashboard/settings/records
          { path: "security", element: <SecuritySettings /> }, // /dashboard/settings/security
          { path: "subscription", element: <BillingSettings /> },
          { path: "school", element: <MySchool /> },
        ],
      },
    ],
  },
  {
    path: "/admin",
    element: <AdminLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: "",
        element: <AdminDashboardLayout />,
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <RequireRole roles={ADMINS}><Admin /></RequireRole> },
          { path: "accounts", element: <RequireRole roles={PANEL}><ProfileManagement /></RequireRole> },
          { path: "requests", element: <RequireRole roles={ADMINS}><Requests /></RequireRole> },
          { path: "team", element: <RequireRole roles={["SUPER_ADMIN"]}><Team /></RequireRole> },
          { path: "finance", element: <RequireRole roles={["SUPER_ADMIN"]}><Finance /></RequireRole> },
          { path: "system", element: <RequireRole roles={["SUPER_ADMIN"]}><System /></RequireRole> },
          { path: "partner-schools", element: <RequireRole roles={ADMINS}><PartnerSchools /></RequireRole> },
          { path: "partner-schools/:id/insights", element: <RequireRole roles={ADMINS}><PartnerSchoolInsights /></RequireRole> },
          { path: "partner-universities", element: <RequireRole roles={ADMINS}><PartnerUniversities /></RequireRole> },
          { path: "partner-universities/:id", element: <RequireRole roles={ADMINS}><PartnerUniversities /></RequireRole> },
          { path: "referral-partners", element: <RequireRole roles={ADMINS}><ReferralPartners /></RequireRole> },
          { path: "referral-partners/:id", element: <RequireRole roles={ADMINS}><ReferralPartnerDetail /></RequireRole> },
          { path: "referral-partners/:id/statement", element: <RequireRole roles={ADMINS}><ReferralStatement /></RequireRole> },
          { path: "admission-data", element: <RequireRole roles={ADMINS}><AdmissionData /></RequireRole> },
          { path: "quiz", element: <RequireRole roles={CONTENT_TEAM}><Quiz /></RequireRole> },
          { path: "ambassadors", element: <RequireRole roles={ADMINS}><Ambassadors /></RequireRole> },
          { path: "bulk-center", element: <RequireRole roles={CONTENT_TEAM}><BulkCenter /></RequireRole> },
          { path: "loans", element: <RequireRole roles={ADMINS}><Loans /></RequireRole> },
          { path: "website", element: <RequireRole roles={ADMINS}><WebsiteSettings /></RequireRole> },
          { path: "data-management", element: <RequireRole roles={PANEL}><DataManagement /></RequireRole> },
          { path: "waitlist", element: <RequireRole roles={ADMINS}><Waitlist /></RequireRole> },
          { path: "school-codes", element: <RequireRole roles={ADMINS}><SchoolCodes /></RequireRole> },
          { path: "community", element: <RequireRole roles={CONTENT_TEAM}><CommunityAdmin /></RequireRole> },
          { path: "scholarships", element: <RequireRole roles={CONTENT_TEAM}><AdminScholarships /></RequireRole> },
          { path: "users", element: <RequireRole roles={ADMINS}><UsersList /></RequireRole> },
          { path: "schools", element: <RequireRole roles={CONTENT_TEAM}><Schools /></RequireRole> },
          { path: "schools/:schoolId/courses", element: <RequireRole roles={CONTENT_TEAM}><SchoolCourses /></RequireRole> },
          { path: "schools/:schoolId/add-course", element: <RequireRole roles={CONTENT_TEAM}><AddCourse /></RequireRole> },
          {
            path: "schools/:schoolId/course-details/:courseId",
            element: <RequireRole roles={CONTENT_TEAM}><CourseDetails /></RequireRole>,
          },
          // The old course form is retired. Editing a course uses the same form as adding one.
          { path: "schools/create-course", element: <Navigate to="/admin/schools" replace /> },
          { path: "schools/edit-school", element: <RequireRole roles={CONTENT_TEAM}><EditSchool /></RequireRole> },
        ],
      },
      { path: "login", element: <AdminLogin /> },
      { path: "forgot-password", element: <ForgotPassword fromAdmin={true} loginPath="/admin/login" /> },
    ],
  },
  {
    path: "*",
    element: <Page404 />,
  },
]);

function App() {
  return (
    <AuthProvider>
      <Suspense
        fallback={
          <div className="flex flex-col items-center justify-center min-h-screen bg-[#f4f8fb]">
            <svg
              className="animate-spin h-12 w-12 text-[#004085] mb-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
            <span className="text-[#004085] text-lg font-semibold animate-pulse">
              Loading, please wait...
            </span>
          </div>
        }
      >
        <RouterProvider router={router} />
      </Suspense>
      <AnalyticsTracker router={router} />
      <ToastContainer position="top-right" autoClose={3000} />
    </AuthProvider>
  );
}

export default App;
