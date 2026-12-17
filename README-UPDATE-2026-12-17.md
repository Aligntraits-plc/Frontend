# AlignTraits frontend update, 17 December 2026: the course page

On top of the 13 December Quiz update. Upload the backend zip of the same date FIRST.
Unzip at the root of the Frontend repository (8 files) and push. Vercel redeploys by itself.
No new packages.

Built to the approved designs (canvas page "Course page redesign", 17 December).

1. One course page for "View Details" on Career path and in School (dashboard). The Career
   path button now reads "View Details", like School. The public search page is not changed.
2. Top: school, course, ranking with its source, school type, state, Partner university,
   course and school websites. The "4.8 (5000 views)" rating, the heart, "Save for later" and
   "Add to Schools" are gone.
3. Side panel (on a phone, under the course name):
   - subscribed: tier, estimated chance and one sentence
   - not subscribed: blurred placeholder, Subscribe and "Ask a parent to unlock it"
   - Easy apply: active at partner universities when the student's results fit; greyed out
     elsewhere with "Easy apply is only for partner universities. Apply on the school's website."
   - Save: "Save as my Realistic match" (or Reach, Safety net), or "Save to Your applications"
     when not subscribed. If that tier already has a course, a sheet asks first:
     "Make this my Realistic match" or "Only add it to Your applications".
   - Applications close (partner courses), Share this course with a parent.
   - On a phone, Easy apply and Save sit in a bar at the bottom.
4. Key facts: duration, year one cost, saved by (from 10 students).
5. Tabs: School information, Course information (cost, WAEC, JAMB with the AlignTraits target
   and what a score means), Scholarships (unchanged), Funding (was Loans: student loan,
   income-share plan, scholarship, each with "I'm interested" and Undo).
6. Below: Get ready for this course (practice exams in its JAMB subjects, workshops) and the
   same course at other schools with the student's chance (subscribed).
7. Dashboard, Your applications: a tier label beside a course that is a saved match.
8. Admin Requests: the "Loan interest" tab is now "Funding interest" and lists loan,
   income-share and scholarship interest, with the course when it came from a course page.

Wording not in the designs (please check)
   - No results yet: "Add your JAMB and O'level results, or your predicted results, to see your
     chance for this course." with "Add my results".
   - Results don't fit: "Your results don't fit this course yet" with the reason
     (for example "This course needs Chemistry in your JAMB.").
   - Tapping Save again on a saved match: "Removed from your matches. It stays in Your applications."

Files
  src/components/careerReport/CoursePage.tsx       (new)
  src/components/careerReport/CoursesView.tsx      (button text: View Details)
  src/pages/dashboard/careerPath/CoursesScreen.tsx
  src/pages/dashboard/SchoolPage.tsx
  src/pages/dashboard/Dashboard.tsx
  src/pages/admin/Requests.tsx
  src/services/careerReport.ts
  src/services/roles.ts

Tests: course page browser tests 26 of 26; career, universities, quiz, growth, records and
sign up suites pass. TypeScript clean.
