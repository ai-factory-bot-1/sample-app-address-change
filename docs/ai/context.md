# Technical context: ai-factory-bot-1/sample-app-address-change

For agents and developers changing this codebase. Generated from the code; see [the index](../index.md) for the capabilities.

## Summary

Advisor Workstation is a sample wealth-management app for advisors, Supervising Principals and Operations staff. It supports client address changes and account applications. There is no login; users select an acting role.

## Stack

- Node.js >=22.13.0; TypeScript ~6.0.3 with strict type checking
- React and React DOM ^19.3.1
- Vite ^8.3.8 and @vitejs/plugin-react ^6.0.1
- Zod ^4.6.7
- Vitest ^5.1.1, jsdom ^31.0.1 and React Testing Library ^16.3.3
- Testing Library user-event ^14.6.1 and jest-dom ^8.0.0
- ESLint ^10.15.0, typescript-eslint ^8.73.0 and eslint-plugin-react-hooks ^7.1.1
- Prettier ^3.10.1
- IBM Plex Sans and IBM Plex Mono ^5.3.0

## Architecture

A React single-page UI calls a JSON API on the same Vite dev or preview server. server/apiPlugin.ts apiPlugin mounts server/api.ts createApi under /api. The API validates requests, invokes pure rules in src/domain and reads or mutates a JSON file through server/store.ts JsonStore. The store initializes from seed/db.json if the data file is missing and serializes mutations. src/App.tsx Page chooses screens from the URL; src/router.tsx navigate and usePath provide client-side navigation. There is no separate database service.

## Modules

- `src/domain/types.ts`: Shared data types for clients, addresses, applications, actors, audit events and the stored database.
- `src/domain/address.ts`: Address validation, state-change detection, proposal and approval rules.
- `src/domain/accountOpening.ts`: Application validation, age calculation, submission and Operations approval rules.
- `src/domain/roles.ts`: Role labels, demo actors and role checks.
- `src/domain/errors.ts`: Domain error codes and DomainError.
- `src/domain/validation.ts`: Converts Zod issues to field errors keyed by dotted paths.
- `server/api.ts`: API routes, request parsing, domain calls and error responses.
- `server/apiPlugin.ts`: HTTP JSON middleware and API integration with Vite dev and preview servers.
- `server/store.ts`: Seed initialization, JSON reads and serialized atomic mutations.
- `server/testing.ts`: Creates isolated test APIs and a fetch adapter for UI tests.
- `server/api.test.ts`: API and store tests.
- `src/api/client.ts`: Browser API requests and ApiError.
- `src/api/contract.ts`: API response types shared by server and browser.
- `src/api/useResource.ts`: Shared keyed resource loading, error state and local data replacement.
- `src/pages`: Client list and profile, application list, new application, application review and not-found screens.
- `src/components`: Shared form controls, list tools, navigation shell, search palette, status, history, feedback and presentation components.
- `src/session.tsx`: Acting-role context and localStorage persistence.
- `src/App.tsx`: Composes providers and shell, selects the page for the path and sets the tab title.
- `src/router.tsx`: History-based navigation, links and path subscriptions.
- `src/main.tsx`: Browser entry point; mounts App and imports fonts and styles.
- `src/format.ts`: Formats dates and timestamps for display.
- `src/styles`: Application CSS and shared design tokens.
- `src/domain/accountOpening.test.ts`: Account-opening validation and business-rule tests.
- `src/domain/address.test.ts`: Address validation and business-rule tests.
- `src/App.test.tsx`: UI tests for address change and account opening flows.
- `src/test/setup.ts`: Test DOM setup, cleanup and localStorage reset.
- `scripts/reset-data.mjs`: Copies the seed database to the configured data file.
- `vite.config.ts`: Configures Vite, the API plugin, port, data file and Vitest.
- `eslint.config.js`: Type-aware ESLint and React hooks configuration.
- `index.html`: Browser entry document and root element.

## Conventions

- Business rules are implemented as functions in src/domain; pages call src/api/client.ts api rather than mutating the store.
- TypeScript uses strict checking and explicit type-only imports. Source imports include file extensions.
- Forms use src/components/Field.tsx Field, Select, describedBy and useFocusFirstError; shared address inputs use src/components/AddressFields.tsx AddressFields.
- Zod field errors use dotted paths, with the first error for each path retained by src/domain/validation.ts toFieldErrors.
- Address changes and applications append audit events to their histories; src/components/History.tsx History displays them oldest first.
- Tests are colocated in src/domain and src/App.test.tsx, with API tests in server/api.test.ts. UI tests use server/testing.ts createTestApi and fetchFor.

## Cross-cutting rules

