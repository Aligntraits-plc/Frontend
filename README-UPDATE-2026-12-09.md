# AlignTraits frontend fix, 9 December 2026

On top of the 8 December (second) update. Frontend only. Unzip at the root of the Frontend
repository (2 files) and push.

Fix: "Something went wrong on this page" straight after entering the sign up code.
* Cause: the bio data form reads the student's details saved in the browser. Log in saves
  them through the dashboard, but the code screen went straight to the form, so nothing was
  saved and the form crashed.
* Now a right code goes through the dashboard, exactly as after log in: the dashboard saves the
  details, claims any referral link, and opens the bio data form for a new student.
* The bio data form no longer crashes if nothing is saved; it asks the server for the email.

Files: src/pages/auth/Register.tsx, src/pages/auth/OnboardingPage.tsx
Tests: sign up browser tests 50 of 50, now checking the bio data form loads with the email.
