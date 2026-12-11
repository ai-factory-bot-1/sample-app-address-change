---
id: CAP-CLIENTS
title: Client list and profile
description: Browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.
sources:
  - server/api.ts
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
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists clients through the API and marks clients with a pending address-change status.
    criteria:
      - given: Clients exist, including one with a change waiting for approval and one without a pending change
        when: A user requests the client list
        then: The response contains all clients; the waiting client's pendingChangeStatus contains the change status, and the other client has no pendingChangeStatus.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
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
    description: The client list summarizes clients, states, changes awaiting approval and clients without open changes.
    criteria:
      - given: The client list has loaded
        when: A user views its summary
        then: The summary shows the total clients and distinct effective-address states, the number with a pending change, and the number without a pending change.
      - given: At least one address change is awaiting approval
        when: The summary is viewed as a Supervising Principal
        then: The approval count says it is waiting for the user; other roles see that it is with the Supervising Principal.
      - given: A user filters the loaded client list
        when: The summary is displayed
        then: Its counts still reflect all loaded clients, not just filtered rows.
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
  - id: CAP-CLIENTS-B03
    description: The client list displays client, account, mailing-address and pending-change details in a table.
    criteria:
      - given: The client list has loaded and contains clients
        when: A user views a client row
        then: The row shows the name and email, client ID, account number and type, effective mailing address, and either the pending change status or None open.
      - given: A client has a change awaiting approval
        when: The user views that client's row
        then: The address-change status reads Awaiting approval.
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: Users filter the loaded client list by search terms and whether a change awaits approval.
    criteria:
      - given: The client list has loaded
        when: A user enters search words
        then: The list shows clients for whom every word occurs, without case sensitivity, somewhere in the name, client ID, account number, email or formatted effective address.
      - given: The client list has loaded
        when: A user selects To approve
        then: Only clients with a pending change remain; any search terms also apply.
      - given: A search or approval filter matches no clients
        when: The user selects Show all clients
        then: The search and approval filter are cleared and focus returns to the search box.
      - given: The search box contains text
        when: The user selects Clear search
        then: The search text is cleared and focus returns to the search box; the approval filter remains unchanged.
      - given: The client list has loaded
        when: A user changes either filter
        then: The page filters the already loaded rows and displays the number shown relative to the total when the result count differs.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The client list shows loading, error and empty states.
    criteria:
      - given: The client list request is in progress
        when: The user views the page
        then: A loading placeholder is shown.
      - given: The client list request fails
        when: The page receives the error
        then: An error notice is shown instead of the list.
      - given: The request succeeds with no clients
        when: The user views the page
        then: A No clients yet empty state is shown; an Advisor also sees a link to start an application.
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
    description: Users open a client profile from the client list.
    criteria:
      - given: A client row is displayed
        when: The user activates the client name link or ordinarily clicks a non-interactive part of the row
        then: The client's profile opens.
      - given: A client row is displayed
        when: The user clicks an interactive control, uses a modified or non-primary click, or has text selected
        then: The row-click handler does not perform its own navigation.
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
    description: The system returns a client and that client's address changes in reverse insertion order.
    criteria:
      - given: A client has multiple recorded address changes
        when: A user requests that client through the API
        then: The response contains the client and only that client's changes, with the most recently inserted change first.
      - given: A client ID does not exist
        when: A user requests it through the API
        then: The system returns 404 with a Client not found error.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
            - errorResponse
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/api/client.ts
          symbols:
            - api
            - request
            - ApiError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: A client profile shows the client's identifying and account details.
    criteria:
      - given: A client profile has loaded
        when: The user views its header
        then: It shows the client's name and initials, client ID, account number, account type, email and Client since date.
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
    description: A client profile shows the effective mailing address and identifies a change waiting for approval.
    criteria:
      - given: A client profile has loaded
        when: The user views the mailing-address card
        then: It shows the client's effective street address, city, state and ZIP code.
      - given: The client has an address change waiting for approval
        when: The user views the mailing-address card
        then: The card identifies the pending change and says the displayed address stays in effect until approval.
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
    description: A client profile displays address-change cards and their history, newest change first.
    criteria:
      - given: A client has recorded address changes
        when: The user views the Address changes section
        then: Each card shows its ID, change type, requester and request time, status, progress steps, previous and proposed addresses, any flagged tax documents, and event history.
      - given: A change has history events
        when: The user views its history
        then: Events appear in stored order with their action, time, detail and actor or System.
      - given: A client has no address changes
        when: The user views the Address changes section
        then: The page shows No address changes yet.
      - given: A change is waiting for approval
        when: The user views its progress
        then: Principal approval is the current step and In effect is upcoming; a same-state change has no principal-approval step.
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
            - Step
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/domain/address.ts
          symbols:
            - isPending
            - formatAddress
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
    description: The client profile shows a loading placeholder or a recoverable error state.
    criteria:
      - given: A client profile request is in progress
        when: The user views the profile
        then: A Loading client placeholder is shown.
      - given: A client profile cannot be loaded
        when: The request fails
        then: The page shows the error and a Back to clients link.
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
      tests: []
    provenance: inferred
---

# Client list and profile

Browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.

## Purpose

Advisors, Supervising Principals and Operations staff use the client list and profiles to find clients, review account and mailing details, and see which address changes need approval.

## Behaviors

### CAP-CLIENTS-B01: The system lists clients through the API and marks clients with a pending address-change status.

- **Given** Clients exist, including one with a change waiting for approval and one without a pending change, **when** A user requests the client list, **then** The response contains all clients; the waiting client's pendingChangeStatus contains the change status, and the other client has no pendingChangeStatus..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, states, changes awaiting approval and clients without open changes.

