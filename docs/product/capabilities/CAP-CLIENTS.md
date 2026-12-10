---
id: CAP-CLIENTS
title: "CAP-CLIENTS: Client list and profile"
description: Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/App.tsx
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/components/Summary.tsx
  - src/components/Toast.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The client list API returns all clients and marks clients with an address change awaiting approval.
    criteria:
      - given: Clients exist and one has an address change awaiting approval
        when: The client list is requested
        then: The response contains the clients and includes pendingChangeStatus for the client with the pending change.
      - given: A client has no address change awaiting approval
        when: The client list is requested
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
            - ClientSummary
            - ClientsResponse
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The client list summarizes clients, represented states, pending address changes and clients with no open change.
    criteria:
      - given: The client list has loaded
        when: The user views the summary strip
        then: It shows the total client count, the count of distinct effective-address states, the count awaiting address approval, and the count with no open change.
      - given: At least one address change awaits approval
        when: The user views the approval summary
        then: It says the work is waiting for the user when acting as Supervising Principal and otherwise says it is with the Supervising Principal.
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
    description: The client table shows identity, account, mailing-address and open-change details.
    criteria:
      - given: The client list has loaded and contains clients
        when: The user views a client row
        then: The row shows the client's name, email, ID, account number and type, effective mailing address, and either the pending change status or None open.
      - given: A client has an address change awaiting approval
        when: The user views that client in the table
        then: The row displays an Awaiting approval badge.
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
    description: The user filters loaded clients by search text and pending approval status.
    criteria:
      - given: The client list has loaded
        when: The user enters search words
        then: The list shows clients for whom every word appears, ignoring case, somewhere in the name, client ID, account number, email or formatted effective address.
      - given: The client list has loaded
        when: The user selects To approve
        then: Only clients with a pending address change remain, combined with any search filter.
      - given: The filters match no clients
        when: The user selects Show all clients
        then: The search and approval filters clear and focus returns to the search box.
      - given: Search text is present
        when: The user selects Clear search
        then: The search text clears and focus returns to the search box.
      - given: The client list has loaded
        when: The user changes the search or approval filter
        then: The page filters the already loaded rows and shows the resulting count.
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
        when: The user views the page
        then: A client-list loading placeholder is shown.
      - given: The client list request fails
        when: The failure is reported
        then: The page shows an error notice.
      - given: The client list loads with no clients
        when: The user views the page
        then: The page shows No clients yet; an Advisor also sees a link to start an application.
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
        when: The user activates the client name link or clicks a non-interactive part of the row
        then: The client's profile opens at the client-specific URL.
      - given: A client row is visible
        when: The user clicks an interactive control, uses a modified or non-primary click, or has selected text
        then: The row click handler does not perform its own navigation.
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
    description: The client detail API returns a client with address changes in newest-first record order, or returns 404 for an unknown client.
    criteria:
      - given: A client exists and has address changes
        when: The client detail is requested
        then: The response contains the client and that client's address changes in reverse stored order.
      - given: A client ID does not exist
        when: The client detail is requested
        then: The API returns 404 with a Client not found error.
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
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The client profile header shows identity and account details.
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
    description: The client profile shows the effective mailing address and identifies a pending address change.
    criteria:
      - given: A client profile has loaded
        when: The user views the mailing-address card
        then: It shows the client's effective street, city, state and ZIP code.
      - given: The client has an address change awaiting approval
        when: The user views the mailing-address card
        then: It identifies the pending change and says the current address remains effective until approval.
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
    description: The client profile displays address-change cards and their history, newest change first.
    criteria:
      - given: A client has address changes
        when: The user views the Address changes section
        then: The page shows the change count and a card for each change in the order returned by the API, newest first.
      - given: An address-change card is visible
        when: The user reviews it
        then: It shows the change ID, type, requester and time, status, progress steps, previous and proposed addresses, any flagged documents, and its event history.
      - given: A client has no address changes
        when: The user views the Address changes section
        then: The page shows No address changes yet.
      - given: A change has history events
        when: The user views its history
        then: Events appear in stored order with their action, time, detail and actor or System.
    evidence:
      code:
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
        - path: server/api.ts
          symbols:
            - clientView
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The client profile shows a loading placeholder or an error with a way back to the list.
    criteria:
      - given: A client profile request is in progress
        when: The user views the page
        then: A Loading client placeholder is shown.
      - given: A client profile request fails, including for an unknown client
        when: The failure is reported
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
            - api
            - request
            - ApiError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
---

# CAP-CLIENTS: Client list and profile

Users browse and filter clients, identify address changes awaiting approval, and inspect client profiles and address-change history.

## Purpose

Advisors and back-office staff use this capability to find clients, review account and mailing-address details, and see which address changes need attention.

## Behaviors

### CAP-CLIENTS-B01: The client list API returns all clients and marks clients with an address change awaiting approval.

- **Given** Clients exist and one has an address change awaiting approval, **when** The client list is requested, **then** The response contains the clients and includes pendingChangeStatus for the client with the pending change..
- **Given** A client has no address change awaiting approval, **when** The client list is requested, **then** That client has no pendingChangeStatus field..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B02: The client list summarizes clients, represented states, pending address changes and clients with no open change.

