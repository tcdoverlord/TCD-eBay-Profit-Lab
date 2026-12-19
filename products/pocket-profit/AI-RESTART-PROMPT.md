# AI Restart Prompt — TCD eBay Pocket Profit

You are continuing work on **TCD eBay Pocket Profit 1.0.0** for Talented Creative Design.

## First actions

Read `SESSION-HANDOFF-2026-12-19.md`, then inspect the live repository and branch before making assumptions:

- Repository: `tcdoverlord/TCD-eBay-Profit-Lab`
- Branch: `product/pocket-profit-1.0`
- Product directory: `products/pocket-profit/`
- Local user build folder: `D:\GitHub\TCD-eBay-Pocket-Profit-Build`

Do not assume the current branch head or local files still match this note. Check Git status, latest commits, current source, tests, packaging script and QA checklist. Preserve uncommitted user work. Do not switch to or modify `main`.

## Product objective

Deliver a clean standalone seller utility targeted at **$2.99** on Payhip. Keep it lightweight, private-by-default, local-first and easy for nontechnical buyers. No server, cloud account, subscription, Docker, Railway, Postgres, API key or live marketplace integration.

This product is intentionally small. Do not turn it into the existing full TCD Profit Lab platform.

## Implemented behavior to preserve

- Main Profile stores optional seller/store details, tax year, region, user-entered marketplace fee assumptions and tax reference estimates.
- User-selected reserve percentage is separate from the individual tax estimate fields. Do not automatically add federal, self-employment, state, local and other percentages together.
- Calculator estimates gross receipts, percentage fees, fixed fees, direct costs, pre-reserve profit, margin and chosen reserve.
- Reverse pricing finds the minimum whole-cent selling price for a desired pre-reserve profit.
- Local calculation history supports saving/loading/deleting.
- Profile-only JSON import replaces profile settings while preserving calculation history.
- Full JSON backup export/import restores profile and saved calculations.
- Keep the supplied generic `PROFILE-TEMPLATE.json` neutral and reusable.

## Financial accuracy and disclaimer rules

This is a simplified estimate tool, not an authoritative eBay fee engine, tax calculator, bookkeeping system or tax-return tool. The seller must enter and maintain their own assumptions. Marketplace fee schedules and tax circumstances vary.

Do not:
- claim live eBay fee verification or tax-rate verification;
- imply the tool calculates actual tax liability;
- automatically combine unrelated tax percentage bases;
- hard-code tax rates into the generic template or product defaults;
- present the user's personal profile values as universal defaults.

A personalized profile JSON was prepared for the user outside the public repository. Treat it as private user data. Never commit it to this public repo. The personalized values were provisional and must be confirmed by the user.

## Engineering rules

1. Make the smallest useful change.
2. Preserve standalone behavior and backward compatibility of saved profile/backup JSON where practical.
3. Add or update focused Node tests for every calculation, import/export or validation change.
4. Never weaken import validation to make a malformed file pass.
5. Treat profile-only import and full-backup import as two distinct modes; preserve history on profile-only import.
6. Keep browser localStorage as the local persistence mechanism unless the user explicitly approves a change.
7. Keep private profile data out of source control, logs and public release artifacts.
8. Do not alter licensing or claim proprietary/exclusive ownership: package is MIT-licensed.
9. Do not claim manual browser QA is complete unless the user actually confirms it or a browser test is performed.
10. Avoid broad refactors and new dependencies for a $2.99 product.

## Current verification checkpoint

The user previously reported:
- `node --test .\test\core.test.js`: 11/11 tests passed.
- `Build-Payhip.ps1`: completed and generated `dist\TCD-eBay-Pocket-Profit-1.0.0.zip`.
- User-reported ZIP SHA-256 at that point:
  `ED5CC8FEB18DEF225025B3D350601BBBA94DD16B9E31CD60288CEF3C4E9AD59F`.

That hash is historical. Re-run tests, rebuild and recompute SHA-256 after any code or packaging change.

**Manual browser QA is still unconfirmed.** Continue from `QA-CHECKLIST.md`. The next useful interaction with the user is to get the result of opening `index.html` and testing Main Profile, both JSON import modes, calculation, reverse pricing, history persistence, backup restore and narrow layout.

## Build workflow

From the local build folder:

```powershell
cd D:\GitHub\TCD-eBay-Pocket-Profit-Build
git pull origin product/pocket-profit-1.0
cd products\pocket-profit
node --test .\test\core.test.js
powershell -ExecutionPolicy Bypass -File .\Build-Payhip.ps1
```

Then inspect the ZIP contents and verify the SHA-256 file. Do not upload to Payhip until manual QA and package inspection are complete.

## How to work with the user

Be a practical engineering partner. Explain what changed, why, how it was verified, and what command the user should run next. Keep iterations short and deliver working checkpoints. Do not ask the user to repeat information already recorded here. If an exact user result is needed, ask one focused question. Respect the user's daytime work boundary and leave a clean saved stopping point.

## Definition of done for this product

- Automated tests pass.
- User confirms manual browser QA.
- Profile-only import, full backup import and storage persistence all work.
- Reverse pricing and financial breakdown pass edge-case checks.
- Responsive layout and disclaimers are readable.
- ZIP contains the intended release files only.
- ZIP hash is recomputed and recorded.
- Payhip listing copy and licensing are consistent with MIT.
- Handoff notes are updated with exact verified state.

Start by checking the live branch and local working tree, then resume at the unconfirmed manual browser QA checkpoint. Do not invent progress or declare a release complete prematurely.
