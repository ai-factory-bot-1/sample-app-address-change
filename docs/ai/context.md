# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, Supervising Principals and Operations staff. Advisors request client mailing-address changes and submit account applications; Supervising Principals approve state-to-state moves, and Operations opens accounts. Implementation: src/domain/address.ts (proposeAddressChange, approveAddressChange) and src/domain/accountOpening.ts (submitApplication, approveApplication). Tests: src/App.test.tsx, “sends a move to another state for approval, then applies it once approved” and “lets Operations approve a submitted application and adds the client”.

## Stack

- TypeScript ~6.0.3; Node.js >=22.13.0
- React and React DOM ^19.3.1
- Vite ^8.3.8 and @vitejs/plugin-react ^6.0.1
- Zod ^4.6.7
- Vitest ^5.1.1, jsdom ^31.0.1 and Testing Library React ^16.3.2
- ESLint ^10.0.1, typescript-eslint ^8.73.0 and Prettier ^3.10.0
- IBM Plex Sans and IBM Plex Mono fonts ^5.3.1
- JSON file storage using Node.js filesystem APIs

## Architecture

A React single-page application calls a same-origin JSON API. src/App.tsx (App, Page) selects pages using src/router.tsx (usePath, navigate). Pages call src/api/client.ts (api, request); server/apiPlugin.ts (apiPlugin) mounts server/api.ts (createApi) on Vite development and preview servers. API routes invoke pure domain rules and persist data through server/store.ts (JsonStore). JsonStore initializes from a seed, serializes mutations and saves through a temporary file and rename. Test: server/api.test.ts, “creates the data file once when the first requests arrive together”.

## Modules

- `src/App.tsx`: App composes providers, Shell and Page; Page maps paths to screens.
- `src/main.tsx`: Mounts App in React StrictMode and imports fonts and styles.
- `src/router.tsx`: Link, navigate and usePath provide client-side navigation.
- `src/pages`: Client, address-change and account-opening screens, plus NotFoundPage.
- `src/components`: Shared form, layout, list, search, status, history, feedback and decorative components.
- `src/domain`: Data types, roles, validation and pure address-change and account-opening rules.
- `src/api`: Browser API client, response contracts and useResource loading state.
- `src/session.tsx`: ActorProvider and useSession expose the selected demo actor.
- `src/format.ts`: formatDate and formatDateTime format dates for display.
- `src/styles`: Shared application styles and design tokens.
- `server/api.ts`: createApi defines API routes, input parsing and error responses.
- `server/apiPlugin.ts`: apiPlugin mounts the API in Vite and handles JSON request bodies.
- `server/store.ts`: JsonStore initializes, reads and atomically writes the JSON data file.
- `server/testing.ts`: createTestApi creates isolated test data; fetchFor connects UI tests to the API.
- `src/test/setup.ts`: Sets up test matchers, cleanup and a scrolling stub.
- `scripts/reset-data.mjs`: Copies seed data into the configured data file.
- `vite.config.ts`: Configures Vite, React, the API plugin, ports, data file and Vitest.
- `eslint.config.js`: Configures type-aware ESLint and React Hooks rules.
- `index.html`: HTML entry point for the browser application.

## Conventions

- Business rules live in src/domain; pages call the API rather than implementing persistence. Examples: src/domain/address.ts (proposeAddressChange) and server/api.ts (createApi).
- Shared form components include src/components/Field.tsx (Field, Select, describedBy, useFocusFirstError) and src/components/AddressFields.tsx (AddressFields).
- Domain validation uses Zod schemas and dotted field paths; src/domain/validation.ts (toFieldErrors) keeps the first issue for each path.
- Record history is appended on actions and displayed oldest first: src/domain/address.ts (proposeAddressChange, approveAddressChange), src/domain/accountOpening.ts (submitApplication, approveApplication), src/components/History.tsx (History). Test: src/domain/address.test.ts, “makes the new address effective when the Supervising Principal approves”.
- TypeScript uses strict checking. Tests are colocated with domain rules, API code and the app; src/test/setup.ts configures the UI test environment.
- Visible control labels and button names identify form actions; shared styles and tokens live in src/styles.

