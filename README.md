# AlignTraits frontend update (21 Dec 2026, evening): Ally in team messages

Deploy after the backend zip of the same name, and after the other frontend zips of 20 and 21 Dec. Files here are the newest copies.

## What changed
- Student, Community, AlignTraits team chat: when Ally is on, the header reads "Ally replies in a minute · the team within a day" and the notice says Ally is an AI assistant and a person reads every conversation. Ally's replies show the AlignTraits logo and an "AI assistant" tag. An "I want a person" button sits under Ally's latest answer. When Ally is off, the page looks exactly as before.
- Admin, Community, Team inbox: filters "Needs the team", "Ally answered" and "All", tags on each conversation (red for urgent, gold for the reason, blue for Ally answered), Ally's messages labelled in the conversation, and links from the email open the conversation directly.
- Admin, Website, Automate: the new feature row shows answered and handed over counts and has no "Run now".

## Files
src/components/community/TeamChat.tsx, src/components/community/Chat.module.css, src/pages/admin/CommunityAdmin.tsx, src/pages/admin/automate/AutomateTab.tsx, src/pages/admin/automate/ReviewQueue.tsx, src/services/automation.ts, src/services/community.ts

## Checks
Typecheck and build pass. Browser tests: Ally in team messages 30 of 30 (phone and computer), Automate 51 of 51.
