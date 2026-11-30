---
id: CAP-CLIENTS
title: Client list
description: The Clients page lists every client with their mailing address and any address change waiting for approval. Users can search the list, show only clients with a change to approve, and open a client.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientsPage.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients in a table with name and email, client ID, account number and account type, mailing address, and address-change status.
    criteria:
      - given: The data holds clients
        when: A user opens /clients (or /)
        then: One row per client shows the avatar initials, name (a link), email, client ID, account number, account type label, street line, 'city, state ZIP', and an address-change cell.
      - given: The clients are loaded
        when: The page renders
        then: Rows appear in the order the API returns them, which is the stored order. The page does not sort them.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/Icon.tsx
          symbols:
            - Icon
        - path: src/api/client.ts
          symbols:
            - api
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The system shows an 'Awaiting approval' badge on a client who has an address change waiting for approval, and 'None open' for every other client.
    criteria:
      - given: A client's address change moves to another state and is waiting for the Supervising Principal
        when: The client list loads
        then: That client's row shows the 'Awaiting approval' badge and is highlighted as needing a person.
      - given: A client has no address change waiting, for example after a same-state change
        when: The client list loads
        then: The row shows 'None open' and no badge.
      - given: A pending change is approved
        when: The list is loaded again
        then: The badge is gone for that client.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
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
        - path: src/domain/types.ts
          symbols:
            - AddressChangeStatus
            - Client
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-CLIENTS-B03
    description: The system shows a summary strip with the number of clients and the states they are in, the address changes to approve, and the clients with no open change.
    criteria:
      - given: The clients are loaded
        when: The page renders
        then: "'Clients' shows the total with the note 'In N state(s)', counting distinct states of the effective addresses ('state' when N is 1)."
      - given: No client has a pending change
        when: The page renders
        then: "'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the total client count."
      - given: At least one change is pending and the user is acting as Supervising Principal
        when: The page renders
        then: The note reads 'Waiting for you' and the figure is drawn as needing a person.
      - given: At least one change is pending and the user is acting as another role
        when: The page renders
        then: The note reads 'With the Supervising Principal'.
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
    description: The system changes the page subtitle to say how many address changes need approval.
    criteria:
      - given: One client has a pending address change
        when: The page renders
        then: The subtitle reads '1 address change needs approval. The current address stays in effect until then.'
      - given: Several clients have pending changes
        when: The page renders
        then: The subtitle reads 'N address changes need approval. …'.
      - given: No change is pending, or the list has not loaded
        when: The page renders
        then: The subtitle reads 'Open a client to view or change their mailing address.'
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The system filters the loaded rows by search text. A row matches when every word typed appears, ignoring case, in the name, client ID, account number, email or formatted mailing address.
    criteria:
      - given: The list is shown
        when: The user types a name, client ID, account number, email or city in 'Filter clients'
        then: Only rows containing every typed word are shown, and the count reads 'X of Y clients'.
      - given: The search box contains text
        when: The user clicks 'Clear search'
        then: The text is cleared and focus returns to the search box.
      - given: The search box is empty or holds only spaces
        when: The page renders
        then: All rows match.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B06
    description: The system lets the user switch between 'All' and 'To approve' to show only clients with an address change waiting, and shows how many are waiting on the switch.
    criteria:
      - given: Some clients have a pending change
        when: The user presses 'To approve'
        then: Only clients with a pending change remain. The button shows the pending count and 'To approve' is marked pressed.
      - given: "'To approve' is on"
        when: The user presses 'All'
        then: All clients matching the search are shown again.
      - given: No client is pending
        when: The toolbar renders
        then: The 'To approve' button shows no count.
      - given: "'To approve' is on and a search is active"
        when: The page renders
        then: Both filters apply together.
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
    description: The system shows a 'no match' message with a 'Show all clients' button when the filters hide every row.
    criteria:
      - given: "'To approve' is on, the search is empty and nothing is pending"
        when: The page renders
        then: It shows 'Nothing to approve' and 'No address change is waiting for approval.'
      - given: A search matches no client
        when: The page renders
        then: It shows 'No clients match' and 'Try a name, a client ID or a city.' The table is hidden.
      - given: The no-match message is shown
        when: The user presses 'Show all clients'
        then: The search is cleared, 'All' is selected and focus moves to the search box.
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
    description: The system opens a client's page when the user clicks the name link or anywhere else on the row.
    criteria:
      - given: The list is shown
        when: The user clicks the client's name link
        then: The app navigates to /clients/{id}.
      - given: The list is shown
        when: The user clicks a plain area of a row (primary button, no modifier key, no text selected)
        then: The app navigates to /clients/{id}.
      - given: The list is shown
        when: The user clicks with Cmd, Ctrl, Shift or Alt held, or with a non-primary button, or while text is selected, or on a link, button, input, select, textarea or label inside the row
        then: The row does not navigate by itself.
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
    description: The system shows a loading placeholder while the clients load and an error notice if loading fails.
    criteria:
      - given: The request is in progress
        when: The page renders
        then: A status region labelled 'Loading clients' shows placeholders, and the summary and table are not shown.
      - given: The request fails
        when: The page renders
        then: An error notice shows the API's message, or 'Could not load.' if the error carries none. No summary or table appears.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - Placeholder
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The system shows an empty state when there are no clients, and offers 'Start new application' only to an Advisor.
    criteria:
      - given: The API returns no clients and the user is acting as Advisor
        when: The page renders
        then: It shows 'No clients yet', 'A client shows up here once Operations approves their account application.' and a 'Start new application' link to /applications/new.
      - given: The API returns no clients and the user is not acting as Advisor
        when: The page renders
        then: The same message shows without the link.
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
  - id: CAP-CLIENTS-B11
    description: The system serves the client list at GET /api/clients, returning each client and a pendingChangeStatus when an address change is waiting.
    criteria:
      - given: A client has an address change that is not EFFECTIVE
        when: A caller sends GET /api/clients
        then: The response is 200 with { clients }, and that client carries pendingChangeStatus (for example PENDING_PRINCIPAL_APPROVAL).
      - given: A client has no pending change
        when: A caller sends GET /api/clients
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
---