## Cross-cutting rules

- Validation: src/domain/address.ts (addressSchema) checks street, city, state and five-digit ZIP; src/domain/accountOpening.ts (applicationSchema, validateApplication) validates applicant and account fields and minimum age. Tests: src/domain/address.test.ts, “rejects an unknown state and a non 5-digit ZIP”; src/domain/accountOpening.test.ts, “reports an under-age applicant together with other field errors”.
- Errors: server/api.ts (errorResponse, STATUS) returns domain errors as 400, 403, 404 or 409 with optional field messages; unexpected errors are logged to console and return 500. src/api/client.ts (ApiError, request) exposes messages to pages. Test: server/api.test.ts, “returns field errors for an invalid address and saves nothing”.
- HTTP: server/apiPlugin.ts (readJson, apiPlugin, MAX_BODY_BYTES) requires JSON content type for POST, PUT and PATCH, rejects malformed JSON and rejects bodies over 100,000 bytes.
- Identity and authorization: there is no login; src/session.tsx (ActorProvider) stores the selected demo role in localStorage. server/api.ts (actorSchema, createApi) accepts the actor in the request, while src/domain/roles.ts (requireRole) checks its role. Test: server/api.test.ts, “rejects an approval from the wrong role with 403”.
- State: src/api/useResource.ts (useResource) loads keyed page data and ignores results after cleanup; forms use component state. server/store.ts (JsonStore) serializes mutations and does not save when a mutation throws. Test: server/api.test.ts, “refuses a second change while one is pending (409)”.
- Persistence: vite.config.ts configures DATA_FILE, defaulting to data/db.json; server/store.ts (JsonStore) creates a missing file from seed/db.json. scripts/reset-data.mjs resets the selected data file from the seed. Test: server/api.test.ts, “creates the data file once when the first requests arrive together”.
- Audit: address changes and applications carry history entries with actor, role, action, detail and time. src/components/History.tsx (History) displays them. Test: src/domain/address.test.ts, “makes the new address effective when the Supervising Principal approves”.

## Frontend

React renders client and application list, detail and form screens inside src/components/Shell.tsx (Shell). Lists filter loaded rows with src/components/ListToolbar.tsx (matchesQuery); src/components/SearchPalette.tsx (SearchPalette, loadRecords) searches pages, clients and applications and opens from the top bar or Cmd/Ctrl+K. src/components/Field.tsx (describedBy, useFocusFirstError) links field errors and moves focus after failed submission. src/components/PageState.tsx provides loading, empty and error views. src/App.test.tsx covers “shows field errors from the server” and “lets an advisor submit a new application”; no search-specific test is present in the supplied test files.

## Run

- `npm install`
- `npm run dev — starts the UI and API; default port 5180.`
- `PORT=5190 npm run dev — selects another port.`
- `DATA_FILE=path/to/data.json npm run dev — selects a data file.`
- `npm run preview — serves the production build and API.`
- `npm run reset — restores the configured data file from seed/db.json.`

## Test, lint and build

- `npm test — runs Vitest.`
- `npm run typecheck — runs TypeScript without emitting files.`
- `npm run lint — runs ESLint.`
- `npm run format:check — checks formatting with Prettier.`
- `npm run build — typechecks and builds the production frontend.`
- `npm run check — runs typecheck, lint, format check, tests and build.`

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
    Db {
        Client clients
        AddressChange addressChanges
        AccountApplication applications
        object counters
    }
    Client ||--|| Address : "effective mailing address"
    Client ||--o{ AddressChange : "address changes by clientId"
    AddressChange ||--|| Address : "previous address"
    AddressChange ||--|| Address : "proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplication ||--|| Applicant : "applicant"
    AccountApplication ||--|| Client : "created client, if approved"
    AccountApplication ||--o{ AuditEvent : "history"
    Db ||--o{ Client : "clients"
    Db ||--o{ AddressChange : "address changes"
    Db ||--o{ AccountApplication : "applications"
```

- **Actor**: `Actor` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Client**: `Client` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **Db**: `Db` in `src/domain/types.ts`
