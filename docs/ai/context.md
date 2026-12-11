# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, Supervising Principals and Operations staff. It supports client address changes and account applications, with client profiles, acting-as roles and global search.

## Stack

- TypeScript ~6.0.3 and Node.js >=22.13.0
- React ^19.3.1 and React DOM ^19.3.1
- Vite ^8.3.8 and @vitejs/plugin-react ^6.0.1
- Zod ^4.6.7 for validation
- Vitest ^5.1.1, jsdom ^31.0.1 and Testing Library React ^16.3.2
- ESLint ^10.15.0, typescript-eslint ^8.73.0 and Prettier ^3.10.0
- IBM Plex Sans and IBM Plex Mono ^5.3.0

## Architecture

A React single-page app uses a small client-side router and a browser API client. A Vite plugin hosts the JSON API in development and preview. API routes validate requests and call domain functions; JsonStore persists the resulting data in one JSON file, initialized from a seed on first use. Business rules are shared TypeScript modules, separate from React and storage. Feature behavior is documented separately under CAP-ACCOUNT, CAP-ADDRESS, CAP-CLIENTS, CAP-ROLES and CAP-SEARCH.

## Modules

- `src/App.tsx`: Composes providers and the shell and selects pages from the current path.
- `src/main.tsx`: Bootstraps React and imports fonts and styles.
- `src/router.tsx`: Provides client-side navigation, links and path subscriptions.
- `src/session.tsx`: Stores the selected demo role and exposes the current actor.
- `src/pages/`: Implements client, application, review and fallback screens.
- `src/components/`: Provides the shell, search palette, form controls, record displays and feedback components.
- `src/domain/`: Defines data types, validation, roles and account-opening and address-change rules.
- `src/api/`: Contains browser API requests, response contracts and resource-loading state.
- `server/api.ts`: Defines API routes, request parsing, domain calls and error responses.
- `server/apiPlugin.ts`: Mounts the API on Vite development and preview servers and handles JSON HTTP requests.
- `server/store.ts`: Initializes and persists the JSON data file, serializing writes.
- `server/testing.ts`: Creates isolated test APIs and a fetch adapter for UI tests.
- `src/styles/`: Contains shared styling tokens and application styles.
- `src/test/setup.ts`: Configures UI test matchers, cleanup and scrolling stubs.
- `scripts/reset-data.mjs`: Copies seed data to the configured data file.
- `vite.config.ts`: Configures React, API hosting, ports, data-file selection and Vitest.
- `eslint.config.js`: Configures type-aware TypeScript and React Hooks linting.
- `index.html`: Provides the browser entry document and React root.

## Conventions

- Use strict TypeScript and ES modules. Business rules live in src/domain/; pages call src/api/client.ts, and server/api.ts calls domain functions.
- Reuse src/components/Field.tsx Field, Select, Checkbox and describedBy, and src/components/AddressFields.tsx AddressFields for forms.
- Use dotted paths for field errors; src/domain/validation.ts toFieldErrors retains the first error per path.
- Changes append audit events to record history. src/components/History.tsx History displays events oldest first.
- Keep UI labels and control names stable; use shared styles and tokens in src/styles/.
- Tests are colocated with domain rules or placed in server/api.test.ts and src/App.test.tsx.

## Cross-cutting rules

- Given an invalid address, when it is submitted, then the API returns field errors and does not save the change. Implementation: src/domain/address.ts addressSchema; server/api.ts createApi; server/store.ts JsonStore. Test: server/api.test.ts, "returns field errors for an invalid address and saves nothing".
- Given an applicant under 18, when an application is validated alongside another invalid field, then both errors are reported. Implementation: src/domain/accountOpening.ts validateApplication and ageOn. Test: src/domain/accountOpening.test.ts, "reports an under-age applicant together with other field errors".
- Given an actor without the required role, when that actor submits an address change, then the API checks the role before address validation. Implementation: server/api.ts createApi; src/domain/roles.ts requireRole. Test: server/api.test.ts, "checks the role before validating the address (403, not 400)".
- The acting-as picker selects a predefined demo actor and persists the role in localStorage; there is no login. API requests carry an actor name and role, and server-side role checks trust those submitted values. Implementation: src/session.tsx ActorProvider; src/components/Shell.tsx Shell; server/api.ts actorSchema and createApi. UI role switching is exercised by src/App.test.tsx, "lets Operations approve a submitted application and adds the client".
- DomainError codes map to HTTP 400, 403, 404 and 409; unexpected errors are logged with console.error and return HTTP 500. Implementation: src/domain/errors.ts DomainError; server/api.ts errorResponse and STATUS. Test: server/api.test.ts, "rejects an approval from the wrong role with 403".
- HTTP middleware requires JSON content type for POST, PUT and PATCH, rejects bodies over 100,000 bytes, and sends JSON responses with no-store caching. Implementation: server/apiPlugin.ts apiPlugin, readJson and send. No direct middleware test is present in the supplied tests.
- Given concurrent initial requests, when the data file does not exist, then the store initializes it from the seed once. Implementation: server/store.ts JsonStore. Test: server/api.test.ts, "creates the data file once when the first requests arrive together".
- JsonStore serializes mutations and writes through a temporary file and rename; a mutation that throws is not saved. Browser resource state is managed by src/api/useResource.ts useResource. Test: server/api.test.ts, "returns field errors for an invalid address and saves nothing".

## Frontend

React renders a shell with client and account-opening navigation, an acting-as picker and global search. Page selects routes in src/App.tsx; navigate, Link and usePath in src/router.tsx provide client-side navigation. Pages load data through api in src/api/client.ts and useResource in src/api/useResource.ts. Forms display server field errors using Field and AddressFields and focus the first invalid field using useFocusFirstError. Given invalid address input, when the advisor submits it, then field errors appear: src/App.test.tsx, "shows field errors from the server". Shared components provide loading, empty, error, status and confirmation displays.

## Run

- `nvm use: select the Node version described in README.md; package.json requires Node >=22.13.0.`
- `npm install: install dependencies.`
- `npm run dev: start the UI and API; the configured default port is 5180.`
- `npm run preview: serve the production build with the API.`
- `Set PORT to choose a port and DATA_FILE to choose the JSON data file.`
- `npm run reset: copy seed/db.json to DATA_FILE, or data/db.json by default.`

## Test, lint and build

- `npm test: run Vitest tests.`
- `npm run lint: run ESLint.`
- `npm run typecheck: run TypeScript without emitting files.`
- `npm run format:check: check formatting with Prettier.`
- `npm run build: typecheck and build the production frontend.`
- `npm run check: run typecheck, lint, format check, tests and build.`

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
