# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a small wealth-management demo app. Advisors change a client's mailing address. A same-state change takes effect at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Advisors also submit new-account applications, and Operations approves them, which opens the account and creates a client. There is no login: the user picks a role (Advisor, Supervising Principal or Operations) in the top bar.

## Stack

- TypeScript ~6.0.3 (strict), ES2022, ESM
- React ^19.3.1 and react-dom ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.3.0 (dev and preview server also host the API)
- Zod ^4.6.7 for validation
- Vitest ^5.1.1, jsdom ^31.0.1, @testing-library/react ^16.3.3, @testing-library/user-event ^14.6.1, @testing-library/jest-dom ^8.0.0
- ESLint ^10.15.0 with typescript-eslint ^8.73.0 (type-aware) and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- @fontsource/ibm-plex-sans and ibm-plex-mono ^5.3.0
- Node >=22.13.0; data in a JSON file (no database)

## Architecture

One Vite process serves both the React single-page UI and the HTTP API under /api, on one port (default 5180, set by PORT). server/apiPlugin.ts mounts middleware on the dev and preview servers. It checks that POST bodies are JSON and no larger than 100,000 bytes, then calls createApi in server/api.ts. createApi is a plain function (method, path, body) -> {status, body} that matches routes by regex. It calls pure business-rule functions in src/domain, and persists through JsonStore (server/store.ts), a single JSON file (data/db.json, created from seed/db.json) with atomic temp-file-and-rename writes and a serialized mutation queue. The browser calls the API through src/api/client.ts, using the types in src/api/contract.ts. Pages are React components chosen by a small custom router (src/router.tsx, src/App.tsx). Rules live in src/domain/ and are shared by UI and server. Tests run the API in-process: server/testing.ts supplies createTestApi and a fetch stub (fetchFor) for UI tests.

## Modules

- `src/domain/`: Pure business rules and the data model: types.ts, address.ts, accountOpening.ts, roles.ts, errors.ts, validation.ts.
- `src/domain/address.ts`: addressSchema, proposeAddressChange (same-state vs state change), approveAddressChange, approverRole, canApproveAddressChange, isPending, flagged tax documents.
- `src/domain/accountOpening.ts`: applicationSchema, validateApplication (including age 18+), submitApplication, approveApplication, and the label maps for account type, objective and risk.
- `src/domain/roles.ts`: ROLE_LABELS, DEMO_USERS and requireRole.
- `src/domain/errors.ts`: DomainError with codes VALIDATION, FORBIDDEN, CONFLICT and NOT_FOUND.
- `src/domain/validation.ts`: toFieldErrors turns Zod issues into one message per dotted field path.
- `src/domain/types.ts`: The data model types (Client, AddressChange, AccountApplication, Db and others).
- `server/api.ts`: The routes under /api, input parsing, and the mapping from DomainError to HTTP status.
- `server/apiPlugin.ts`: Vite plugin that mounts the API on the dev and preview servers and handles content type and body size checks.
- `server/store.ts`: JsonStore: reads and mutates the JSON data file, creating it from the seed.
- `server/testing.ts`: Test helpers createTestApi and fetchFor.
- `server/api.test.ts`: API tests for address changes, the store and account opening.
- `src/api/client.ts`: Browser API client (api object) and ApiError with per-field messages.
- `src/api/contract.ts`: Request and response types shared by the server and browser.
- `src/api/useResource.ts`: Hook that loads data for a key and lets a page replace it after a change.
- `src/pages/`: One component per screen: ClientsPage, ClientPage, ApplicationsPage, NewApplicationPage, ApplicationPage, NotFoundPage.
- `src/components/`: Shared UI: Shell, SearchPalette, ListToolbar, Field, AddressFields, StatusBadge, Steps, Summary, History, Notice, Toast, PageState, Avatar, Icon, openRow.
- `src/components/Shell.tsx`: App frame: top bar, search trigger, role picker, collapsible sidebar, Cmd/Ctrl+K shortcut.
- `src/components/SearchPalette.tsx`: Command-palette search for pages, clients and applications.
- `src/session.tsx`: ActorProvider and useSession: current role, kept in localStorage.
- `src/router.tsx`: Minimal client-side router: navigate, usePath, Link.
- `src/App.tsx`: Selects the page for the URL, sets the tab title, and wraps the app in providers and the shell.
- `src/main.tsx`: App entry: imports fonts and styles and renders App.
- `src/format.ts`: formatDate and formatDateTime.
- `src/styles/`: tokens.css (design tokens) and app.css (all classes).
- `src/App.test.tsx`: UI flow tests for address change and account opening.
- `src/domain/address.test.ts`: Unit tests for address rules.
- `src/domain/accountOpening.test.ts`: Unit tests for application rules.
- `src/test/setup.ts`: Vitest setup: jest-dom, window.scrollTo stub, cleanup and localStorage clear.
- `scripts/reset-data.mjs`: Copies seed/db.json to the data file (npm run reset).
- `vite.config.ts`: Vite and Vitest config: port from PORT, data file from DATA_FILE, API plugin, jsdom tests.
- `eslint.config.js`: Type-aware ESLint rules.

