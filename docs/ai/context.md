# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, Supervising Principals and Operations staff. It supports client address changes and account applications, including role-based approvals and creation of a client when an account opens. Implemented by ClientPage, ApplicationPage, proposeAddressChange and approveApplication; UI flows are covered by "sends a move to another state for approval, then applies it once approved" and "lets Operations approve a submitted application and adds the client" in src/App.test.tsx.

## Stack

- Node.js >=22.13.0; ECMAScript modules
- TypeScript ~6.0.3
- React and React DOM ^19.3.1
- Vite ^8.3.8 and @vitejs/plugin-react ^6.0.3
- Zod ^4.6.7
- Vitest ^5.1.1, jsdom ^31.0.1 and Testing Library React ^16.3.2
- Testing Library user-event ^14.6.1 and jest-dom ^6.9.1
- ESLint ^10.0.1, typescript-eslint ^8.73.0 and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.0
- IBM Plex Sans and IBM Plex Mono font packages ^5.2.8

## Architecture

The React single-page UI calls the JSON API through src/api/client.ts. server/apiPlugin.ts mounts createApi from server/api.ts on the Vite development and preview servers. createApi validates requests, checks roles, calls pure domain rules and reads or mutates a JSON file through JsonStore in server/store.ts. JsonStore creates a missing data file from the seed, serializes mutations and saves through a temporary file and rename. The UI uses a small history-based router rather than a routing library. server/testing.ts supplies an in-process API and fetch adapter for tests.

## Modules

- `src/domain/types.ts`: Shared data types for clients, addresses, applications, actors, audit events and the stored database.
- `src/domain/address.ts`: Address validation, comparisons, change routing, flagged documents and approval rules.
- `src/domain/accountOpening.ts`: Application validation, age calculation, submission and account-opening approval.
- `src/domain/roles.ts`: Demo actors, role labels and role enforcement.
- `src/domain/errors.ts`: DomainError and its error codes.
- `src/domain/validation.ts`: Converts Zod issues into field-path error messages.
- `server/api.ts`: Defines API routes, request parsing, role checks, mutations and error responses.
- `server/apiPlugin.ts`: Mounts the JSON API on Vite servers and handles request bodies and HTTP responses.
- `server/store.ts`: Reads and atomically writes the JSON data file and serializes mutations.
- `server/testing.ts`: Creates isolated test APIs and adapts them to browser fetch.
- `src/api`: Browser API client, response contracts and resource-loading hook.
- `src/pages/ClientsPage.tsx`: Client list, counts, search and pending-address-change filter.
- `src/pages/ClientPage.tsx`: Client profile, mailing address, change submission, approval and history.
- `src/pages/ApplicationsPage.tsx`: Account-application list, counts, search and review filter.
- `src/pages/NewApplicationPage.tsx`: Advisor application-entry form.
- `src/pages/ApplicationPage.tsx`: Application review, Operations approval, progress and history.
- `src/pages/NotFoundPage.tsx`: Fallback for unknown page paths.
- `src/components`: Shared shell, search palette, fields, lists, status, history, notices and other UI components.
- `src/session.tsx`: Provides the selected demo actor and persists the role in local storage.
- `src/router.tsx`: History-based navigation, links and path subscription.
- `src/App.tsx`: Chooses a page for the current path and wraps it in session, toast and shell providers.
- `src/main.tsx`: Bootstraps React and imports fonts and styles.
- `src/styles`: Shared application CSS and design tokens.
- `scripts/reset-data.mjs`: Copies the seed database to the configured data file.
- `vite.config.ts`: Configures React, the API plugin, development and preview ports, and Vitest.
- `eslint.config.js`: Configures type-aware TypeScript and React Hooks linting.
- `index.html`: Application entry document.

## Conventions

- Put business rules in src/domain as pure functions; pages call the API and server/api.ts calls domain functions.
- Validate API input with Zod. Reuse addressSchema, emailSchema and phoneSchema, and present field errors by dotted path.
- Use the domain approval helpers, including approverRole, canApproveAddressChange, isPendingApplication and canApproveApplication, when determining approval availability.
- Reuse Field, Select, describedBy and AddressFields for forms; visible labels and button names serve as control identifiers.
- Record audit-worthy actions in history. History in src/components/History.tsx displays events in stored order.
- Use shared styling and tokens from src/styles/app.css and src/styles/tokens.css; status components use orange for items awaiting a person.
- Place domain tests beside domain modules, API tests in server/api.test.ts and screen-flow tests in src/App.test.tsx.

## Cross-cutting rules

