---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse all clients, filter the list, and see which clients have an address change waiting for approval. They open a client profile to see account facts, the current mailing address and the address-change history.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients in a table with name, email, client ID, account number and type, mailing address and address-change status.
    criteria:
      - given: The API has clients
        when: The user opens / or /clients
        then: A row per client shows an avatar with initials, the name as a link, the email, the client ID, the account number with its account type label, the street line, and city, state and ZIP.
      - given: The client list is loading
        when: The page renders before the response arrives
        then: A loading placeholder named 'Loading clients' shows instead of the table.
      - given: The clients request fails
        when: The page receives the error
        then: An error notice with the error message shows.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The system flags each client who has an address change waiting for approval, in the list and in the list API.
    criteria:
      - given: A client has an address change that is not yet effective
        when: The client list is requested
        then: That client carries pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL'. The row is highlighted and shows an 'Awaiting approval' badge.
      - given: A client has no address change waiting
        when: The client list is requested
        then: The client has no pendingChangeStatus and the row shows 'None open'.
      - given: An advisor made a same-state change, which is effective at once
        when: The client list is requested
        then: The client is not flagged as pending.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-CLIENTS-B03
    description: The system shows a summary strip above the client list with total clients, the number of states, address changes to approve and clients with no open change.
    criteria:
      - given: The list has loaded
        when: The page renders
        then: "'Clients' shows the count with the note 'In N state(s)' for the distinct states in use. 'Address changes to approve' shows the pending count. 'No open changes' shows clients minus pending."
      - given: At least one change is pending
        when: The summary renders
        then: The pending figure is drawn as needing a person. Its note reads 'Waiting for you' for a Supervising Principal and 'With the Supervising Principal' for other roles.
      - given: No change is pending
        when: The summary renders
        then: The pending note reads 'Nothing is waiting' and the figure is not highlighted.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/Summary.tsx
          symbols:
            - Summary
            - SummaryItem
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The system states in the page subtitle how many address changes need approval.
    criteria:
      - given: One or more changes are pending
        when: The clients page renders
        then: The subtitle reads 'N address change(s) need(s) approval. The current address stays in effect until then.', with singular wording for one.
      - given: No changes are pending
        when: The clients page renders
        then: The subtitle reads 'Open a client to view or change their mailing address.'
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The system filters the loaded client rows by a search box. Every typed word must appear in the client's name, ID, account number, email or formatted address, ignoring case.
    criteria:
      - given: The list shows several clients
        when: The user types words in 'Filter clients'
        then: Only clients whose name, ID, account number, email or address contain every word remain. The count reads 'X of Y clients'.
      - given: The search box has text
        when: The user clicks 'Clear search'
        then: The query is cleared and focus returns to the search box.
      - given: No client matches the search
        when: The list is filtered
        then: A 'No clients match' empty state shows with a 'Show all clients' button. The button clears the search and the switch and focuses the search box.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B06
    description: The system lets users switch between all clients and only those with an address change to approve.
    criteria:
      - given: The list is showing all clients
        when: The user presses 'To approve'
        then: Only clients with a pending change remain. The button shows the pending count and the switch is marked pressed.
      - given: "'To approve' is on, no search text, and nothing is pending"
        when: The list renders
        then: A 'Nothing to approve' empty state reads 'No address change is waiting for approval.'
      - given: "'To approve' is on"
        when: The user presses 'All'
        then: All clients show again.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B07
    description: The system shows an empty state when there are no clients.
    criteria:
      - given: The API returns no clients
        when: The clients page renders
        then: "'No clients yet' shows, saying a client appears once Operations approves an account application."
      - given: The acting role is Advisor and there are no clients
        when: The empty state renders
        then: A 'Start new application' link to /applications/new shows. Other roles do not see it.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The system opens a client's profile when the user clicks anywhere on its row or follows the name link.
    criteria:
      - given: The list shows a client row
        when: The user clicks a non-interactive part of the row with the primary button
        then: The app navigates to /clients/<id>.
      - given: The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, has text selected, or clicks a link, button, input, select, textarea or label in the row
        when: The click happens
        then: The row does not navigate by itself. The link keeps its own behavior.
    evidence:
      code:
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B09
    description: The system shows a client profile header with name, client ID, account number, account type, email and client-since date.
    criteria:
      - given: A client exists
        when: The user opens /clients/<id>
        then: A breadcrumb back to Clients, an avatar, the name as the page heading and the facts Client ID, Account, Account type, Email and Client since show.
      - given: The profile is loading
        when: The page renders
        then: A 'Loading client…' placeholder shows.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The system shows the client's current mailing address and notes when a change is waiting.
    criteria:
      - given: A client is loaded
        when: The profile renders
        then: The 'Mailing address' card shows the effective address as 'street, city, ST ZIP' (data-testid effective-address).
      - given: The client has an address change that is not effective
        when: The profile renders
        then: The card says 'Change <id> is waiting for approval. This address stays in effect until then.' and the address shown is still the old one.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The system lists the client's address changes, newest first, each as a card with status, progress steps, old and new address, flagged tax documents and history.
    criteria:
      - given: A client has address changes
        when: The profile renders
        then: "'Address changes' shows a count. Each change is an article named 'Address change <id>' with its ID, a 'Move to another state' or 'Same-state change' title, the requester and time, and a status badge."
      - given: A change moves the client to another state
        when: The card renders
        then: The steps are Requested, Principal approval and In effect. The waiting step is current with the caption 'Needs you' for the approving role or 'Waiting for approval' for others. The card lists the flagged documents, such as 'State tax residency certification'.
      - given: A change is within the same state
        when: The card renders
        then: The steps are Requested and In effect, with the caption 'No approval needed' and no flagged documents.
      - given: The API returns changes for the client
        when: GET /api/clients/:id is called
        then: addressChanges is in newest-first order.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
            - approverLabel
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientView
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B12
    description: The system shows an empty state when the client has no address changes.
    criteria:
      - given: A client has no address changes
        when: The profile renders
        then: "'No address changes yet' shows with an explanation, and no count is shown."
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
  - id: CAP-CLIENTS-B13
    description: The system shows an error page with a link back to the client list when a client cannot be loaded, for example an unknown ID.
    criteria:
      - given: No client has the ID in the URL
        when: The user opens /clients/<unknown id>
        then: The API answers 404 NOT_FOUND ('Client not found.'). The page shows that message as an error notice with a 'Back to clients' link.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - PageError
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
            - STATUS
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-CLIENTS-B14
    description: The system reloads a page's data when its key changes and ignores answers that arrive for an older key.
    criteria:
      - given: The user moves from one client profile to another
        when: The resource key changes
        then: The previous data is dropped, the loading state shows, and only the response for the new key is applied.
      - given: A change is submitted or approved on the profile
        when: The page receives the updated view
        then: The page replaces the loaded data with it without a reload.
    evidence:
      code:
        - path: src/api/useResource.ts
          symbols:
            - useResource
            - ResourceState
      tests: []
    provenance: inferred
