---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse all clients, filter them, see which clients have an address change waiting, and open a client profile with the client's details and current mailing address.
sources:
  - server/api.ts
  - src/App.tsx
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients in a table with name, email, client ID, account number and type, mailing address, and address-change status.
    criteria:
      - given: The data has clients
        when: A user opens /clients or /
        then: A row shows for each client with name (a link to the profile), email, client ID, account number with account type label, street, and city, state and ZIP.
      - given: A client has no address change waiting
        when: The list renders
        then: The Address change column shows "None open" for that client.
      - given: A client has an address change waiting for approval
        when: The list renders
        then: The row is marked as needing a person and the Address change column shows an "Awaiting approval" badge.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/api/client.ts
          symbols:
            - api
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: "The system shows a summary strip above the client table: total clients and how many states they are in, address changes to approve, and clients with no open changes."
    criteria:
      - given: Four clients live in four different states and none has a waiting change
        when: The list loads
        then: Clients shows 4 with the note "In 4 states", Address changes to approve shows 0 with "Nothing is waiting", and No open changes shows 4.
      - given: One or more clients have a change waiting and the user acts as Supervising Principal
        when: The summary renders
        then: The Address changes to approve note reads "Waiting for you", and the figure is drawn as needing a person because it is above zero.
      - given: One or more clients have a change waiting and the user has another role
        when: The summary renders
        then: The note reads "With the Supervising Principal".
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
    description: The system writes the page subtitle from the number of address changes waiting for approval.
    criteria:
      - given: At least one client has a change waiting
        when: The list page renders
        then: The subtitle says how many address changes need approval (singular or plural) and that the current address stays in effect until then.
      - given: No client has a change waiting
        when: The list page renders
        then: The subtitle reads "Open a client to view or change their mailing address."
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The system filters the loaded client rows by a search text. Every word typed must appear in the client's name, ID, account number, email or formatted address.
    criteria:
      - given: The client list is shown
        when: The user types "princeton nj" in the "Filter clients" box
        then: Only clients whose name, ID, account number, email or address contain both words (ignoring case) stay in the table.
      - given: The search box has text
        when: The user clicks "Clear search"
        then: The text is cleared and focus returns to the search box.
      - given: A filter hides some rows
        when: The toolbar renders
        then: The count reads "N of M clients"; with no filter it reads "M clients" ("1 client" for one).
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The system lets the user switch the list between All clients and only clients with an address change to approve, and shows the number waiting on the switch.
    criteria:
      - given: Some clients have a change waiting
        when: The user presses the "To approve" button
        then: Only clients with a waiting change are listed, and the button shows the count of waiting clients.
      - given: No client has a change waiting
        when: The "To approve" switch is on and the search box is empty
        then: The table is replaced by an empty state titled "Nothing to approve" with "No address change is waiting for approval."
      - given: The user presses "All"
        when: The switch changes
        then: All clients that match the search show again.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B06
    description: The system shows a "No clients match" empty state when the filters hide every row, with a button that resets them.
    criteria:
      - given: The search text matches no client
        when: The list renders
        then: An empty state "No clients match" shows with the hint "Try a name, a client ID or a city." and the table is hidden.
      - given: The no-match empty state is shown
        when: The user clicks "Show all clients"
        then: The search text is cleared, the switch returns to All, and focus moves to the search box.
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
  - id: CAP-CLIENTS-B07
    description: The system shows an empty state when there are no clients, and offers an Advisor a way to start an application.
    criteria:
      - given: The data has no clients
        when: The list loads
        then: An empty state "No clients yet" shows with the text "A client shows up here once Operations approves their account application."
      - given: The data has no clients and the user acts as Advisor
        when: The empty state renders
        then: A "Start new application" link to /applications/new shows.
      - given: The data has no clients and the user acts as another role
        when: The empty state renders
        then: No "Start new application" link shows.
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
    description: The system shows a loading placeholder while the client list loads and an error notice if it cannot load.
    criteria:
      - given: The list request is in flight
        when: The page renders
        then: A placeholder with the label "Loading clients" shows instead of the summary and table.
      - given: The list request fails
        when: The page renders
        then: An error notice with the error message shows and no table shows.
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
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B09
    description: The system opens a client profile when the user clicks the client's name or anywhere on the client's row.
    criteria:
      - given: The client list is shown
        when: The user clicks a client's name link
        then: The app goes to /clients/:id for that client without a full page reload.
      - given: The client list is shown
        when: The user clicks an empty part of a row with a plain left-click and no text is selected
        then: The app goes to that client's profile.
      - given: The client list is shown
        when: The user clicks with Cmd, Ctrl, Shift or Alt held, uses a non-left button, clicks a link, button, input, select, textarea or label in the row, or has text selected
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
        - path: src/router.tsx
          symbols:
            - Link
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The system shows a client profile with the client's ID, account number, account type, email and the date the client joined.
    criteria:
      - given: A client exists
        when: The user opens /clients/:id
        then: The page shows a breadcrumb back to Clients, the client's name as the heading, and facts for Client ID, Account, Account type (label, e.g. "Individual brokerage"), Email and Client since (medium date).
      - given: The profile is open
        when: The user clicks "Clients" in the breadcrumb
        then: The app returns to the client list.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/format.ts
          symbols:
            - formatDate
        - path: src/domain/types.ts
          symbols:
            - Client
        - path: src/App.tsx
          symbols:
            - Page
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The system shows the client's current effective mailing address on the profile. A change that is still waiting does not replace it.
    criteria:
      - given: A client lives in Princeton, NJ
        when: The user opens the profile
        then: The Mailing address card shows the address as "street, city, state ZIP" in the element with test id effective-address.
      - given: The client has an address change waiting for approval
        when: The profile renders
        then: The card still shows the old address, and a note says that change AC-n is waiting for approval and the address stays in effect until then.
      - given: The client has no waiting change
        when: The profile renders
        then: No waiting-change note shows.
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
            - Address
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B12
    description: The system lists the client's address changes on the profile under "Address changes", newest first, with a count. It shows an empty state when there are none.
    criteria:
      - given: The client has address changes
        when: The profile renders
        then: The Address changes section shows a count and one card per change, newest first.
      - given: The client has no address changes
        when: The profile renders
        then: An empty state "No address changes yet" shows.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: server/api.ts
          symbols:
            - clientView
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
  - id: CAP-CLIENTS-B13
    description: The system shows a loading placeholder while a profile loads, and an error with a way back when the client cannot be loaded.
    criteria:
      - given: The client request is in flight
        when: The profile renders
        then: A placeholder with the label "Loading client…" shows.
      - given: The client ID does not exist or the request fails
        when: The profile renders
        then: An error notice with the message shows and a "Back to clients" link goes to /clients.
      - given: The user moves from one client's profile to another
        when: The ID changes
        then: The old client's data is dropped and the loading placeholder shows until the new client loads.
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
  - id: CAP-CLIENTS-B14
    description: The system returns all clients from GET /api/clients, and adds pendingChangeStatus to each client that has an address change waiting for approval.
    criteria:
      - given: A client has a pending move to another state
        when: A caller requests GET /api/clients
        then: The response has status 200 and that client carries pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A client's only change was same-state and is already effective
        when: A caller requests GET /api/clients
        then: That client has no pendingChangeStatus.
      - given: Several first requests arrive together
        when: They read the clients and applications lists
        then: All return 200 and the data file is created once from the seed.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/domain/address.ts
          symbols:
            - isPending
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-CLIENTS-B15
    description: The system returns one client and that client's address changes, newest first, from GET /api/clients/:id, and answers 404 for an unknown client.
    criteria:
      - given: Client C-1001 exists
        when: A caller requests GET /api/clients/C-1001
        then: The response has status 200 with client and addressChanges, newest first (an empty list when there are none).
      - given: No client C-9999 exists
        when: A caller requests GET /api/clients/C-9999
        then: The response has status 404 with error code NOT_FOUND and the message "Client not found."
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
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
---

