# Frontend update, 30 November 2026 (quick fixes)

Copy these files into the frontend repository over the existing ones, keeping the folders as they are, then push. Push after the backend.

## What changes
1. The school portal has its own sign in page at aligntraits.com/school-portal/login, and its own Forgot password page. Signed-out visits to /school-portal go there, never to the admin login.
2. Each login only accepts its own accounts: counsellors can't sign in on the admin login, and staff can't sign in on the school portal login. Both show "Incorrect email or password", with no pointer to the other page.
3. Admin, Partner schools: a "Remove school" button opens a dialog to archive the school, or delete it if it was created by mistake. The school's name must be typed to confirm.
4. After a password reset, staff and counsellors are sent back to their own sign in page.

## Files
src/App.tsx
src/components/Admin/AdminPassword.tsx
src/pages/admin/Login.tsx
src/pages/admin/PartnerSchools.tsx
src/pages/auth/ForgotPassword.tsx
src/pages/auth/ResetPassword.tsx
src/pages/school-portal/PortalLayout.tsx
src/pages/school-portal/PortalLogin.tsx (new)
src/services/roles.ts
