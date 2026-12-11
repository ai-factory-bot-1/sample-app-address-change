# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, Supervising Principals and Operations staff. It supports client profiles, mailing-address changes, account applications, role selection and search.

## Stack

- TypeScript ~6.0.3 with strict type checking
- React and React DOM ^19.3.1
- Vite ^8.3.8 with @vitejs/plugin-react ^6.0.3
- Zod ^4.6.7 for validation
- Vitest ^5.1.1 with jsdom ^31.0.1
- Testing Library React ^16.3.2 is not declared; the declared version is ^16.3.3, with user-event ^14.6.1 and jest-dom ^6.3.3 is not declared; the declared version is ^6.3.3

## Architecture

The React single-page app uses a small client-side router and a shared shell. Pages load and change data through a browser API client. A Vite plugin mounts the JSON API on both development and preview servers. API routes validate requests, call domain functions and use a JSON file store. The store initializes from a seed file, serializes mutations and saves through a temporary file and rename. Domain functions implement address-change and account-opening rules independently of UI and storage.

## Modules

- `src/domain/`: Shared data types, roles, validation and business rules for addresses and account opening.
- `src/pages/`: Client list and profile, application list, submission and review screens, and the unknown-route screen.
- `src/components/`: Shared shell, form fields, search, status, history, list controls and feedback components.
- `src/api/`: Browser API client, response contracts and keyed resource-loading hook.
- `src/App.tsx`: Composes providers and shell, selects pages from paths and sets the browser title.
- `src/router.tsx`: Implements client-side navigation, links and path subscriptions.
- `src/session.tsx`: Stores the selected demo role in local storage and supplies its actor to the UI.
- `src/main.tsx`: Mounts the React app and imports fonts and styles.
- `src/styles/`: Shared application CSS and design tokens.
- `server/api.ts`: Defines API routes, request parsing, domain calls and error responses.
- `server/apiPlugin.ts`: Mounts API middleware on Vite servers and handles HTTP JSON input and output.
- `server/store.ts`: Initializes, reads and atomically writes the JSON data file; serializes mutations.
- `server/testing.ts`: Creates isolated test APIs and adapts them to browser fetch.
- `scripts/reset-data.mjs`: Copies the seed database to the configured data file.
- `src/test/setup.ts`: Sets up DOM test matchers, cleanup and a scrolling stub.
- `vite.config.ts`: Configures React, the API plugin, server ports, data file and Vitest.
- `eslint.config.js`: Configures type-aware TypeScript linting and React Hooks rules.
- `index.html`: Provides the HTML root and browser entry script.

## Conventions

- Keep business rules in src/domain/; pages call the API and API routes call domain functions.
- Use TypeScript types shared by the UI and server, with explicit .ts and .tsx import extensions.
- Reuse AddressFields, Field, Select and describedBy for forms; server field errors use dotted paths.
- Use the domain approval helpers to determine whether a record is pending and whether an actor can approve it.
- Record submission and approval actions in record history; History displays events oldest first.
- Tests sit beside domain and app code or in server/api.test.ts. Examples include 'sends a move to another state for approval, then applies it once approved' and 'submits an application and opens the account on Operations approval'.
- Shared presentation uses CSS classes and tokens under src/styles/.

## Cross-cutting rules

- Validation: addressSchema trims fields, normalizes state to uppercase, accepts listed US state codes including DC, and requires a five-digit ZIP. applicationSchema validates applicant and account fields; validateApplication also checks a minimum age of 18 using UTC dates.
- Forms send input to the API, display returned field errors and focus the first invalid control. The UI test 'shows field errors from the server' covers address errors; 'reports an under-age applicant together with other field errors' covers combined application validation.
- Errors: DomainError maps validation, forbidden, not-found and conflict failures to HTTP 400, 403, 404 and 409. Unexpected API errors are logged with console.error and return a generic 500 response.
- HTTP middleware requires JSON content type for POST, PUT and PATCH, rejects invalid JSON with 400 and bodies over 100,000 bytes with 413. API responses have no-store caching.
- Auth: there is no login. The acting-as selector uses demo actors; the API accepts actor name and role from request bodies and applies role checks. These roles are not authenticated identities.
- State: React holds form and loaded resource state; selected role and sidebar preference persist in local storage. Durable records are stored in a configurable JSON file, initialized from the seed when missing.
- Storage: JsonStore queues mutations and does not save a mutation that throws. The API test 'creates the data file once when the first requests arrive together' covers concurrent initial requests.
- Audit: address changes and applications retain history events with time, actor, role, action and detail. The domain test 'makes the new address effective when the Supervising Principal approves' checks the address-change event sequence.

## Frontend

React renders a shared shell with Clients and Account opening navigation, an acting-as selector and global search. Routes are / and /clients, /clients/:id, /applications, /applications/new and /applications/:id; unknown paths show NotFoundPage. List filtering is client-side after loading. Global search opens from the top bar or Cmd/Ctrl+K and loads clients and applications each time it opens. Forms show server validation errors, and record pages show status, progress and history.

## Run

- `Use Node >=22.13.0.`
- `npm install`
- `npm run dev — starts the UI and API, normally on port 5180.`
- `PORT=5190 npm run dev — selects another port.`
- `DATA_FILE=path/to/db.json npm run dev — selects a data file.`
- `npm run preview — serves the production build with the API.`
- `npm run reset — copies seed/db.json to DATA_FILE or data/db.json.`

## Test, lint and build

- `npm test — runs Vitest.`
- `npm run lint — runs ESLint.`
- `npm run typecheck — runs TypeScript without emitting files.`
- `npm run format:check — checks formatting with Prettier.`
- `npm run build — typechecks and builds the production app.`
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
    Client ||--|| Address : "effective address"
    Client ||--o{ AddressChange : "address changes by clientId"
    AddressChange ||--|| Address : "previous address"
    AddressChange ||--|| Address : "proposed address"
    AddressChange ||--o{ AuditEvent : "history"
    Applicant ||--|| Address : "residential address"
    AccountApplication ||--|| Applicant : "applicant"
    AccountApplication ||--o{ AuditEvent : "history"
    AccountApplication ||--|| Client : "created client, if approved"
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
