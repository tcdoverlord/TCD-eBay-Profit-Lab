# Pocket Profit 1.0.0 manual QA checklist

Run the automated calculation tests with Node.js:

    node --test test/core.test.js

Then manually check in Chrome or Edge:

1. Open index.html from the extracted product folder.
2. Open Main Profile and enter a selling fee estimate plus a chosen reserve percentage.
3. Enter optional advertising and fixed fee assumptions, then save.
4. Enter federal, self-employment, state, local and other estimate values. Confirm the UI states these are reference-only and does not sum them.
5. Return to Calculator and verify the profile fee/reserve assumptions are reflected.
6. Check positive profit, zero profit and negative profit scenarios.
7. Check reverse pricing: the returned price should meet or exceed the desired pre-reserve profit; one cent below should miss the target.
8. Save a calculation, open History, load it, then delete it.
9. Edit a copy of PROFILE-TEMPLATE.json with profile values and import it. Confirm the profile updates and existing history remains.
10. Export a full JSON backup. Clear the profile and history, then import the backup and confirm both are restored.
11. Check narrow/mobile layout and confirm the disclaimer remains readable.
12. Run Build-Payhip.ps1. Inspect that PROFILE-TEMPLATE.json is in the ZIP along with the app, disclaimer, README and license; inspect the SHA-256 file before upload.

Do not advertise a Payhip launch until manual browser testing and the ZIP inspection are complete.
