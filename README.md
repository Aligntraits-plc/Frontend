# AlignTraits frontend update, 2 December 2026 (full day)

This zip holds every frontend change from today, so it replaces the morning zip
(aligntraits-frontend-2026-12-02.zip). Push the backend zip first.
Unzip at the root of the Frontend repository (26 files) and push. Nothing to delete.
No page looks different, apart from the morning's changes listed first.

## Morning changes
* Courses: "MOST COMPETITIVE" pill and a green note for high scorers.
* Onboarding: the secondary school picker sits inside Personal details, under State.
* Phones: the grey strip on the left of dashboard pages is gone.
* Five pages no longer break on an empty reply.

## Afternoon changes (nothing visible)
* Loans and Income share forms post to /forms/interest with their type.
* Survey: an email that already has an account shows the existing "Not quite yet" screen
  with Sign in, instead of overwriting that account's results.
* vercel.json: security headers. The Content-Security-Policy is report-only for now: open
  the site, press F12, and look in Console for "Content-Security-Policy" reports for a week.
  If there are none on the pages you use (payments included), it can be switched on.
* public/robots.txt and public/sitemap.xml (fixes PageSpeed's robots.txt errors).
* Inter and Sora load from aligntraits.com (public/fonts, src/styles/app-fonts.css); the
  Google Fonts link is removed from index.html.
* Dashboard, admin and settings layouts load on demand: the first script on the home page
  is 326 KB instead of 383 KB.

## Checks run
* Type check (tsc -b) and build are clean.
* Browser tests: career path 52 of 52 and 18 of 18, quick fixes 19 of 19, redirects 9 of 9.
* Fonts: the page loads Inter from aligntraits.com and makes no Google Fonts request.
