# AlignTraits frontend update, 8 December 2026

Builds on the 6 December update and includes the 7 December fix. Push the backend update first.
Unzip at the root of the Frontend repository (8 files) and push.

Settings, Academic records, built from the approved design "Settings: results":
* Each result is a card: JAMB (year and total out of 400), each O'level sitting (exam and year),
  predicted results and Direct Entry. Every card has Edit and Remove.
* Remove always asks first in a sheet that says what happens to the course matches, for example
  "Your course matches will use your predicted results until you add JAMB again. Your saved
  courses stay saved." Keep them, or Escape, closes it without changing anything.
* Predicted results are tagged USED UNTIL JAMB when there is no JAMB; with JAMB they say they are
  not used now.
* "Add Direct Entry results" opens a small sheet to pick the qualification.
* No results at all shows "No results yet" with Add my results and the predicted route.
* An O'level marked as awaiting shows on its add link.

Edit opens /dashboard/settings/records/edit: the same editor as Edit results on the course page,
titled "Edit your results", with Remove my JAMB results, Remove this sitting, optional JAMB and
O'level years, Save and Cancel. Back, Save and Cancel return to Academic records. The course page
editor is unchanged. Editing predicted results from Settings now returns to Settings after saving.

From 7 December (if not pushed yet): the catalogue universities list in Invite a university.

Files: src/App.tsx, src/pages/dashboard/settings/AcademicSettings.tsx,
src/pages/dashboard/careerPath/AddResultsPage.tsx,
src/pages/dashboard/careerPath/PredictedResultsPage.tsx, src/services/settings.ts,
src/services/careerReport.ts, src/services/university.ts, src/pages/admin/PartnerUniversities.tsx
Tests: new Academic records browser tests 54 of 54; earlier suites all pass (university 52,
growth 62, career 52 and 18, quick fixes 19, redirects 9); type check and lint clean.
