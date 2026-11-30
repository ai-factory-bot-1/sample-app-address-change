# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management sample app with two features. In Clients and address change, an advisor changes a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. In Account opening, an advisor submits a new-account application (applicant must be 18 or older). Operations approves it, the account opens and the applicant becomes a client. There is no login: the user picks a role (Advisor, Supervising Principal or Operations) in the top bar. A global search palette (Cmd/Ctrl+K) jumps to clients, applications and pages. Data is kept in a JSON file.

## Stack

- TypeScript ~6.0.3 (strict, ES2022, noUncheckedIndexedAccess)
- React ^19.3.1 and react-dom ^19.3.1 (function components, hooks)
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (dev and preview server, also serves the API)
- Zod ^4.6.7 (input validation)
- Vitest ^5.1.1 with jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and @fontsource/ibm-plex-mono ^5.3.0
- Node >=22.13.0; ES modules ("type": "module")
- Plain CSS (src/styles/tokens.css, src/styles/app.css); no CSS framework

## Architecture

One Vite process serves both the React single-page app and the JSON API on one port (default 5180, set with PORT). server/apiPlugin.ts mounts the API under /api on the Vite dev and preview servers. server/api.ts exposes createApi(store, clock), a plain function (method, path, body) to {status, body}, built from a regex route table. It validates input with Zod, calls pure domain functions in src/domain/, and saves through JsonStore (server/store.ts). JsonStore keeps all data in one JSON file (data/db.json, created from seed/db.json on first use). It queues writes one at a time and saves atomically with a temp file and rename. The browser calls the API through src/api/client.ts, and the request and response types are in src/api/contract.ts. Layers: pages call the API, the API calls the domain, and the domain has no UI or I/O. The same domain types and rules are used by the browser and the server. The router is a small custom one based on the URL path (src/router.tsx, src/App.tsx). Tests run the API in-process (server/testing.ts) and route the browser's fetch to it.

## Modules

- `src/domain/`: Business rules as pure functions: address changes, account opening, roles, errors, validation helpers, data types
- `src/domain/types.ts`: Data model shared by the UI and the API (Client, AddressChange, AccountApplication, Db, Actor, Role)
- `src/domain/address.ts`: addressSchema, same-state vs state-change rules, proposeAddressChange, approveAddressChange, approver checks (approverRole, canApproveAddressChange, isPending)
- `src/domain/accountOpening.ts`: applicationSchema, age 18+ check, validateApplication, submitApplication, approveApplication, label maps, approver checks
- `src/domain/roles.ts`: ROLE_LABELS, DEMO_USERS, requireRole
- `src/domain/errors.ts`: DomainError with codes VALIDATION, FORBIDDEN, CONFLICT, NOT_FOUND
- `src/domain/validation.ts`: toFieldErrors: turns Zod issues into one message per dotted field path
- `server/api.ts`: HTTP API routes under /api, input parsing, error to status mapping, ID generation from counters
- `server/store.ts`: JsonStore: seed-on-first-use, serialized atomic writes, mutate/read
- `server/apiPlugin.ts`: Vite plugin that mounts the API; requires JSON content type on POST/PUT/PATCH, 100,000-byte body limit
- `server/testing.ts`: createTestApi (API over a temp copy of the seed with a fixed clock) and fetchFor (routes fetch to the in-process API)
- `src/api/client.ts`: Browser API client (api object) and ApiError with per-field messages
- `src/api/contract.ts`: Request and response shapes shared by the server and the browser
- `src/api/useResource.ts`: Hook that loads data for a key and lets the page replace it after a change
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage
- `src/components/`: Shared UI: Shell, SearchPalette, Field/Select/Checkbox, AddressFields, StatusBadge, Steps, History, Summary, Avatar, Icon, Notice, Toast, PageState, ListToolbar, openRow
- `src/session.tsx`: ActorProvider and useSession: the current role and actor, kept in localStorage
- `src/router.tsx`: Tiny client-side router: navigate, usePath, Link
- `src/App.tsx`: App root: picks the page for the URL, sets the tab title, wraps the providers and Shell
- `src/main.tsx`: Browser entry point: loads fonts and styles, renders App
- `src/format.ts`: formatDate and formatDateTime (en-US)
- `src/styles/`: tokens.css (design tokens) and app.css (shared classes)
- `scripts/reset-data.mjs`: Copies seed/db.json over the data file (npm run reset)
- `vite.config.ts`: Vite and Vitest config; reads PORT and DATA_FILE; registers apiPlugin
- `src/test/setup.ts`: Test setup: jest-dom, no-op scrollTo, cleanup and localStorage clear after each test

## Conventions

- Make small edits to existing files. Do not rewrite or reformat whole files.
- Put business rules in src/domain/ as pure functions. Pages call the API and the API calls the domain. Keep rules out of React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Do not compare roles or statuses in pages.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode, and forms show them next to the matching field.
- Reuse Field, Select, Checkbox and describedBy from components/Field.tsx, and the schemas addressSchema, emailSchema and phoneSchema.
- To add a field, go in this order: types.ts, the Zod schema, the form, the detail or review screen, then seed/db.json if existing records need a value.
- Keep IDs, labels and button names stable, because browser tests find controls by visible label.
- Every audit-worthy action appends an entry to the record's history. Never edit or remove past entries.
- Use only the tokens in tokens.css and the classes in app.css. Orange (flag) means a person needs to act. Copy is second person and sentence case.
- Add no new dependencies unless the change cannot be done without one.
- Imports use .ts/.tsx extensions and `import type` (consistent-type-imports is an error). Unused variables must start with _. console.log is a warning; only warn and error are allowed.
- Prettier formatting is checked by format:check as part of npm run check.

