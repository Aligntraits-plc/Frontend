# AlignTraits frontend update, 2 December 2026

Push the backend zip first, then this one.

Unzip at the root of the Frontend repository (9 files) and push. Nothing to delete.

## What changes
* Courses page: a high scorer's first pick shows "MOST COMPETITIVE", with a green note
  saying their score is above every cut-off for that career.
* Onboarding: the secondary school picker is now inside the Personal details form, under State.
* Phones: the grey strip down the left edge of dashboard pages is gone.
* These pages no longer break to an error screen when the server sends an empty reply:
  admin Schools and courses, Bulk center, School codes, Community, and the student School page.

Files:
src/components/careerReport/CoursesView.tsx
src/services/careerReport.ts
src/pages/auth/OnboardingPage.tsx
src/components/dashboard/NewSidebar.module.css
src/pages/admin/Schools.tsx
src/pages/admin/BulkCenter.tsx
src/pages/admin/SchoolCodes.tsx
src/pages/admin/CommunityAdmin.tsx
src/pages/dashboard/SchoolPage.tsx

## Checks run
* Type check (tsc -b) and build are clean.
* Browser tests: career path 52 of 52 and 18 of 18, quick fixes 19 of 19, redirects 9 of 9.
* Every page for every account type opened at phone width (see the review doc, section
  "Simulated test of every account type").
