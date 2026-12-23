# AlignTraits website, 23 December 2026: launch fixes and Finance

Deploy the backend zip first (aligntraits-backend-finance-2026-12-23.zip), then this one.

## How to use it
1. Copy the src folder over your website folder and replace the files.
2. Push to GitHub as usual. Vercel deploys it.

No new packages and no new Vercel settings.

## What changed
- Finance in the admin menu, for super admins only.
- No connection, or a problem on our side: people stay signed in and see what happened. The page tries again by itself. This covers students, schools, universities and the admin panel.
- After Paystack: paid, still waiting, or not paid, for students and parents.
- Plans page: the countdown is gone.
- Community page: "Applications open 4 January 2027." for ambassadors, and "Entries opening soon" for the Olympics.
- ALIGNTRAITS LIMITED in the footer, Terms, Privacy policy and Refund policy. "Last Updated" says 23/12/2026. Change it if you deploy on another day.
- The course search page and the admin Overview download less.
- Automate card: 20 seconds, to match how long the server now waits for Ally.

## Check after deploying
1. Open Finance as a super admin, then as an admin (it must not be in the menu).
2. Make one real ₦3,700 payment with a test student and watch the page after Paystack.
3. Turn off your phone's data and open the dashboard.
