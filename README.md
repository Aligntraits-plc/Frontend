# AlignTraits frontend update (22 Dec 2026): delete account, Team activity, students on the team, Refund and Privacy

Copy these files over the same paths in the frontend repo and redeploy. Deploy the backend zip of the same day (aligntraits-backend-accounts-2026-12-22.zip) first. Built from the approved 22 Dec designs on the canvas. Nothing else on the site changed.

## Students
- Settings, Password and security: a "Delete your account" section under the password form. Delete my account opens the confirm sheet: what is deleted, what is kept, the plan warning for paid plans, the date their 3 days end, and the password (or DELETE) to confirm.
- While a deletion is pending: a red banner on every dashboard page with Keep my account, and "Deletion requested" in Settings.

## Admin, Students
- A student who asked to delete has a "Deleting 25 Dec" tag next to their name. A student who is also on the team has a Team tag.
- A student's profile has a new Account section under Profile Information: Joined, Plan, Payments, School.
- Super admins see Delete account. The dialog asks for a reason and the student's email, then goes back to Students.
- A pending deletion shows "Deletion requested by the student" with Cancel deletion (any admin) and Delete now (super admins).
- Links from Team activity open a student straight away (/admin/users?open=...).

## Admin, Team
- Two tabs: Staff and Activity.
- Staff: each person shows "Last active ... · N actions this week" and See activity. Students on the team show "Also a student", and their button reads Remove from team.
- Inviting an email with a student account shows the note under the form: they keep their results, plan and payments.
- Activity: people cards (tap one to filter), Person, Area and When filters, search, Download CSV, the log grouped by day with area pills and Open links, and Show more.
- The invitation page tells a student they keep their account and sign in with the same email and password.

## Policies
- Refund Policy: section 3 now says "Unused time left on a plan, including when you delete your account." Section 4 is "Plans and Renewal" (paid once, no automatic renewal, time adds on top, the plan ends when the account is deleted). "5 to 10 business days", colons instead of dashes in section 2, Last Updated 22/12/2026.
- Privacy Policy: the AI Assistance line in section 2, "AI service providers" in section 4, the account deletion line in section 5, Last Updated 22/12/2026.

## Files
- New: src/components/account/DeleteAccount.tsx, src/components/Admin/StudentAccount.tsx, src/pages/admin/TeamActivity.tsx, src/services/account.ts.
- Changed: src/pages/dashboard/settings/SettingsFrames.tsx, src/layouts/DashboardLayout.tsx, src/components/Admin/UserDetails.tsx, src/components/Admin/UserTable.tsx, src/pages/admin/Team.tsx, src/pages/invite/AcceptInvite.tsx, src/services/roles.ts, src/pages/RefundPolicy.tsx, src/pages/PrivacyPolicy.tsx.

## Checks
Typecheck and build pass. Browser tests at 1440 and 360 wide: 128 of 128 (new), with no page errors and nothing wider than the screen. Settings records 54, Ally in team messages 30 and sign in 19 still pass.