- **Given** The client list has loaded, **when** A user views its summary, **then** The summary shows the total clients and distinct effective-address states, the number with a pending change, and the number without a pending change..
- **Given** At least one address change is awaiting approval, **when** The summary is viewed as a Supervising Principal, **then** The approval count says it is waiting for the user; other roles see that it is with the Supervising Principal..
- **Given** A user filters the loaded client list, **when** The summary is displayed, **then** Its counts still reflect all loaded clients, not just filtered rows..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B03: The client list displays client, account, mailing-address and pending-change details in a table.

- **Given** The client list has loaded and contains clients, **when** A user views a client row, **then** The row shows the name and email, client ID, account number and type, effective mailing address, and either the pending change status or None open..
- **Given** A client has a change awaiting approval, **when** The user views that client's row, **then** The address-change status reads Awaiting approval..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-CLIENTS-B04: Users filter the loaded client list by search terms and whether a change awaits approval.

- **Given** The client list has loaded, **when** A user enters search words, **then** The list shows clients for whom every word occurs, without case sensitivity, somewhere in the name, client ID, account number, email or formatted effective address..
- **Given** The client list has loaded, **when** A user selects To approve, **then** Only clients with a pending change remain; any search terms also apply..
- **Given** A search or approval filter matches no clients, **when** The user selects Show all clients, **then** The search and approval filter are cleared and focus returns to the search box..
- **Given** The search box contains text, **when** The user selects Clear search, **then** The search text is cleared and focus returns to the search box; the approval filter remains unchanged..
- **Given** The client list has loaded, **when** A user changes either filter, **then** The page filters the already loaded rows and displays the number shown relative to the total when the result count differs..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error and empty states.

- **Given** The client list request is in progress, **when** The user views the page, **then** A loading placeholder is shown..
- **Given** The client list request fails, **when** The page receives the error, **then** An error notice is shown instead of the list..
- **Given** The request succeeds with no clients, **when** The user views the page, **then** A No clients yet empty state is shown; an Advisor also sees a link to start an application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: Users open a client profile from the client list.

- **Given** A client row is displayed, **when** The user activates the client name link or ordinarily clicks a non-interactive part of the row, **then** The client's profile opens..
- **Given** A client row is displayed, **when** The user clicks an interactive control, uses a modified or non-primary click, or has text selected, **then** The row-click handler does not perform its own navigation..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B07: The system returns a client and that client's address changes in reverse insertion order.

- **Given** A client has multiple recorded address changes, **when** A user requests that client through the API, **then** The response contains the client and only that client's changes, with the most recently inserted change first..
- **Given** A client ID does not exist, **when** A user requests it through the API, **then** The system returns 404 with a Client not found error..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-CLIENTS-B08: A client profile shows the client's identifying and account details.

- **Given** A client profile has loaded, **when** The user views its header, **then** It shows the client's name and initials, client ID, account number, account type, email and Client since date..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: A client profile shows the effective mailing address and identifies a change waiting for approval.

- **Given** A client profile has loaded, **when** The user views the mailing-address card, **then** It shows the client's effective street address, city, state and ZIP code..
- **Given** The client has an address change waiting for approval, **when** The user views the mailing-address card, **then** The card identifies the pending change and says the displayed address stays in effect until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: A client profile displays address-change cards and their history, newest change first.

- **Given** A client has recorded address changes, **when** The user views the Address changes section, **then** Each card shows its ID, change type, requester and request time, status, progress steps, previous and proposed addresses, any flagged tax documents, and event history..
- **Given** A change has history events, **when** The user views its history, **then** Events appear in stored order with their action, time, detail and actor or System..
- **Given** A client has no address changes, **when** The user views the Address changes section, **then** The page shows No address changes yet..
- **Given** A change is waiting for approval, **when** The user views its progress, **then** Principal approval is the current step and In effect is upcoming; a same-state change has no principal-approval step..

Code: `server/api.ts` (`clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/address.ts` (`isPending`, `formatAddress`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or a recoverable error state.

- **Given** A client profile request is in progress, **when** The user views the profile, **then** A Loading client placeholder is shown..
- **Given** A client profile cannot be loaded, **when** The request fails, **then** The page shows the error and a Back to clients link..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/client.ts` (`request`, `ApiError`)

Tests: none yet

## Business rules

- The list includes all stored clients. A pending address-change status is attached to the corresponding client; clients without a pending change have no pendingChangeStatus.
- Client counts and distinct state counts use the full loaded list and effective mailing addresses, regardless of list filters.
- Search is case-insensitive and requires every whitespace-separated word to occur somewhere in the searchable values. Search and To approve filters combine.
- A client's address changes are returned in reverse insertion order. Each change's history is displayed in its stored order.
- The current mailing-address card uses the effective address, including while another address is awaiting approval.

## Workflows

### Find and inspect a client

1. Open Clients and wait for the list to load.
2. Optionally enter search terms or select To approve.
3. Open a client using the name link or a non-interactive part of the row.
4. Review the account details, effective mailing address and address-change cards.
5. Use the Clients breadcrumb to return to the list.

### Review changes awaiting approval

1. Open Clients and select To approve.
2. Open a client with an awaiting-approval status.
3. Review the current address, proposed address, progress, flagged documents and history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns all clients, adding pendingChangeStatus when an address change is awaiting approval. |
| GET | `/api/clients/:id` | Returns a client and their address changes in reverse insertion order, or 404 if the client is unknown. |

## Security

- The client list and detail GET routes do not check an actor, role or authentication.
- The list and profile are available regardless of the selected demo role.

## Known issues

- Client data is returned by the list and detail endpoints without authentication or authorization checks.
- No direct automated tests are present for client-list filtering, summaries, row navigation or list and profile loading/error states.

## Sources

- `server/api.ts`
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
