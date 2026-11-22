# Frontend update, 22 November 2026 (deploy after the backend)

This replaces frontend-update-2026-11-21.zip. It includes yesterday's changes plus the survey links and the side menu.

## What changes

School portal
- The sections are now in a side menu on computers and tablets. Phones keep the menu button.
- Run the survey: a Start survey button opens a pop-up with "Link open for" (1 hour by default) and "Number of students" (20 by default).
  - Copy link makes the link and copies it.
  - Start survey makes the link and opens the survey in a new tab on the same device.
  - The pop-up then shows the link and a QR code students can scan.
- A list of survey links shows how many students are done, with Copy link, Open survey and End now.
- Seats and code: price breakdown and saving (from yesterday).

Survey page (new, no sign in): aligntraits.com/survey/s/<code>
- Name, email and class (optional), then the 14 questions with Back and Next, then "All done" and Next student.
- Nothing is kept on the device after Next student, so it can be passed from student to student.

## Files in this zip

- package.json and package-lock.json (adds qrcode 1.5.4 for the QR code)
- src/App.tsx
- src/pages/SurveySession.tsx (new)
- src/pages/school-portal/PortalLayout.tsx
- src/pages/school-portal/Survey.tsx
- src/pages/school-portal/Seats.tsx
- src/services/roles.ts

## How to deploy

1. Deploy the backend zip first.
2. Copy these files over the same paths in the frontend repository, keeping the folders.
3. Commit and push. Vercel installs the new package and rebuilds the site.
