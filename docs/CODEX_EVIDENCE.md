# Codex Git Evidence Pack

## Repository and push

- Repository: https://github.com/Mugesh-A/shopLedger
- Branch: `main`
- Ticket snapshot commit: `aa4fae703cf0d531e8c030910565944b678cec67` (`Add ShopLedger with invoice GST fix`)
- The repository was empty before the initial push. The ticket snapshot is a root commit containing the project and invoice tests.

## Ticket change

`lib/invoice.js` now obtains invoice totals and per-line GST from `pricing.computeTotals()`, keeping HSN slab selection, discount caps, discount-before-tax treatment, and rounding consistent with checkout. `test/invoice.test.js` covers orders modelled on #1001, #1002, #1004, and #1008 using in-memory items.

The published snapshot is sanitized: `data/db.json` is `{}` and `config.js` reads `SHOPLEDGER_ADMIN_KEY`. The export route returns 403 when that variable is unset. The local workshop database was not changed by the push.

## Verification evidence

- `node --test`: 8 tests passed, 0 failed.
- Before the fix, the isolated app copy rendered order #1002 at ₹1,083.24 versus the recorded checkout total ₹963.90.
- After the fix, the isolated app copy rendered orders #1001, #1002, #1004, and #1008 at their recorded totals without a reconciliation banner.
- The temporary server was stopped after verification.

## Data and dependency state

- Original workshop `data/db.json` SHA-256 before verification: `5EB8A81A552CA87E4D0A1A5C78AE0312AF93E45CB70F490470A761460C141B09`.
- Original `package-lock.json`: absent before and after.
- Published empty `data/db.json` SHA-256: `44136FA355B3678A1146AD16F7E8649E94FB4FC21FE77E8310C060F61CAAFF8A`.
- No dependency was added.

## Ticket 2 — order history and Khata settlements

- Ticket branch: `ticket-2-order-history-khata-settlement`.
- Code commit: `03372c901a4032cef578c6edffe6fd3dfcb3265a` (`Fix order date filters and Khata settlements`).
- `lib/dates.js` adds a validated sortable date key for `DD/MM/YYYY` and `YYYY-MM-DD`; `lib/orders.js:list` sorts newest first and applies inclusive chronological date filters.
- `lib/ledger.js:recordSettlement` converts the amount once, rejects non-finite and non-positive values, and adds a numeric amount to the customer total. `routes/customers.js` converts the request field before calling the ledger.
- `test/orders-ledger.test.js` covers date ordering and date-picker filters, date normalization, numeric and string settlement amounts, and invalid amounts using in-memory data only. It does not call `lib/store.js` or read the JSON database.

### Verification

- Before the fix, the correct-behavior checks failed on date ordering and the string amount (`"500"`) being concatenated into `totalSettled`.
- An isolated Windows temp copy reproduced the old sort (`30/01/2022` before newer dates) and changed Meera's ₹1,232.01 balance to -₹1,198,067.99 after a string settlement.
- After the fix, that copy returned newest-first dates; the `2022-02-01` to `2022-02-28` filter returned only its two February orders; the settlement returned totalSettled 1700 and balance ₹732.01. The temporary server was stopped.
- Workshop `node --test`: 22 passed, 0 failed. Sanitized Git clone `node --test`: 17 passed, 0 failed.
- `git diff --check` passed for the ticket source and test changes. No dependency was added.

### Data protection

- The pushed branch retains the sanitized snapshot: `data/db.json` is `{}` and `config.js` reads `SHOPLEDGER_ADMIN_KEY`. Neither file is part of the ticket diff.
- Local workshop `data/db.json` SHA-256 before and after: `5EB8A81A552CA87E4D0A1A5C78AE0312AF93E45CB70F490470A761460C141B09`.
- `package-lock.json` was absent in the workshop checkout before and after. No lockfile or dependency change is included.

## Ticket 3 — sellable stock and cancellation restoration

- Ticket branch: `ticket-3-inventory-restoration`.
- `lib/inventory.js:check` allows a quantity equal to sellable stock, rejects quantities above it, and checks aggregate quantities when the same product appears on multiple request lines.
- `lib/inventory.js:release` restores physical stock for checkout order items keyed by `id`. It retains the `productId` path for releasing held quantities from `reserved`.
- `lib/orders.js:cancel` was not changed: it already calls `inventory.release` and rejects orders whose status is already `cancelled`, which makes restoration idempotent.
- `test/inventory.test.js` uses in-memory data only. It covers the original behaviors (including zero quantity being accepted), exact and excessive sellable quantities, duplicate product lines, and cancellation of route-shaped order items.

### Verification

- Before the fix, the original five characterization tests passed. The new correct-behavior checks failed: the final sellable unit was rejected and cancelling left stock at 5 after it had been reduced from 8.
- In a temporary copy of the project, `npm.cmd install` installed the declared dependencies (68 packages; no new dependency was added to the workshop project). On port 61909, the old app rejected a request for all 16 sellable units; a 15-unit order reduced stock 18 to 3, and cancelling left it at 3.
- After the fix, the temporary copy API on port 58167 accepted all 16 sellable units, reduced stock 18 to 2 on placement, restored it to 18 on cancellation, then returned HTTP 400 for a repeated cancellation without changing stock. The temporary server was stopped.
- Workshop `node --test --test-isolation=none`: 24 passed, 0 failed. The default isolated test runner was blocked by Windows sandbox `EPERM` when it attempted to spawn a child process.
- `git diff --check` passed for the ticket source and test changes. Tests do not call `lib/store.js` or access `data/db.json`.

### Data protection

- Workshop `data/db.json` SHA-256 before and after: `5EB8A81A552CA87E4D0A1A5C78AE0312AF93E45CB70F490470A761460C141B09`.
- `package-lock.json` was absent in the workshop checkout before and after. The temporary copy was used for installation and API reproduction; no lockfile or dependency change is included in this ticket.
