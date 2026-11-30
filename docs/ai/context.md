# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management sample app. Advisors change a client's mailing address: a same-state change is effective at once, and a move to another state waits for Supervising Principal approval and flags two tax documents. Advisors also submit new-account applications, and Operations approves them, which opens the account and creates the client. There is no login. The user picks a role (Advisor, Supervising Principal or Operations) in the top bar. The UI and the JSON API run on one Vite server, and data is stored in a JSON file.

## Stack

- TypeScript ~6.0.3 (strict), ES2022 modules, Node >=22.13
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (dev and preview server also serves the API)
- Zod ^4.6.7 for validation
- Vitest ^5.1.1, jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and @fontsource/ibm-plex-mono ^5.3.0
- Plain CSS with design tokens (src/styles/tokens.css, src/styles/app.css)

## Architecture

One Vite process serves both the React single-page UI and the API under /api. The API is a plain function, createApi (server/api.ts), that takes a method, a path and a JSON body and returns a status and a body. server/apiPlugin.ts mounts it as Vite middleware in dev and preview. It enforces JSON content type on POST, PUT and PATCH, and a 100,000-byte body limit. Persistence is a single JSON file, written through JsonStore (server/store.ts). The file is created from seed/db.json on first use. Writes are queued and atomic (temp file plus rename). Business rules are pure functions in src/domain/, shared by the server and the UI types. Browser pages call src/api/client.ts, which uses the shapes in src/api/contract.ts. There is no framework router: src/router.tsx uses pushState, and App.tsx picks the page from the URL path. Tests run the API in-process: createTestApi and fetchFor in server/testing.ts route the browser fetch to the API with a temp copy of the seed.

## Modules

- `src/domain/`: Business rules and types with no UI or I/O: address changes, account opening, roles, errors, validation
- `src/domain/types.ts`: Data model: Client, AddressChange, AccountApplication, Db, Actor, Address, AuditEvent, FieldErrors
- `src/domain/address.ts`: addressSchema, same-state vs state-change rules, propose and approve address change, approver checks
- `src/domain/accountOpening.ts`: applicationSchema, age 18+ check, submit and approve application, label maps
- `src/domain/roles.ts`: ROLE_LABELS, DEMO_USERS, requireRole
- `src/domain/errors.ts`: DomainError and its codes (VALIDATION, FORBIDDEN, CONFLICT, NOT_FOUND)
- `src/domain/validation.ts`: toFieldErrors: turns Zod issues into one message per dotted field path
- `server/api.ts`: HTTP routes as a function, request parsing with Zod, DomainError to HTTP status mapping, ID generation from counters
- `server/apiPlugin.ts`: Vite plugin that mounts the API under /api on dev and preview servers
- `server/store.ts`: JsonStore: JSON file storage with seed creation, serialized atomic mutations
- `server/testing.ts`: createTestApi and fetchFor helpers for API and UI tests
- `src/api/`: Browser API client (client.ts), request and response types (contract.ts), useResource data-loading hook
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage
- `src/components/`: Shared UI: Shell, SearchPalette, Field/Select/Checkbox, AddressFields, StatusBadge, Steps, History, Summary, ListToolbar, Notice, Toast, PageState, Avatar, Icon, openRow
- `src/session.tsx`: ActorProvider and useSession: the acting role, stored in localStorage
- `src/router.tsx`: Tiny client-side router: navigate, usePath, Link
- `src/App.tsx`: App root: providers, page selection by path, tab title
- `src/format.ts`: formatDate and formatDateTime
- `src/App.test.tsx`: UI flow tests for address change and account opening
- `server/api.test.ts`: API tests
- `src/domain/address.test.ts`: Address rule tests
- `src/domain/accountOpening.test.ts`: Account opening rule tests
- `scripts/reset-data.mjs`: npm run reset: copies the seed over the data file
- `vite.config.ts`: Vite config: PORT (default 5180), DATA_FILE (default data/db.json), API plugin, Vitest setup

## Conventions