## Cross-cutting rules

- Validation: Zod schemas (addressSchema, applicationSchema, actorSchema in server/api.ts). toFieldErrors keeps the first message per dotted path. Address state is upper-cased and trimmed; the ZIP must be 5 digits. The applicant must be at least 18, and this check runs together with the other field errors.
- Errors: domain code throws DomainError. createApi maps VALIDATION to 400, FORBIDDEN to 403, NOT_FOUND to 404 and CONFLICT to 409. Response body is { error: { code, message, fields? } }. Unknown errors are logged with console.error and return 500 INTERNAL. An unknown route returns 404. apiPlugin also returns 415 (no JSON content type), 413 (body too large) and 400 (invalid JSON).
- Authorization: there is no login. The client sends actor { name, role } in each POST body, and the domain checks the role with requireRole (advisor proposes address changes and submits applications; Supervising Principal approves address changes; Operations approves applications). The role is checked before the rest of the body is validated, so the wrong role gets 403 rather than 400. The role is not authenticated.
- Concurrency and persistence: JsonStore.mutate runs one change at a time on a fresh copy of the data. If the change throws, nothing is saved. Writes go to a temp file and are renamed. The data file is created from the seed once, even when requests arrive together.
- IDs: sequential from counters in the Db (AC-n, APP-n, C-n, WS-n), so tests can rely on them. The API accepts an injectable clock.
- Audit: AddressChange.history and AccountApplication.history are append-only AuditEvent lists. System events use role SYSTEM.
- Rules: only one pending address change per client (409). A change to the address the client already has is rejected (400). An application cannot be approved twice (409).
- Logging: only console.error for unexpected server errors; no logging framework.
- State (browser): the acting role is in React context and persisted in localStorage (advisor-workstation.role). Sidebar collapse is persisted in localStorage (advisor-workstation.sidebar). Page data is loaded per key by useResource and replaced after a change. There is no global store or cache.
- Responses are sent with cache-control: no-store.

## Frontend

React 19 single-page app with a custom path router (src/router.tsx, src/App.tsx). Routes: / and /clients (ClientsPage), /clients/:id (ClientPage), /applications (ApplicationsPage), /applications/new (NewApplicationPage), /applications/:id (ApplicationPage), anything else NotFoundPage. App wraps ActorProvider, ToastProvider and Shell. Shell has a top bar (brand, search button, 'Acting as' role select, user chip), a collapsible sidebar (an icon rail below 1320px) and the SearchPalette (Cmd/Ctrl+K). Pages load data with useResource and the api client, and show loading skeletons, empty states and error notices. List pages filter rows already loaded, using ListToolbar and matchesQuery. Forms use noValidate, show server field errors beside the field and focus the first error (useFocusFirstError). Toasts confirm actions; Notice shows a page-level result. Styling is plain CSS with design tokens; fonts are IBM Plex. Components expose labels and roles that tests use.

## Run

- `nvm use   # Node 26; any Node >= 22.13 works`
- `npm install`
- `npm run dev   # UI and API at http://localhost:5180 (PORT=5190 npm run dev to change the port; DATA_FILE sets the data file)`
- `npm run preview   # serve the production build (UI and API)`
- `npm run reset   # restore data/db.json from seed/db.json`

## Test, lint and build

- `npm test   # vitest run: domain, API and UI tests`
- `npm run typecheck   # tsc --noEmit`
- `npm run lint   # eslint .`
- `npm run format:check   # prettier --check .  (npm run format to fix)`
- `npm run build   # tsc --noEmit && vite build, output in dist/`
- `npm run check   # typecheck + lint + format:check + test + build; must pass before finishing`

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
        string_ISO_timestamp at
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
    addressSchema {
        string_1_100 line1
        string_1_60 city
        US_state_code_upper_cased state
        string_d_5 postalCode
    }
    applicationSchema {
        object_names_ISO_dateOfBirth_email_phone_address applicant
        enum accountType
        enum investmentObjective
        enum riskTolerance
    }
    Client ||--|| Address : "has effective mailing address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--o{ Client : "belongs to client (clientId)"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplicationInput ||--|| Applicant : "applicant"
    AccountApplication ||--|| AccountApplicationInput : "extends (applicant, account type, object"
    AccountApplication ||--|| Client : "creates client on approval (clientId)"
    AccountApplication ||--o{ AuditEvent : "history"
    Db ||--o{ Client : "stores"
    Db ||--o{ AddressChange : "stores"
    Db ||--o{ AccountApplication : "stores"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "addressChanges"
    ApproveApplicationResponse ||--|| AccountApplication : "approved application"
    ApproveApplicationResponse ||--|| Client : "new client"
    addressSchema ||--|| Address : "validates"
    applicationSchema ||--|| AccountApplicationInput : "validates"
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
- **addressSchema**: `addressSchema` in `src/domain/address.ts`
- **applicationSchema**: `applicationSchema` in `src/domain/accountOpening.ts`
