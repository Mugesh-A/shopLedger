# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express application with no separate build step. `server.js` creates the app and mounts the API routers in `routes/`. Business logic lives in `lib/`: pricing, tax, coupons, inventory, orders, Khata ledger, reports, dates, JSON storage, and invoice rendering. The browser interface is under `public/` (`index.html`, `js/app.js`, `css/style.css`). `config.js` holds shop, tax, coupon, inventory, and server settings. `data/db.json` is the local data store; `docs/architecture.svg` diagrams the current structure.

## Build, Test, and Development Commands

- `npm install` installs the dependencies declared in `package.json`.
- `npm start` runs the app with `node server.js` (default port 3000; `PORT` can override it).
- `npm test` is currently a placeholder that exits with an error; no test framework or build script is configured.

Keep changes focused. For behavior changes, manually exercise the relevant UI/API flow until automated tests are added; do not describe the placeholder test command as a passing test suite.

## Coding Style & Naming Conventions

Use the existing CommonJS style (`require` and `module.exports`) and match neighboring files. The code uses two-space indentation, single-quoted strings, semicolons, and lower camel case for functions and variables. Keep route handlers thin where practical and put reusable business rules in `lib/`. Use descriptive filenames that match the module’s responsibility, such as `lib/pricing.js` or `routes/orders.js`.

## Testing Guidelines

There are no test files or configured test runner in the repository. If adding tests, first establish a framework and document its command; name test files consistently (for example, `pricing.test.js`) and cover totals, GST slabs, coupon limits, inventory boundaries, Khata updates, and invoice reconciliation.

## Security & Data Handling

Do not commit real customer or sales data, credentials, or production configuration. The repository copy of `data/db.json` starts empty. Admin export uses `SHOPLEDGER_ADMIN_KEY`; if it is unset, export is disabled. Set the key through protected deployment configuration.

## Commits & Pull Requests

Git history is unavailable in this checkout, so no repository-specific commit convention could be confirmed. Use a short imperative commit subject (for example, `Fix invoice GST calculation`). In pull requests, describe the behavior change, list manual checks performed, link any related issue, and include screenshots for visible UI changes.