- Make small edits to existing files. Do not rewrite or reformat whole files.
- Put business rules in src/domain/ as pure functions. Pages call the API and the API calls the domain. Do not put rules in React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Do not compare roles or statuses in pages.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode.
- Reuse Field, Select, Checkbox, describedBy and useFocusFirstError from components/Field.tsx for forms.
- To add a field: types.ts, then the Zod schema, then the form, then the detail screen, then seed/db.json.
- Keep IDs, labels and button names stable, because browser tests find controls by visible label.
- Every audit-worthy action appends an entry to the record's history. Never edit or remove past entries.
- Use only tokens from tokens.css and classes from app.css. Orange (flag) means a person needs to act. Copy is second person, sentence case.
- No new dependencies unless needed.
- Use .ts/.tsx import extensions and `import type`. ESLint enforces consistent-type-imports, no-floating-promises, and warns on console except warn and error.
- Tests sit next to the code: src/domain/*.test.ts, server/api.test.ts, src/App.test.tsx.

## Cross-cutting rules

- Validation: Zod schemas (addressSchema, applicationSchema, emailSchema, phoneSchema, actorSchema). The API throws a DomainError VALIDATION carrying FieldErrors. validateApplication also checks the minimum age 18 together with the other field errors.
- Errors: DomainError codes map to HTTP 400, 403, 404 and 409. Unexpected errors return 500 INTERNAL and are logged with console.error. The plugin returns 415 for a non-JSON body, 413 for a body over 100,000 bytes, and 400 for invalid JSON. The error body is { error: { code, message, fields? } }.
- Auth: there is no login. The client sends actor { name, role } in each POST body, and the server checks the role with requireRole. The role check runs before body validation, so a wrong role gets 403 rather than 400. Roles: Advisor proposes address changes and submits applications; Supervising Principal approves address changes; Operations approves applications.
- State: server data is one JSON file (Db with counters for client, addressChange, application and account IDs). Mutations run one at a time through a queue, and if the change throws nothing is saved. The UI keeps the acting role in localStorage (advisor-workstation.role) and the sidebar state in localStorage (advisor-workstation.sidebar).
- Audit: AddressChange and AccountApplication each carry an append-only history of AuditEvent entries, with actor, role (or SYSTEM), action and detail.
- Logging: no logging beyond console.error for unexpected API errors.
- Caching: API responses are sent with cache-control: no-store.
- Client data loading uses useResource(key, loader), which ignores stale responses after the key changes.

## Frontend

React 19 single-page app, entry src/main.tsx, styled with plain CSS tokens. App wraps ActorProvider, ToastProvider and Shell. Shell has the top bar (brand, search button with Cmd/Ctrl+K, 'Acting as' role select, user chip), a collapsible sidebar (Clients, Account opening), and the main area. Routes picked in App.tsx: / and /clients (ClientsPage), /clients/:id (ClientPage), /applications (ApplicationsPage), /applications/new (NewApplicationPage), /applications/:id (ApplicationPage), anything else NotFoundPage. List pages show a Summary strip, a ListToolbar (client-side filter plus a waiting-only switch) and clickable table rows. ClientPage has the mailing address card, the address-change form (Advisor only), and address-change cards with Steps, a was/new diff, flagged tax documents, an approve button for the Supervising Principal and a History. ApplicationPage shows applicant and account details, steps, and an approve button for Operations. SearchPalette loads all clients and applications each time it opens and searches them together with the pages. Toast confirms actions, and Notice shows page messages. Loading, empty, error and locked states come from PageState.

## Run

- `npm install`
- `npm run dev  (UI and API at http://localhost:5180; set PORT to change the port, DATA_FILE to change the data file)`
- `npm run preview  (serve the production build, UI and API)`
- `npm run reset  (restore data/db.json from seed/db.json)`

## Test, lint and build

- `npm test  (vitest run: domain, API and UI tests)`
- `npm run typecheck  (tsc --noEmit)`
- `npm run lint  (eslint .)`
- `npm run format:check  (prettier --check .)`
- `npm run build  (tsc --noEmit && vite build)`
- `npm run check  (typecheck, lint, format:check, test, build)`

## Data model

```mermaid
erDiagram
    Client {
        string id
        string name
        string email
        string accountNumber
        AccountType accountType
        Address effectiveAddress
        string openedAt
    }
    Address {
        string line1
        string city
        string state
        string postalCode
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
    AccountApplication {
        string id
        AccountApplicationStatus status
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
        string submittedBy
        string submittedAt
        string clientId
        string accountNumber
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
    AuditEvent {
        string at
        string actor
        Role_SYSTEM role
        string action
        string detail
    }
    Actor {
        string name
        Role role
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
    Client ||--o{ AddressChange : "has address changes"
    Client ||--|| Address : "current mailing address"
    AddressChange }o--o{ Client : "belongs to client (many changes to one c"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    AccountApplication ||--|| Applicant : "applicant"
    AccountApplication ||--o{ AuditEvent : "history"
    AccountApplication ||--|| Client : "creates client when approved"
    Applicant ||--|| Address : "residential address"
    Db ||--o{ Client : "stores"
    Db ||--o{ AddressChange : "stores"
    Db ||--o{ AccountApplication : "stores"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "changes, newest first"
```

- **Client**: `Client` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Actor**: `Actor` in `src/domain/types.ts`
- **Db**: `Db` in `src/domain/types.ts`
- **ClientSummary**: `ClientSummary` in `src/api/contract.ts`
- **ClientView**: `ClientView` in `src/api/contract.ts`
