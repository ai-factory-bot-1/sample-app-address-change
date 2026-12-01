# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management web app for advisors, supervising principals and back-office Operations staff. Advisors change a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Advisors also submit new-account applications, which Operations approves. Approval opens the account and creates the client. There is no login. The user picks a role in the top bar.

## Stack

- TypeScript ~6.0.3 (strict, ES2022, noUncheckedIndexedAccess)
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (one server for UI and API)
- Zod ^4.6.7 (validation)
- Vitest ^5.1.1, jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and @fontsource/ibm-plex-mono ^5.3.0
- Node >=22.13.0; data stored in a JSON file (no database)

## Architecture

A single-page React app and a JSON HTTP API served by the same Vite server (dev and preview). server/apiPlugin.ts mounts the API under /api. createApi in server/api.ts is a plain function (method, path, JSON body) -> (status, JSON body) with a regex route table. It calls pure business rules in src/domain/, and JsonStore in server/store.ts persists the data. Data is one JSON file (data/db.json), created from seed/db.json on first use. Writes are atomic (temp file + rename) and run one at a time. The browser calls the API through src/api/client.ts, using the types in src/api/contract.ts. Pages load data with useResource and call domain helpers to decide who may act. The domain code and types are shared by the UI and the server.

## Modules

- `src/domain/`: Business rules as pure functions (no UI or I/O): address changes, account opening, roles, errors, types, validation
- `src/domain/address.ts`: addressSchema, same-state vs state-change rules, propose and approve address change, approver helpers
- `src/domain/accountOpening.ts`: applicationSchema, age 18+ check, submit and Operations approval, label maps
- `src/domain/roles.ts`: ROLE_LABELS, DEMO_USERS, requireRole
- `src/domain/types.ts`: Data model shared by UI and API (Client, AddressChange, AccountApplication, Db)
- `src/domain/errors.ts`: DomainError with codes VALIDATION, FORBIDDEN, CONFLICT, NOT_FOUND
- `src/domain/validation.ts`: toFieldErrors: Zod issues to one message per dotted field path
- `server/api.ts`: createApi: routes, actor validation, DomainError to HTTP status mapping
- `server/apiPlugin.ts`: Vite plugin that mounts the API: JSON body reading, 415 and 413 limits
- `server/store.ts`: JsonStore: read, serialized atomic mutate, create-from-seed
- `server/testing.ts`: createTestApi and fetchFor helpers for API and UI tests
- `src/api/`: Browser API client (client.ts, ApiError), response types (contract.ts), useResource hook
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage
- `src/components/`: Shared UI: Shell, SearchPalette, Field/Select/Checkbox, AddressFields, ListToolbar, StatusBadge, Steps, History, Summary, Avatar, Notice, Toast, PageState, openRow, Icon
- `src/session.tsx`: ActorProvider and useSession: acting role kept in localStorage
- `src/router.tsx`: Small client-side router (navigate, usePath, Link)
- `src/App.tsx`: Root: picks the page for the URL, sets the tab title, wraps providers and Shell
- `src/format.ts`: formatDate and formatDateTime
- `src/styles/`: tokens.css (design tokens) and app.css (all classes)
- `scripts/reset-data.mjs`: npm run reset: restores the data file from the seed
- `vite.config.ts`: Vite config: PORT (default 5180) and DATA_FILE env, API plugin, Vitest setup

## Conventions

