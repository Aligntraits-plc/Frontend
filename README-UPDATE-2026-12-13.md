# AlignTraits frontend update, 13 December 2026: the Quiz

On top of the 9 December (second) frontend fix. Upload the backend zip of the same date FIRST.
Unzip at the root of the Frontend repository (7 files) and push. Vercel redeploys by itself.
No new packages.

Built to the approved Quiz designs (12 December). Nothing else on the website, payment or
other screens is changed.

Student (Workshop > Practice exams)
1. Setup: the exam choice is gone. New intro line ("written to the JAMB UTME syllabus...
   not past questions"). "1. Subjects" with "Up to 4 subjects. 25 subjects to choose from."
   "2. Mode": Warm up, Practice, Weak topics, Exam, each with how many questions a subject.
   The time line reads like "About 2 hours 13 minutes", and "All new questions for you this
   time." shows when none of the questions will be repeats.
2. During a try: "YOU MISSED THIS BEFORE" on a question coming back, with one line explaining
   why on the first one in a subject. Reading passages show above their questions.
3. Result: "Practice · finished in 1:52:40". Score out of the number of questions (the 400
   scale and the course check stay for a full 4 subject Exam). By subject, then each subject
   by section (weakest open). Topics to work on with "Study:" and "Practise these topics".
4. Weak topics result: last time and now per topic, BETTER or KEEP GOING, and
   "Practise the N topics again".
5. Review: Common trap box, "Topic to study:", passage, and "Report a problem with this
   question" which opens the 4 reason sheet.

Admin (new menu item "Quiz", after Admission data; content team and admins)
   Subjects, Questions (filters, % right, editor), Reports, Upload (CSV or Excel .xlsx,
   checked before saving). Tabs use the admin panel's existing tab style.

Wording not in the designs (please check)
   - Weak topics card when a student has no tries yet:
     "No topics to work on yet. Finish a Practice or Exam try first." (card greyed out)
   - After a report is sent the button reads "Reported. Our team checks every report."
   - Upload before a file is picked: "No file chosen" and "Choose a file".

Files
  src/App.tsx, src/components/Admin/Sidebar.tsx
  src/pages/admin/Quiz.tsx                (new)
  src/pages/dashboard/workshops/practice/PracticeSetup.tsx
  src/pages/dashboard/workshops/practice/PracticeAttempt.tsx
  src/services/growth.ts
  src/services/readSheet.ts               (new: reads CSV and .xlsx in the browser)

Tests: Quiz browser tests 52 of 52; sign up 53, records 54, universities 52, career 52,
growth 35, all passing. TypeScript and lint clean.
