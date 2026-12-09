# AlignTraits frontend update, 8 December 2026 (second)

Replaces this morning's 8 December zip and includes it, plus the 7 December fix. Push the
backend first. Unzip at the root of the Frontend repository and push.

Sign up first (Tosin, 8 December). No screen redesigned:
* Website buttons "Check my chances", "Verify My Admission Chances", "See My Real Chances",
  footer "Free snapshot" and "Match Report", and the Loans page "Check my chances" now open
  the sign up page (/signup) instead of the name form and survey.
* Flow: sign up (email and password, unchanged) > Verify Your Email Address > bio data form
  (unchanged) > dashboard (unchanged). The survey stays in the dashboard.
* Verify Your Email Address (approved design): "A 6 digit code has been sent to <email>.
  Please enter the code below to verify your account.", six code boxes (typing moves on,
  pasting fills all, phones can offer the code from the email), Verify button, wrong code
  message in red. Resend OTP and the timer kept; Resend OTP now really sends a new code.
* A right code signs the student in and opens the bio data form; no extra log in.
* Log in with an unverified email opens the same code screen.

Bug fixed on the sign up page (no change to the look): tapping Sign Up straight after typing
the password did nothing. The password rules close when the password box loses focus, the
button jumps up about 200px and the tap misses it. Pressing Sign Up now keeps the box focused
until the form is sent. This was live before this update and may have cost sign ups.

Settings, Academic records (from this morning) and the 7 December fix are included.

New file: src/components/CodeBoxes.tsx
Tests: sign up browser tests 43 of 43; Academic records 54; earlier suites all pass
(university 52, growth 62, career 52 and 18, quick fixes 19, redirects 9); type check clean.
