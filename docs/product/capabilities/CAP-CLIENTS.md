---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.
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
    description: The system lists clients and marks those with an address change awaiting approval.
    criteria:
      - given: Clients exist
        when: A user requests the client list
        then: The API returns the clients and includes pendingChangeStatus for each client with a pending address change.
      - given: A client has no pending address change
        when: A user requests the client list
        then: That client's result has no pendingChangeStatus.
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
        - path: src/api/client.ts
          symbols:
            - api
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
        when: The user views the summary
        then: It shows the total clients, the number of distinct states in their effective addresses, the number with a change to approve, and the number without an open change.
      - given: At least one change awaits approval
        when: The user views the approval count
        then: The note says it is waiting for the user when acting as Supervising Principal, and otherwise says it is with the Supervising Principal.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/Summary.tsx
          symbols:
            - Summary
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B03
    description: The client list displays each client's account, mailing address and open-change status.
    criteria:
      - given: The client list has loaded and contains clients
        when: The user views the table
        then: Each row shows the client's name, email, client ID, account number and type, effective mailing address, and address-change status.
      - given: A client has no pending address change
        when: The user views that client's row
        then: The address-change column says None open.
      - given: A client has a pending address change
        when: The user views that client's row
        then: The address-change column shows Awaiting approval.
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
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The user filters the loaded client list by search text and approval status.
    criteria:
      - given: The client list has loaded
        when: The user enters search words
        then: The table shows clients for whom every word occurs, ignoring case, somewhere in the combined name, client ID, account number, email or effective address.
      - given: The client list has loaded
        when: The user selects To approve
        then: The table shows only clients with a pending address change; search text continues to apply.
      - given: A search or approval filter produces no rows
        when: The user views the results
        then: An empty-results message and Show all clients button appear; the button clears both filters and focuses the search box.
      - given: The user has entered search text
        when: The user selects Clear search
        then: The search text is cleared and focus returns to the search box.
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
    description: The client list shows loading, error and empty states.
    criteria:
      - given: The client list request is in progress
        when: The user views the list page
        then: A loading placeholder is shown.
      - given: The client list request fails
        when: The user views the list page
        then: An error notice is shown.
      - given: The client list loads with no clients
        when: The user views the list page
        then: A No clients yet message is shown; an Advisor also sees a link to start an application.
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
      - given: A client appears in the list
        when: The user activates the client's name link or clicks a non-interactive part of the row
        then: The user's browser opens that client's profile.
      - given: A client appears in the list
        when: The user clicks an interactive control, uses a modified or non-primary click, or has selected text
        then: The row click handler does not navigate on its own.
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
    description: The system returns a client and their address changes, newest first, or a not-found error.
    criteria:
      - given: A client ID exists
        when: A user requests that client
        then: The API returns the client and their address changes in reverse stored order, with the newest first.
      - given: A client ID does not exist
        when: A user requests that client
        then: The API returns HTTP 404 with a Client not found message.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
            - errorResponse
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ClientView
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The client profile shows identifying and account details.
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
    description: The client profile shows the effective mailing address and notes a pending change.
    criteria:
      - given: A client profile has loaded
        when: The user views the mailing-address card
        then: It shows the client's effective mailing address.
      - given: The client has an address change awaiting approval
        when: The user views the mailing-address card
        then: It identifies the pending change and says the displayed address remains in effect until approval.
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
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The client profile shows address-change cards and their history, newest change first.
    criteria:
      - given: A client has address changes
        when: The user views the address changes section
        then: Each change appears as a card, newest first, with its ID, type, requester, request time, status, progress, previous and proposed addresses, flagged documents if any, and history.
      - given: A change has history events
        when: The user views its history
        then: The events appear in stored order with action, date and time, detail, and actor and role or System.
      - given: A client has no address changes
        when: The user views the address changes section
        then: A No address changes yet message is shown.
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
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Steps.tsx
          symbols:
            - Steps
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AuditEvent
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The client profile shows a loading placeholder or an error with a link back to clients.
    criteria:
      - given: A client profile request is in progress
        when: The user views the profile
        then: A loading placeholder is shown.
      - given: A client profile request fails, including for an unknown ID
        when: The user views the profile
        then: An error message and a Back to clients link are shown.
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
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
---

# Client list and profile

Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.

## Purpose

Advisors and back-office staff use the client list and profile to find client account information and see the current mailing address and the progress of address changes.

## Behaviors

### CAP-CLIENTS-B01: The system lists clients and marks those with an address change awaiting approval.

- **Given** Clients exist, **when** A user requests the client list, **then** The API returns the clients and includes pendingChangeStatus for each client with a pending address change..
- **Given** A client has no pending address change, **when** A user requests the client list, **then** That client's result has no pendingChangeStatus..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/api/client.ts` (`api`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, states, changes awaiting approval and clients without open changes.

