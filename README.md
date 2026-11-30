# AlignTraits frontend update: Career path rebuild

Push the backend zip first, then this one.

## How to apply
1. Unzip at the root of the Frontend repository and let it replace the files (25 files under src, including 5 trait illustrations).
2. Commit and push. Vercel builds as usual. No new packages.

## What changes
* Survey: two parts with Back and Next. Part 1 is 15 statements about you, part 2 is the 14 career questions. About 7 minutes. Signed in students save straight to their account.
* Career path page
  * No survey yet: a start screen. Took the old survey only: asked to take the new one.
  * The report: logo and date, strongest trait with its illustration, five trait bars, "Who is <name>?", 3 strengths, 3 growth points and 4 careers.
  * Actions: Past reports, Print (two A4 pages, report only), Retake (shows the date when locked) and Share with a parent.
  * Feedback card: three questions, 45 seconds after the careers come into view. Once per report, and once more after "Not now".
* Tapping a career
  * No results yet: the current results form opens, now with "Don't have WAEC or JAMB results yet?" leading to the predicted results form.
  * Course page: Reach, Realistic match and Safety net cards with estimated chance, ranking and its source, year one cost or "Fees not listed yet", then other courses with filters.
  * Not subscribed: skeleton cards and a subscribe card with real counts and the ₦3,700 Local plan, plus "Ask a parent to unlock it". If nothing matched at all, the page says so and never asks for payment.
* Parent link: the personality report first, then each career's courses, with "Unlock for <name>" (email for the receipt, then Paystack).
* Profile and settings: new "My reports" card listing every report.
* Admin: new "Admission data" menu item to upload ranking and demand spreadsheets (preview, then save) and to read report feedback.

## Checks run
Type check and build clean. Browser tests with a mocked API: 49 of 49 for the new flow (computer and phone widths) and 19 of 19 for the earlier quick fixes.
