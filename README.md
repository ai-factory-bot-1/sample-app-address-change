# Advisor Workstation (sample app)

A small wealth-management app for advisors and back-office staff. It is the **target codebase** for the AI Software Factory demo. A Product Owner takes a change request from another team, and the factory turns it into a spec, tests and code against this app.

It has two parts:

| Part                         | Who uses it                                    | What it does today                                                                                                                                                                                               |
| ---------------------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Clients → address change** | Advisor, Supervising Principal, Tax Operations | An advisor changes a client's mailing address. A same-state change is effective immediately. A move to another state flags two tax documents and waits for Supervising Principal, then Tax Operations, approval. |
| **Account opening**          | Advisor, Operations                            | An advisor submits a new-account application. Operations approves it, the account opens and the applicant becomes a client.                                                                                      |

There is no login. Pick who you are acting as in the top bar (Advisor, Supervising Principal, Operations or Tax Operations).

The UI follows the Synpulse design system (`DESIGN.md` in the factory repo). Its tokens are in `src/styles/tokens.css`.

## Screenshots

Taken with the seed data at 1440 × 900. They are in `docs/screenshots/`.

| Screen                                                         |                                                                               |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Client list                                                    | ![Client list](docs/screenshots/01-clients.png)                               |
| Address change: a move from New Jersey to New York             | ![Address change form](docs/screenshots/02-address-change-form.png)           |
| The move waits for approval, and two tax documents are flagged | ![Address change pending](docs/screenshots/03-address-change-pending.png)     |
| The Supervising Principal approves it                          | ![Approve address change](docs/screenshots/04-address-change-approve.png)     |
| The new address is effective                                   | ![Address change effective](docs/screenshots/05-address-change-effective.png) |
| Account opening list                                           | ![Applications](docs/screenshots/06-applications.png)                         |
| New application with field errors                              | ![New application errors](docs/screenshots/07-new-application-errors.png)     |
| Operations reviews an application                              | ![Application review](docs/screenshots/08-application-review.png)             |
| The account is opened                                          | ![Account opened](docs/screenshots/09-account-opened.png)                     |
| Search (⌘K)                                                    | ![Search](docs/screenshots/10-search.png)                                     |

## Run it

```bash
nvm use            # Node 26 (any Node >= 22.13 works)
npm install
npm run dev        # http://localhost:5180
```

The UI and the API run on one port, so one command starts the whole app. Set `PORT` to use another port, for example `PORT=5190 npm run dev`. Set `DATA_FILE` to give a preview its own data. See `.env.example`.

| Command             | What it does                                                   |
| ------------------- | -------------------------------------------------------------- |
| `npm run dev`       | Dev server (UI + API) with hot reload                          |
| `npm run build`     | Typecheck, then production build into `dist/`                  |
| `npm run preview`   | Serve the production build (UI + API)                          |
| `npm test`          | Vitest: business rules, API and UI tests                       |
| `npm run lint`      | ESLint (type-aware)                                            |
| `npm run typecheck` | TypeScript, strict                                             |
| `npm run check`     | typecheck + lint + test + build                                |
| `npm run reset`     | Restore the data to the seed (`seed/db.json` → `data/db.json`) |

## Data

Data is a JSON file (`data/db.json`, git-ignored), created from `seed/db.json` on first start. The seed has four clients (NJ, TX, WA, CA), one past address change and one application waiting for Operations (`APP-1`). IDs are sequential (`C-1005`, `AC-2`, `APP-2`, `WS-400105`), so tests and demo scripts can rely on them.

## Code map

```
src/domain/        Business rules, no UI or I/O. Start here for any rule change.
  types.ts           Data model (Client, AddressChange, AccountApplication, Db)
  address.ts         Address validation, same-state vs. state-change rules, approval
  accountOpening.ts  Application validation (age 18+), submit, Operations approval
  roles.ts           Roles, demo users, role checks
src/pages/         One file per screen
  ClientsPage.tsx      /clients
  ClientPage.tsx       /clients/:id  (address card, change form, change history)
  ApplicationsPage.tsx /applications
  NewApplicationPage.tsx /applications/new
  ApplicationPage.tsx  /applications/:id  (review and approve)
src/components/    Shared UI: Shell, AddressFields, Field/Select, StatusBadge, Steps, History, Summary,
                   Avatar, Icon (inline SVG), Notice, Toast, PageState (loading/empty/error),
                   ListToolbar (list search + filter), SearchPalette (⌘K search), openRow
src/api/           Browser API client and the request/response types (contract.ts)
server/            API: routes (api.ts), JSON file store (store.ts), Vite plugin that mounts /api
seed/db.json       Seed data
```

## API

All routes are under `/api`. POST bodies are JSON and include `actor: { name, role }`.

| Method | Path                               | Does                                                                                                                            |
| ------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/clients`                     | List clients, with `pendingChangeStatus` when a change awaits approval                                                          |
| GET    | `/api/clients/:id`                 | One client and their address changes, newest first                                                                              |
| POST   | `/api/clients/:id/address-changes` | Body `{ actor, proposedAddress }`. Advisor only                                                                                 |
| POST   | `/api/address-changes/:id/approve` | Body `{ actor }`. Supervising Principal first, then Tax Operations. Only after both approvals does the new address take effect. |
| GET    | `/api/applications`                | List applications, newest first                                                                                                 |
| GET    | `/api/applications/:id`            | One application                                                                                                                 |
| POST   | `/api/applications`                | Body `{ actor, applicant, accountType, investmentObjective, riskTolerance }`. Advisor only                                      |
| POST   | `/api/applications/:id/approve`    | Body `{ actor }`. Operations only. Opens the account and creates the client                                                     |

Errors are `{ error: { code, message, fields? } }` with status 400 (`VALIDATION`, with per-field messages), 403 (`FORBIDDEN`), 404 (`NOT_FOUND`) or 409 (`CONFLICT`).

## Writing browser tests against it

Controls use visible labels, so tests can find them by label or role:

- Top bar: `Acting as` (select: Advisor, Supervising Principal, Operations, Tax Operations)
- Address form: `Street address`, `City`, `State`, `ZIP code`, button `Submit address change`
- Current address: `data-testid="effective-address"`
- Each address change is an `article` named `Address change AC-n`, with button `Approve address change`
- Application form: `First name`, `Last name`, `Date of birth`, `Email`, `Phone`, the address fields, `Account type`, `Investment objective`, `Risk tolerance`, button `Submit application`
- Application review: button `Approve and open account`

Run `npm run reset` before a browser test run so it starts from the seed.