- Make small edits to existing files. Do not rewrite or reformat whole files.
- Put business rules in src/domain/ as pure functions. Pages call the API, the API calls the domain. No rules in React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Do not compare roles or statuses in pages.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode.
- Add a new field in this order: types.ts, the Zod schema, the form, the detail or review screen, then seed/db.json if needed.
- Reuse Field, Select, Checkbox and describedBy from components/Field.tsx.
- Keep IDs, labels and button names stable: browser tests find controls by visible label.
- Every audit-worthy action appends to the record's history. Never edit or remove past entries.
- Use only the tokens in tokens.css and the classes in app.css. Orange (flag) means a person needs to act. Copy is second person and sentence case.
- No new dependencies unless unavoidable.
- Imports use .ts/.tsx extensions and `import type` (consistent-type-imports). Console output is limited to warn and error.
- Tests sit next to the code: src/domain/*.test.ts, server/api.test.ts, src/App.test.tsx.

## Cross-cutting rules

- Validation: Zod schemas (addressSchema, applicationSchema, emailSchema, phoneSchema, actor schema in server/api.ts). toFieldErrors keeps the first message per path. The age check runs even when other fields fail.
- Errors: DomainError maps to 400 VALIDATION, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT. Unknown errors return 500 INTERNAL and are logged with console.error. Error body shape is { error: { code, message, fields? } }. The plugin also returns 415 for non-JSON POST bodies, 413 for bodies over 100,000 bytes, and 400 for invalid JSON.
- Auth: there is no login. The client sends actor { name, role } in each POST body. The server checks the role with requireRole, before field validation for address-change proposals. Only Advisors propose address changes and submit applications. Only a Supervising Principal approves address changes. Only Operations approves applications.
- Audit: records keep an append-only history of AuditEvent entries (actor, role or SYSTEM, action, detail, time).
- IDs: sequential counters in the data file (AC-n, APP-n, C-n, WS-n), so tests can rely on them.
- State: the acting role is stored in localStorage (advisor-workstation.role). The sidebar state is stored under advisor-workstation.sidebar. Page data is loaded per page with useResource. There is no global store.
- Concurrency: JsonStore.mutate runs writes one at a time and saves nothing if the change throws.
- Logging: none apart from console.error for unexpected API errors and a console.warn in the reset script.
- API responses are sent with cache-control: no-store.

## Frontend

React 19 single page app with a small custom router (router.tsx) and no UI library. Routes: / and /clients (ClientsPage), /clients/:id (ClientPage), /applications (ApplicationsPage), /applications/new (NewApplicationPage), /applications/:id (ApplicationPage), anything else shows NotFoundPage. Shell gives a top bar (brand, search button with Cmd/Ctrl+K, 'Acting as' role select, user chip), a collapsible sidebar (an icon rail at 1320px wide or less) and the main area. SearchPalette is a dialog that searches pages, clients and applications. ToastProvider shows confirmations. Notice shows errors and status. List pages use Summary, ListToolbar (search and a waiting-only switch) and openRow. Forms use Field, AddressFields and useFocusFirstError, and show server field errors next to the fields. Styling is plain CSS (tokens.css, app.css) with IBM Plex fonts. The tab title is set per section.

## Run

- `nvm use (Node >=22.13)`
- `npm install`
- `npm run dev (UI and API at http://localhost:5180; set PORT to change the port and DATA_FILE to use another data file)`
- `npm run preview (serves the production build, UI and API)`
- `npm run reset (restores data/db.json from seed/db.json)`

## Test, lint and build

- `npm test (vitest run: domain, API and UI tests)`
- `npm run typecheck (tsc --noEmit)`
- `npm run lint (eslint .)`
- `npm run format:check (prettier --check .)`
- `npm run build (tsc --noEmit && vite build, output in dist/)`
- `npm run check (typecheck, lint, format:check, test, build; must pass before finishing)`

## Data model

```mermaid
erDiagram
    Actor {
        string name
        Role role
    }
    Address {
        string line1
        string city
        string_2_letter_US_code state
        string_5_digits postalCode
    }
    AuditEvent {
        string at
        string actor
        Role_SYSTEM role
        string action
        string detail
    }
    Client {
        string id
        string name
        string email
        string accountNumber
        AccountType accountType
        Address effectiveAddress
        string openedAt
    }
    AddressChange {
        string id
        string clientId
        Address previousAddress
        Address proposedAddress
        boolean changesState
        string flaggedDocuments
        AddressChangeStatus status
        string requestedBy
        string requestedAt
        AuditEvent history
    }
    Applicant {
        string firstName
        string lastName
        string_YYYY_MM_DD dateOfBirth
        string email
        string phone
        Address address
    }
    AccountApplicationInput {
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
    }
    AccountApplication {
        string id
        AccountApplicationStatus status
        string submittedBy
        string submittedAt
        string_optional clientId
        string_optional accountNumber
        AuditEvent history
    }
    Db {
        Client clients
        AddressChange addressChanges
        AccountApplication applications
        client_addressChange_application_account counters
    }
    ClientSummary {
        AddressChangeStatus_optional pendingChangeStatus
    }
    ClientView {
        Client client
        AddressChange_newest_first addressChanges
    }
    ApproveApplicationResponse {
        AccountApplication application
        Client client
    }
    Client ||--|| Address : "has effective address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--o{ Client : "belongs to client (many changes per clie"
    AddressChange ||--o{ Address : "previous and proposed addresses"
    AddressChange ||--o{ AuditEvent : "has history"
    Applicant ||--|| Address : "residential address"
    AccountApplicationInput ||--|| Applicant : "applicant"
    AccountApplication ||--|| AccountApplicationInput : "extends (applicant and account choices)"
    AccountApplication ||--|| Client : "creates client when approved"
    AccountApplication ||--o{ AuditEvent : "has history"
    Db ||--o{ Client : "stores clients"
    Db ||--o{ AddressChange : "stores address changes"
    Db ||--o{ AccountApplication : "stores applications"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "address changes"
    ApproveApplicationResponse ||--|| AccountApplication : "approved application"
    ApproveApplicationResponse ||--|| Client : "new client"
```

- **Actor**: `Actor` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Client**: `Client` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AccountApplicationInput**: `AccountApplicationInput` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **Db**: `Db` in `src/domain/types.ts`
- **ClientSummary**: `ClientSummary` in `src/api/contract.ts`
- **ClientView**: `ClientView` in `src/api/contract.ts`
- **ApproveApplicationResponse**: `ApproveApplicationResponse` in `src/api/contract.ts`