---

# Client list and profile

Users browse all clients, filter the list, and see which clients have an address change waiting for approval. They open a client profile to see account facts, the current mailing address and the address-change history.

## Purpose

Advisors, Supervising Principals and Operations staff use it to find a client and see where their address stands. The list shows which clients need an approval, and the profile shows the address on record and every past or pending change.

## Behaviors

### CAP-CLIENTS-B01: The system lists all clients in a table with name, email, client ID, account number and type, mailing address and address-change status.

- **Given** The API has clients, **when** The user opens / or /clients, **then** A row per client shows an avatar with initials, the name as a link, the email, the client ID, the account number with its account type label, the street line, and city, state and ZIP..
- **Given** The client list is loading, **when** The page renders before the response arrives, **then** A loading placeholder named 'Loading clients' shows instead of the table..
- **Given** The clients request fails, **when** The page receives the error, **then** An error notice with the error message shows..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/components/Avatar.tsx` (`Avatar`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `ApiError`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B02: The system flags each client who has an address change waiting for approval, in the list and in the list API.

- **Given** A client has an address change that is not yet effective, **when** The client list is requested, **then** That client carries pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL'. The row is highlighted and shows an 'Awaiting approval' badge..
- **Given** A client has no address change waiting, **when** The client list is requested, **then** The client has no pendingChangeStatus and the row shows 'None open'..
- **Given** An advisor made a same-state change, which is effective at once, **when** The client list is requested, **then** The client is not flagged as pending..

Code: `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B03: The system shows a summary strip above the client list with total clients, the number of states, address changes to approve and clients with no open change.

