# Retail Readiness Plan

**Target milestone:** 0.3.0  
**Current source baseline:** Alpha 6.0.1  
**Release status:** Not yet approved for customer production use.

This checklist distinguishes implemented features from evidence required before a retail release. A green unit-test run is necessary, but does not by itself establish production readiness.

## Release gates

### 1. Install, upgrade and recovery
- [ ] Clean Windows 10/11 install from a fresh clone.
- [ ] Existing Alpha 6.0.1 installation upgrade with a verified pre-upgrade backup.
- [ ] Launcher validates Node.js, npm, Docker Desktop, database config and service health.
- [ ] Provisioning is explicit, idempotent where safe, and refuses to overwrite existing databases.
- [ ] Backup all four databases, verify checksums, and perform a documented recovery drill.
- [ ] Confirm application data, credentials, exports and backups never enter Git.

### 2. Financial correctness
- [ ] Verify category-specific eBay fee profiles against the seller's actual account and current fee schedule.
- [ ] Model order-level fixed fees, multi-item orders, sales tax, shipping, refunds and fee credits.
- [ ] Separate estimated fees from reconciled transaction fees.
- [ ] Validate rounding at cents and high-value fee tiers.
- [ ] Add golden test cases for break-even, target margin, discounts and reverse pricing.
- [ ] Clearly label income-tax reserve as a user planning assumption, not tax advice.

### 3. Sales and inventory integrity
- [ ] Test CSV imports against representative eBay exports, including duplicate and malformed rows.
- [ ] Verify idempotency for repeated imports and sale edits.
- [ ] Verify inventory mapping for SKU, item ID and variation combinations.
- [ ] Test stock movements, duplicate references, refunds, cancellations and manual corrections.
- [ ] Keep automatic stock deduction opt-in and auditable.
- [ ] Confirm reconciled sales cannot silently overwrite manually entered costs.

### 4. Security and privacy
- [ ] Threat-model local API, origin validation, request limits and database roles.
- [ ] Verify least-privilege database access and cross-database isolation.
- [ ] Add security headers and safe error handling.
- [ ] Review CSV formula injection in exports and HTML report escaping.
- [ ] Verify no customer PII, credentials or database dumps are sent to public hosting.
- [ ] Document local-only network binding and supported backup retention.

### 5. User experience and support
- [ ] Test every workspace and action at desktop and narrow viewport widths.
- [ ] Verify keyboard navigation, labels, focus states and screen-reader status messages.
- [ ] Add first-run setup, validation messages and recovery guidance.
- [ ] Provide version display, diagnostics export and support bundle with secrets redacted.
- [ ] Add a documented uninstall path that preserves user data unless explicitly requested.

## Current known limitations from the source README
- Clean-clone provisioning has not been validated.
- Persistent inventory deduction requires separate verification.
- The app is intended for local use and has not had a production security review.
- Financial forecasts are estimates and category/account-specific fee schedules must be configured.

## Definition of done
A release is retail-ready only after all blocking gates have evidence, automated tests pass, a clean install and upgrade are demonstrated, recovery has been tested, and the release is tagged with checksums and rollback instructions.
