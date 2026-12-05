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