# Client list and profile

Users browse all clients, filter them, see which clients have an address change waiting, and open a client profile with the client's details and current mailing address.

## Purpose

Advisors, Supervising Principals and Operations use this capability to find a client and see the client's details and current mailing address. It also shows which clients have an address change waiting for approval, so the right person can open that client.

## Behaviors

### CAP-CLIENTS-B01: The system lists all clients in a table with name, email, client ID, account number and type, mailing address, and address-change status.

- **Given** The data has clients, **when** A user opens /clients or /, **then** A row shows for each client with name (a link to the profile), email, client ID, account number with account type label, street, and city, state and ZIP..
- **Given** A client has no address change waiting, **when** The list renders, **then** The Address change column shows "None open" for that client..
- **Given** A client has an address change waiting for approval, **when** The list renders, **then** The row is marked as needing a person and the Address change column shows an "Awaiting approval" badge..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/components/Avatar.tsx` (`Avatar`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/api/client.ts` (`api`)

Tests: none yet

### CAP-CLIENTS-B02: The system shows a summary strip above the client table: total clients and how many states they are in, address changes to approve, and clients with no open changes.

- **Given** Four clients live in four different states and none has a waiting change, **when** The list loads, **then** Clients shows 4 with the note "In 4 states", Address changes to approve shows 0 with "Nothing is waiting", and No open changes shows 4..
- **Given** One or more clients have a change waiting and the user acts as Supervising Principal, **when** The summary renders, **then** The Address changes to approve note reads "Waiting for you", and the figure is drawn as needing a person because it is above zero..
- **Given** One or more clients have a change waiting and the user has another role, **when** The summary renders, **then** The note reads "With the Supervising Principal"..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B03: The system writes the page subtitle from the number of address changes waiting for approval.

