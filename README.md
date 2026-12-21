# AlignTraits frontend update (21 Dec 2026): Automate, review queue, Ally, demo videos

Needs the backend zip of 21 Dec on Railway first, and the frontend zip of 20 Dec (if not live yet) before this one. Files that appear in both are newer here.

## What's in it

1. **Admin, Website gets three tabs** (src/pages/admin/WebsiteSettings.tsx)
   - Website sections: the Finances switch, unchanged.
   - Automate: see 2.
   - Review queue: see 3. The tab shows how many drafts are waiting.
   - A tab can be opened directly with /admin/website?tab=automate or ?tab=review.

2. **Automate** (src/pages/admin/automate/AutomateTab.tsx, Switch.tsx, src/services/automation.ts)
   - The main switch, who turned it on and the next 3 runs.
   - Credit this month: spent, budget, credit left (estimate), reset date, "Edit budget", "I added credit" and a link to the Claude Console.
   - Runs, drafts, waiting and emails sent. Spend by feature.
   - All 9 features with when they run, what happens when they are off, this month's figures, "Run now" and an on or off switch.
   - A red banner when Automate turned itself off, and a note when the API key is missing.

3. **Review queue** (src/pages/admin/automate/ReviewQueue.tsx)
   - Auto approve switch for each feature that makes drafts, with a warning on course data.
   - Filter chips with counts, and "Auto approved" for the last 30 days with Undo.
   - Each draft opens to show what changes, the official source and quote, "Edit first", "Approve" and "Reject".

4. **Ally in Community** (src/components/community/ChannelView.tsx, AllyMark.tsx, ui.module.css, src/services/community.ts)
   - Ally's posts show the AlignTraits logo and an "AI assistant" tag.

5. **Demo videos** (public/assets/*.mp4 and *.jpg)
   - Student nwexgfr5tj, parent 5pat4oz0j2, counsellor xrolvwzdl9, university twp8pq31e5, ambassador a9eo92yvt9.
   - Each email links straight to its own file. There is no demo page and no list of videos.
   - The videos are set to start playing before they finish downloading.
   - To replace a video later, give it a new random name. Files under /assets are cached for a year.

## Checked
- Browser checks: Automate and review queue 51, at 1440 and 360 wide, plus Ally in a channel at 390 and 1280. No sideways scrolling, no page errors.
- Earlier suites still pass: growth 35, records 54, career and parent report 52, practice exams 57, sign up 53.
- Type check and production build pass.
