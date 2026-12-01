# AlignTraits frontend fix, 1 December 2026

## 1. Fix the failed Vercel build (no new code needed)
The build failed because three old files from the 30 November zip are still in the
repository. A zip can add and replace files but cannot remove them. Delete these three:

    src/pages/dashboard/CareerPath.tsx
    src/components/careerReport/FeedbackCard.tsx
    src/components/careerReport/PredictedResultsForm.tsx

On GitHub: open each file, click the three dots (top right of the file), then "Delete file", then commit.
Or in a terminal at the root of the Frontend repository:

    git rm src/pages/dashboard/CareerPath.tsx src/components/careerReport/FeedbackCard.tsx src/components/careerReport/PredictedResultsForm.tsx
    git commit -m "Remove old career path files"

I checked the repository as it is now on GitHub: with those three files gone, the build's
type check (tsc -b) passes. Nothing else differs from what I tested.

## 2. Admin and school portal no longer redirect to each other
Unzip this at the root of the Frontend repository (3 files) and push with the deletions above.
* A counsellor who opens /admin sees the admin sign-in page, not the school portal.
* Admin staff who open /school-portal see the portal sign-in page, not the admin panel.
* Each area still opens straight away for its own accounts.

Files: src/layouts/admin/AdminDashboardLayout.tsx, src/pages/admin/Login.tsx,
src/pages/school-portal/PortalLayout.tsx

## Checks run
* Type check and build are clean.
* Browser tests: redirects 9 of 9, quick fixes 19 of 19, career path 52 of 52 and 18 of 18.
