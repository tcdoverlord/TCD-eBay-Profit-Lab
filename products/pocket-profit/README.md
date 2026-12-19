# TCD eBay Pocket Profit 1.0.0

**Know your numbers before you list.**

A small, standalone seller calculator from Talented Creative Design. It calculates estimated per-item profit, applies seller-entered fee assumptions, shows an optional user-selected profit reserve, and finds a minimum selling price for a desired pre-reserve profit.

## Start using it

1. Extract the Payhip ZIP into a folder on your computer.
2. Open index.html in Chrome, Edge, Firefox or another modern browser.
3. Open Main Profile.
4. Enter your own selling fee estimate, advertising estimate, fixed fee and additional fee assumptions.
5. Enter your own tax estimates and the single reserve percentage you choose to apply to positive estimated profit.
6. Open Calculator, enter item costs and selling price, and review the estimate.

No account, server, subscription, Docker, desktop runtime, API key or internet connection is required after download.

## What it includes

- Main Profile for optional seller details and user-maintained marketplace assumptions.
- User-entered federal, self-employment, state, local and other tax estimate fields.
- A separate user-chosen profit reserve percentage. Individual tax estimate fields are reference-only and are not automatically added together.
- Per-item profit and margin estimate with selling fee, promoted listing fee, fixed fee and direct costs.
- Reverse pricing for the desired profit before the user's reserve.
- Local calculation history.
- Import a profile-only JSON file to replace Main Profile settings while keeping existing history.
- Export a complete JSON backup containing all Main Profile fields and up to 100 saved calculations; import it to restore both.
- Includes `PROFILE-TEMPLATE.json` as a starter file for preparing profile information outside the app.

## Calculation model

- Gross receipts for the example = selling price + buyer shipping.
- Percentage fee estimates = gross receipts × each user-entered percentage.
- Estimated profit before reserve = gross receipts − item purchase cost − seller shipping cost − packaging − other costs − percentage fees − fixed/additional fees.
- User-selected reserve = max(0, estimated profit before reserve) × chosen reserve percentage.
- Estimated amount after reserve = estimated profit before reserve − user-selected reserve.

The reverse-price result finds the lowest whole-cent selling price that reaches the user's desired profit before the tax reserve. This is a simplified planning model, not a representation of every marketplace fee rule or tax calculation.

## Privacy and storage

All profile and history data are stored in browser localStorage on the device where the app is opened. No data is sent to TCD or a third-party server. Browser storage can be cleared by browser settings, private-browsing sessions or device cleanup. Use Export backup regularly. A complete backup contains every Main Profile field and saved calculation history. The supplied `PROFILE-TEMPLATE.json` can be edited in a text editor and imported using Import JSON. A profile-only import replaces profile settings but preserves existing calculation history. Importing a full Pocket Profit backup restores both profile and history. An exported backup can contain private business and tax estimate information; store it securely.

For reliable storage, use the same browser and the same location each time. Each browser origin has separate storage.

## Important limitations

- USD calculations only in version 1.
- No eBay account connection, live fee lookup, live tax lookup, bookkeeping, inventory sync, listing publication or tax-return preparation.
- Marketplace fees, advertising charges, payment fees, shipping, refunds, returns and tax treatment may differ from the simplified values entered.
- Tax estimates are entirely user supplied and are not checked for accuracy.
- The software does not combine federal, self-employment, state, local or other tax estimates. The user separately enters the single reserve percentage used in the calculator.
- Negative profit does not create a positive tax reserve in this model.

## License and attribution

Distributed under the included MIT License. Independent Talented Creative Design tool; not affiliated with, sponsored by or endorsed by eBay Inc.

Product: TCD eBay Pocket Profit  
Version: 1.0.0  
Publisher: Talented Creative Design