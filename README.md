# AlignTraits frontend update (20 Dec 2026)

Everything approved on 19 and 20 Dec, in one zip. It needs both backend zips of today on Railway first:
1. aligntraits-backend-2026-12-20.zip (Explore courses, website switch, guardians, faster course page)
2. aligntraits-backend-plans-2026-12-20.zip (new plans, practice exams for subscribers, guardian prompt)

Then copy these files to the same paths, commit and push. Vercel redeploys. No wording or design outside the approved boards was changed.

## What's in it

1. **Finances switch** (Admin, Website)
   - src/pages/admin/WebsiteSettings.tsx (new), src/services/siteSettings.ts (new), src/landing/hooks/useSiteSettings.ts (new), src/landing/components/FinanceGate.tsx (new)
   - src/App.tsx, src/components/Admin/Sidebar.tsx, src/landing/components/Navbar.tsx, MobileNavDrawer.tsx, Footer.tsx, PlatformCards.tsx, src/landing/institutions/universities/UniversitiesPage.tsx
   - New "Website" item in the admin menu with the Finances on/off switch, a preview of the top menu and who changed it last.
   - When off: Finances leaves the top menu, the phone menu, the footer and the home page cards, and its pages send visitors to the home page. The other menu items spread out.

2. **Parent report in the new order**
   - src/pages/ParentReport.tsx, src/components/careerReport/ReportView.tsx, src/services/careerReport.ts
   - Not paid yet: the unlock card comes first, then 1 Career paths, 2 Courses and schools (blurred until unlocked), 3 Personality report (free).
   - The parent picks 3 months or a full year. Full year is selected first. Card, bank transfer or USSD.
   - Printing still prints the full report as before.

3. **Events: Progress line first and the default**
   - src/components/community/EventsView.tsx

4. **Parents and guardians in Settings**
   - src/pages/dashboard/settings/ProfileSettings.tsx, src/services/settings.ts, src/components/profile-settings/Settings.module.css
   - An email for parent or guardian 1, and an optional parent or guardian 2 that can be added or removed.

5. **Ask for a parent or guardian after results** (dashboard)
   - src/pages/dashboard/Dashboard.tsx, src/components/home/Home.module.css, src/services/roles.ts
   - Shows once the student has added results, until a parent or guardian email is saved. "Add in settings" opens Settings at Parents and guardians with the email box ready. "Later" or the cross hides it for 7 days.

6. **New plans: 3 months ₦3,700, full year ₦9,900**
   - src/data/planData.tsx, src/components/Payment/PlanCards.tsx and .module.css, src/components/Payment/SchoolCodeDialog.tsx, src/pages/SelectPayment.tsx, src/components/dashboard/Subscription/AvailablePlans.tsx, src/components/careerReport/shared.ts, CoursesView.tsx
   - Same card design as before, the same 4 features on both, the difference is only time and saving. The school card stays.
   - "Paid securely with Paystack: card, bank transfer or USSD."

7. **Subscribe pop up tailored**
   - src/components/Paywall/PaywallModal.tsx, src/components/careerReport/CoursePage.tsx
   - Opens as a sheet from the bottom on phones. The heading names the course and school when opened from a course.

8. **Practice exams for subscribers**
   - src/pages/dashboard/workshops/practice/PracticeSetup.tsx
   - A free student picks subjects and mode and reads the rules as today. Tapping "Start the clock" shows the plans: "Your paper is ready. Subscribe to start the clock." After paying or entering a school code the paper starts with the same choices.

9. **New sign in, sign up, forgot password and team sign in pages**
   - src/components/auth/AuthShell.tsx (new), src/pages/auth/Login.tsx, Register.tsx, ForgotPassword.tsx, src/pages/admin/Login.tsx
   - Navy panel with words for that person, form on white. Sign up has no age question and no parent email. How sign in works is unchanged.

10. **School tab: Explore courses**
    - src/pages/dashboard/ExploreCourses.tsx (new), src/App.tsx, src/services/careerReport.ts
    - Search, filters (field, state, type, year one cost, my chance, partner universities), sorting, and each course with its chance or the reason it's hidden.

11. **Course page opens faster**
    - src/components/careerReport/CoursePage.tsx
    - The course name and school show at once while the rest loads.

## Checked
- Browser checks pass: sign up 53, practice exams 57 (5 new), career and parent report 52, universities 52, growth 35, records 54, course page 26.
- New pages checked at 320 and 360 wide with long names: dashboard prompt, Explore courses, plans, admin Website, Settings parents. No sideways scrolling.
- Type check and production build pass.
