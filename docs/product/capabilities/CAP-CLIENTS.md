---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse all clients, filter them, and see which have an address change waiting for approval. They open a client to see profile details, the current mailing address and the address-change history.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists every client in a table with name, email, client ID, account number, account type, mailing address and address-change status.
    criteria:
      - given: The data has clients
        when: A user opens /clients (or /)
        then: A table shows one row per client with the name as a link, the email, the client ID, the account number with its account type label, the street, and 'city, state ZIP'.
      - given: The clients are still loading
        when: The user opens /clients
        then: A loading placeholder named 'Loading clients' shows until the list arrives.
      - given: The list request fails
        when: The user opens /clients
        then: An error notice shows the error message.
      - given: The data has no clients
        when: The user opens /clients
        then: An empty state titled 'No clients yet' says a client appears once Operations approves an account application. Only the Advisor role sees a 'Start new application' button.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/api/client.ts
          symbols:
            - api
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientsResponse
            - ClientSummary
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The system marks each client that has an address change waiting for approval, in the list and in the API response.
    criteria:
      - given: A client has an address change that is not yet effective
        when: The client list is requested
        then: That client's entry has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL', the row shows an 'Awaiting approval' badge, and the row is highlighted as needing a person.
      - given: A client has no address change waiting
        when: The client list is requested
        then: The entry has no pendingChangeStatus and the row shows 'None open'.
      - given: A same-state change was just made and is effective at once
        when: The client list is requested
        then: The client has no pendingChangeStatus.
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
    description: The system shows a summary strip above the client list with total clients, address changes to approve, and clients with no open change.
    criteria:
      - given: The client list has loaded
        when: The page renders
        then: "'Clients' shows the total with the note 'In N state(s)', counting distinct states of the effective addresses."
      - given: Some clients have changes waiting
        when: The page renders
        then: "'Address changes to approve' shows that count in the needs-person style. The note is 'Waiting for you' for the Supervising Principal and 'With the Supervising Principal' for other roles."
      - given: No change is waiting
        when: The page renders
        then: "'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the number of clients."
      - given: One or more changes are waiting
        when: The page header renders
        then: The subtitle reads 'N address change(s) need(s) approval. The current address stays in effect until then.' Otherwise it reads 'Open a client to view or change their mailing address.'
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
    description: The system lets users filter the client list by search text and by a 'To approve' switch, and shows a count of the rows shown.
    criteria:
      - given: The client list is shown
        when: The user types words in the 'Filter clients' box
        then: Only clients whose name, ID, account number, email or formatted address contain every word (case-insensitive) stay in the list.
      - given: The user selects the 'To approve' switch
        when: The list re-renders
        then: Only clients with a pending change show. The switch carries the count of pending clients when it is above zero.
      - given: A filter hides some rows
        when: The toolbar renders
        then: The count reads 'X of Y clients'. With no filter it reads 'N client(s)'.
      - given: A filter matches no client
        when: The list renders
        then: An empty state reads 'No clients match', or 'Nothing to approve' when only the switch is on. A 'Show all clients' button clears the search and the switch and focuses the search box.
      - given: The search box has text
        when: The user clicks 'Clear search'
        then: The text is cleared and focus returns to the search box.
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
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The system opens a client's profile when the user clicks anywhere on its row, or follows the name link.
    criteria:
      - given: The client list is shown
        when: The user clicks a row outside any link, button, input, select, textarea or label
        then: The app goes to /clients/<id>.
      - given: The client list is shown
        when: The user clicks with Ctrl, Meta, Shift or Alt held, or with a non-primary button, or while text is selected
        then: The row click does not navigate.
      - given: The client list is shown
        when: The user activates the client name link
        then: The app goes to /clients/<id> without a full page reload.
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
  - id: CAP-CLIENTS-B06
    description: "The system shows a client's profile: name, client ID, account number, account type, email and client-since date."
    criteria:
      - given: A client exists
        when: A user opens /clients/<id>
        then: The page shows an avatar with initials, the name as the heading, and the fields Client ID, Account, Account type, Email and Client since.
      - given: The client profile is loading
        when: The user opens /clients/<id>
        then: A placeholder named 'Loading client…' shows.
      - given: The client was created by an approved application
        when: The user follows the 'View client C-1005' link from the application
        then: The client profile opens and shows the applicant's address as the effective address.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/format.ts
          symbols:
            - formatDate
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/domain/types.ts
          symbols:
            - Client
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B07
    description: The system shows an error page with a way back when a client cannot be loaded.
    criteria:
      - given: No client has the ID in the URL
        when: A user opens /clients/<id> or GET /api/clients/<id> is called
        then: The API answers 404 with code NOT_FOUND and 'Client not found.' The page shows that message in an error notice with a 'Back to clients' link.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - PageError
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The system shows the client's current mailing address and notes when a change is waiting.
    criteria:
      - given: A client profile is open
        when: The page renders
        then: The 'Mailing address' card shows the effective address as 'line1, city, state ZIP'.
      - given: The client has an address change waiting for approval
        when: The page renders
        then: The card adds a note that change <id> is waiting for approval and the address stays in effect until then. The effective address does not show the proposed address.
      - given: A change has been approved
        when: The client page refreshes its data
        then: The effective address shows the new address.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/domain/types.ts
          symbols:
            - Client
            - Address
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B09
    description: The system lists the client's address changes, newest first, each with status, progress steps, old and new address, flagged tax documents and history.
    criteria:
      - given: A client has address changes
        when: The profile opens
        then: GET /api/clients/<id> returns them newest first. The 'Address changes' section shows a count and one article named 'Address change AC-n' per change.
      - given: A change is a move to another state
        when: Its card renders
        then: The title is 'Move to another state' and the steps are Requested, Principal approval, In effect. The flagged tax documents are listed under 'Tax documents that may be affected'.
      - given: A change stays in the same state
        when: Its card renders
        then: The title is 'Same-state change', the steps are Requested and In effect, and the caption reads 'No approval needed'.
      - given: A change is waiting
        when: Its card renders
        then: The status badge reads 'Awaiting approval' and the card is highlighted. The Principal step is the current step, with the caption 'Needs you' or 'Waiting for approval'.
      - given: A change is effective
        when: Its card renders
        then: The badge reads 'Effective' and the Was/New addresses and the audit history show with dates.
      - given: The client has no address changes
        when: The profile renders
        then: An empty state titled 'No address changes yet' shows.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
            - approverLabel
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AddressChangeStatus
            - AuditEvent
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
---

