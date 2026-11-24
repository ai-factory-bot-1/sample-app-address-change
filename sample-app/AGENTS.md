# AGENTS.md — rules for coding agents working on this app

Read `README.md` first: it explains the two features, the code map and the API.

## How to make a change

- Make **small edits to existing files**. Don't rewrite or reformat whole files, and don't move code around unless the change needs it.
- Put business rules in `src/domain/` as pure functions. Pages call the API; the API calls the domain functions. Don't put rules in React components.
- Validate every API input with Zod (`addressSchema`, `applicationSchema`, `server/api.ts`). Field errors use dotted paths such as `applicant.address.postalCode`, and the forms show them next to the matching field.
- Ask the domain who may act: `approverRole` / `canApproveAddressChange` / `isPending` (`domain/address.ts`) and `isPendingApplication` / `canApproveApplication` (`domain/accountOpening.ts`). Don't compare roles or statuses in pages.
- Reuse form building blocks from `components/Field.tsx`: `Field`, `Select`, `Checkbox`, `describedBy`. Reusable schemas: `addressSchema`, `emailSchema`, `phoneSchema`.
- Add a new field in this order: `src/domain/types.ts` → the Zod schema → the form → the detail or review screen → `seed/db.json` if existing records need a value.
- Keep IDs, labels and button names stable. Browser tests find controls by their visible label (see README, "Writing browser tests").
- Every audit-worthy action appends an entry to the record's `history`. Never edit or remove past entries.
- Use only the design tokens in `src/styles/tokens.css` and the classes in `src/styles/app.css`. Orange (`flag`) means "a person needs to act" and nothing else. Copy is second person and sentence case.
- No new dependencies unless the change can't be done without one.

## Tests

- Add or update Vitest tests next to the code you change: `src/domain/*.test.ts` for rules, `server/api.test.ts` for the API, and `src/App.test.tsx` for screen flows.
- Run `npm run check` (typecheck, lint, tests, build) before you finish. It must pass.