- **Given** The client list has loaded, **when** The user views the summary, **then** It shows the total clients, the number of distinct states in their effective addresses, the number with a change to approve, and the number without an open change..
- **Given** At least one change awaits approval, **when** The user views the approval count, **then** The note says it is waiting for the user when acting as Supervising Principal, and otherwise says it is with the Supervising Principal..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`), `src/api/contract.ts` (`ClientSummary`)

Tests: none yet

### CAP-CLIENTS-B03: The client list displays each client's account, mailing address and open-change status.

- **Given** The client list has loaded and contains clients, **when** The user views the table, **then** Each row shows the client's name, email, client ID, account number and type, effective mailing address, and address-change status..
- **Given** A client has no pending address change, **when** The user views that client's row, **then** The address-change column says None open..
- **Given** A client has a pending address change, **when** The user views that client's row, **then** The address-change column shows Awaiting approval..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/api/contract.ts` (`ClientSummary`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters the loaded client list by search text and approval status.

- **Given** The client list has loaded, **when** The user enters search words, **then** The table shows clients for whom every word occurs, ignoring case, somewhere in the combined name, client ID, account number, email or effective address..
- **Given** The client list has loaded, **when** The user selects To approve, **then** The table shows only clients with a pending address change; search text continues to apply..
- **Given** A search or approval filter produces no rows, **when** The user views the results, **then** An empty-results message and Show all clients button appear; the button clears both filters and focuses the search box..
- **Given** The user has entered search text, **when** The user selects Clear search, **then** The search text is cleared and focus returns to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error and empty states.

- **Given** The client list request is in progress, **when** The user views the list page, **then** A loading placeholder is shown..
- **Given** The client list request fails, **when** The user views the list page, **then** An error notice is shown..
- **Given** The client list loads with no clients, **when** The user views the list page, **then** A No clients yet message is shown; an Advisor also sees a link to start an application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client profile from the client list.

- **Given** A client appears in the list, **when** The user activates the client's name link or clicks a non-interactive part of the row, **then** The user's browser opens that client's profile..
- **Given** A client appears in the list, **when** The user clicks an interactive control, uses a modified or non-primary click, or has selected text, **then** The row click handler does not navigate on its own..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B07: The system returns a client and their address changes, newest first, or a not-found error.

- **Given** A client ID exists, **when** A user requests that client, **then** The API returns the client and their address changes in reverse stored order, with the newest first..
- **Given** A client ID does not exist, **when** A user requests that client, **then** The API returns HTTP 404 with a Client not found message..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ClientView`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-CLIENTS-B08: The client profile shows identifying and account details.

- **Given** A client profile has loaded, **when** The user views its header, **then** It shows the client's name and initials, client ID, account number, account type, email and Client since date..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: The client profile shows the effective mailing address and notes a pending change.

- **Given** A client profile has loaded, **when** The user views the mailing-address card, **then** It shows the client's effective mailing address..
- **Given** The client has an address change awaiting approval, **when** The user views the mailing-address card, **then** It identifies the pending change and says the displayed address remains in effect until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`), `src/domain/types.ts` (`Client`, `AddressChange`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The client profile shows address-change cards and their history, newest change first.

- **Given** A client has address changes, **when** The user views the address changes section, **then** Each change appears as a card, newest first, with its ID, type, requester, request time, status, progress, previous and proposed addresses, flagged documents if any, and history..
- **Given** A change has history events, **when** The user views its history, **then** The events appear in stored order with action, date and time, detail, and actor and role or System..
- **Given** A client has no address changes, **when** The user views the address changes section, **then** A No address changes yet message is shown..

Code: `server/api.ts` (`clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/domain/types.ts` (`AddressChange`, `AuditEvent`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or an error with a link back to clients.

- **Given** A client profile request is in progress, **when** The user views the profile, **then** A loading placeholder is shown..
- **Given** A client profile request fails, including for an unknown ID, **when** The user views the profile, **then** An error message and a Back to clients link are shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

## Business rules

- A client is marked as awaiting approval when an address change for that client is pending; the list otherwise shows no open change.
- State counts and displayed mailing addresses use clients' effective addresses.
- List search is case-insensitive and requires every search word to match somewhere across the searchable client fields. Search and the approval switch filter the loaded rows.
- Client address changes are returned in reverse stored order. Events within each change are displayed in stored order.
- A pending address-change note identifies the change and explains that the current address remains effective until approval.

## Workflows

### Find and open a client

1. Open Clients and review the summary and table.
2. Optionally enter search terms or select To approve.
3. Open a client using the name link or a non-interactive part of the row.
4. Review the account details, effective mailing address and address-change cards.

### Review a pending address change

1. On Clients, select To approve to narrow the list.
2. Open a client with an awaiting-approval status.
3. Review the current address, proposed address, progress, flagged documents and change history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, adding pendingChangeStatus when an address change is awaiting approval. |
| GET | `/api/clients/:id` | Returns one client and their address changes in reverse stored order; returns 404 if the client is not found. |

## Security

- The client-list and client-detail GET routes do not check a role or authenticate the requester.
- These routes return client information including email, account details and mailing address; client detail also returns address-change history.

## Known issues

- The supplied tests do not directly cover client-list filtering, summary counts, row navigation, or the list and profile loading and error states.
- The supplied tests do not directly verify newest-first ordering or the full rendering of client profile and address-change history fields.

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
