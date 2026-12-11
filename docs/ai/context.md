# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, supervising principals and operations staff. It supports client profiles and address changes, account-opening applications, role selection and global search.

## Stack

- Node.js >=22.13.0; ECMAScript modules.
- TypeScript ~6.0.3 with strict type checking.
- React and React DOM ^19.3.1.
- Vite ^8.3.8 and @vitejs/plugin-react ^6.3.0.
- Zod ^4.6.7 for input schemas.
- Vitest ^5.1.1, jsdom ^31.0.1 and Testing Library React ^16.3.2; package.json specifies @testing-library/react ^16.3.3.
- ESLint ^10.0.1, typescript-eslint ^8.73.0 and Prettier ^3.10.0; package.json specifies prettier ^3.10.3.
- IBM Plex Sans and Mono fonts ^5.3.0.

## Architecture

A React single-page app calls a JSON API mounted by a Vite plugin in development and preview. server/api.ts createApi routes requests, validates input and invokes pure domain functions. server/store.ts JsonStore persists the shared database in a JSON file, initializes it from the seed when missing and serializes mutations. The browser uses a small History API router, a role context and local component state. Domain, API and screen tests use Vitest; screen tests route fetch calls to an in-process API.

## Modules

- `src/domain/`: Data types, address and account-opening rules, role checks, validation and domain errors.
- `src/pages/`: Client and application lists, record details, application form and unknown-page fallback.
- `src/components/`: Shared shell, search, forms, status, navigation, loading, feedback and presentation components.
- `src/api/`: Browser API client, response contracts and resource-loading hook.
- `src/App.tsx`: Composes providers and shell, selects the page from the path and updates the document title.
- `src/router.tsx`: History API navigation, links and path subscription.
- `src/session.tsx`: Current demo actor and locally stored role selection.
- `src/styles/`: Shared application styles and design tokens.
- `server/api.ts`: API route dispatch, input parsing, domain operations and error responses.
- `server/apiPlugin.ts`: Mounts the API on Vite dev and preview servers and handles HTTP JSON bodies.
- `server/store.ts`: Seed initialization and serialized, atomic JSON-file mutations.
- `server/testing.ts`: Creates isolated test stores and adapts the in-process API to fetch.
- `src/App.test.tsx`: UI screen-flow tests using the in-process API.
- `server/api.test.ts`: API and shared-store tests.
- `src/domain/accountOpening.test.ts`: Account-opening validation and approval tests.
- `src/domain/address.test.ts`: Address validation, proposal and approval tests.
- `src/test/setup.ts`: Sets up DOM matchers, cleanup, local storage cleanup and a scroll stub.
- `src/main.tsx`: Loads fonts and styles and mounts App.
- `index.html`: Application entry document.
- `vite.config.ts`: Configures React, API integration, ports, data file and Vitest.
- `eslint.config.js`: Type-aware lint and React Hooks configuration.
- `scripts/reset-data.mjs`: Copies seed data to the configured development data file.

## Conventions

- Business rules live in src/domain/ as functions; pages call src/api/client.ts api, and server/api.ts createApi calls the domain.
- Use Zod schemas for API inputs and dotted paths for field errors; src/domain/validation.ts toFieldErrors keeps the first message for each path.
- Forms reuse src/components/Field.tsx Field, Select, Checkbox, describedBy and useFocusFirstError, and src/components/AddressFields.tsx AddressFields for addresses.
- Approval history is appended to records by src/domain/address.ts proposeAddressChange and approveAddressChange and src/domain/accountOpening.ts submitApplication and approveApplication.
- Use visible labels for controls, shared components for feedback, and the existing styles and tokens in src/styles/.
- Tests are colocated with domain rules or placed in server/api.test.ts and src/App.test.tsx for API and screen flows.

## Cross-cutting rules

