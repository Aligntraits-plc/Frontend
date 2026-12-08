# AlignTraits frontend fix, 7 December 2026

Builds on the 6 December update. Push the backend fix first. Unzip at the root of the Frontend
repository (2 files) and push.

* Admin, Partner universities, Invite a university: the catalogue universities now show as a list
  straight away under the search box and narrow as you type. Before, they sat inside a closed
  dropdown and a failed load showed nothing. Now a failed load says so, "No university matches"
  shows when the search finds nothing, existing partners can't be picked twice, and picking one
  fills the name and state.
* Course checks: if the catalogue courses fail to load, the reason shows instead of an empty list.
Files: src/pages/admin/PartnerUniversities.tsx, src/services/university.ts
Tests: university partner browser tests 52 of 52.
