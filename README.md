# TCD eBay Profit Lab

**Know your numbers. Build smarter.**

A local-first commerce management and financial forecasting application by Talented Creative Design.

[**Launch the interactive showcase**](https://tcdoverlord.github.io/TCD-eBay-Profit-Lab/) · [Source code](https://github.com/tcdoverlord/TCD-eBay-Profit-Lab) · [Alpha milestone](https://github.com/tcdoverlord/TCD-eBay-Profit-Lab/tree/v6.0.1-alpha)

> Alpha 6.0.1 source baseline · Retail-readiness candidate 0.3.0-rc.1. The showcase uses synthetic data and runs entirely in your browser. This candidate is not approved for customer production use.

## Features

- Listing-level profit forecasts, supplier costs, marketplace fees and advertising estimates.
- Campaign discount simulation and full-store financial review with HTML export.
- Configurable estimated income-tax reserve (40% default in the showcase; not tax advice).
- Sales CSV import/export, product matching and estimated versus reconciled expenses.
- Permanent product identifiers, inventory history and calculated on-hand quantities.
- Core job coordination, retry handling and audit records.

## Architecture

```mermaid
flowchart TD
    UI[Browser dashboard] --> API[Node.js local HTTP API]
    API --> P[(Planning database)]
    API --> S[(Sales database)]
    API --> I[(Inventory database)]
    API --> C[Core controller]
    C --> Q[(Core database)]
    C --> S
    C --> I
    C --> P
```

Four logical PostgreSQL databases run within a local Docker PostgreSQL instance. The controller coordinates operations across databases; this is not a distributed atomic transaction system.

| Database | Responsibility |
| --- | --- |
| Planning | Listings, costs, pricing and campaign forecasts |
| Sales | Sales records, imports and expense reconciliation |
| Inventory | Product identifiers, stock and movement history |
| Core | Job coordination, retry and audit records |

## Technology

Node.js, JavaScript, HTML/CSS, PostgreSQL 18, Docker Compose and PowerShell.

## Getting started

The interactive showcase requires no installation. Open `docs/index.html` locally or use the hosted link above once GitHub Pages is enabled.

The existing Windows development installation uses Docker Desktop, Node.js/npm and PowerShell. `Start-ProfitLab.ps1` starts Docker and the application, normally available at `http://localhost:18750`. The four-database configuration was developed through incremental migrations; a clean-clone provisioning workflow has not yet been validated. Do not run migration or restore scripts against valuable data without a verified backup.

## Retail readiness\n\nSee [RETAIL-READINESS.md](RETAIL-READINESS.md) for the release gates covering clean installation, upgrades, financial correctness, sales and inventory integrity, security, privacy, accessibility, and recovery. Automated Node.js checks and unit tests are being added on the `release/retail-readiness-0.3.0` branch. Passing those checks is not, by itself, a production-readiness approval.\n\n## Status and limitations

- Calculated on-hand quantity was tested through a sale and deletion in the development installation. Persistent stock deduction still requires separate verification.
- Financial forecasts are estimates, not accounting or tax advice.
- CSV imports can contain personal customer information. Keep reports, credentials, database configuration and backups out of Git and public hosting.
- The application is intended for local use; do not expose its API publicly without a security review.
- Not affiliated with or endorsed by eBay.

## License

See [LICENSE](LICENSE) for the MIT license, subject to third-party dependency licenses.

Built by **Talented Creative Design**.