- **Given** The client list has loaded, **when** The user views the summary strip, **then** It shows the total client count, the count of distinct effective-address states, the count awaiting address approval, and the count with no open change..
- **Given** At least one address change awaits approval, **when** The user views the approval summary, **then** It says the work is waiting for the user when acting as Supervising Principal and otherwise says it is with the Supervising Principal..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-CLIENTS-B03: The client table shows identity, account, mailing-address and open-change details.

- **Given** The client list has loaded and contains clients, **when** The user views a client row, **then** The row shows the client's name, email, ID, account number and type, effective mailing address, and either the pending change status or None open..
- **Given** A client has an address change awaiting approval, **when** The user views that client in the table, **then** The row displays an Awaiting approval badge..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters loaded clients by search text and pending approval status.

- **Given** The client list has loaded, **when** The user enters search words, **then** The list shows clients for whom every word appears, ignoring case, somewhere in the name, client ID, account number, email or formatted effective address..
- **Given** The client list has loaded, **when** The user selects To approve, **then** Only clients with a pending address change remain, combined with any search filter..
- **Given** The filters match no clients, **when** The user selects Show all clients, **then** The search and approval filters clear and focus returns to the search box..
- **Given** Search text is present, **when** The user selects Clear search, **then** The search text clears and focus returns to the search box..
- **Given** The client list has loaded, **when** The user changes the search or approval filter, **then** The page filters the already loaded rows and shows the resulting count..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows loading, error and empty states.

- **Given** The client list request is in progress, **when** The user views the page, **then** A client-list loading placeholder is shown..
- **Given** The client list request fails, **when** The failure is reported, **then** The page shows an error notice..
- **Given** The client list loads with no clients, **when** The user views the page, **then** The page shows No clients yet; an Advisor also sees a link to start an application..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client profile from the client list.

- **Given** A client row is visible, **when** The user activates the client name link or clicks a non-interactive part of the row, **then** The client's profile opens at the client-specific URL..
- **Given** A client row is visible, **when** The user clicks an interactive control, uses a modified or non-primary click, or has selected text, **then** The row click handler does not perform its own navigation..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B07: The client detail API returns a client with address changes in newest-first record order, or returns 404 for an unknown client.

- **Given** A client exists and has address changes, **when** The client detail is requested, **then** The response contains the client and that client's address changes in reverse stored order..
- **Given** A client ID does not exist, **when** The client detail is requested, **then** The API returns 404 with a Client not found error..

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ClientView`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-CLIENTS-B08: The client profile header shows identity and account details.

- **Given** A client profile has loaded, **when** The user views its header, **then** It shows the client's name and initials, client ID, account number, account type, email and Client since date..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`)

Tests: none yet

### CAP-CLIENTS-B09: The client profile shows the effective mailing address and identifies a pending address change.

- **Given** A client profile has loaded, **when** The user views the mailing-address card, **then** It shows the client's effective street, city, state and ZIP code..
- **Given** The client has an address change awaiting approval, **when** The user views the mailing-address card, **then** It identifies the pending change and says the current address remains effective until approval..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The client profile displays address-change cards and their history, newest change first.

- **Given** A client has address changes, **when** The user views the Address changes section, **then** The page shows the change count and a card for each change in the order returned by the API, newest first..
- **Given** An address-change card is visible, **when** The user reviews it, **then** It shows the change ID, type, requester and time, status, progress steps, previous and proposed addresses, any flagged documents, and its event history..
- **Given** A client has no address changes, **when** The user views the Address changes section, **then** The page shows No address changes yet..
- **Given** A change has history events, **when** The user views its history, **then** Events appear in stored order with their action, time, detail and actor or System..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `server/api.ts` (`clientView`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B11: The client profile shows a loading placeholder or an error with a way back to the list.

- **Given** A client profile request is in progress, **when** The user views the page, **then** A Loading client placeholder is shown..
- **Given** A client profile request fails, including for an unknown client, **when** The failure is reported, **then** The page shows the error and a Back to clients link..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

## Business rules

- A client is marked as awaiting approval when an address change is pending; the effective address remains the address shown in the client list and profile.
- The state count uses distinct state values from effective client addresses, not proposed addresses.
- List search is case-insensitive and requires every search word to occur in the combined searchable client values.
- The list's To approve filter and text search combine and operate on the rows already loaded.
- Client detail returns only changes belonging to that client, in reverse stored order; each change's history is displayed in stored order.

## Workflows

### Find and review a client

1. Open Clients and wait for the list to load.
2. Optionally enter search words or select To approve.
3. Open a client using the name link or row.
4. Review the profile, effective mailing address and address-change cards.
5. Use the Clients breadcrumb or navigation to return to the list.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns all clients, adding pendingChangeStatus when an address change awaits approval. |
| GET | `/api/clients/:id` | Returns the client and their address changes in reverse stored order, or 404 if the client does not exist. |

## Security

- The client list and detail GET routes do not check an actor or role.
- The application has no login; the acting-as selection uses predefined demo users.

## Known issues

- Client list and profile reads have no authentication or role-based access check.
- The supplied tests do not directly cover client-list filtering, summary counts, row navigation, or list and profile loading states.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/App.tsx`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/components/Summary.tsx`
- `src/components/Toast.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
- `src/session.tsx`
