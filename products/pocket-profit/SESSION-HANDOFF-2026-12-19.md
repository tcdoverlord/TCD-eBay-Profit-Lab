# TCD eBay Pocket Profit — Session Handoff

**Saved:** 2026-12-19  
**Product:** TCD eBay Pocket Profit 1.0.0  
**Repository:** https://github.com/tcdoverlord/TCD-eBay-Profit-Lab  
**Working branch:** `product/pocket-profit-1.0`  
**Product folder:** `products/pocket-profit/`  
**Main branch:** Leave untouched until the product is accepted and intentionally merged.

## 1. Current state

The standalone Pocket Profit 1.0.0 product is implemented on its own branch. It is designed as a small, low-cost Payhip download (target price: **$2.99**) and is deliberately separate from the larger TCD/eBay Profit Lab application.

It is a local browser app. After download, it does not require a server, account, subscription, Docker, Railway, PostgreSQL, a desktop runtime, API key, or internet connection.

## 2. Features implemented

- Main Profile for seller/store details, tax year, region and user-maintained fee assumptions.
- Marketplace fee inputs: selling fee %, promoted listing %, fixed fee/order and additional average fee/order.
- Tax reference fields: federal, self-employment, state, local and other estimates.
- A separate user-chosen profit reserve % applied to positive estimated profit. Individual tax reference fields are not automatically added together.
- Item profit calculator with selling price, buyer shipping, item cost, seller shipping, packaging and other costs.
- Fee/cost breakdown, estimated profit, margin and after-reserve estimate.
- Reverse pricing for the minimum cent-accurate selling price required to meet a desired **pre-reserve** profit.
- Local calculation history, with save/load/delete behavior and a 100-entry backup limit.
- Profile-only JSON import: replaces profile settings while preserving existing calculation history.
- Full Pocket Profit JSON backup export/import: restores profile plus history.
- Included `PROFILE-TEMPLATE.json` starter file.
- Terms/disclaimer, README, MIT license, Payhip listing draft and manual QA checklist.

## 3. Calculation model and constraints

- Gross receipts = selling price + buyer shipping.
- Percentage fee estimates are applied to gross receipts using the percentages entered by the seller.
- Estimated pre-reserve profit = gross receipts minus item cost, seller shipping, packaging, other costs, percentage fees and fixed/additional fees.
- Chosen reserve = max(0, estimated pre-reserve profit) × chosen reserve percentage.
- After-reserve estimate = estimated pre-reserve profit minus chosen reserve.
- Reverse pricing targets pre-reserve profit.

This is intentionally a simplified planning model. It does **not** represent every eBay fee category, fee cap, shipping adjustment, refund/return case, promoted listing policy, payment fee, tax treatment or tax-return calculation. The seller supplies and maintains their own assumptions. Do not describe it as tax advice, bookkeeping software or a live fee/tax lookup.

## 4. Source files

Current product implementation and support files include:

- `index.html`
- `styles.css`
- `core.js`
- `app.js`
- `test/core.test.js`
- `test/README.md`
- `README.md`
- `TERMS-AND-DISCLAIMER.md`
- `LICENSE`
- `Build-Payhip.ps1`
- `PAYHIP-LISTING.md`
- `QA-CHECKLIST.md`
- `PROFILE-TEMPLATE.json`

Read the current branch files before changing behavior. This handoff is a snapshot, not a substitute for inspecting the live branch.

## 5. Latest local verification reported

The user ran the local package workflow successfully from:

`D:\GitHub\TCD-eBay-Pocket-Profit-Build\products\pocket-profit`

Commands used:

```powershell
cd D:\GitHub\TCD-eBay-Pocket-Profit-Build
git pull origin product/pocket-profit-1.0
cd products\pocket-profit
node --test .\test\core.test.js
powershell -ExecutionPolicy Bypass -File .\Build-Payhip.ps1
```

Latest user-reported result: **11/11 Node tests passed**, including the build script's own test run. The ZIP was generated at:

`D:\GitHub\TCD-eBay-Pocket-Profit-Build\products\pocket-profit\dist\TCD-eBay-Pocket-Profit-1.0.0.zip`

Reported SHA-256:

`ED5CC8FEB18DEF225025B3D350601BBBA94DD16B9E31CD60288CEF3C4E9AD59F`

This hash is a record of the user's generated package at that point. Recompute it after any code or packaging change. Confirm the actual local file before using it for a release.

## 6. Remaining work — do not skip

**Manual browser QA has not yet been confirmed complete.** The user should open the extracted/local `index.html` in Chrome or Edge and complete `QA-CHECKLIST.md`.

At minimum verify:

1. Main Profile saves fee and tax entries across refresh.
2. Profile-only JSON import populates every intended field and preserves prior history.
3. Calculator reflects the saved fee and reserve assumptions.
4. Positive, zero and negative profit cases display correctly.
5. Reverse price meets the desired pre-reserve profit, while one cent below misses it.
6. History save/load/delete works and remains after refresh.
7. Full backup export/import restores both profile and history.
8. Mobile/narrow layout and disclaimer readability.
9. Final ZIP contents include the app, README, profile template, terms/disclaimer and license.
10. Re-run tests, rebuild ZIP, inspect it, and recompute SHA-256 after any changes.

Do **not** claim the Payhip product is fully release-ready or upload it until manual browser QA and ZIP inspection are complete.

## 7. User profile JSON privacy and assumptions

A personalized profile JSON was prepared separately for the user. It is not a repository source file and must **not** be committed to this public repository. It may contain private seller/business information and tax assumptions.

That personalized file included provisional values for marketplace and tax planning. Treat those as editable starting assumptions only, not verified personal tax advice or definitive tax rates. The local/tax assumptions must be confirmed by the user. Never silently hard-code personal tax assumptions into the app or generic template.

The generic `PROFILE-TEMPLATE.json` should remain neutral/blank. Keep the user's personal profile file outside the public repo and remind them that a full backup may contain private data.

## 8. License and product positioning

The repository/product is MIT-licensed. The product must not be marketed as exclusive, closed-source or proprietary. Buyers may use, modify and redistribute the covered code subject to the MIT license terms. Describe the product as an independent Talented Creative Design tool, not affiliated with, sponsored by or endorsed by eBay Inc.

## 9. Next-session starting sequence

1. Confirm repository and active branch:
   `tcdoverlord/TCD-eBay-Profit-Lab` / `product/pocket-profit-1.0`.
2. Inspect current Git status and latest commits in the user's local build folder; do not reset or overwrite any local work.
3. Ask the user what happened when they opened `index.html) and whether the manual QA checklist is complete.
4. Fix any confirmed defects with a small targeted change and regression test.
5. Run `node --test .\test\core.test.js`.
6. Run `Build-Payhip.ps1`, inspect ZIP contents and recompute SHA-256.
7. Update this handoff with the verified outcome and next action.
8. Keep `main` untouched unless the user explicitly chooses to merge/release.

**Product strategy:** short cycles, long catalog. Finish this first small product cleanly, then reuse proven components for the next standalone product rather than expanding Pocket Profit into a large platform.