- Given an invalid address, when a user submits it, src/domain/address.ts addressSchema requires street, city, a listed US state or DC and a five-digit ZIP. src/pages/ClientPage.tsx AddressChangeForm displays field errors. Tests: src/domain/address.test.ts "rejects an unknown state and a non 5-digit ZIP"; src/App.test.tsx "shows field errors from the server".
- Given an application, when an advisor submits it, src/domain/accountOpening.ts validateApplication checks applicant details, address, account choices and minimum age 18. Tests: src/domain/accountOpening.test.ts "reports an under-age applicant together with other field errors" and "rejects a phone number with no digits".
- Given a same-state address change, when an advisor submits it, it becomes effective immediately. A different-state change waits for Supervising Principal approval and flags two tax documents. Implementation: src/domain/address.ts proposeAddressChange and approveAddressChange. Tests: src/domain/address.test.ts "makes a same-state address effective immediately" and "holds a change of state for Supervising Principal approval and flags tax documents".
- Given a valid application, when an advisor submits it, it waits for Operations; approval opens an account and creates a client. Implementation: src/domain/accountOpening.ts submitApplication and approveApplication; server/api.ts createApi. Test: server/api.test.ts "submits an application and opens the account on Operations approval".
- There is no login or authenticated identity. src/session.tsx ActorProvider selects a demo actor and saves the role in localStorage; server/api.ts actorSchema accepts the actor supplied in each POST. src/domain/roles.ts requireRole enforces role values, not identity verification. Test: server/api.test.ts "rejects an approval from the wrong role with 403".
- server/api.ts errorResponse maps DomainError codes to 400, 403, 404 and 409 JSON responses; unexpected errors are logged with console.error and return a generic 500. src/api/client.ts request exposes response messages and field errors through ApiError.
- server/apiPlugin.ts readJson and apiPlugin require JSON content type for POST, PUT and PATCH, reject bodies over 100000 bytes, and return errors for invalid JSON. No direct middleware test is present in the supplied test files.
- server/store.ts JsonStore initializes the data file from the seed, queues mutations, and saves through a temporary file and rename; a mutation that throws is not saved. Tests: server/api.test.ts "creates the data file once when the first requests arrive together" and "returns field errors for an invalid address and saves nothing".
- src/api/useResource.ts useResource keeps loading and error state per resource key and ignores responses after cleanup. Forms keep drafts and action errors in React state. src/components/Toast.tsx ToastProvider replaces an existing confirmation and dismisses it after 4500 ms.
- Client and application lists filter loaded records locally through src/components/ListToolbar.tsx matchesQuery. Global search reloads clients and applications on each opening through src/components/SearchPalette.tsx loadRecords. No direct list-filter or search-palette test is present in the supplied test files.

## Frontend

React renders a shell with Clients and Account opening navigation, an acting-role picker and global search. src/App.tsx Page maps / and /clients to the client list, /clients/:id to a profile, /applications to the application list, /applications/new to the form, and /applications/:id to review; other paths show src/pages/NotFoundPage.tsx NotFoundPage. src/components/Shell.tsx Shell opens search with the button or Cmd/Ctrl+K, persists sidebar collapse state, and uses an icon rail on narrow screens. src/components/SearchPalette.tsx SearchPalette supports keyboard selection and navigation. Loading, errors, empty states and confirmations use shared components. Given a submitted application, when Operations approves it, the review screen links to the new client: src/pages/ApplicationPage.tsx ApplicationPage; test src/App.test.tsx "lets Operations approve a submitted application and adds the client".

## Run

- `npm install`
- `npm run dev — starts the UI and API; default port 5180.`
- `npm run preview — serves the built UI and API.`
- `PORT=5190 npm run dev — selects another port.`
- `DATA_FILE=path/to/db.json npm run dev — selects a data file.`
- `npm run reset — copies seed/db.json to DATA_FILE or data/db.json.`

## Test, lint and build

- `npm test — runs Vitest.`
- `npm run typecheck — runs TypeScript without emitting files.`
- `npm run lint — runs ESLint.`
- `npm run format:check — checks formatting with Prettier.`
- `npm run build — typechecks and builds into dist.`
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
    AccountApplicationInput {
        Applicant applicant
        AccountType accountType
        InvestmentObjective investmentObjective
        RiskTolerance riskTolerance
    }
    Db ||--o{ Client : "stores clients"
    Db ||--o{ AddressChange : "stores address changes"
    Db ||--o{ AccountApplication : "stores applications"
    Client ||--|| Address : "has effective mailing address"
    Client ||--o{ AddressChange : "has address changes"
    AddressChange ||--|| Address : "contains previous address"
    AddressChange ||--|| Address : "contains proposed address"
    AddressChange ||--o{ AuditEvent : "has history events"
    AccountApplication ||--|| Applicant : "contains applicant"
    AccountApplication ||--|| Client : "creates client on approval; optional"
    AccountApplication ||--o{ AuditEvent : "has history events"
    Applicant ||--|| Address : "has residential address"
    AccountApplicationInput ||--|| Applicant : "contains applicant"
```

- **Db**: `Db` in `src/domain/types.ts`
- **Client**: `Client` in `src/domain/types.ts`
- **Address**: `Address` in `src/domain/types.ts`
- **AddressChange**: `AddressChange` in `src/domain/types.ts`
- **AccountApplication**: `AccountApplication` in `src/domain/types.ts`
- **Applicant**: `Applicant` in `src/domain/types.ts`
- **AuditEvent**: `AuditEvent` in `src/domain/types.ts`
- **Actor**: `Actor` in `src/domain/types.ts`
- **AccountApplicationInput**: `AccountApplicationInput` in `src/domain/types.ts`
