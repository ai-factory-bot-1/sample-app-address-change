---
id: CAP-CLIENTS
title: "CAP-CLIENTS: Client list and profile"
description: Browse and filter clients, identify pending address changes, and view a client's current mailing address and change history.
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
    description: The client list API returns all clients and identifies clients with a pending address change.
    criteria:
      - given: Clients exist, including one with an address change waiting for approval
        when: The user requests the client list
        then: The response includes every client and gives the client with the pending change its pendingChangeStatus.
      - given: A client has no address change waiting for approval
        when: The user requests the client list
        then: That client has no pendingChangeStatus field.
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
            - ClientsResponse
            - ClientSummary
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The client list summarizes clients, represented states, pending address changes, and clients with no open change.
    criteria:
      - given: The client list has loaded
        when: The user views the summary
        then: It shows the client count, the number of distinct effective-address states, the count of clients with a pending change, and the count without one.
      - given: At least one address change is pending
        when: A Supervising Principal views the summary
        then: The pending count says it is waiting for them; other roles see that it is with the Supervising Principal.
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
    description: The client list displays client, account, mailing-address, and open-change details in a table.
    criteria:
      - given: The client list has loaded and contains clients
        when: The user views the table
        then: Each row shows the client's name, email, ID, account number, account type, and effective mailing address.
      - given: The client list contains clients with and without pending changes
        when: The user views the address-change column
        then: A pending client shows an Awaiting approval badge, and a client without a pending change shows None open.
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
        - path: src/domain/types.ts
          symbols:
            - Client
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The user filters the loaded client rows by text and by whether an address change awaits approval.
    criteria:
      - given: The client list has loaded
        when: The user enters search words
        then: The list shows clients for which every word occurs, ignoring case, across the name, client ID, account number, email, or formatted effective address.
      - given: The client list has loaded
        when: The user selects To approve
        then: Only clients with a pending address change remain; any text filter also applies.
      - given: The filters produce no matching rows
        when: The user selects Show all clients
        then: The search and approval filters clear and focus returns to the search box.
      - given: The client list is filtered
        when: The user views the toolbar
        then: It shows the number of matching clients and the total when the number shown differs from the total.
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
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The client list shows loading, error, and empty states.
    criteria:
      - given: The client list request has not completed
        when: The user views the page
        then: A loading placeholder is shown.
      - given: The client list request fails
        when: The page receives the error
        then: An error notice is shown.
      - given: The client list request succeeds with no clients
        when: The user views the page
        then: A No clients yet empty state is shown; an Advisor also sees a link to start an application.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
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
    description: The user opens a client profile from the client table.
    criteria:
      - given: A client row is visible
        when: The user follows the client name link or clicks a non-interactive part of the row
        then: The client profile opens at the client's URL.
      - given: A client row is visible
        when: The user clicks an interactive control, uses a modified or non-primary click, or clicks while text is selected
        then: The row handler does not navigate.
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
    description: The client detail API returns a client and their address changes in reverse insertion order, or 404 for an unknown client.
    criteria:
      - given: A client has multiple recorded address changes
        when: The user requests that client's detail
        then: The response includes the client and their changes with the most recently inserted change first.
      - given: A client ID does not exist
        when: The user requests that client's detail
        then: The API returns 404 with a Client not found error.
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
    description: The client profile displays the client's identity and account details.
    criteria:
      - given: A client profile has loaded
        when: The user views its header
        then: It shows the client's name, initials avatar, client ID, account number, account type, email, and Client since date.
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
    description: The client profile shows the effective mailing address and notes a pending change.
    criteria:
      - given: A client profile has loaded
        when: The user views the mailing-address card
        then: It shows the client's effective street address, city, state, and ZIP code.
      - given: The client has an address change waiting for approval
        when: The user views the mailing-address card
        then: It identifies the pending change and says the displayed address stays in effect until approval.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/domain/address.ts
          symbols:
            - formatAddress
            - isPending
        - path: src/domain/types.ts
          symbols:
            - Client
            - AddressChange
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The client profile shows address-change cards and their history, newest change first.
    criteria:
      - given: A client has recorded address changes
        when: The user views the address changes section
        then: Each card shows its ID, requestor and request time, change type, status, progress, previous and proposed addresses, and any flagged tax documents.
      - given: An address-change card has history events
        when: The user views its history
        then: The events appear in stored order with action, time, detail, and actor or System.
      - given: A client has no recorded address changes
        when: The user views the address changes section
        then: A No address changes yet empty state is shown.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
        - path: server/api.ts
          symbols:
            - clientView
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
    description: The client profile shows a loading placeholder or an error with a link back to the client list.
    criteria:
      - given: The client detail request has not completed
        when: The user views the profile
        then: A loading placeholder is shown.
      - given: The client detail request fails
        when: The page receives the error
        then: It shows the error and a Back to clients link.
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
      tests: []
    provenance: inferred
---

# CAP-CLIENTS: Client list and profile

Browse and filter clients, identify pending address changes, and view a client's current mailing address and change history.

## Purpose

Advisors and back-office users use the client list to find clients and see which address changes need approval. The client profile brings together account details, the current mailing address, and address-change history.

## Behaviors

### CAP-CLIENTS-B01: The client list API returns all clients and identifies clients with a pending address change.