## Conventions

- Make small edits to existing files. Do not rewrite or reformat whole files.
- Put business rules in src/domain as pure functions. Pages call the API and the API calls the domain. No rules in React components.
- Ask the domain who may act (approverRole, canApproveAddressChange, isPending, isPendingApplication, canApproveApplication). Do not compare roles or statuses in pages.
- Validate every API input with Zod. Field errors use dotted paths such as applicant.address.postalCode.
- Reuse Field, Select, Checkbox and describedBy from components/Field.tsx, and the schemas addressSchema, emailSchema and phoneSchema.
- To add a field, go in this order: types.ts, the Zod schema, the form, the detail screen, then seed/db.json.
- Keep IDs, labels and button names stable. Browser tests find controls by their visible label.
- Every audit-worthy action appends a history entry. Never edit or remove past entries.
- Use only the tokens in tokens.css and the classes in app.css. Orange (flag) means a person must act. Copy is second person and sentence case.
- No new dependencies unless needed.
- TypeScript imports use .ts/.tsx extensions and `import type` (consistent-type-imports is an error). Unused variables must start with _. no-console warns except warn and error.
- Add Vitest tests next to the changed code: src/domain/*.test.ts, server/api.test.ts, src/App.test.tsx.

## Cross-cutting rules

- Validation: Zod schemas in the domain. The API parses bodies and throws DomainError('VALIDATION') with fields from toFieldErrors (the first issue per path wins). validateApplication also checks age 18+ so all errors are reported together.
- Errors: DomainError codes map to HTTP 400, 403, 404 and 409. Anything else returns 500 with code INTERNAL and is logged with console.error. Unknown routes return 404 NOT_FOUND. The plugin returns 415 for a non-JSON body, 413 over 100,000 bytes, and 400 for invalid JSON. Error body shape: { error: { code, message, fields? } }.
- Authorization: there is no login. The client sends actor { name, role } in each POST body and the server checks it with requireRole (Advisor proposes address changes and submits applications; Supervising Principal approves address changes; Operations approves applications). The role is checked before the rest of the body is validated. GET routes have no role checks.
- Persistence: JsonStore.mutate runs changes one at a time on a fresh copy and saves only if the change does not throw. Writes are atomic. IDs come from db.counters (C-, AC-, APP-, WS- prefixes).
- Audit: AuditEvent entries are appended to the history of address changes and applications. System events use role SYSTEM.
- State: server data is loaded by the useResource hook. The current role is in React context, persisted in localStorage key advisor-workstation.role. The sidebar collapse state is in localStorage key advisor-workstation.sidebar.
- Logging: no logging beyond console.error for unexpected API errors.
- API responses are sent with cache-control: no-store.

## Frontend

React 19 single-page application with a custom path router (no router library). Routes: / and /clients (ClientsPage), /clients/:id (ClientPage), /applications (ApplicationsPage), /applications/new (NewApplicationPage), /applications/:id (ApplicationPage), anything else (NotFoundPage). App wraps pages in ActorProvider, ToastProvider and Shell. Forms use controlled inputs, show server field errors beside fields and focus the first error. Lists have a client-side search and an 'All / waiting' filter, with loading, empty and error states. A Cmd/Ctrl+K search palette jumps to pages, clients and applications. Styling is plain CSS (tokens.css, app.css) with IBM Plex fonts. The tab title is set per section.

## Run

- `nvm use   # Node 26; any Node >= 22.13 works`
- `npm install`
- `npm run dev   # UI and API on http://localhost:5180 (set PORT to change; set DATA_FILE for another data file)`
- `npm run preview   # serve the production build with the API`
- `npm run reset   # restore data/db.json from seed/db.json`

## Test, lint and build

- `npm test   # vitest run (jsdom; src and server tests)`
- `npm run lint   # eslint .`
- `npm run typecheck   # tsc --noEmit`
- `npm run format:check   # prettier --check .`
- `npm run build   # tsc --noEmit && vite build`
- `npm run check   # typecheck, lint, format:check, test, build`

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
        string_2_letter_US state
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
    Client ||--|| Address : "has effective address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--o{ Client : "belongs to client (clientId)"
    AddressChange ||--o{ Address : "previous and proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplicationInput ||--|| Applicant : "applicant"
    AccountApplication ||--|| AccountApplicationInput : "extends (applicant and account choices)"
    AccountApplication ||--|| Client : "creates client on approval (clientId)"
    AccountApplication ||--o{ AuditEvent : "history"
    Db ||--o{ Client : "stores"
    Db ||--o{ AddressChange : "stores"
    Db ||--o{ AccountApplication : "stores"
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
- **DomainError**: `DomainError` in `src/domain/errors.ts`
