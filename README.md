# AlignTraits frontend update (22 Dec 2026): data check twice a year, changed courses, Ally on reports

Deploy after the backend zip of the same name, and after every earlier frontend zip.

## What changed
- Admin, Website, Automate: a card for the course and university data check (the year, this round's progress, changes, new courses and universities found, what it checks, cost, last run note, Run now) and a card for Ally on reports with a switch for each part and this month's counts. They are no longer repeated in the Features list.
- Admin, Website, Review queue: data check drafts show "We have" next to "Found", the kind of source (official university site, JAMB or NUC, ranking body, or "Unofficial source: check before approving"), and how many students follow the course. Buttons say what they do: Approve and update the course, Add the course, Add with its courses, Mark as checked. Filter chips: Course data, New courses, New universities, Rankings.
- Student dashboard: a note when a course they saved or were shown changed, with Re-check my matches and Not now, and a "Changed" tag on that course in Your shortlist.
- Course page: the same note at the top, naming what changed.
- Course picks: when Ally picked a course, its reason shows on the card. No AI label.

## Files
New: src/pages/admin/automate/AutomateCards.tsx, DataDraft.tsx; src/components/careerReport/CourseChangedNote.tsx.
Changed: src/pages/admin/automate/AutomateTab.tsx, ReviewQueue.tsx; src/pages/dashboard/Dashboard.tsx; src/components/careerReport/CoursePage.tsx, CoursesView.tsx; src/services/automation.ts, careerReport.ts.

## Checks
Typecheck and build pass. Browser tests on phone and computer: new screens 50 of 50, course page 30 of 30, Automate 51, Ally in team messages 30, career path 52, records 54, growth 35.