- **Given** At least one client has a change waiting, **when** The list page renders, **then** The subtitle says how many address changes need approval (singular or plural) and that the current address stays in effect until then..
- **Given** No client has a change waiting, **when** The list page renders, **then** The subtitle reads "Open a client to view or change their mailing address.".

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B04: The system filters the loaded client rows by a search text. Every word typed must appear in the client's name, ID, account number, email or formatted address.

- **Given** The client list is shown, **when** The user types "princeton nj" in the "Filter clients" box, **then** Only clients whose name, ID, account number, email or address contain both words (ignoring case) stay in the table..
- **Given** The search box has text, **when** The user clicks "Clear search", **then** The text is cleared and focus returns to the search box..
- **Given** A filter hides some rows, **when** The toolbar renders, **then** The count reads "N of M clients"; with no filter it reads "M clients" ("1 client" for one)..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`)

Tests: none yet

### CAP-CLIENTS-B05: The system lets the user switch the list between All clients and only clients with an address change to approve, and shows the number waiting on the switch.

- **Given** Some clients have a change waiting, **when** The user presses the "To approve" button, **then** Only clients with a waiting change are listed, and the button shows the count of waiting clients..
- **Given** No client has a change waiting, **when** The "To approve" switch is on and the search box is empty, **then** The table is replaced by an empty state titled "Nothing to approve" with "No address change is waiting for approval.".
- **Given** The user presses "All", **when** The switch changes, **then** All clients that match the search show again..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`)

Tests: none yet

### CAP-CLIENTS-B06: The system shows a "No clients match" empty state when the filters hide every row, with a button that resets them.

- **Given** The search text matches no client, **when** The list renders, **then** An empty state "No clients match" shows with the hint "Try a name, a client ID or a city." and the table is hidden..
- **Given** The no-match empty state is shown, **when** The user clicks "Show all clients", **then** The search text is cleared, the switch returns to All, and focus moves to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B07: The system shows an empty state when there are no clients, and offers an Advisor a way to start an application.

