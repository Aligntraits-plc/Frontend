# AlignTraits frontend update, 6 December 2026

Builds on the 4 December update, which is already on GitHub. Push the backend zip first.
Unzip at the root of the Frontend repository (28 files) and push. Nothing to delete.
This note is named README-UPDATE-2026-12-06.md so it doesn't replace the repository's own README.md.

## Changes Tosin asked for
* Practice exam subjects: the list shows 5 subjects and half of the sixth, so it reads as scrollable.
* Community "Next up": event, news, event, news. When one kind runs out, the rest of the other follows.

## University partners (new), from the approved designs
Students (subscribed):
* "Partner universities you fit" under the top three on a career's course page, with fit lines
  (score against cut-off, subjects, year one cost against their budget), See course and Easy apply.
* Every partner course carries a "Partner university" label, including in the top three and the list.
* /dashboard/apply/:id: what the university will see, an optional full report tick, the consent
  tick, Send my application. It asks for a phone number or results first when missing.
* /dashboard/applications: status in plain words, withdraw while it is still New.
  Not in the side menu yet; reached from the partner card and after applying.

University portal, /university (own sign in at /university/login, forgot password included):
* Overview (setup steps until live, plan use, opened, applied, typical reply, courses, who you reach)
* Applicants (New, Contacted, Offered, Closed; profile with call and email buttons, results,
  personality summary, shared report, parent, status and notes)
* Students reached (email, state, course, JAMB, date; CSV download)
* Courses (list, add or change, send for checking, pause), Plan (data agreement, then choose a plan),
  Team (invite, send again, remove), My account (password).

AlignTraits admin: "Partner universities" in the menu (admins and super admins). List with plan use,
applicants, waiting 7+ days, typical reply, profiles opened, last active and status, "Needs you"
alerts, Invite a university. Each university: courses to check (approve against a catalogue course
or send back with a note), start a plan with the transfer reference, pause or make active, team.

Wording that follows Tosin's 5 December decisions and differs from the drawn designs:
* Easy apply: no "Your parent approves first" box; the button says "Send my application".
* Plan page rules: "Clearly labelled" replaces "Private until they apply".
* New page "Students reached" in the portal (the designs had counts only).

## Checks
* Type check and lint clean on the new files.
* Browser tests against a stand-in API: university partners 49 of 49, earlier features 62 of 62,
  career path 52 and 18, quick fixes 19, redirects 9.
