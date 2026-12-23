# AlignTraits frontend update, 24 December 2026

Deploy the backend zip first. Then copy these files over your frontend repo, keep the folders as they are, commit and push. Vercel deploys by itself.

## What is in it
1. **Course page.** Long subject lists show a short name such as "Any other subject", with "See the subjects" to open the full list. Up to 5 choices are written with slashes.
2. **Upload messages.** Green when all is well, amber when some rows failed, red when nothing was saved. The words come from the server, so they say what really happened.
3. **Federal** shows in the Type column of Schools and courses, and can be chosen when you create or edit a school.
4. **Sample CSV files** work as they are. A comma in a school name no longer moves the other columns.
5. **Download Error Report** in Bulk center opens for older uploads too.

## Wording that changed
The school upload boxes said "quickly import more courses". They now say "quickly import more schools" and "quickly update your schools".

## Check after deploying
1. Open Mass Communication at Obafemi Awolowo University, Course information.
2. Open Admin, Schools and courses. Nigerian Army University Biu should say Federal.
