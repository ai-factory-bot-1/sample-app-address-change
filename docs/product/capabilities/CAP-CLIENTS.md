---
id: CAP-CLIENTS
title: "CAP-CLIENTS: Client list and profile"
description: Users browse and filter clients, see pending address changes, and open profiles showing mailing addresses and change history.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/App.tsx
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/History.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists clients through the API and marks clients with an address change awaiting approval.
    criteria:
      - given: Clients are stored and one has an address change awaiting approval
        when: A user requests GET /api/clients
        then: The response contains all clients, and the client with the pending change has its status in pendingChangeStatus.
      - given: A client has no address change awaiting approval
        when: A user requests GET /api/clients
        then: That client's response has no pendingChangeStatus property.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
        - path: src/domain/address.ts
          symbols:
            - isPending
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The client list summarizes clients, states, address changes to approve, and clients without open changes.
    criteria:
      - given: The client list has loaded
        when: A user views its summary
        then: The summary shows the client count and number of distinct effective-address states, the count of clients with pending address changes, and the count without pending changes.
      - given: At least one client has a pending address change
        when: A Supervising Principal views the summary
        then: The approval count says it is waiting for them; other roles see that it is with the Supervising Principal.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/Summary.tsx
          symbols:
            - Summary
            - SummaryItem
        - path: src/session.tsx
          symbols:
            - useSession
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B03
    description: The client list shows client, account, mailing address, and open address-change information in a table.
    criteria:
      - given: Clients have loaded
        when: A user views the table
        then: Each row shows the client's name, email, client ID, account number, account type, mailing address, and pending address-change status or 'None open'.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The user filters loaded clients by text and by whether an address change is awaiting approval.
    criteria:
      - given: The client list has loaded
        when: A user enters words in the client filter
        then: A row remains when every word occurs, ignoring case, in the combined client name, ID, account number, email, and formatted effective address.
      - given: The client list has loaded
        when: A user selects 'To approve'
        then: Only clients with a pending address change remain, and any text filter still applies.
      - given: Filters exclude every client
        when: The user views the list
        then: An empty-result message and a 'Show all clients' button appear; the button clears both filters and focuses the search box.
      - given: A text filter is active
        when: The user selects 'Clear search'
        then: The text is cleared and focus returns to the search box without changing the approval filter.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The client list shows loading, error, and empty states.
    criteria:
      - given: The client list request is in progress
        when: A user views the page
        then: A loading placeholder is shown.
      - given: The client list request fails
        when: A user views the page
        then: An error notice is shown instead of the loading placeholder.
      - given: The request succeeds with no clients
        when: A user views the page
        then: A 'No clients yet' message appears; an Advisor also sees a link to start an application.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - EmptyState
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B06
    description: The user opens a client profile from the client list.
    criteria:
      - given: A client row is visible
        when: A user activates the client's name link or clicks a non-interactive area of the row
        then: The client profile opens at /clients/:id.
      - given: A client row is visible
        when: A user clicks the row with a modifier key or while text is selected
        then: The row's click handler does not navigate.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/router.tsx
          symbols:
            - Link
            - navigate
        - path: src/App.tsx
          symbols:
            - Page
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B07
    description: The API returns a client with address changes newest first, or 404 for an unknown client.
    criteria:
      - given: A client exists and has address changes
        when: A user requests GET /api/clients/:id
        then: The response contains the client and that client's address changes in reverse stored order, with the newest first.
      - given: A client ID does not exist
        when: A user requests GET /api/clients/:id
        then: The API returns 404 with a client-not-found error.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
            - errorResponse
            - STATUS
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: server/store.ts
          symbols:
            - JsonStore
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The client profile displays identifying and account details.
    criteria:
      - given: A client profile has loaded
        when: A user views the profile header
        then: The header shows an initials avatar, name, client ID, account number, account type, email, and the account-opened date as 'Client since'.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/format.ts
          symbols:
            - formatDate
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B09
    description: The client profile shows the effective mailing address and identifies a pending change.
    criteria:
      - given: A client profile has loaded
        when: A user views the mailing-address card
        then: The card shows the client's effective street, city, state, and ZIP code.
      - given: An address change is awaiting approval
        when: A user views the mailing-address card
        then: The card identifies the pending change and says the current address stays in effect until approval.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/domain/address.ts
          symbols:
            - formatAddress
            - isPending
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The client profile shows address-change cards and their history, newest change first.
    criteria:
      - given: A client has address changes
        when: A user views the profile
        then: The changes appear newest first, with each card showing its ID, change type, requester, request time, status, progress steps, previous and proposed addresses, and history.
      - given: An address change has flagged documents
        when: A user views its card
        then: The card lists the tax documents that may be affected.
      - given: A client has no address changes
        when: A user views the profile
        then: The address-change section shows 'No address changes yet'.
      - given: An address-change card has history events
        when: A user views its history
        then: The events appear in stored order with their action, time, detail, and actor and role or System.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/Steps.tsx
          symbols:
            - Steps
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The client profile shows a loading placeholder or an error with a route back to the list.
    criteria:
      - given: A client profile request is in progress
        when: A user views the profile
        then: A loading placeholder appears.
      - given: A client profile request fails, including for an unknown client
        when: A user views the profile
        then: An error message and a 'Back to clients' link appear.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/api/client.ts
          symbols:
            - request
            - ApiError
            - api
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
---

# CAP-CLIENTS: Client list and profile

Users browse and filter clients, see pending address changes, and open profiles showing mailing addresses and change history.

## Purpose

Advisors and back-office staff use the client list to find a client and identify address changes awaiting approval. The profile shows the address currently in effect and the record of changes.

## Behaviors

