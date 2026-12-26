import { useState, useEffect } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/useAuth";
// import Sidebar from "../components/dashboard/SideBar";
import Header from "../components/dashboard/Header";
import { useAppOfferFirst } from "../services/appRelease";
import { getUserDetails } from "../services/auth.service";
// import { ClipLoader } from "react-spinners";
import NewSidebar from "../components/dashboard/NewSidebar";
import { toast } from "react-toastify";
import { getAcademicRecords } from "../services/utils";
import {
  hasPendingEligibilityCheck,
  runPendingEligibilityCheck,
} from "../services/pendingCheck";
import { RequirementList, SubjectGrade } from "../types/course.types";
import "../styles/dashboard-brand.css";
import { DeletionBanner } from "../components/account/DeleteAccount";
import ConnectionTrouble from "../components/ConnectionTrouble";
import { isSignedOut, troubleOf, type Trouble } from "../services/session";
import { claimPendingPartner, claimPendingReferral, pendingSchoolId } from "../services/pendingJoin";

export default function DashboardLayout() {
  const {
    token,
    isAuthenticated,
    setUser,
    setAcademicRecord,
    setAcademicRecordId,
  } = useAuth();

  const [open, setOpen] = useState(false);
  const location = useLocation();
  // Community chats and events fill the phone screen with their own back button.
  const chatOpen = /^\/dashboard\/community\/.+/.test(location.pathname);
  const [isLoading, setIsloading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [showFirstTimeUser, setShowFirstTimeUser] = useState(false);
  const appFirst = useAppOfferFirst(); // one message at a time (26 Dec 2026)

  const navigate = useNavigate();
  // The account could not be loaded, and the student is still signed in (23 Dec 2026).
  const [trouble, setTrouble] = useState<Trouble | null>(null);

  const getRecord = async () => {
    try {
      const response = await getAcademicRecords({ showToast: false });

      if (response?.ok) {
        populateList(response.data[0]);
        setAcademicRecordId(response.data[0].id);
      }
    } catch (e: any) {
      console.log("error: ", e);
    }
  };

  const populateList = (dataParam: any) => {
    const parsedRequirements: RequirementList[] = [];

    // Process up to 10 exam types from school data
    for (let i = 1; i <= 10; i++) {
      const countryKey = `ExamCountry${i}`;
      const typeKey = `ExamType${i}`;
      const subjectsKey = `ExamType${i}Subjects`;
      const gradesKey = `ExamType${i}SubGrades`;

      if (
        dataParam[countryKey] &&
        dataParam[typeKey] &&
        dataParam[subjectsKey] &&
        dataParam[gradesKey]
      ) {
        const subjects: SubjectGrade[] = [];

        // Create subject-grade pairs
        for (let j = 0; j < dataParam[subjectsKey].length; j++) {
          subjects.push({
            id: JSON.stringify(Date.now() + j),
            subject: dataParam[subjectsKey][j],
            grade: dataParam[gradesKey][j],
          });
        }

        // Add to requirements list
        parsedRequirements.push({
          id: Date.now() + i,
          location: dataParam[countryKey],
          examType: dataParam[typeKey],
          subjects: subjects,
        });
      }
    }
    setAcademicRecord(parsedRequirements);
  };

  async function getData(quiet = false) {
        let response;
        let pendingDone = false;
        if (!quiet) setIsloading(true);
        try {
          response = await getUserDetails(token as string);
          setTrouble(null);
          // School counsellors and admin staff have their own areas.
          if (response?.data?.role === "COUNSELLOR") {
            window.location.replace("/school-portal");
            return;
          }
          if (response?.data?.role === "UNIVERSITY") {
            window.location.replace("/university");
            return;
          }
          localStorage.setItem("user", JSON.stringify(response.data));
          setUser(response.data);
          claimPendingReferral();
          claimPendingPartner(); // referral partner link, if they came through one

          // Finish an eligibility check that was waiting for this student to
          // log in, for example after paying before they had a password.
          if (hasPendingEligibilityCheck()) {
            pendingDone = await runPendingEligibilityCheck(response?.data?.email);
            if (pendingDone) toast.success("Your eligibility results are ready.");
          }
        } catch (error) {
          console.error("Error fetching user details:", error);
          if (!response && !isSignedOut(error)) setTrouble(troubleOf(error));
        } finally {
          setIsloading(false);

          if (!response?.data || response.data.role === "COUNSELLOR" || response.data.role === "UNIVERSITY") return;
          if (response.data.firstname === "" || !response.data.gender) {
            return navigate("/onboarding-form");
          }

          if (pendingDone) {
            return navigate("/dashboard/school?tab=-1");
          }

          // Came from a school's invite link: offer to add that school (with consent).
          const joinSchool = pendingSchoolId();
          if (joinSchool && !window.location.pathname.startsWith("/dashboard/settings/school")) {
            return navigate(`/dashboard/settings/school?join=${joinSchool}`);
          }

          // Students who open a Community link (for example an event reminder email)
          // go straight to it, without the first-time pop-ups on top.
          if (window.location.pathname.startsWith("/dashboard/community")) return;
          // Nor while they are in settings (for example adding their school from an invite link).
          if (window.location.pathname.startsWith("/dashboard/settings")) return;

          // For firsttime users
          if (!response.data?.careerResults) {
            return setShowFirstTimeUser(true);
          }

          // For new users, that filled their career pathway outside of login can they have a pop up on
          // their first login to redirect them to career path?

          // Shown once per student, and only on the dashboard home, not on every page.
          if (!response.data?.isCareerPathChecked && window.location.pathname.replace(/\/$/, "") === "/dashboard") {
            const seenKey = `career_popup_seen_${response.data.id}`;
            let seen = false;
            try { seen = localStorage.getItem(seenKey) === "1"; localStorage.setItem(seenKey, "1"); } catch { /* storage blocked: show it this time */ }
            if (!seen) return setShowModal(true);
          }
        }
  }

  useEffect(() => {
    if (token) {
      getRecord();

      getData();
    }
  }, [token]);

  if (isAuthenticated && token && trouble && !isLoading) {
    return (
      <ConnectionTrouble
        kind={trouble}
        retry={async () => {
          await getData(true);
          getRecord();
        }}
      />
    );
  }

  if (isAuthenticated && token) {
    return (
      <>
        {isLoading ? (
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
        ) : (
          <div className="at-app h-screen bg-[white] flex relative overflow-y-scroll">
            <NewSidebar open={open} setOpen={setOpen} />
            <div className="flex-1 relative min-w-0">
              <Header setOpen={setOpen} hideOnMobile={chatOpen} />
              <main className="">
                {/* While an account deletion is pending (22 Dec 2026). */}
                <DeletionBanner />
                <Outlet />
              </main>
            </div>
          </div>
        )}
        {showModal && (
          <div
            className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50"
            onClick={() => setShowModal(false)}
          >
            <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-[90%]" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-xl font-bold mb-4">Career Pathway</h2>
              <p className="mb-4">
                Your career path result is ready.
              </p>
              <button
                onClick={() => {
                  setShowModal(false);
                  navigate("/dashboard/career-pathway");
                }}
                className="w-full h-12 bg-[#004085] text-white rounded-lg hover:bg-blue-700"
              >
                View Results
              </button>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="mt-2 w-full h-12 rounded-lg border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB]"
              >
                Not now
              </button>
            </div>
          </div>
        )}

        {showFirstTimeUser && !(appFirst && location.pathname === "/dashboard") && (
          <div
            className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50"
            onClick={() => setShowFirstTimeUser(false)}
          >
            <div className="bg-white p-6 rounded-lg shadow-lg max-w-md w-[90%]">
              <h2 className="text-xl font-bold mb-4">
                Welcome to AlignTraits 🎉
              </h2>
              <p className="mb-4">
                See the courses and schools you can realistically get into, and
                what year one will cost. Start with the free snapshot. It takes
                a few minutes.
              </p>
              <button
                onClick={() => {
                  setShowFirstTimeUser(false);
                  navigate("/career-recommedation");
                }}
                className="w-full h-12 bg-[#004085] text-white rounded-lg hover:bg-blue-700"
              >
                Start my free snapshot
              </button>
              <button
                type="button"
                onClick={() => setShowFirstTimeUser(false)}
                className="mt-3 w-full py-2 text-[#004085] font-semibold"
              >
                Not now
              </button>
            </div>
          </div>
        )}
      </>
    );
  } else {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
}
