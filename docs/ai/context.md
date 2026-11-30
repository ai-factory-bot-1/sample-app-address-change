# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management web app for advisors and back-office staff, with sample data and no login. Advisors change a client's mailing address. A same-state change takes effect at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Advisors also submit new-account applications, and Operations approves them. Approval opens the account and creates the client. Users pick their role in the top bar. There is a Cmd/Ctrl+K search over clients, applications and pages.

## Stack

- TypeScript ~6.0.3 (strict), ES2022 modules
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (dev, preview and build)
- Zod ^4.6.7 for validation
- Vitest ^5.1.1, jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and ibm-plex-mono ^5.3.0
- Node >=22.13.0
- Storage: a single JSON file (data/db.json), created from seed/db.json

## Architecture

One Vite process serves both the UI and the JSON API on one port (default 5180, from PORT). server/apiPlugin.ts mounts the API under /api on the dev and preview servers. It checks that POST bodies are JSON and limits them to 100,000 bytes. The API is a plain function, createApi(store, clock), that maps (method, path, body) to (status, body) through a route table. It calls pure business rules in src/domain/. Data is kept by JsonStore: one JSON file, atomic temp-file-and-rename writes, and mutations queued one at a time. The browser is a React single-page app with a small custom router, using fetch through src/api/client.ts. Types in src/api/contract.ts and src/domain/types.ts are shared by server and browser. Tests run the API in-process: createTestApi builds a temp store, and fetchFor routes browser fetch calls to it.

## Modules

- `src/domain/`: Pure business rules and the data model: address.ts, accountOpening.ts, roles.ts, errors.ts, validation.ts, types.ts
- `server/api.ts`: createApi: HTTP route table, actor parsing, role checks, DomainError to status mapping
- `server/apiPlugin.ts`: Vite plugin that serves /api, parses JSON and returns 413/415/400 for bad requests
- `server/store.ts`: JsonStore: read, serialized atomic mutate, create-from-seed
- `server/testing.ts`: createTestApi and fetchFor helpers for tests
- `src/api/client.ts`: Browser API client (api object) and ApiError
- `src/api/contract.ts`: Request and response types shared by server and browser
- `src/api/useResource.ts`: Hook that loads data per key and lets a page replace it after a change
- `src/pages/`: One file per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage
- `src/components/`: Shared UI: Shell, SearchPalette, ListToolbar, Field/Select/Checkbox, AddressFields, StatusBadge, Steps, History, Summary, Avatar, Notice, Toast, PageState, Icon, openRow
- `src/session.tsx`: ActorProvider and useSession: current role, saved in localStorage
- `src/router.tsx`: Client-side router: navigate, usePath, Link
- `src/App.tsx`: Picks the page by URL, sets the document title, wraps providers
- `src/format.ts`: formatDate and formatDateTime
- `src/styles/`: tokens.css (design tokens) and app.css (all classes)
- `scripts/reset-data.mjs`: Copies seed/db.json to the data file (npm run reset)

## Conventions

- Make small edits to existing files. Don't reformat or move code without need.
- Business rules go in src/domain/ as pure functions. Pages call the API, and the API calls the domain. Don't put rules in React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Don't compare roles or statuses in pages.
- Validate API input with Zod. Field errors use dotted paths such as applicant.address.postalCode.
- Reuse Field, Select, Checkbox, describedBy from components/Field.tsx. Reusable schemas are addressSchema, emailSchema, phoneSchema.
- To add a field: types.ts, then the Zod schema, the form, the detail screen, and seed/db.json if needed.
- Keep IDs, labels and button names stable, because browser tests find controls by visible label.
- Every audit-worthy action appends to the record's history. Never edit or remove past entries.
- Use only tokens in tokens.css and classes in app.css. Orange (flag) means a person needs to act. Copy is second person and sentence case.
- No new dependencies unless unavoidable.
- TypeScript strict with noUncheckedIndexedAccess and verbatimModuleSyntax. Use type imports and .ts/.tsx import extensions.
- ESLint: no-floating-promises, consistent-type-imports, and no-console except warn and error. Prettier formatting is checked.

