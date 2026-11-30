# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management sample app. Advisors change a client's mailing address. A same-state change takes effect at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Advisors also submit new-account applications, and Operations approves them. Approval opens the account and creates a client. There is no login. The user picks a role (Advisor, Supervising Principal or Operations) in the top bar. Data is stored in a JSON file.

## Stack

- TypeScript ~6.0.3 (strict), ES2022, ESM ("type": "module")
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (dev server, preview server and build)
- Zod ^4.6.7 (validation)
- Vitest ^5.1.1 with jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and @fontsource/ibm-plex-mono ^5.3.0
- Node >=22.13.0

## Architecture

One Vite process serves both the UI and the API on one port (default 5180). server/apiPlugin.ts mounts the API under /api on the dev and preview servers. createApi in server/api.ts is a plain function (method, path, JSON body) -> (status, JSON body) over a regex route table. It calls pure domain functions in src/domain/ and persists through JsonStore, a single JSON file (data/db.json) created from seed/db.json on first use. Writes are queued one at a time and saved atomically (temp file plus rename). The browser app is a React SPA with a small custom router. Pages call the typed fetch client in src/api/client.ts. The request and response types are in src/api/contract.ts and are shared by server and client. Business rules live only in src/domain/. Pages and the API call them. Tests run the API in-process: createTestApi builds the API over a temp copy of the seed, and fetchFor routes the browser's fetch to it.

## Modules

- `src/domain/`: Pure business rules, types and Zod schemas: address changes, account opening, roles, errors, field-error mapping. Start here for rule changes.
- `src/domain/types.ts`: Data model: Client, AddressChange, AccountApplication, Db, Actor, Address, AuditEvent.
- `src/domain/address.ts`: Address schema, same-state vs state-change rule, propose and approve address change, approver checks.
- `src/domain/accountOpening.ts`: Application schema, age-18 check, submit, Operations approval, labels.
- `src/domain/roles.ts`: ROLE_LABELS, DEMO_USERS, requireRole.
- `src/domain/errors.ts`: DomainError with codes VALIDATION, FORBIDDEN, CONFLICT, NOT_FOUND.
- `src/domain/validation.ts`: toFieldErrors turns Zod issues into one message per dotted field path.
- `server/api.ts`: HTTP routes as a plain function, with actor validation, role checks, error-to-status mapping and ID counters.
- `server/apiPlugin.ts`: Vite plugin that mounts the API under /api, with JSON body parsing, a 100 KB limit and 415/413/400 handling.
- `server/store.ts`: JsonStore: seed-on-first-use, serialized atomic mutate, read.
- `server/testing.ts`: createTestApi and fetchFor helpers for tests.
- `src/api/`: Browser API client (client.ts, ApiError), response types (contract.ts) and useResource data-loading hook.
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage.
- `src/components/`: Shared UI: Shell, SearchPalette, Field/Select/Checkbox, AddressFields, ListToolbar, StatusBadge, Steps, History, Summary, Avatar, Icon, Notice, Toast, PageState, openRow.
- `src/session.tsx`: ActorProvider and useSession: current role saved in localStorage.
- `src/router.tsx`: Client-side router: navigate, usePath, Link.
- `src/App.tsx`: Root: picks the page by path, sets the document title, wraps providers and Shell.
- `src/format.ts`: Date and date-time formatting.
- `src/styles/`: tokens.css design tokens and app.css shared classes.
- `scripts/reset-data.mjs`: Copies seed/db.json to the data file (npm run reset).
- `vite.config.ts`: Vite config: PORT and DATA_FILE env, apiPlugin, Vitest setup (jsdom, test globs).
- `src/App.test.tsx`: UI flow tests.
- `server/api.test.ts`: API tests.
- `src/domain/accountOpening.test.ts`: Account-opening rule tests.
- `src/domain/address.test.ts`: Address rule tests.

## Conventions