- **Given** The list has loaded, **when** The page renders, **then** 'Clients' shows the count with the note 'In N state(s)' for the distinct states in use. 'Address changes to approve' shows the pending count. 'No open changes' shows clients minus pending..
- **Given** At least one change is pending, **when** The summary renders, **then** The pending figure is drawn as needing a person. Its note reads 'Waiting for you' for a Supervising Principal and 'With the Supervising Principal' for other roles..
- **Given** No change is pending, **when** The summary renders, **then** The pending note reads 'Nothing is waiting' and the figure is not highlighted..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B04: The system states in the page subtitle how many address changes need approval.

- **Given** One or more changes are pending, **when** The clients page renders, **then** The subtitle reads 'N address change(s) need(s) approval. The current address stays in effect until then.', with singular wording for one..
- **Given** No changes are pending, **when** The clients page renders, **then** The subtitle reads 'Open a client to view or change their mailing address.'.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B05: The system filters the loaded client rows by a search box. Every typed word must appear in the client's name, ID, account number, email or formatted address, ignoring case.

- **Given** The list shows several clients, **when** The user types words in 'Filter clients', **then** Only clients whose name, ID, account number, email or address contain every word remain. The count reads 'X of Y clients'..
- **Given** The search box has text, **when** The user clicks 'Clear search', **then** The query is cleared and focus returns to the search box..
- **Given** No client matches the search, **when** The list is filtered, **then** A 'No clients match' empty state shows with a 'Show all clients' button. The button clears the search and the switch and focuses the search box..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B06: The system lets users switch between all clients and only those with an address change to approve.

- **Given** The list is showing all clients, **when** The user presses 'To approve', **then** Only clients with a pending change remain. The button shows the pending count and the switch is marked pressed..
- **Given** 'To approve' is on, no search text, and nothing is pending, **when** The list renders, **then** A 'Nothing to approve' empty state reads 'No address change is waiting for approval.'.
- **Given** 'To approve' is on, **when** The user presses 'All', **then** All clients show again..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B07: The system shows an empty state when there are no clients.

- **Given** The API returns no clients, **when** The clients page renders, **then** 'No clients yet' shows, saying a client appears once Operations approves an account application..
- **Given** The acting role is Advisor and there are no clients, **when** The empty state renders, **then** A 'Start new application' link to /applications/new shows. Other roles do not see it..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B08: The system opens a client's profile when the user clicks anywhere on its row or follows the name link.

- **Given** The list shows a client row, **when** The user clicks a non-interactive part of the row with the primary button, **then** The app navigates to /clients/<id>..
- **Given** The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, has text selected, or clicks a link, button, input, select, textarea or label in the row, **when** The click happens, **then** The row does not navigate by itself. The link keeps its own behavior..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B09: The system shows a client profile header with name, client ID, account number, account type, email and client-since date.

