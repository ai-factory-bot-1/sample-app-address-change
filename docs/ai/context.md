# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management web app for advisors, supervising principals and back-office Operations staff. Advisors change a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Advisors also submit new-account applications (applicants must be 18 or older). Operations approves them, which opens the account and creates a client. There is no login: the user picks a role in the top bar. Data is kept in a JSON file.

## Stack

- TypeScript ~6.0.3 (strict), ES2022, ESM
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0; the Vite dev and preview servers also serve the API
- Zod ^4.6.7 for validation
- Vitest ^5.1.1 with jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1 and jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and ibm-plex-mono ^5.3.0
- Node >=22.13.0

## Architecture

One Vite process serves the React single-page app and a JSON HTTP API under /api on one port (default 5180). Layers: (1) src/domain holds pure business rules, Zod schemas and types, with no UI or I/O. (2) server/api.ts exposes createApi(store, clock), a plain function (method, path, body) -> {status, body}. It matches routes with regexes, validates input, calls domain functions and maps DomainError to HTTP status. (3) server/store.ts is JsonStore, a single JSON file (data/db.json, created from seed/db.json) with a serialized write queue and atomic temp-file-plus-rename writes. (4) server/apiPlugin.ts mounts the API as Vite middleware and handles body parsing, size limits and content type. (5) The React UI calls the API through src/api/client.ts and uses shared types from src/api/contract.ts. Tests run the API in-process: createTestApi builds a temp-file store, and fetchFor routes browser fetch calls to it.

## Modules

- `src/domain/`: Business rules as pure functions: address.ts, accountOpening.ts, roles.ts, errors.ts, validation.ts, and the data model in types.ts
- `src/domain/address.ts`: Address schema, same-state vs state-change rule, propose and approve address change, approver lookup
- `src/domain/accountOpening.ts`: Application schema, age 18+ check, submit, Operations approval that creates the client
- `src/domain/roles.ts`: Role labels, demo users, requireRole check
- `src/domain/types.ts`: Data model shared by UI and API
- `server/api.ts`: API routes, input validation, error-to-status mapping, ID generation
- `server/store.ts`: JsonStore: JSON file persistence
- `server/apiPlugin.ts`: Vite plugin that serves /api on dev and preview servers
- `server/testing.ts`: createTestApi and fetchFor helpers for tests
- `src/api/`: Browser API client (client.ts), response types (contract.ts), useResource data-loading hook
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage
- `src/components/`: Shared UI: Shell, SearchPalette, Field/Select/Checkbox, AddressFields, ListToolbar, StatusBadge, Steps, History, Summary, Notice, Toast, PageState, Icon, Avatar, openRow
- `src/session.tsx`: ActorProvider and useSession: current role (saved in localStorage) and actor
- `src/router.tsx`: Small client-side router: navigate, usePath, Link
- `src/App.tsx`: Root: picks the page for the URL, sets the tab title, wraps providers and Shell
- `src/main.tsx`: Browser entry point
- `src/format.ts`: Date and date-time formatting
- `src/styles/`: tokens.css design tokens and app.css classes
- `scripts/reset-data.mjs`: Restores the data file from the seed
- `vite.config.ts`: Vite, PORT and DATA_FILE settings, Vitest settings
- `src/App.test.tsx`: UI flow tests
- `server/api.test.ts`: API tests

## Conventions