- Make small edits to existing files. Do not reformat or move code unless the change needs it.
- Business rules go in src/domain/ as pure functions. Pages call the API and the API calls the domain. Pages do not compare roles or statuses. They use approverRole, canApproveAddressChange, isPending, isPendingApplication and canApproveApplication.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode, and forms show them next to the matching field.
- To add a field: types.ts, then the Zod schema, then the form, then the detail or review screen, then seed/db.json if existing records need a value.
- Reuse Field, Select, Checkbox and describedBy from components/Field.tsx. Reusable schemas are addressSchema, emailSchema and phoneSchema.
- Keep IDs, labels and button names stable. Browser tests find controls by visible label.
- Every audit-worthy action appends an AuditEvent to the record's history. Past entries are never edited or removed.
- Use only tokens from tokens.css and classes from app.css. Orange (flag) means a person must act. Copy is second person and sentence case.
- No new dependencies unless needed.
- TypeScript strict with noUncheckedIndexedAccess. Imports use .ts/.tsx extensions and type-only imports. ESLint warns on console except warn and error. Prettier formats.
- Tests sit next to the code: src/domain/*.test.ts for rules, server/api.test.ts for the API, src/App.test.tsx for screen flows.

## Cross-cutting rules

- Validation: Zod schemas (addressSchema, applicationSchema, actorSchema in api.ts). toFieldErrors keeps the first issue per path. The ZIP must be 5 digits, the state must be a US state (upper-cased), and the applicant must be at least 18.
- Errors: DomainError maps to 400 VALIDATION, 403 FORBIDDEN, 404 NOT_FOUND and 409 CONFLICT. Other errors return 500 INTERNAL and are logged with console.error. The body is { error: { code, message, fields? } }. The plugin adds 415 (not JSON), 413 (body over 100,000 bytes) and 400 (invalid JSON).
- Auth: there is no login. The client sends actor { name, role } in each POST body. The server validates it and enforces roles with requireRole: Advisor proposes address changes and submits applications, the Supervising Principal approves address changes, Operations approves applications. The role check runs before body validation on address-change proposals.
- State: server data is one JSON file with counters for sequential IDs (AC-n, APP-n, C-n, WS-n). Mutations run one at a time and nothing is saved if the change throws. In the browser, useResource loads data per key, the current role is in React context and localStorage (advisor-workstation.role), and the sidebar collapsed state is in localStorage (advisor-workstation.sidebar).
- Audit: address changes and applications keep append-only history of AuditEvent entries.
- Logging: only console.error for unexpected server errors. The reset script uses console.warn.
- Responses are sent with cache-control: no-store.

## Frontend

React 19 single-page app (src/main.tsx -> App). A custom router (usePath, Link, navigate) picks one of these pages: /clients (also /), /clients/:id, /applications, /applications/new, /applications/:id, or NotFoundPage. Shell provides the top bar (brand, search button with Cmd/Ctrl+K, 'Acting as' role select, user chip), a collapsible sidebar (Clients, Account opening) and the main area. Providers are ActorProvider and ToastProvider. List pages use Summary, ListToolbar (search and waiting filter), tables with clickable rows, and EmptyState. Record pages use Steps, StatusBadge, History, Notice, Locked and PageLoading/PageError. Forms use Field, Select and AddressFields, and focus the first field with an error. SearchPalette is a dialog that jumps to pages, clients and applications. Styling is plain CSS with design tokens (IBM Plex fonts).

## Run

- `npm install`
- `npm run dev  (UI and API on http://localhost:5180; set PORT to change it, DATA_FILE to use another data file)`
- `npm run preview  (serve the production build, UI and API)`
- `npm run reset  (restore data/db.json from seed/db.json)`

## Test, lint and build

- `npm test  (vitest run: domain, API and UI tests)`
- `npm run typecheck  (tsc --noEmit)`
- `npm run lint  (eslint .)`
- `npm run format:check  (prettier --check .)`
- `npm run build  (tsc --noEmit && vite build, into dist/)`
- `npm run check  (typecheck, lint, format:check, test, build)`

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
        string state
        string postalCode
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
        string dateOfBirth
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
        string clientId
        string accountNumber
        AuditEvent history
    }
    Db {
        Client clients
        AddressChange addressChanges
        AccountApplication applications
        client_addressChange_application_account counters
    }
    ClientSummary {
        AddressChangeStatus pendingChangeStatus
    }
    ClientView {
        Client client
        AddressChange addressChanges
    }
    ApproveApplicationResponse {
        AccountApplication application
        Client client
    }
    Client ||--|| Address : "has effective address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--o{ Client : "belongs to client (clientId)"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplicationInput ||--|| Applicant : "applicant"
    AccountApplication ||--|| AccountApplicationInput : "extends input"
    AccountApplication ||--|| Client : "creates client on approval (clientId)"
    AccountApplication ||--o{ AuditEvent : "history"
    Db ||--o{ Client : "stores clients"
    Db ||--o{ AddressChange : "stores address changes"
    Db ||--o{ AccountApplication : "stores applications"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "changes, newest first"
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
