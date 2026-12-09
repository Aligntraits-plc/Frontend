# AlignTraits frontend fix, 9 December 2026 (second)

On top of the 8 December (second) update. Replaces this morning's 9 December fix zip and
includes it. Frontend only. Unzip at the root of the Frontend repository (2 files) and push.

1. Fix: "Something went wrong on this page" straight after entering the sign up code. A right
   code now goes through the dashboard, as after log in (it saves the student's details,
   claims any referral link, and opens the bio data form). The bio data form no longer
   crashes if nothing is saved in the browser.
2. Resend OTP (approved design, 9 December): one centred line under Verify.
   While the timer runs: "Didn't get the code? Resend OTP in 1:42" in grey.
   When it ends: "Didn't get the code? Resend OTP", underlined, brand blue (#004085).
   The grey button and the separate timer line are gone.

Files: src/pages/auth/Register.tsx, src/pages/auth/OnboardingPage.tsx
Tests: sign up browser tests 53 of 53.
