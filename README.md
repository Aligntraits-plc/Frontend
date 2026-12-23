# AlignTraits frontend update, 23 December 2026

Deploy the backend zip first. Then copy these files over your frontend repo, keep the folders as they are, commit and push. Vercel deploys by itself.

## What is in it
1. **Link previews.** A picture, title and line show when an AlignTraits link is shared on WhatsApp. There is one for students, one for shared reports and one for school pages. A shared report never shows the student's name or results in the preview.
2. **"Your plan ends in 7 days"** on the student dashboard, with "Extend my plan" and "Not now".
3. **Extend the same plan** in Plan and billing when 14 days or fewer are left, and on the parent's report from the reminder email.
4. **System** in the admin menu, for super admins only, and a red notice in the admin panel while emails are not going out.
5. **Privacy Policy**, section 4: one line about profile photos.

## Check after deploying
1. Send https://www.aligntraits.com to yourself on WhatsApp. A chat that already had the link can keep the old look, so add `?v=2` to the end when you test.
2. Send a shared report link the same way.
3. Open Admin, System.
4. Open the Privacy Policy, section 4.