- Role selection is a demo, not authentication: src/session.tsx ActorProvider uses the selected demo actor, and server/api.ts actorSchema accepts a caller-supplied name and role. src/domain/roles.ts requireRole enforces role values for actions. No test directly covers authentication.
- Given an invalid address or application, server/api.ts createApi and src/domain/accountOpening.ts validateApplication return field errors; forms display them using src/components/Field.tsx Field. Tests: server/api.test.ts 'returns field errors for an invalid address and saves nothing'; src/App.test.tsx 'shows field errors from the server'; src/domain/accountOpening.test.ts 'reports each missing or invalid field'.
- Given a domain failure, server/api.ts errorResponse maps validation, forbidden, not-found and conflict errors to 400, 403, 404 and 409. Tests: server/api.test.ts 'rejects an approval from the wrong role with 403', 'returns 404 for an unknown client' and 'refuses a second change while one is pending (409)'.
- Given a POST, PUT or PATCH request to the API middleware, server/apiPlugin.ts apiPlugin requires JSON, rejects bodies over 100,000 bytes and reports malformed JSON. No supplied test directly covers this middleware.
- Given a failed mutation, server/store.ts JsonStore does not save it; writes use a temporary file and rename, and mutations run sequentially within the store. Tests: server/api.test.ts 'returns field errors for an invalid address and saves nothing' and 'creates the data file once when the first requests arrive together'.
- Given a selected role, src/session.tsx ActorProvider stores it in localStorage; src/components/Shell.tsx Shell separately stores sidebar preference. Page data and form state are held in React state; src/api/useResource.ts useResource ignores stale loads. No supplied test directly covers persistence or stale loads.
- Unexpected API errors are logged with console.error by server/api.ts errorResponse and returned as a generic 500 response. scripts/reset-data.mjs logs the reset path with console.warn. No supplied test directly covers logging.

## Frontend

React renders client and application pages inside src/components/Shell.tsx Shell. src/App.tsx Page maps / and /clients to the client list, /clients/:id to a profile, /applications to the application list, /applications/new to the form, and /applications/:id to review; other paths render src/pages/NotFoundPage.tsx NotFoundPage. Lists filter loaded records using src/components/ListToolbar.tsx matchesQuery. src/components/SearchPalette.tsx SearchPalette loads clients and applications when opened and supports keyboard navigation. Tests: src/App.test.tsx 'sends a move to another state for approval, then applies it once approved', 'lets an advisor submit a new application' and 'lets Operations approve a submitted application and adds the client'. No supplied test directly covers list filtering or the search palette.

## Run

- `npm install`
- `npm run dev — starts the UI and API; the configured default port is 5180.`
- `npm run preview — serves the built UI and API.`
- `PORT=5190 npm run dev — selects another port.`
- `DATA_FILE=<path> npm run dev — selects a JSON data file.`
- `npm run reset — copies seed/db.json to DATA_FILE or data/db.json.`

## Test, lint and build

- `npm test — runs Vitest once.`
- `npm run lint — runs ESLint.`
- `npm run typecheck — runs TypeScript without emitting files.`
- `npm run format:check — checks formatting with Prettier.`
- `npm run build — typechecks and builds with Vite.`
- `npm run check — runs typecheck, lint, format check, tests and build.`

## Data model

```mermaid
erDiagram
    Db {
        Client clients
        AddressChange addressChanges
        AccountApplication applications
        object counters
    }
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
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
        AccountApplicationStatus status
        string submittedBy
        string submittedAt
        string_undefined clientId
        string_undefined accountNumber
        AuditEvent history
    }
    ClientView {
        Client client
        AddressChange addressChanges
    }
    Db ||--o{ Client : "stores clients"
    Db ||--o{ AddressChange : "stores address changes"
    Db ||--o{ AccountApplication : "stores applications"
    Client ||--|| Address : "has effective mailing address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--|| Address : "has previous address"
    AddressChange ||--|| Address : "has proposed address"
    AddressChange ||--o{ AuditEvent : "has history events"
    Applicant ||--|| Address : "has residential address"
    AccountApplicationInput ||--|| Applicant : "contains applicant"
    AccountApplication ||--|| Applicant : "contains applicant"
    AccountApplication ||--|| Client : "links to client after approval"
    AccountApplication ||--o{ AuditEvent : "has history events"
    ClientView ||--|| Client : "contains client"
    ClientView ||--o{ AddressChange : "contains client changes"
```

- **Db**: `Db` in `src/domain/types.ts`
- **Actor**: `Actor` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Client**: `Client` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AccountApplicationInput**: `AccountApplicationInput` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **ClientView**: `ClientView` in `src/api/contract.ts`