- **Given** Clients exist, including one with an address change waiting for approval, **when** The user requests the client list, **then** The response includes every client and gives the client with the pending change its pendingChangeStatus..
- **Given** A client has no address change waiting for approval, **when** The user requests the client list, **then** That client has no pendingChangeStatus field..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientsResponse`, `ClientSummary`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, represented states, pending address changes, and clients with no open change.

- **Given** The client list has loaded, **when** The user views the summary, **then** It shows the client count, the number of distinct effective-address states, the count of clients with a pending change, and the count without one..
- **Given** At least one address change is pending, **when** A Supervising Principal views the summary, **then** The pending count says it is waiting for them; other roles see that it is with the Supervising Principal..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B03: The client list displays client, account, mailing-address, and open-change details in a table.

- **Given** The client list has loaded and contains clients, **when** The user views the table, **then** Each row shows the client's name, email, ID, account number, account type, and effective mailing address..
- **Given** The client list contains clients with and without pending changes, **when** The user views the address-change column, **then** A pending client shows an Awaiting approval badge, and a client without a pending change shows None open..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/domain/types.ts` (`Client`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters the loaded client rows by text and by whether an address change awaits approval.

- **Given** The client list has loaded, **when** The user enters search words, **then** The list shows clients for which every word occurs, ignoring case, across the name, client ID, account number, email, or formatted effective address..
- **Given** The client list has loaded, **when** The user selects To approve, **then** Only clients with a pending address change remain; any text filter also applies..
- **Given** The filters produce no matching rows, **when** The user selects Show all clients, **then** The search and approval filters clear and focus returns to the search box..
- **Given** The client list is filtered, **when** The user views the toolbar, **then** It shows the number of matching clients and the total when the number shown differs from the total..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error, and empty states.

- **Given** The client list request has not completed, **when** The user views the page, **then** A loading placeholder is shown..
- **Given** The client list request fails, **when** The page receives the error, **then** An error notice is shown..
- **Given** The client list request succeeds with no clients, **when** The user views the page, **then** A No clients yet empty state is shown; an Advisor also sees a link to start an application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client profile from the client table.

- **Given** A client row is visible, **when** The user follows the client name link or clicks a non-interactive part of the row, **then** The client profile opens at the client's URL..
- **Given** A client row is visible, **when** The user clicks an interactive control, uses a modified or non-primary click, or clicks while text is selected, **then** The row handler does not navigate..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B07: The client detail API returns a client and their address changes in reverse insertion order, or 404 for an unknown client.

- **Given** A client has multiple recorded address changes, **when** The user requests that client's detail, **then** The response includes the client and their changes with the most recently inserted change first..
- **Given** A client ID does not exist, **when** The user requests that client's detail, **then** The API returns 404 with a Client not found error..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-CLIENTS-B08: The client profile displays the client's identity and account details.

- **Given** A client profile has loaded, **when** The user views its header, **then** It shows the client's name, initials avatar, client ID, account number, account type, email, and Client since date..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: The client profile shows the effective mailing address and notes a pending change.

- **Given** A client profile has loaded, **when** The user views the mailing-address card, **then** It shows the client's effective street address, city, state, and ZIP code..
- **Given** The client has an address change waiting for approval, **when** The user views the mailing-address card, **then** It identifies the pending change and says the displayed address stays in effect until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`), `src/domain/types.ts` (`Client`, `AddressChange`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-CLIENTS-B10: The client profile shows address-change cards and their history, newest change first.

- **Given** A client has recorded address changes, **when** The user views the address changes section, **then** Each card shows its ID, requestor and request time, change type, status, progress, previous and proposed addresses, and any flagged tax documents..
- **Given** An address-change card has history events, **when** The user views its history, **then** The events appear in stored order with action, time, detail, and actor or System..
- **Given** A client has no recorded address changes, **when** The user views the address changes section, **then** A No address changes yet empty state is shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `server/api.ts` (`clientView`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/address.ts` (`isPending`, `formatAddress`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or an error with a link back to the client list.

- **Given** The client detail request has not completed, **when** The user views the profile, **then** A loading placeholder is shown..
- **Given** The client detail request fails, **when** The page receives the error, **then** It shows the error and a Back to clients link..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`)

Tests: none yet

## Business rules

- A client is marked as awaiting approval when an address change is pending; a change is pending while its status is not EFFECTIVE.
- The list summary counts distinct states from effective addresses and counts clients with pending changes, not a separate total of change records.
- List search is case-insensitive and requires every whitespace-separated search word to occur somewhere in the combined searchable values.
- The To approve switch and text search filter the client rows already loaded in the page.
- Client detail returns address changes in reverse stored order; history events within each change are displayed in stored order.
- Full timestamps are displayed in the viewer's local time zone; date-only values are displayed as written.

## Workflows

### Find and open a client

1. Open Clients and wait for the list to load.
2. Optionally enter search words or select To approve.
3. Follow the client's name link or click a non-interactive part of the row.
4. Review the profile, effective mailing address, and address-change cards.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, adding pendingChangeStatus for clients with a pending address change. |
| GET | `/api/clients/:id` | Returns one client and their address changes in reverse stored order; returns 404 when the client is not found. |

## Security

- The client list and detail GET routes do not check an actor or role.
- The app uses a selectable demo role rather than login; client browsing is not restricted by that selection.

## Known issues

None identified.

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