## Cross-cutting rules

- Validation: Zod schemas (addressSchema, applicationSchema, actorSchema). toFieldErrors keeps the first message per dotted path. Failures become DomainError VALIDATION with fields. validateApplication also checks age 18+ alongside other field errors.
- Errors: DomainError codes VALIDATION, FORBIDDEN, NOT_FOUND and CONFLICT map to 400, 403, 404 and 409. Other errors return 500 INTERNAL and are logged with console.error. Unknown routes return 404. apiPlugin also returns 415, 413 and 400 for bad request bodies. Error body shape: { error: { code, message, fields? } }.
- Authorization: there is no login. The client sends actor { name, role } in each POST body, and requireRole enforces the role (ADVISOR for proposing a change and submitting an application, SUPERVISING_PRINCIPAL for approving a change, OPERATIONS for approving an application). The role check runs before field validation. Roles are not authenticated (the demo trusts the body).
- Audit: records carry an append-only history of AuditEvent entries (actor, role or SYSTEM, action, detail).
- IDs: sequential counters stored in the Db (AC-n, APP-n, C-n, WS-n), so tests and demos can rely on them.
- Storage: JsonStore.mutate runs changes one at a time on a fresh copy and saves atomically. If the change throws, nothing is saved.
- Responses use cache-control no-store.
- Logging: no logging framework. The server logs unexpected errors with console.error.
- Frontend state: React state and context. The role is kept in localStorage ('advisor-workstation.role'). The sidebar state is kept under 'advisor-workstation.sidebar'. useResource handles loading per key.
- Toasts confirm actions and last 4500 ms. Notices show the state of a record on the page.

## Frontend

React 19 single-page app with no UI framework. Entry is src/main.tsx. App renders ActorProvider, ToastProvider and Shell, then picks a page by URL: / and /clients (list), /clients/:id, /applications, /applications/new, /applications/:id, and otherwise a not-found page. Shell has a top bar (brand, search trigger, the 'Acting as' role select, user chip) and a collapsible sidebar. The sidebar becomes an icon rail at 1320px or narrower. Pages load data through api and useResource, and show skeleton, error and empty states. Forms show server field errors next to each field and focus the first error. Lists have a search box with an All / waiting switch and click-to-open rows. Styling uses the design tokens in tokens.css and the classes in app.css. Fonts are IBM Plex Sans and Mono.

## Run

- `nvm use (Node >=22.13)`
- `npm install`
- `npm run dev  # UI + API on http://localhost:5180; set PORT or DATA_FILE to change`
- `npm run preview  # serve the production build with the API`
- `npm run reset  # restore data/db.json from seed/db.json`

## Test, lint and build

- `npm test  # vitest run (jsdom; src and server tests)`
- `npm run lint  # eslint .`
- `npm run typecheck  # tsc --noEmit`
- `npm run format:check  # prettier --check .`
- `npm run build  # tsc --noEmit && vite build`
- `npm run check  # typecheck, lint, format:check, test and build`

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
    Client ||--|| Address : "has current mailing address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange }o--o{ Client : "belongs to one client (clientId)"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "has history"
    AccountApplication ||--|| Applicant : "for applicant"
    AccountApplication ||--o{ AuditEvent : "has history"
    AccountApplication ||--|| Client : "creates client on approval (clientId)"
    Applicant ||--|| Address : "residential address"
    Db ||--o{ Client : "stores"
    Db ||--o{ AddressChange : "stores"
    Db ||--o{ AccountApplication : "stores"
    ClientSummary ||--|| Client : "extends"
    ClientView ||--|| Client : "wraps"
    ClientView ||--o{ AddressChange : "lists, newest first"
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
