# AlignTraits frontend: mobile fixes (18 Dec 2026)

Layout only. No wording, design, payment or backend changes. No backend deploy needed.

## Files (copy into the frontend repo at the same paths, replacing the old ones)

1. src/components/home/Home.module.css
   Fixes the dashboard "Your next step" card and "Your shortlist" running off the right edge on phones.
   Cause: long school names in the shortlist stay on one line, and the card's inner parts were not allowed to shrink, so the whole card grew wider than the screen.
   Change: one line. The card's inner parts may now shrink like the other dashboard cards already do. Long names end with "..." as designed.

2. src/components/CodeBoxes.tsx
   Fixes the sign-up code screen sliding sideways on small phones.
   Change: the six code boxes may shrink on narrow screens (about 35px wide at 320px). They never grow past their current 48px, so laptops and larger phones look the same as before.

## Checked
- Dashboard with results, shortlist and empty states: nothing past the screen edge at 320px and 360px.
- Sign-up and code screens: 53 of 53 checks pass at 320px and 360px, no sideways scroll.
- Desktop: code boxes still 48px, dashboard unchanged.

## Deploy
Commit both files and push. Vercel rebuilds the frontend. Then open aligntraits.com/dashboard on your phone and refresh.