### CAP-CLIENTS-B01: The system lists clients through the API and marks clients with an address change awaiting approval.

- **Given** Clients are stored and one has an address change awaiting approval, **when** A user requests GET /api/clients, **then** The response contains all clients, and the client with the pending change has its status in pendingChangeStatus..
- **Given** A client has no address change awaiting approval, **when** A user requests GET /api/clients, **then** That client's response has no pendingChangeStatus property..

Code: `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, states, address changes to approve, and clients without open changes.

- **Given** The client list has loaded, **when** A user views its summary, **then** The summary shows the client count and number of distinct effective-address states, the count of clients with pending address changes, and the count without pending changes..
- **Given** At least one client has a pending address change, **when** A Supervising Principal views the summary, **then** The approval count says it is waiting for them; other roles see that it is with the Supervising Principal..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-CLIENTS-B03: The client list shows client, account, mailing address, and open address-change information in a table.

- **Given** Clients have loaded, **when** A user views the table, **then** Each row shows the client's name, email, client ID, account number, account type, mailing address, and pending address-change status or 'None open'..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters loaded clients by text and by whether an address change is awaiting approval.

- **Given** The client list has loaded, **when** A user enters words in the client filter, **then** A row remains when every word occurs, ignoring case, in the combined client name, ID, account number, email, and formatted effective address..
- **Given** The client list has loaded, **when** A user selects 'To approve', **then** Only clients with a pending address change remain, and any text filter still applies..
- **Given** Filters exclude every client, **when** The user views the list, **then** An empty-result message and a 'Show all clients' button appear; the button clears both filters and focuses the search box..
- **Given** A text filter is active, **when** The user selects 'Clear search', **then** The text is cleared and focus returns to the search box without changing the approval filter..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error, and empty states.

- **Given** The client list request is in progress, **when** A user views the page, **then** A loading placeholder is shown..
- **Given** The client list request fails, **when** A user views the page, **then** An error notice is shown instead of the loading placeholder..
- **Given** The request succeeds with no clients, **when** A user views the page, **then** A 'No clients yet' message appears; an Advisor also sees a link to start an application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client profile from the client list.

- **Given** A client row is visible, **when** A user activates the client's name link or clicks a non-interactive area of the row, **then** The client profile opens at /clients/:id..
- **Given** A client row is visible, **when** A user clicks the row with a modifier key or while text is selected, **then** The row's click handler does not navigate..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B07: The API returns a client with address changes newest first, or 404 for an unknown client.

- **Given** A client exists and has address changes, **when** A user requests GET /api/clients/:id, **then** The response contains the client and that client's address changes in reverse stored order, with the newest first..
- **Given** A client ID does not exist, **when** A user requests GET /api/clients/:id, **then** The API returns 404 with a client-not-found error..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ClientView`), `server/store.ts` (`JsonStore`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-CLIENTS-B08: The client profile displays identifying and account details.

- **Given** A client profile has loaded, **when** A user views the profile header, **then** The header shows an initials avatar, name, client ID, account number, account type, email, and the account-opened date as 'Client since'..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: The client profile shows the effective mailing address and identifies a pending change.

- **Given** A client profile has loaded, **when** A user views the mailing-address card, **then** The card shows the client's effective street, city, state, and ZIP code..
- **Given** An address change is awaiting approval, **when** A user views the mailing-address card, **then** The card identifies the pending change and says the current address stays in effect until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The client profile shows address-change cards and their history, newest change first.

- **Given** A client has address changes, **when** A user views the profile, **then** The changes appear newest first, with each card showing its ID, change type, requester, request time, status, progress steps, previous and proposed addresses, and history..
- **Given** An address change has flagged documents, **when** A user views its card, **then** The card lists the tax documents that may be affected..
- **Given** A client has no address changes, **when** A user views the profile, **then** The address-change section shows 'No address changes yet'..
- **Given** An address-change card has history events, **when** A user views its history, **then** The events appear in stored order with their action, time, detail, and actor and role or System..

Code: `server/api.ts` (`clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or an error with a route back to the list.

- **Given** A client profile request is in progress, **when** A user views the profile, **then** A loading placeholder appears..
- **Given** A client profile request fails, including for an unknown client, **when** A user views the profile, **then** An error message and a 'Back to clients' link appear..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/client.ts` (`request`, `ApiError`, `api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

## Business rules

- A client is marked as awaiting approval when an associated address change is pending.
- The state count uses distinct states in clients' effective addresses, not proposed addresses.
- List filters operate on already-loaded clients. All search words must match, ignoring case; the approval filter can be combined with the text filter.
- The client detail API reverses the client's stored address-change records for display. Each record's history is displayed in stored order.
- A pending change does not replace the effective address shown on the client profile.
- Displayed full timestamps use the viewer's local time zone.

## Workflows

### Find and open a client

1. Open Clients and wait for the list to load.
2. Optionally enter search words or select 'To approve'.
3. Open a client using the name link or a non-interactive area of the row.
4. Review the profile, effective mailing address, pending-change note, and address-change cards.

### Recover from an empty filtered list

1. Select 'Show all clients' to clear the text and approval filters.
2. Enter another search if needed.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns all clients, adding pendingChangeStatus for clients with a pending address change. |
| GET | `/api/clients/:id` | Returns the client and their address changes in reverse stored order, or 404 if the client does not exist. |

## Security

- The client list and profile GET routes perform no authentication or role check.
- The acting role changes some list text and the empty-state action, but does not restrict access to client records.

## Known issues

- Client records contain personal information, but the client-reading API has no authentication or authorization check.
- There are no direct automated tests for client-list filtering, list summary counts, row navigation, or client-page loading and error states.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/App.tsx`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/History.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
- `src/session.tsx`