- Given an invalid address, addressSchema in src/domain/address.ts requires a street, city, listed US state or DC, and a five-digit ZIP. State is trimmed and uppercased. src/domain/address.test.ts covers "accepts a US address and upper-cases the state" and "rejects an unknown state and a non 5-digit ZIP".
- Given an invalid application, validateApplication in src/domain/accountOpening.ts reports field errors, including an age under 18 alongside other errors. src/domain/accountOpening.test.ts covers "reports an under-age applicant together with other field errors" and "rejects a phone number with no digits".
- Given a failed domain operation, errorResponse and STATUS in server/api.ts return JSON errors with 400, 403, 404 or 409. Unexpected errors are logged with console.error and return 500. server/api.test.ts covers "returns 404 for an unknown client" and "refuses a second change while one is pending (409)".
- Given a POST, PUT or PATCH request, apiPlugin in server/apiPlugin.ts requires JSON, rejects bodies over 100,000 bytes and reports malformed JSON. The supplied tests do not directly cover this middleware.
- There is no login: ActorProvider in src/session.tsx selects a demo actor and stores the role locally. requireRole in src/domain/roles.ts enforces action roles using the actor supplied in API bodies. server/api.test.ts covers "rejects an approval from the wrong role with 403".
- Given a successful mutation, JsonStore in server/store.ts serializes it and writes the updated database via a temporary file and rename; a thrown mutation is not saved. server/api.test.ts covers "creates the data file once when the first requests arrive together" and "returns field errors for an invalid address and saves nothing".
- useResource in src/api/useResource.ts keeps loading results keyed to the requested resource and ignores results after effect cleanup. Pages hold form and action state locally. The supplied tests do not directly test stale resource responses.

## Frontend

React renders pages inside Shell, ActorProvider and ToastProvider. Page in src/App.tsx maps / and /clients to the client list, /clients/:id to a profile, /applications to the application list, /applications/new to entry, and /applications/:id to review; other paths show NotFoundPage. ListToolbar and matchesQuery filter loaded rows locally. Shell opens SearchPalette through the search button or Cmd/Ctrl+K; SearchPalette loads clients and applications on opening. Field and useFocusFirstError associate errors with controls and focus the first invalid field. src/App.test.tsx covers "shows field errors from the server" and "lets an advisor submit a new application"; the supplied tests do not directly cover global search or list filtering.

## Run

- `npm install — install dependencies.`
- `npm run dev — start the Vite UI and API; default port 5180. Set PORT or DATA_FILE to override the port or data file.`
- `npm run preview — serve the production build with the API.`
- `npm run reset — copy seed/db.json to DATA_FILE or data/db.json.`

## Test, lint and build

- `npm test — run Vitest once.`
- `npm run lint — run ESLint.`
- `npm run typecheck — run TypeScript without emitting files.`
- `npm run build — typecheck and build the production bundle.`
- `npm run format:check — check formatting with Prettier.`
- `npm run check — run typecheck, lint, format check, tests and build.`

## Data model

```mermaid
erDiagram
    Db {
        Client clients
        AddressChange addressChanges
        AccountApplication applications
        object counters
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
    Applicant {
        string firstName
        string lastName
        string dateOfBirth
        string email
        string phone
        Address address
    }
    AccountApplication {
        string id
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
        AccountApplicationStatus status
        string submittedBy
        string submittedAt
        string clientId
        string accountNumber
        AuditEvent history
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
    AccountApplicationInput {
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
    }
    ClientView {
        Client client
        AddressChange addressChanges
    }
    Db ||--o{ Client : "stores clients"
    Db ||--o{ AddressChange : "stores address changes"
    Db ||--o{ AccountApplication : "stores applications"
    Client ||--|| Address : "effective mailing address"
    Client ||--o{ AddressChange : "address changes by clientId"
    AddressChange ||--|| Address : "previous address"
    AddressChange ||--|| Address : "proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplication ||--|| Applicant : "applicant details"
    AccountApplication ||--|| Client : "optional client after approval"
    AccountApplication ||--o{ AuditEvent : "history"
    AccountApplicationInput ||--|| Applicant : "applicant details"
    ClientView ||--|| Client : "client"
    ClientView ||--o{ AddressChange : "newest-first changes"
```

- **Db**: `Db` in `src/domain/types.ts`
- **Client**: `Client` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Actor**: `Actor` in `src/domain/types.ts`
- **AccountApplicationInput**: `AccountApplicationInput` in `src/domain/types.ts`
- **ClientView**: `ClientView` in `src/api/contract.ts`
