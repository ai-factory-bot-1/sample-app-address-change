---
id: CAP-CLIENTS
title: "CAP-CLIENTS: Client list and profile"
description: Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.
sources:
  - server/api.ts
  - src/App.tsx
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/History.tsx
  - src/components/Icon.tsx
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
    description: The client list API returns clients and identifies those with an address change awaiting approval.
    criteria:
      - given: Clients exist and one has an address change awaiting approval
        when: The client list is requested
        then: The response includes all clients and includes pendingChangeStatus on the client with the waiting change.
      - given: A client has no address change awaiting approval
        when: The client list is requested
        then: That client has no pendingChangeStatus property.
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
    description: The client list summarizes clients, states, changes awaiting approval and clients without open changes.
    criteria:
      - given: The client list has loaded
        when: The user views the summary strip
        then: It shows the number of clients, the number of distinct effective-address states, the number with changes awaiting approval, and the number without an open change.
      - given: At least one client has a change awaiting approval
        when: The user views the approval count
        then: The summary indicates whether the change is waiting for the current Supervising Principal or is with the Supervising Principal.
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
    description: The client list displays account, mailing-address and open-change details in a table.
    criteria:
      - given: The client list has loaded with clients
        when: The user views a row
        then: The row shows the client's name and email, client ID, account number and type, effective mailing address, and either the pending change status or None open.
      - given: A client has a change awaiting approval
        when: The user views that client's row
        then: The status is shown as Awaiting approval.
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
    description: The user filters loaded clients by search text and by changes awaiting approval.
    criteria:
      - given: The client list has loaded
        when: The user enters search words
        then: Only clients matching every word, without regard to case, across name, client ID, account number, email and effective address remain visible.
      - given: The client list has loaded
        when: The user selects To approve
        then: Only clients with a pending address change remain visible; the search filter still applies.
      - given: A search or approval filter matches no clients
        when: The user views the list
        then: An empty result message and Show all clients action appear; the action clears both filters and focuses the search box.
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
        then: A Loading clients placeholder appears.
      - given: The client list request fails
        when: The request finishes
        then: The page displays an error notice.
      - given: The request succeeds with no clients
        when: The user views the page
        then: The page shows No clients yet; an Advisor also sees an action to start a new application.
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
        when: The user activates the client's name link or clicks a non-interactive part of the row
        then: The client profile opens.
      - given: A client row is visible
        when: The user clicks with a modifier key, clicks an interactive control, or has selected text
        then: The row-click handler does not navigate.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/App.tsx
          symbols:
            - Page
        - path: src/router.tsx
          symbols:
            - Link
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B07
    description: The client detail API returns a client and their address changes, newest first.
    criteria:
      - given: A client exists with address changes
        when: The client is requested by ID
        then: The response includes the client and only that client's address changes in reverse stored order.
      - given: A client ID does not exist
        when: The client is requested by ID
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
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The client profile header displays the client's identity and account details.
    criteria:
      - given: A client profile has loaded
        when: The user views its header
        then: The header shows an initials avatar, name, client ID, account number, account type, email and Client since date.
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
    description: The client profile displays the effective mailing address and notes a waiting change.
    criteria:
      - given: A client profile has loaded
        when: The user views the mailing address card
        then: The card shows the client's effective street address, city, state and ZIP code.
      - given: The client has an address change awaiting approval
        when: The user views the mailing address card
        then: The card identifies the waiting change and says the displayed address remains effective until approval.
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
    description: The client profile displays address-change cards and their history.
    criteria:
      - given: A client has address changes
        when: The user views the profile
        then: The changes appear newest first with a count; each card shows its ID, change type, requester, time, status, progress, previous and proposed addresses, flagged documents when present, and history.
      - given: An address change is awaiting approval
        when: The user views its progress
        then: Principal approval is the current step and In effect is upcoming.
      - given: A client has no address changes
        when: The user views the address-change section
        then: The page shows No address changes yet.
      - given: An address change has history events
        when: The user views its history
        then: The events appear in stored order with action, time, detail and actor or System.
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
    description: The client profile shows a loading placeholder or a recoverable load error.
    criteria:
      - given: A client profile request is in progress
        when: The user views the page
        then: A Loading client placeholder appears.
      - given: A client profile cannot be loaded
        when: The request finishes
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

# CAP-CLIENTS: Client list and profile

Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.

## Purpose

Advisors and back-office staff use the client list and profiles to find client records, review account and mailing-address details, and see which address changes need attention.

## Behaviors

### CAP-CLIENTS-B01: The client list API returns clients and identifies those with an address change awaiting approval.