- Make small edits to existing files. Don't reformat or move code without need.
- Put business rules in src/domain as pure functions. Pages call the API and the API calls the domain. Don't put rules in React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Don't compare roles or statuses in pages.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode.
- Reuse Field, Select, Checkbox and describedBy from components/Field.tsx, and the shared schemas addressSchema, emailSchema and phoneSchema.
- Add a field in this order: types.ts, the Zod schema, the form, the detail screen, then seed/db.json.
- Keep IDs, labels and button names stable, because browser tests find controls by visible label.
- Every audit-worthy action appends to the record's history. Never edit or remove past entries.
- Use only the tokens in tokens.css and the classes in app.css. Orange (flag) means a person needs to act. Copy is second person and sentence case.
- Imports use .ts/.tsx extensions and type-only imports (consistent-type-imports).
- No new dependencies unless needed.
- Add Vitest tests next to the changed code: src/domain/*.test.ts, server/api.test.ts, src/App.test.tsx.

## Cross-cutting rules

- Validation: Zod schemas in the domain. toFieldErrors keeps the first issue per dotted path. The API returns 400 VALIDATION with fields. Application age is checked together with the other field errors.
- Errors: DomainError codes VALIDATION, FORBIDDEN, CONFLICT and NOT_FOUND map to 400, 403, 409 and 404. Unknown errors return 500 INTERNAL with a generic message and are logged with console.error. The plugin also returns 415 for a non-JSON body, 413 over 100,000 bytes and 400 for invalid JSON. Unknown routes return 404.
- Auth: there is no login. The client sends actor {name, role} in POST bodies. The server checks the role with requireRole (before validating the body for address changes). The role is picked in the top bar and saved in localStorage under advisor-workstation.role.
- Roles: Advisor proposes address changes and submits applications. Supervising Principal approves state-change address changes. Operations approves applications.
- State: server data is one JSON file; mutations run one at a time through a queue, are atomic, and save nothing if the change throws. IDs come from db.counters (C-, AC-, APP-, WS-). Client UI state uses React state, the useResource hook, a small context for session, and a toast provider.
- Audit: records carry an append-only history of AuditEvent entries (actor, role or SYSTEM, action, detail).
- Logging: only console.error for unexpected server errors. ESLint warns on other console use.
- Time: createApi takes a clock function so tests can fix the date.
- API responses are sent with cache-control: no-store.

## Frontend

React 19 single-page app with a custom path router (no router library). The Shell has a top bar (brand, search trigger with Cmd/Ctrl+K, 'Acting as' role select, user chip), a collapsible sidebar (Clients, Account opening; stays collapsed under 1320px, preference saved in localStorage) and the main area. Routes: / and /clients (ClientsPage), /clients/:id (ClientPage), /applications (ApplicationsPage), /applications/new (NewApplicationPage), /applications/:id (ApplicationPage), anything else NotFoundPage. Lists have a search box and a waiting-only switch that filter the loaded rows. Pages show loading skeletons, error notices and empty states. Toasts confirm actions. Forms show server field errors next to the fields and move focus to the first error. Styling is plain CSS with design tokens (IBM Plex fonts).

## Run

- `npm install`
- `npm run dev  (UI and API at http://localhost:5180; set PORT to change the port, DATA_FILE to change the data file)`
- `npm run preview  (serves the production build, UI and API)`
- `npm run reset  (restores data/db.json from seed/db.json)`

## Test, lint and build

- `npm test  (vitest run: domain, API and UI tests)`
- `npm run lint  (eslint .)`
- `npm run typecheck  (tsc --noEmit)`
- `npm run format:check  (prettier --check .)`
- `npm run build  (tsc --noEmit && vite build)`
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
    DomainError {
        DomainErrorCode code
        string message
        FieldErrors fields
    }
    addressSchema {
        string_1_100 line1
        string_1_60 city
        US_state_code state
        value postalCode
    }
    applicationSchema {
        object applicant
        enum accountType
        enum investmentObjective
        enum riskTolerance
    }
    Client ||--|| Address : "has effective address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--o{ Client : "belongs to client (many changes per clie"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplicationInput ||--|| Applicant : "applicant"
    AccountApplication ||--|| AccountApplicationInput : "extends (applicant, account choices)"
    AccountApplication ||--|| Client : "approval creates client"
    AccountApplication ||--o{ AuditEvent : "history"
    Db ||--o{ Client : "stores"
    Db ||--o{ AddressChange : "stores"
    Db ||--o{ AccountApplication : "stores"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "changes, newest first"
    ApproveApplicationResponse ||--|| AccountApplication : "approved application"
    ApproveApplicationResponse ||--|| Client : "new client"
    addressSchema ||--|| Address : "validates"
    applicationSchema ||--|| AccountApplicationInput : "validates"
    applicationSchema ||--|| addressSchema : "uses for applicant address"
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
- **DomainError**: `DomainError` in `src/domain/errors.ts`
- **addressSchema**: `addressSchema` in `src/domain/address.ts`
- **applicationSchema**: `applicationSchema` in `src/domain/accountOpening.ts`
