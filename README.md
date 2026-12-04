# AlignTraits frontend update, 4 December 2026

Replaces the 3 December zip and every earlier one: it holds all frontend changes since the code
now on GitHub. Push the backend zip first. Unzip at the root of the Frontend repository (47 files)
and push. Nothing to delete.

## New on 4 December
* Practice exam subjects: every subject the exam offers, in a list that shows 5 at a time and
  scrolls. Mathematics and Use of English sit at the top, ticked to start. Subjects with
  questions come next, then the rest marked "Coming soon" (they can't be ticked yet).
* The note under the list ("English and Mathematics start ticked...") is removed.
* The closed dropdown now names subjects as the exam does (Use of English for JAMB, English
  Language for WAEC, Principles of Accounts for JAMB).
* Community "Next up" already shows events first, then news. No change needed.

## From 3 December (approved designs)
* Workshop: the Practice exams card sits right above the search. The "These are previews"
  notice is removed.
* Practice exams: /dashboard/workshop/practice. Exam dropdown, subjects dropdown (English and
  Mathematics ticked to start), four modes, rules, the timed paper with Flag explained, result,
  and review (correct answer in gold, a wrong choice in secondary blue, with words and icons).
* Referral partners: Admin, Referral partners (list, add, one partner, record payouts,
  statement as PDF or CSV). Partners get a Referral tab in their dashboard. aligntraits.com/p/SLUG
  remembers the partner and opens the home page.
* Partner schools: alerts, a health pill and key figures on each school, and "See this
  school's insights" for a page per school.
* Community: "Next up" is a swipe row of up to 3 events and up to 3 news items. A news card
  opens its summary on AlignTraits with a link to the full story. Admin, Community has a News tab.
* Ambassadors: "Not a student here? Flag" on messages in their school channel. Counsellors see
  "Flagged by your ambassador" on Students, with Keep or Remove.
* Courses: after "Check my courses with 285" from a practice result, a gold note says the
  practice score is being used, with "Use my saved results".
* From 2 December: high scorer note, onboarding school picker, empty-reply guards, finance
  forms to their own lists, survey sign-in screen, security headers, robots.txt, sitemap,
  self-hosted fonts, lazy layouts.

## Checks run
* Type check (tsc -b) and build are clean.
* Browser tests at phone width (and desktop for admin): new features 60 of 60, career path
  52 of 52 and 18 of 18, quick fixes 19 of 19, redirects 9 of 9.