# Client list and profile

Users browse all clients, filter them, and see which have an address change waiting for approval. They open a client to see profile details, the current mailing address and the address-change history.

## Purpose

Advisors, Supervising Principals and Operations staff use it to find a client and check where their address stands. It also shows which clients have an address change waiting for approval, so the right person can act.

## Behaviors

### CAP-CLIENTS-B01: The system lists every client in a table with name, email, client ID, account number, account type, mailing address and address-change status.

- **Given** The data has clients, **when** A user opens /clients (or /), **then** A table shows one row per client with the name as a link, the email, the client ID, the account number with its account type label, the street, and 'city, state ZIP'..
- **Given** The clients are still loading, **when** The user opens /clients, **then** A loading placeholder named 'Loading clients' shows until the list arrives..
- **Given** The list request fails, **when** The user opens /clients, **then** An error notice shows the error message..
- **Given** The data has no clients, **when** The user opens /clients, **then** An empty state titled 'No clients yet' says a client appears once Operations approves an account application. Only the Advisor role sees a 'Start new application' button..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/api/client.ts` (`api`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`), `src/components/Avatar.tsx` (`Avatar`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientsResponse`, `ClientSummary`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B02: The system marks each client that has an address change waiting for approval, in the list and in the API response.

- **Given** A client has an address change that is not yet effective, **when** The client list is requested, **then** That client's entry has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL', the row shows an 'Awaiting approval' badge, and the row is highlighted as needing a person..
- **Given** A client has no address change waiting, **when** The client list is requested, **then** The entry has no pendingChangeStatus and the row shows 'None open'..
- **Given** A same-state change was just made and is effective at once, **when** The client list is requested, **then** The client has no pendingChangeStatus..

Code: `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B03: The system shows a summary strip above the client list with total clients, address changes to approve, and clients with no open change.

- **Given** The client list has loaded, **when** The page renders, **then** 'Clients' shows the total with the note 'In N state(s)', counting distinct states of the effective addresses..
- **Given** Some clients have changes waiting, **when** The page renders, **then** 'Address changes to approve' shows that count in the needs-person style. The note is 'Waiting for you' for the Supervising Principal and 'With the Supervising Principal' for other roles..
- **Given** No change is waiting, **when** The page renders, **then** 'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the number of clients..
- **Given** One or more changes are waiting, **when** The page header renders, **then** The subtitle reads 'N address change(s) need(s) approval. The current address stays in effect until then.' Otherwise it reads 'Open a client to view or change their mailing address.'.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B04: The system lets users filter the client list by search text and by a 'To approve' switch, and shows a count of the rows shown.

- **Given** The client list is shown, **when** The user types words in the 'Filter clients' box, **then** Only clients whose name, ID, account number, email or formatted address contain every word (case-insensitive) stay in the list..
- **Given** The user selects the 'To approve' switch, **when** The list re-renders, **then** Only clients with a pending change show. The switch carries the count of pending clients when it is above zero..
- **Given** A filter hides some rows, **when** The toolbar renders, **then** The count reads 'X of Y clients'. With no filter it reads 'N client(s)'..
- **Given** A filter matches no client, **when** The list renders, **then** An empty state reads 'No clients match', or 'Nothing to approve' when only the switch is on. A 'Show all clients' button clears the search and the switch and focuses the search box..
- **Given** The search box has text, **when** The user clicks 'Clear search', **then** The text is cleared and focus returns to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B05: The system opens a client's profile when the user clicks anywhere on its row, or follows the name link.

- **Given** The client list is shown, **when** The user clicks a row outside any link, button, input, select, textarea or label, **then** The app goes to /clients/<id>..
- **Given** The client list is shown, **when** The user clicks with Ctrl, Meta, Shift or Alt held, or with a non-primary button, or while text is selected, **then** The row click does not navigate..
- **Given** The client list is shown, **when** The user activates the client name link, **then** The app goes to /clients/<id> without a full page reload..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B06: The system shows a client's profile: name, client ID, account number, account type, email and client-since date.

- **Given** A client exists, **when** A user opens /clients/<id>, **then** The page shows an avatar with initials, the name as the heading, and the fields Client ID, Account, Account type, Email and Client since..
- **Given** The client profile is loading, **when** The user opens /clients/<id>, **then** A placeholder named 'Loading client…' shows..
- **Given** The client was created by an approved application, **when** The user follows the 'View client C-1005' link from the application, **then** The client profile opens and shows the applicant's address as the effective address..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/client.ts` (`api`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`), `src/components/Avatar.tsx` (`Avatar`), `src/format.ts` (`formatDate`), `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`), `src/domain/types.ts` (`Client`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B07: The system shows an error page with a way back when a client cannot be loaded.

- **Given** No client has the ID in the URL, **when** A user opens /clients/<id> or GET /api/clients/<id> is called, **then** The API answers 404 with code NOT_FOUND and 'Client not found.' The page shows that message in an error notice with a 'Back to clients' link..

Code: `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-CLIENTS-B08: The system shows the client's current mailing address and notes when a change is waiting.

- **Given** A client profile is open, **when** The page renders, **then** The 'Mailing address' card shows the effective address as 'line1, city, state ZIP'..
- **Given** The client has an address change waiting for approval, **when** The page renders, **then** The card adds a note that change <id> is waiting for approval and the address stays in effect until then. The effective address does not show the proposed address..
- **Given** A change has been approved, **when** The client page refreshes its data, **then** The effective address shows the new address..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/types.ts` (`Client`, `Address`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B09: The system lists the client's address changes, newest first, each with status, progress steps, old and new address, flagged tax documents and history.

- **Given** A client has address changes, **when** The profile opens, **then** GET /api/clients/<id> returns them newest first. The 'Address changes' section shows a count and one article named 'Address change AC-n' per change..
- **Given** A change is a move to another state, **when** Its card renders, **then** The title is 'Move to another state' and the steps are Requested, Principal approval, In effect. The flagged tax documents are listed under 'Tax documents that may be affected'..
- **Given** A change stays in the same state, **when** Its card renders, **then** The title is 'Same-state change', the steps are Requested and In effect, and the caption reads 'No approval needed'..
- **Given** A change is waiting, **when** Its card renders, **then** The status badge reads 'Awaiting approval' and the card is highlighted. The Principal step is the current step, with the caption 'Needs you' or 'Waiting for approval'..
- **Given** A change is effective, **when** Its card renders, **then** The badge reads 'Effective' and the Was/New addresses and the audit history show with dates..
- **Given** The client has no address changes, **when** The profile renders, **then** An empty state titled 'No address changes yet' shows..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`, `approverLabel`), `server/api.ts` (`clientView`, `createApi`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`EmptyState`), `src/domain/types.ts` (`AddressChange`, `AddressChangeStatus`, `AuditEvent`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

## Business rules

- A client counts as having an open change when it has an address change whose status is not EFFECTIVE. Today that is only PENDING_PRINCIPAL_APPROVAL.
- A client has at most one open address change, so the list shows at most one status per client.
- A client's effective address stays the old address until a pending change is approved.
- The list search matches when every word typed appears, in any order, in the name, client ID, account number, email or formatted address. It ignores case.
- A client row is highlighted as needing a person only when it has an open change.
- The 'Address changes to approve' note is 'Waiting for you' only for the Supervising Principal role.
- Address changes in a client view come back newest first.
- Date-only values such as 'Client since' are shown as written. Full timestamps show in the viewer's time zone.
- Filtering and counting happen in the browser on the rows already loaded.

## Workflows

### Find a client that needs approval

1. Open Clients from the sidebar.
2. Read the summary strip for the number of address changes to approve.
3. Select 'To approve' to show only clients with a waiting change.
4. Optionally type words in 'Filter clients'.
5. Click the row or the name link to open the client.

### Review a client's address history

1. Open /clients/<id>.
2. Read the profile facts and the current mailing address.
3. Check for the note about a waiting change.
4. Scroll the 'Address changes' cards to read steps, the old and new address, flagged documents and history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists all clients. A client with a change waiting for approval carries pendingChangeStatus. |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. Answers 404 NOT_FOUND for an unknown ID. |

## Security

- The two read endpoints have no role check or actor requirement, so any caller can read all client data, including email and address.
- The :id path segment must match [\w-]+. An ID that doesn't match falls through to the 404 'No such API route.' answer.
- Unexpected server errors return a generic 500 INTERNAL message without internal details.

## Known issues

- TODO-VERIFY: whether reading client data should be limited by role. The code applies no access check on GET /api/clients or GET /api/clients/:id.
- The list has no pagination or server-side filtering. It returns and renders every client, and the search runs only on loaded rows.
- The list loads once when the page opens and has no refresh or polling, so changes made elsewhere show only after navigating away and back.
- The search placeholder says 'name, ID or city', but the match runs on the whole formatted address, so street, state and ZIP also match.
- ClientPage also contains the address-change form and the approve button, which belong to CAP-ADDRESS. This capability documents only the read-only profile and history.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