- **Given** A client exists, **when** The user opens /clients/<id>, **then** A breadcrumb back to Clients, an avatar, the name as the page heading and the facts Client ID, Account, Account type, Email and Client since show..
- **Given** The profile is loading, **when** The page renders, **then** A 'Loading client…' placeholder shows..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`), `server/api.ts` (`createApi`, `clientView`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The system shows the client's current mailing address and notes when a change is waiting.

- **Given** A client is loaded, **when** The profile renders, **then** The 'Mailing address' card shows the effective address as 'street, city, ST ZIP' (data-testid effective-address)..
- **Given** The client has an address change that is not effective, **when** The profile renders, **then** The card says 'Change <id> is waiting for approval. This address stays in effect until then.' and the address shown is still the old one..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/StatusBadge.tsx` (`StatusBadge`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B11: The system lists the client's address changes, newest first, each as a card with status, progress steps, old and new address, flagged tax documents and history.

- **Given** A client has address changes, **when** The profile renders, **then** 'Address changes' shows a count. Each change is an article named 'Address change <id>' with its ID, a 'Move to another state' or 'Same-state change' title, the requester and time, and a status badge..
- **Given** A change moves the client to another state, **when** The card renders, **then** The steps are Requested, Principal approval and In effect. The waiting step is current with the caption 'Needs you' for the approving role or 'Waiting for approval' for others. The card lists the flagged documents, such as 'State tax residency certification'..
- **Given** A change is within the same state, **when** The card renders, **then** The steps are Requested and In effect, with the caption 'No approval needed' and no flagged documents..
- **Given** The API returns changes for the client, **when** GET /api/clients/:id is called, **then** addressChanges is in newest-first order..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`, `approverLabel`), `src/components/StatusBadge.tsx` (`StatusBadge`), `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-CLIENTS-B12: The system shows an empty state when the client has no address changes.

- **Given** A client has no address changes, **when** The profile renders, **then** 'No address changes yet' shows with an explanation, and no count is shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-CLIENTS-B13: The system shows an error page with a link back to the client list when a client cannot be loaded, for example an unknown ID.

- **Given** No client has the ID in the URL, **when** The user opens /clients/<unknown id>, **then** The API answers 404 NOT_FOUND ('Client not found.'). The page shows that message as an error notice with a 'Back to clients' link..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`), `server/api.ts` (`clientView`, `createApi`, `STATUS`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-CLIENTS-B14: The system reloads a page's data when its key changes and ignores answers that arrive for an older key.

- **Given** The user moves from one client profile to another, **when** The resource key changes, **then** The previous data is dropped, the loading state shows, and only the response for the new key is applied..
- **Given** A change is submitted or approved on the profile, **when** The page receives the updated view, **then** The page replaces the loaded data with it without a reload..

Code: `src/api/useResource.ts` (`useResource`, `ResourceState`)

Tests: none yet

## Business rules

- A client's pendingChangeStatus is set only when one of their address changes is not EFFECTIVE (isPending). A client has at most one such change.
- The client list API returns clients in stored order with no paging.
- A client's address changes come back newest first, filtered by clientId and reversed from stored order.
- List filtering happens in the browser on rows already loaded. A search matches only when every whitespace-separated word is found, case-insensitively, in the joined searched values.
- The clients search covers name, client ID, account number, email and the formatted address.
- The 'States' count in the summary is the number of distinct effective-address states.
- Orange (needs-person) styling applies only to pending rows, cards and summary figures with a value above zero.
- Status badges map PENDING_PRINCIPAL_APPROVAL to 'Awaiting approval' (flag) and EFFECTIVE to 'Effective' (ok).
- A same-state address change has no approval step in the progress steps. A state change adds a 'Principal approval' step.
- Date-only values are shown as written and timestamps in the viewer's time zone (formatDate, formatDateTime).

## Workflows

### Find a client and open their profile

1. The user opens /clients and the list loads.
2. The user optionally types in 'Filter clients' or presses 'To approve'.
3. The user clicks a row or the name link.
4. The client profile loads with facts, the mailing address and address changes.

### Find clients waiting for approval

1. The user reads the summary and the subtitle to see how many changes need approval.
2. The user presses 'To approve' to show only flagged clients.
3. The user opens a client and finds the card marked 'Awaiting approval'.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists all clients. Each has pendingChangeStatus when an address change awaits approval. |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. Responds 404 NOT_FOUND for an unknown ID. |

## Security

- Both read endpoints check no actor or role. Any caller can read all client data.
- Role does not change what the list or profile shows. It changes only the summary notes, the empty-state action and the captions 'Needs you' / 'Waiting for approval'.
- The client ID in the path matches /[\w-]+/ and is URL-encoded by the browser client.
- Unexpected server errors return a generic 500 'Something went wrong. Try again.' and log the details on the server.

## Known issues

- The read endpoints have no authentication or authorization. The 'Acting as' picker is a demo role selector only.
- The client list has no paging or server-side search. All clients load and filter in the browser.
- The list and profile do not refresh on their own. Another user's change shows only after a reload or navigation.
- TODO-VERIFY: The starting data (README says four clients) is in seed/db.json, which was not read.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