- **Given** Clients exist and one has an address change awaiting approval, **when** The client list is requested, **then** The response includes all clients and includes pendingChangeStatus on the client with the waiting change..
- **Given** A client has no address change awaiting approval, **when** The client list is requested, **then** That client has no pendingChangeStatus property..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientsResponse`, `ClientSummary`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, states, changes awaiting approval and clients without open changes.

- **Given** The client list has loaded, **when** The user views the summary strip, **then** It shows the number of clients, the number of distinct effective-address states, the number with changes awaiting approval, and the number without an open change..
- **Given** At least one client has a change awaiting approval, **when** The user views the approval count, **then** The summary indicates whether the change is waiting for the current Supervising Principal or is with the Supervising Principal..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-CLIENTS-B03: The client list displays account, mailing-address and open-change details in a table.

- **Given** The client list has loaded with clients, **when** The user views a row, **then** The row shows the client's name and email, client ID, account number and type, effective mailing address, and either the pending change status or None open..
- **Given** A client has a change awaiting approval, **when** The user views that client's row, **then** The status is shown as Awaiting approval..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters loaded clients by search text and by changes awaiting approval.

- **Given** The client list has loaded, **when** The user enters search words, **then** Only clients matching every word, without regard to case, across name, client ID, account number, email and effective address remain visible..
- **Given** The client list has loaded, **when** The user selects To approve, **then** Only clients with a pending address change remain visible; the search filter still applies..
- **Given** A search or approval filter matches no clients, **when** The user views the list, **then** An empty result message and Show all clients action appear; the action clears both filters and focuses the search box..
- **Given** The user has entered search text, **when** The user selects Clear search, **then** The search text is cleared and focus returns to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error and empty states.

- **Given** The client list request is in progress, **when** The user views the page, **then** A Loading clients placeholder appears..
- **Given** The client list request fails, **when** The request finishes, **then** The page displays an error notice..
- **Given** The request succeeds with no clients, **when** The user views the page, **then** The page shows No clients yet; an Advisor also sees an action to start a new application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client profile from the client list.

- **Given** A client row is visible, **when** The user activates the client's name link or clicks a non-interactive part of the row, **then** The client profile opens..
- **Given** A client row is visible, **when** The user clicks with a modifier key, clicks an interactive control, or has selected text, **then** The row-click handler does not navigate..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/App.tsx` (`Page`), `src/router.tsx` (`Link`, `navigate`)

Tests: none yet

### CAP-CLIENTS-B07: The client detail API returns a client and their address changes, newest first.

- **Given** A client exists with address changes, **when** The client is requested by ID, **then** The response includes the client and only that client's address changes in reverse stored order..
- **Given** A client ID does not exist, **when** The client is requested by ID, **then** The API returns 404 with a Client not found error..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-CLIENTS-B08: The client profile header displays the client's identity and account details.

- **Given** A client profile has loaded, **when** The user views its header, **then** The header shows an initials avatar, name, client ID, account number, account type, email and Client since date..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: The client profile displays the effective mailing address and notes a waiting change.

- **Given** A client profile has loaded, **when** The user views the mailing address card, **then** The card shows the client's effective street address, city, state and ZIP code..
- **Given** The client has an address change awaiting approval, **when** The user views the mailing address card, **then** The card identifies the waiting change and says the displayed address remains effective until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The client profile displays address-change cards and their history.

- **Given** A client has address changes, **when** The user views the profile, **then** The changes appear newest first with a count; each card shows its ID, change type, requester, time, status, progress, previous and proposed addresses, flagged documents when present, and history..
- **Given** An address change is awaiting approval, **when** The user views its progress, **then** Principal approval is the current step and In effect is upcoming..
- **Given** A client has no address changes, **when** The user views the address-change section, **then** The page shows No address changes yet..
- **Given** An address change has history events, **when** The user views its history, **then** The events appear in stored order with action, time, detail and actor or System..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `server/api.ts` (`clientView`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or a recoverable load error.

- **Given** A client profile request is in progress, **when** The user views the page, **then** A Loading client placeholder appears..
- **Given** A client profile cannot be loaded, **when** The request finishes, **then** The page shows the error and a Back to clients link..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/client.ts` (`request`, `ApiError`)

Tests: none yet

## Business rules

- A client is counted as awaiting approval when the client list response includes a pending address-change status.
- The state count uses distinct state codes on clients' effective addresses.
- List search is case-insensitive: every whitespace-separated search word must occur somewhere in the combined searchable values.
- The search and To approve filters operate on the clients already loaded in the page and can be combined.
- Client address changes are returned in reverse stored order; history events are displayed in stored order.
- The mailing address card displays the effective address, including while a change is awaiting approval.

## Workflows

### Find and open a client

1. Open Clients and wait for the list to load.
2. Optionally search or select To approve to narrow the loaded rows.
3. Open a client using the name link or the row.
4. Review the profile header, effective mailing address and address-change cards.

### Review clients awaiting address-change approval

1. Open Clients and inspect the approval summary.
2. Select To approve to show clients with a pending change.
3. Open a client and inspect the waiting change, its progress, addresses, flagged documents and history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns all clients, including pendingChangeStatus for clients with an address change awaiting approval. |
| GET | `/api/clients/:id` | Returns the client and their address changes in reverse stored order; returns 404 for an unknown client. |

## Security

- The client list and detail GET routes do not check an actor or role.
- The app uses a selectable demo role rather than login; the selected role affects list messaging and the empty-list application action.

## Known issues

- The client list and detail endpoints have no authentication or role-based read restriction.
- The supplied tests do not directly cover client-list filtering, summary counts, row navigation, or list and profile loading and error states.

## Sources

- `server/api.ts`
- `src/App.tsx`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/History.tsx`
- `src/components/Icon.tsx`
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