- **Given** The data has no clients, **when** The list loads, **then** An empty state "No clients yet" shows with the text "A client shows up here once Operations approves their account application.".
- **Given** The data has no clients and the user acts as Advisor, **when** The empty state renders, **then** A "Start new application" link to /applications/new shows..
- **Given** The data has no clients and the user acts as another role, **when** The empty state renders, **then** No "Start new application" link shows..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B08: The system shows a loading placeholder while the client list loads and an error notice if it cannot load.

- **Given** The list request is in flight, **when** The page renders, **then** A placeholder with the label "Loading clients" shows instead of the summary and table..
- **Given** The list request fails, **when** The page renders, **then** An error notice with the error message shows and no table shows..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`), `src/api/client.ts` (`ApiError`, `api`)

Tests: none yet

### CAP-CLIENTS-B09: The system opens a client profile when the user clicks the client's name or anywhere on the client's row.

- **Given** The client list is shown, **when** The user clicks a client's name link, **then** The app goes to /clients/:id for that client without a full page reload..
- **Given** The client list is shown, **when** The user clicks an empty part of a row with a plain left-click and no text is selected, **then** The app goes to that client's profile..
- **Given** The client list is shown, **when** The user clicks with Cmd, Ctrl, Shift or Alt held, uses a non-left button, clicks a link, button, input, select, textarea or label in the row, or has text selected, **then** The row does not navigate by itself..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/router.tsx` (`Link`, `navigate`)

Tests: none yet

### CAP-CLIENTS-B10: The system shows a client profile with the client's ID, account number, account type, email and the date the client joined.

