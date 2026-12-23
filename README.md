# AlignTraits frontend update (23 Dec 2026): Add a career, 30 question survey, NEW tags removed

This replaces aligntraits-frontend-careers-2026-12-23.zip, which was not deployed. It includes everything from it.

Copy these files over the same paths in the frontend repo and redeploy. Deploy aligntraits-backend-survey-2026-12-23.zip FIRST: the older backend can't score the reworded questions.

## Career report
- "Add a career" under the four careers. It opens every career not on the report, A to Z, with search: a sheet on phones, a pop up on computers.
- Tapping a career opens its courses. It stays on the report as "You added this", with Remove.
- The parent link and the printout show it as "<name> added this". Parents can't add or remove careers. Past reports don't have the button.

## Survey
- 30 questions, 15 in each part. The career setback question is replaced by two: the subjects they enjoy, and the work they would like to do every day.
- Counts corrected on the survey start page, the survey, the school survey link, the school portal and the dashboard card. The dashboard card also said 5 minutes, and now says 7 like the other pages.
- 10 of the 15 part 2 questions are reworded for SS2 and SS3 students. The answers are unchanged.

## Wording
- Landing page, top and bottom: "Takes about 7 minutes." (was "Takes less than 5 minutes.")
- "Welcome to AlignTraits" on the survey, onboarding, password, payment, policy and home search pages.

## NEW tags
- Removed from the course page, Student account, Team, Website settings and Automate.

## Files
- New: src/components/careerReport/AddCareerSheet.tsx
- Changed: src/components/Admin/StudentAccount.tsx, src/components/careerReport/CoursePage.tsx, src/components/careerReport/ReportView.tsx, src/components/survey/PersonalityStep.tsx, src/components/Header.tsx, src/data/questions.ts, src/landing/data/landing-content.ts, src/pages/HomeSearch.tsx, src/pages/test.tsx, src/pages/ParentReport.tsx, src/pages/Questionaire.tsx, src/pages/SurveySession.tsx, src/pages/admin/Team.tsx, src/pages/admin/WebsiteSettings.tsx, src/pages/admin/automate/AutomateCards.tsx, src/pages/dashboard/Dashboard.tsx, src/pages/dashboard/careerPath/CareerPathPage.tsx, src/pages/dashboard/careerPath/CoursesScreen.tsx, src/pages/dashboard/careerPath/PredictedResultsPage.tsx, src/pages/dashboard/careerPath/ReportScreen.tsx, src/pages/dashboard/careerPath/StartScreen.tsx, src/pages/school-portal/Survey.tsx, src/services/careerReport.ts
