# Technical context: Advisor Workstation

A small wealth-management app for advisors and back-office staff: client address changes and account opening. Capabilities and behaviors are in `docs/product/capabilities/`.

## Stack

- React 19 + TypeScript (strict) + Vite. One dev server serves the UI and the API on one port (default 5180).
- API: plain route table in `server/api.ts`, mounted under `/api` by a Vite plugin (`server/apiPlugin.ts`).
- Data: one JSON file (`data/db.json`, git-ignored), created from `seed/db.json`. `server/store.ts` serialises writes.
- Validation: Zod 4. Tests: Vitest + Testing Library (jsdom).
- No login. The role is picked in the top bar ("Acting as") and sent with every POST as `actor: { name, role }`.

## Modules

| Path                           | What                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------ |
| `src/domain/types.ts`          | Data model: `Client`, `AddressChange`, `AccountApplication`, `AuditEvent`, `Db`            |
| `src/domain/address.ts`        | Address validation, same-state vs. state-change rules, approval (`CAP-ADDRESS`)            |
| `src/domain/accountOpening.ts` | Application validation (age 18+), submit, Operations approval (`CAP-ACCOUNT-OPENING`)      |
| `src/domain/roles.ts`          | Roles, demo users, `requireRole` (`CAP-ROLES`)                                             |
| `src/pages/`                   | One file per screen: clients, client, applications, new application, application           |
| `src/components/`              | Shared UI: `Shell`, `Field`/`Select`/`Checkbox`, `AddressFields`, `History`, `ListToolbar` |
| `src/api/`                     | Browser API client and request/response types (`contract.ts`)                              |
| `server/`                      | API routes, JSON file store, Vite plugin                                                   |

## Conventions

- Business rules live in `src/domain/` as pure functions. Pages call the API; the API calls the domain.
- Pages never compare roles or statuses themselves: they ask the domain (`approverRole`, `canApproveAddressChange`, `isPending`, `canApproveApplication`, `isPendingApplication`).
- Every API input is validated with Zod. Field errors use dotted paths (`applicant.address.postalCode`) and are shown next to the matching field.
- Errors are `{ error: { code, message, fields? } }`: 400 `VALIDATION`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`.
- Every audit-worthy action appends an `AuditEvent` (time, name, role, action, detail) to the record's `history`. Past entries are never edited.
- IDs are sequential and predictable: `C-1005`, `AC-2`, `APP-2`, `WS-400105`.
- Adding a field: `types.ts` → Zod schema → form → detail/review screen → `seed/db.json`.
- Controls keep stable visible labels; browser tests find them by label or role.
- UI uses only the tokens in `src/styles/tokens.css`. Orange (`flag`) means "a person needs to act". Copy is second person, sentence case.

## How to run

```bash
npm install
npm run dev      # UI + API on http://localhost:5180
npm test         # Vitest: domain rules, API and UI
npm run check    # typecheck + lint + format:check + test + build
npm run reset    # restore data/db.json from the seed
```

Tests live next to the code: `src/domain/*.test.ts` for rules, `server/api.test.ts` for the API, `src/App.test.tsx` for screen flows.
