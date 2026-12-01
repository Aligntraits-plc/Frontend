# AlignTraits frontend update: Career path, 1 December 2026

This replaces the career path frontend zip of 30 November. Push the backend zip first.

## How to apply
1. Unzip at the root of the Frontend repository and let it replace the files (37 files under src).
2. DELETE these files if they exist. The Vercel build stops if they are left behind:
   * src/pages/dashboard/CareerPath.tsx
   * src/components/careerReport/FeedbackCard.tsx
   * src/components/careerReport/PredictedResultsForm.tsx
3. Commit and push. Vercel builds as usual. No new packages.

## What changed since 30 November
* Feedback is a pop-up with 3 questions and a thank-you screen.
  * Question 1 is rated 1 to 4.
  * It opens 45 seconds after the careers come into view.
  * "Not now" or closing it brings it back on the next visit, up to 3 visits.
* Career cards: a soft gold glare crosses each card when the careers come into view, and once more after 8 seconds without a tap. The best fit has a stronger border and its arrow nudges. Phones set to reduce motion see no movement.
* Tapping a career without results first explains why results are needed. Then:
  * "Add my results" opens a full page for JAMB and WAEC or NECO: /dashboard/career-pathway/results
  * "Don't have WAEC or JAMB results yet?" opens the predicted results page: /dashboard/career-pathway/predicted
  * After saving, the student lands on that career's courses.
* Not subscribed: the subscribe panel floats at the top over a blurred page, with no scrolling needed on a phone. It has Subscribe, "Ask a parent to unlock it" and "Back to my report".
* Parent link
  * No results yet: no Admission report, just a line saying it comes later.
  * Not subscribed: "Unlock for <name>".
  * Subscribed: the three saved courses with a note that they are suggestions to check before applying.
  * An expired link goes to aligntraits.com.
* Printing (student and parent): the career report plus the Admission report.
  * When there is nothing to print yet, a QR code to the student's report link. After 30 days that link goes to aligntraits.com.
* Code
  * The Career path page is split into small files under src/pages/dashboard/careerPath, each with a comment explaining its job.
  * Shared pieces live in src/components/careerReport.
  * The share dialog moved to src/components/report/ShareDialog.tsx.
  * The results pop-up (ManageRecord) is back to its original version.

## Checks run
* Type check (tsc -b, as on Vercel) and build: both clean.
* Browser tests with a stand-in server: 52 of 52 for this update, 18 of 18 for the earlier career path checks, 19 of 19 for the quick fixes.