- **Given** A client exists, **when** The user opens /clients/:id, **then** The page shows a breadcrumb back to Clients, the client's name as the heading, and facts for Client ID, Account, Account type (label, e.g. "Individual brokerage"), Email and Client since (medium date)..
- **Given** The profile is open, **when** The user clicks "Clients" in the breadcrumb, **then** The app returns to the client list..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`), `src/format.ts` (`formatDate`), `src/domain/types.ts` (`Client`), `src/App.tsx` (`Page`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B11: The system shows the client's current effective mailing address on the profile. A change that is still waiting does not replace it.

- **Given** A client lives in Princeton, NJ, **when** The user opens the profile, **then** The Mailing address card shows the address as "street, city, state ZIP" in the element with test id effective-address..
- **Given** The client has an address change waiting for approval, **when** The profile renders, **then** The card still shows the old address, and a note says that change AC-n is waiting for approval and the address stays in effect until then..
- **Given** The client has no waiting change, **when** The profile renders, **then** No waiting-change note shows..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`), `src/domain/types.ts` (`Client`, `AddressChange`, `Address`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B12: The system lists the client's address changes on the profile under "Address changes", newest first, with a count. It shows an empty state when there are none.

- **Given** The client has address changes, **when** The profile renders, **then** The Address changes section shows a count and one card per change, newest first..
- **Given** The client has no address changes, **when** The profile renders, **then** An empty state "No address changes yet" shows..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `server/api.ts` (`clientView`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-CLIENTS-B13: The system shows a loading placeholder while a profile loads, and an error with a way back when the client cannot be loaded.

- **Given** The client request is in flight, **when** The profile renders, **then** A placeholder with the label "Loading client…" shows..
- **Given** The client ID does not exist or the request fails, **when** The profile renders, **then** An error notice with the message shows and a "Back to clients" link goes to /clients..
- **Given** The user moves from one client's profile to another, **when** The ID changes, **then** The old client's data is dropped and the loading placeholder shows until the new client loads..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageLoading`, `PageError`)

Tests: none yet

### CAP-CLIENTS-B14: The system returns all clients from GET /api/clients, and adds pendingChangeStatus to each client that has an address change waiting for approval.

- **Given** A client has a pending move to another state, **when** A caller requests GET /api/clients, **then** The response has status 200 and that client carries pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A client's only change was same-state and is already effective, **when** A caller requests GET /api/clients, **then** That client has no pendingChangeStatus..
- **Given** Several first requests arrive together, **when** They read the clients and applications lists, **then** All return 200 and the data file is created once from the seed..

Code: `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/api/client.ts` (`api`), `src/domain/address.ts` (`isPending`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B15: The system returns one client and that client's address changes, newest first, from GET /api/clients/:id, and answers 404 for an unknown client.

- **Given** Client C-1001 exists, **when** A caller requests GET /api/clients/C-1001, **then** The response has status 200 with client and addressChanges, newest first (an empty list when there are none)..
- **Given** No client C-9999 exists, **when** A caller requests GET /api/clients/C-9999, **then** The response has status 404 with error code NOT_FOUND and the message "Client not found.".

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ClientView`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

## Business rules

- A client counts as having a change waiting when it has an address change whose status is not EFFECTIVE (isPending). Today that is only PENDING_PRINCIPAL_APPROVAL.
- The list endpoint adds pendingChangeStatus only for clients with a waiting change. The UI "Address changes to approve" count and the "To approve" switch both use that field.
- The "No open changes" figure is the number of clients minus the number with a waiting change.
- The "In N states" note counts distinct state codes of the clients' effective addresses.
- Search matches when every whitespace-separated word appears, ignoring case, in the joined searchable values. For clients these are name, ID, account number, email and formatted address.
- The search and the "To approve" switch only narrow rows already loaded. They make no new API request.
- A client's mailing address on the profile is its effectiveAddress. A pending change never replaces it before approval.
- Address changes for a client are returned newest first (the API reverses stored order).
- Account type shows as a label (Individual brokerage, Traditional IRA, Roth IRA).
- The profile header shows the client's ID, account number, type, email and opening date. Clients are created only when Operations approves an application (see CAP-ACCOUNT).

## Workflows

### Find a client and open the profile

1. The user opens Clients from the sidebar, or goes to / or /clients.
2. The page loads GET /api/clients and shows the summary and table.
3. The user types in "Filter clients" or presses "To approve" to narrow the rows.
4. The user clicks the client's name or the row.
5. The app goes to /clients/:id and loads GET /api/clients/:id.
6. The profile shows the client's facts, mailing address and address changes.

### Review who is waiting for approval

1. The user opens Clients and reads the subtitle and the "Address changes to approve" figure.
2. The user presses "To approve" to show only clients with a waiting change.
3. The user opens a flagged client to see the waiting change and the unchanged current address.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists all clients. Each client with an address change waiting for approval has pendingChangeStatus. |
| GET | `/api/clients/:id` | Returns one client with their address changes, newest first. Returns 404 NOT_FOUND for an unknown ID. |

## Security

- The app has no login. The API trusts the role the browser sends. The two read endpoints in this capability do not check an actor or a role, so anyone who can reach the server can read all client data.
- Route patterns accept only word characters and hyphens in the client ID. Other paths get 404 NOT_FOUND "No such API route."
- Unexpected server errors return 500 with a generic message ("Something went wrong. Try again.") and no internal details.
- API responses are sent with cache-control: no-store.

## Known issues

- TODO-VERIFY: client list and profile access is not limited by role. Every role sees every client, and the code does not say whether this is intended.
- The list has no pagination or server-side search. It loads all clients and filters in the browser.
- The search box placeholder says "Search by name, ID or city", but the filter also matches street, state, ZIP, account number and email.
- The profile page contains the address-change form, the approval controls and the history cards. These belong to CAP-ADDRESS and are not documented here.
- Not directly tested: the list page, filtering, the "To approve" switch, openRow and the profile facts. Only the effective address on the profile and the two API endpoints are exercised by tests.

## Sources

- `server/api.ts`
- `src/App.tsx`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
