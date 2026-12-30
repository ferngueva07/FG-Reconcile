# FG-Reconcile

Three-way invoice matching and exception review | Fernando Guevara

FG-Reconcile is a standalone accounts payable portfolio project. It compares a supplier invoice against the purchase order and recorded deliveries to identify transactions that warrant review. The implementation uses HTML, CSS and vanilla JavaScript. An independent SQLite query cross-checks match classifications.

## Run it

**No installation is required to use the application.** Extract the ZIP, open `dist`, and double-click `FG-Reconcile.html`. This single-file version runs offline in a modern browser. Alternatively open `dist/index.html`, which loads the editable CSS and JavaScript files from the same folder. Keep the contents of `dist` together.

The app loads a fictional sample batch immediately. To test your own data, select **Import CSVs**, choose the three files, and select **Run reconciliation**.

## Test dataset

The files in `datasets/` are a separate fictional test batch that includes clean transactions, price discrepancies, short and missing receipts, a duplicate, a missing purchase order, a supplier mismatch, excess receipts and cumulative quantity issues.

| File | Format | Rows (excluding header) |
|---|---|---:|
| Purchase-Orders.csv | po,vendor,item,quantity,unit_price | 26 |
| Receipts.csv | receipt,po,quantity | 27 |
| Invoices.csv | invoice,vendor,po,quantity,unit_price | 30 |

Expected results after import:

| Metric | Expected |
|---|---:|
| Invoice rows | 30 |
| Matched | 20 |
| Flagged | 10 |
| Flagged invoice value | $14,035.00 |

The built-in 18-invoice batch instead produces 11 matched and 7 flagged rows, with $19,130 in flagged invoice value.

Flagged value is the face value of flagged rows, including duplicate rows. It is **not** confirmed fraud, actual losses or savings. A "Matched" result means the implemented checks passed on the supplied data. No payments are authorized or sent.

## Matching and review

- Normalize supplier names and document identifiers by trimming whitespace and ignoring case.
- Match invoices to purchase orders, compare supplier and unit price and aggregate receipt quantities.
- Use integer cents for unit price and invoice amount calculations.
- Allow partial invoices. Compare total billed units for an order against ordered and received units. Flag over-receipts.
- Flag every row in a duplicate supplier/invoice ID group. Count the largest claimed quantity per pair once per order when computing cumulative quantities. Wrong-supplier rows do not consume authorized quantities.
- Search, filter and sort invoices, inspect document details and related duplicate records, document a review decision, and export the full batch as CSV.

## Source and configuration

| Path | Purpose |
|---|---|
| dist/index.html | Original application structure |
| dist/style.css | Original responsive styling and transitions |
| dist/engine.js | Original matching engine, sample data, CSV parser and serializer |
| dist/app.js | Original interface, imports, filters, review notes and exports |
| dist/audit.sql | Independent SQLite classification query |
| dist/FG-Reconcile.html | Original standalone app with code and styles embedded |
| offline.py | Rebuilds the standalone file from the editable source |
| test.cjs | Original deterministic engine and validation tests |
| verify.py | Original SQLite comparison of the sample and 100 randomized batches |
| test-dataset.cjs | Checks the additional 30-invoice dataset |
| package.json | Optional development commands; no npm dependencies |
| .github/workflows/tests.yml | GitHub Actions test workflow |

The original application and test files are from the latest published FG-Reconcile v2 source commit, `1a93b5d3e026af508c471eb2296dc10be8b4d151`. They are unchanged. The README, packaged dataset, dataset assertions, portable configuration and CI workflow are additions for this export. The hosted platform's account-specific project binding and Git authentication files are intentionally excluded. No external assets, fonts, API keys, database service, Docker, or third-party runtime packages are required.

## Development and testing (optional)

Node.js 18+ runs the JavaScript tests. Python 3.10+ with its built-in SQLite module runs the SQL check and offline build. With both installed, open a terminal in the repository root:

```sh
npm test
python verify.py
python offline.py
```

The JavaScript suite checks valid and invalid data, duplicates, order independence, overbilling and CSV parsing. The SQL script checks 2,414 classifications across 101 batches with its fixed random seed (run with Python 3.12). Rebuilding must reproduce the standalone HTML. The test-dataset script verifies the sample CSV files above.

To serve the editable app over local HTTP, optionally run `npm run dev` and open http://localhost:4173. No package installation or build step is needed.

## GitHub

Create a repository and upload **the contents** of the extracted ZIP, retaining the folder structure. Keep `README.md` at the repository root. The app can be hosted by any static host serving `dist/`. To publish independently using GitHub Pages, configure a Pages workflow that publishes the `dist/` directory as its static artifact. The provided Actions workflow only tests the project and does not deploy it.

## Scope

FG-Reconcile processes CSVs in the current browser tab. It has no backend, login, ERP connection, permanent database or payment integration. Review data is cleared when the page refreshes; export before leaving or importing a new batch. It assumes USD, one item per unique PO, unique receipt IDs, positive whole-unit quantities, one row per invoice, exact unit prices and at most 5,000 rows or 2 MB per input file. It excludes taxes, credits, freight, currency conversion and multi-line purchase orders. It uses fictional data and is an educational portfolio application rather than a production accounts payable system.