# Client list

The Clients page lists every client with their mailing address and any address change waiting for approval. Users can search the list, show only clients with a change to approve, and open a client.

## Purpose

Advisors, Supervising Principals and Operations use it to find a client and see which clients have an address change waiting for approval. It is the home page of the app (/ and /clients).

## Behaviors

### CAP-CLIENTS-B01: The system lists all clients in a table with name and email, client ID, account number and account type, mailing address, and address-change status.

- **Given** The data holds clients, **when** A user opens /clients (or /), **then** One row per client shows the avatar initials, name (a link), email, client ID, account number, account type label, street line, 'city, state ZIP', and an address-change cell..
- **Given** The clients are loaded, **when** The page renders, **then** Rows appear in the order the API returns them, which is the stored order. The page does not sort them..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/components/Avatar.tsx` (`Avatar`), `src/components/Icon.tsx` (`Icon`), `src/api/client.ts` (`api`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B02: The system shows an 'Awaiting approval' badge on a client who has an address change waiting for approval, and 'None open' for every other client.

- **Given** A client's address change moves to another state and is waiting for the Supervising Principal, **when** The client list loads, **then** That client's row shows the 'Awaiting approval' badge and is highlighted as needing a person..
- **Given** A client has no address change waiting, for example after a same-state change, **when** The client list loads, **then** The row shows 'None open' and no badge..
- **Given** A pending change is approved, **when** The list is loaded again, **then** The badge is gone for that client..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/domain/types.ts` (`AddressChangeStatus`, `Client`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-CLIENTS-B03: The system shows a summary strip with the number of clients and the states they are in, the address changes to approve, and the clients with no open change.

- **Given** The clients are loaded, **when** The page renders, **then** 'Clients' shows the total with the note 'In N state(s)', counting distinct states of the effective addresses ('state' when N is 1)..
- **Given** No client has a pending change, **when** The page renders, **then** 'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the total client count..
- **Given** At least one change is pending and the user is acting as Supervising Principal, **when** The page renders, **then** The note reads 'Waiting for you' and the figure is drawn as needing a person..
- **Given** At least one change is pending and the user is acting as another role, **when** The page renders, **then** The note reads 'With the Supervising Principal'..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B04: The system changes the page subtitle to say how many address changes need approval.

- **Given** One client has a pending address change, **when** The page renders, **then** The subtitle reads '1 address change needs approval. The current address stays in effect until then.'.
- **Given** Several clients have pending changes, **when** The page renders, **then** The subtitle reads 'N address changes need approval. …'..
- **Given** No change is pending, or the list has not loaded, **when** The page renders, **then** The subtitle reads 'Open a client to view or change their mailing address.'.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B05: The system filters the loaded rows by search text. A row matches when every word typed appears, ignoring case, in the name, client ID, account number, email or formatted mailing address.

- **Given** The list is shown, **when** The user types a name, client ID, account number, email or city in 'Filter clients', **then** Only rows containing every typed word are shown, and the count reads 'X of Y clients'..
- **Given** The search box contains text, **when** The user clicks 'Clear search', **then** The text is cleared and focus returns to the search box..
- **Given** The search box is empty or holds only spaces, **when** The page renders, **then** All rows match..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B06: The system lets the user switch between 'All' and 'To approve' to show only clients with an address change waiting, and shows how many are waiting on the switch.

- **Given** Some clients have a pending change, **when** The user presses 'To approve', **then** Only clients with a pending change remain. The button shows the pending count and 'To approve' is marked pressed..
- **Given** 'To approve' is on, **when** The user presses 'All', **then** All clients matching the search are shown again..
- **Given** No client is pending, **when** The toolbar renders, **then** The 'To approve' button shows no count..
- **Given** 'To approve' is on and a search is active, **when** The page renders, **then** Both filters apply together..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B07: The system shows a 'no match' message with a 'Show all clients' button when the filters hide every row.

- **Given** 'To approve' is on, the search is empty and nothing is pending, **when** The page renders, **then** It shows 'Nothing to approve' and 'No address change is waiting for approval.'.
- **Given** A search matches no client, **when** The page renders, **then** It shows 'No clients match' and 'Try a name, a client ID or a city.' The table is hidden..
- **Given** The no-match message is shown, **when** The user presses 'Show all clients', **then** The search is cleared, 'All' is selected and focus moves to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B08: The system opens a client's page when the user clicks the name link or anywhere else on the row.

- **Given** The list is shown, **when** The user clicks the client's name link, **then** The app navigates to /clients/{id}..
- **Given** The list is shown, **when** The user clicks a plain area of a row (primary button, no modifier key, no text selected), **then** The app navigates to /clients/{id}..
- **Given** The list is shown, **when** The user clicks with Cmd, Ctrl, Shift or Alt held, or with a non-primary button, or while text is selected, or on a link, button, input, select, textarea or label inside the row, **then** The row does not navigate by itself..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B09: The system shows a loading placeholder while the clients load and an error notice if loading fails.

- **Given** The request is in progress, **when** The page renders, **then** A status region labelled 'Loading clients' shows placeholders, and the summary and table are not shown..
- **Given** The request fails, **when** The page renders, **then** An error notice shows the API's message, or 'Could not load.' if the error carries none. No summary or table appears..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`ListLoading`, `Placeholder`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`ApiError`)

Tests: none yet

### CAP-CLIENTS-B10: The system shows an empty state when there are no clients, and offers 'Start new application' only to an Advisor.

- **Given** The API returns no clients and the user is acting as Advisor, **when** The page renders, **then** It shows 'No clients yet', 'A client shows up here once Operations approves their account application.' and a 'Start new application' link to /applications/new..
- **Given** The API returns no clients and the user is not acting as Advisor, **when** The page renders, **then** The same message shows without the link..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B11: The system serves the client list at GET /api/clients, returning each client and a pendingChangeStatus when an address change is waiting.

- **Given** A client has an address change that is not EFFECTIVE, **when** A caller sends GET /api/clients, **then** The response is 200 with { clients }, and that client carries pendingChangeStatus (for example PENDING_PRINCIPAL_APPROVAL)..
- **Given** A client has no pending change, **when** A caller sends GET /api/clients, **then** That client has no pendingChangeStatus property..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/api/client.ts` (`api`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

## Business rules

- A client counts as having a pending change when any of their address changes has a status other than EFFECTIVE. Today that status is PENDING_PRINCIPAL_APPROVAL.
- The pending count, the 'To approve' filter and the 'Awaiting approval' badge all use the pendingChangeStatus the API returns.
- A search matches only when every word typed is found in the combined text of name, client ID, account number, email and formatted address. Matching ignores case.
- Search and the 'To approve' switch only narrow the rows already loaded. They make no new request and change no data.
- The 'states' figure counts distinct effectiveAddress.state values among the loaded clients.
- The summary 'No open changes' is the total client count minus the pending count.
- The page's rules for who may approve or what counts as pending come from src/domain/address.ts. The list page does not compare roles except to choose a note ('Waiting for you') and to show the Advisor-only link.

## Workflows

### Find a client and open them

1. Open /clients. The page loads the list with GET /api/clients.
2. Read the summary strip and the subtitle.
3. Type words in 'Filter clients', or press 'To approve', to narrow the rows.
4. Click the client's name or the row to open /clients/{id}.

### Principal finds changes to approve

1. Choose 'Supervising Principal' in 'Acting as'.
2. Open /clients. The 'Address changes to approve' figure shows 'Waiting for you'.
3. Press 'To approve' to see only clients with a pending change.
4. Open a client to approve the change on the client page, which is documented under CAP-ADDRESS.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists all clients. A client with an address change waiting for approval also has pendingChangeStatus. |

## Security

- GET /api/clients has no role or identity check. Any caller can read all clients, including email, account number and address.
- The role chosen in 'Acting as' only changes the notes and the Advisor-only link on this page. It does not limit what the list shows.

## Known issues

- TODO-VERIFY: No test renders ClientsPage. The tests listed cover only the API's pendingChangeStatus. Search, the 'To approve' switch, the empty and error states and row click are not covered by any test in the repo.
- The list loads once when the page opens and is not refreshed afterwards. A change made elsewhere shows only after the user returns to the page.
- If loading fails, the page shows the error notice with no retry button.
- The list has no sorting and no paging. All clients are loaded and filtered in the browser.
- The subtitle and the summary do not follow the search or 'To approve' filters. They count all loaded clients.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientsPage.tsx`
