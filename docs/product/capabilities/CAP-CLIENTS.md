---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse all clients, filter the list, see which clients have an address change waiting for approval, and open a client profile with the client's details and current mailing address.
sources:
  - server/api.ts
  - src/App.tsx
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
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients in a table with name and email, client ID, account number and account type, mailing address, and address-change status.
    criteria:
      - given: The API returns clients
        when: The user opens /clients (or /)
        then: Each client is a row with an avatar, the client name as a link, the email, the client ID, the account number with its account type label, the street line with 'city, state ZIP' under it, and an address-change cell.
      - given: A client has an address change waiting for approval
        when: The list renders
        then: The address-change cell shows the 'Awaiting approval' badge and the row is marked as needing a person.
      - given: A client has no address change waiting
        when: The list renders
        then: The address-change cell shows 'None open'.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/Icon.tsx
          symbols:
            - Icon
            - ICONS
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/api/client.ts
          symbols:
            - api
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The system shows a summary strip above the client table with the number of clients and the states they are in, the address changes to approve, and the clients with no open changes.
    criteria:
      - given: Clients are loaded
        when: The list renders
        then: The strip shows 'Clients' with the total and the note 'In N state(s)', counting distinct states of the effective addresses.
      - given: Some clients have a pending change
        when: The list renders
        then: "'Address changes to approve' shows that count and is highlighted as needing a person. The note is 'Waiting for you' for a Supervising Principal and 'With the Supervising Principal' for other roles."
      - given: No client has a pending change
        when: The list renders
        then: "'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the total client count."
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
      - given: One client has a pending address change
        when: The clients page renders
        then: The subtitle reads '1 address change needs approval. The current address stays in effect until then.'
      - given: Several clients have pending changes
        when: The clients page renders
        then: The subtitle uses 'changes need' with the count.
      - given: No pending changes
        when: The clients page renders
        then: The subtitle reads 'Open a client to view or change their mailing address.'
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
      - given: The list is loaded
        when: The user types words into 'Filter clients'
        then: Only clients whose name, ID, account number, email or full address contain every word (case-insensitive) stay in the table.
      - given: A filter hides some rows
        when: The list renders
        then: The count reads 'X of Y clients'. Without a filter it reads 'N clients' or '1 client'.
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
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B05
    description: The system lets the user switch the list between all clients and only clients with an address change to approve, and shows the number waiting on the switch.
    criteria:
      - given: The list is loaded
        when: The user presses 'To approve'
        then: Only clients with a pending address change are shown, and the button shows the count of waiting clients when it is above zero.
      - given: "'To approve' is on"
        when: The user presses 'All'
        then: All clients that match the search text are shown again.
      - given: The switch and the search text are both set
        when: The list renders
        then: A row must pass both to show.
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
    description: The system shows an empty state when the filters hide every row, with a button that resets them.
    criteria:
      - given: The search text matches no client
        when: The list renders
        then: The table is hidden and the 'No clients match' empty state shows 'Try a name, a client ID or a city.'
      - given: "'To approve' is on, the search is empty and nothing is pending"
        when: The list renders
        then: The empty state is titled 'Nothing to approve' and says 'No address change is waiting for approval.'
      - given: An empty filter result is shown
        when: The user presses 'Show all clients'
        then: The search text and the switch are reset and focus moves to the search box.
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
      - given: The API returns no clients
        when: The clients page renders
        then: The 'No clients yet' empty state shows 'A client shows up here once Operations approves their account application.'
      - given: No clients exist and the user is acting as Advisor
        when: The empty state renders
        then: A 'Start new application' link to /applications/new is shown.
      - given: No clients exist and the user is not acting as Advisor
        when: The empty state renders
        then: No action link is shown.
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
        when: The clients page renders
        then: A status region labelled 'Loading clients' with placeholder blocks shows under the header.
      - given: The list request fails
        when: The clients page renders
        then: An error notice with the error message shows and no summary or table is shown.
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
            - api
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B09
    description: The system opens a client profile when the user clicks the client's name or anywhere on the client's row.
    criteria:
      - given: The client table is shown
        when: The user clicks the client name link
        then: The app goes to /clients/<id> without a full page load.
      - given: The client table is shown
        when: The user clicks an empty part of a row
        then: The app goes to /clients/<id>.
      - given: A row
        when: The user clicks with Cmd, Ctrl, Shift or Alt held, uses a non-primary button, clicks a link, button, input, select, textarea or label in the row, or has text selected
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
        - path: src/App.tsx
          symbols:
            - Page
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B10
    description: The system shows a client profile with the client's ID, account number, account type, email and the date the client joined.
    criteria:
      - given: A client exists
        when: The user opens /clients/<id>
        then: The header shows the avatar and name, with Client ID, Account, Account type (as its label), Email and Client since.
      - given: The client has an openedAt timestamp
        when: The profile renders
        then: "'Client since' shows it as a medium date in the viewer's time zone."
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/format.ts
          symbols:
            - formatDate
        - path: src/domain/types.ts
          symbols:
            - Client
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The system shows the client's current effective mailing address on the profile. A change that is still waiting does not replace it.
    criteria:
      - given: A client has an effective address
        when: The profile opens
        then: The 'Mailing address' card shows the address as 'line1, city, state ZIP'.
      - given: The client has a change that is not effective yet
        when: The profile renders
        then: The old address stays shown, with a note that change <id> is waiting for approval and the address stays in effect until then.
      - given: A pending change gets approved
        when: The profile reloads its data
        then: The card shows the newly effective address.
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
            - AddressChangeStatus
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-CLIENTS-B12
    description: The system lists the client's address changes on the profile under 'Address changes', newest first, with a count, and shows an empty state when there are none.
    criteria:
      - given: A client has address changes
        when: The profile opens
        then: Each change is an article named 'Address change <id>', the newest first, and a count of changes sits next to the 'Address changes' heading.
      - given: A client has no address changes
        when: The profile opens
        then: The 'No address changes yet' empty state is shown and there is no count.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/contract.ts
          symbols:
            - ClientView
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B13
    description: The system shows a loading placeholder while a client profile loads, and an error with a way back when the client cannot be loaded.
    criteria:
      - given: The client request is in flight
        when: The profile page renders
        then: A status region labelled 'Loading client…' with placeholder blocks is shown.
      - given: The client ID does not exist or the request fails
        when: The profile page renders
        then: An error notice shows the API message and a 'Back to clients' link goes to /clients.
      - given: The user goes from one client to another
        when: The client ID changes
        then: The old client's data is not shown and the loading state appears until the new data arrives.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B14
    description: The system returns all clients from GET /api/clients, and adds pendingChangeStatus to each client that has an address change waiting for approval.
    criteria:
      - given: A client has an address change in PENDING_PRINCIPAL_APPROVAL
        when: A caller requests GET /api/clients
        then: That client has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL' and the response has status 200.
      - given: A client has no pending change, for example after a same-state change
        when: A caller requests GET /api/clients
        then: That client has no pendingChangeStatus.
      - given: The data file does not exist yet and several requests arrive together
        when: They call GET /api/clients or GET /api/applications
        then: All answer 200.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
        - path: src/domain/address.ts
          symbols:
            - isPending
        - path: src/domain/types.ts
          symbols:
            - Db
            - AddressChangeStatus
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
      - given: A client exists
        when: A caller requests GET /api/clients/<id>
        then: The response is 200 with the client and the client's address changes, newest first.
      - given: The ID matches no client
        when: A caller requests GET /api/clients/C-9999
        then: The response is 404 with error code NOT_FOUND and the message 'Client not found.'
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
        - path: src/domain/types.ts
          symbols:
            - Client
            - AddressChange
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
---

# Client list and profile

Users browse all clients, filter the list, see which clients have an address change waiting for approval, and open a client profile with the client's details and current mailing address.

## Purpose

Advisors, Supervising Principals and Operations staff use this area to find a client and see where each client stands. It also shows who has an address change waiting for approval, and it opens the profile that holds the client's details and current mailing address.

## Behaviors

### CAP-CLIENTS-B01: The system lists all clients in a table with name and email, client ID, account number and account type, mailing address, and address-change status.

- **Given** The API returns clients, **when** The user opens /clients (or /), **then** Each client is a row with an avatar, the client name as a link, the email, the client ID, the account number with its account type label, the street line with 'city, state ZIP' under it, and an address-change cell..
- **Given** A client has an address change waiting for approval, **when** The list renders, **then** The address-change cell shows the 'Awaiting approval' badge and the row is marked as needing a person..
- **Given** A client has no address change waiting, **when** The list renders, **then** The address-change cell shows 'None open'..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Avatar.tsx` (`Avatar`), `src/components/Icon.tsx` (`Icon`, `ICONS`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/api/client.ts` (`api`)

Tests: none yet

### CAP-CLIENTS-B02: The system shows a summary strip above the client table with the number of clients and the states they are in, the address changes to approve, and the clients with no open changes.

- **Given** Clients are loaded, **when** The list renders, **then** The strip shows 'Clients' with the total and the note 'In N state(s)', counting distinct states of the effective addresses..
- **Given** Some clients have a pending change, **when** The list renders, **then** 'Address changes to approve' shows that count and is highlighted as needing a person. The note is 'Waiting for you' for a Supervising Principal and 'With the Supervising Principal' for other roles..
- **Given** No client has a pending change, **when** The list renders, **then** 'Address changes to approve' shows 0 with the note 'Nothing is waiting', and 'No open changes' equals the total client count..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B03: The system writes the page subtitle from the number of address changes waiting for approval.

- **Given** One client has a pending address change, **when** The clients page renders, **then** The subtitle reads '1 address change needs approval. The current address stays in effect until then.'.
- **Given** Several clients have pending changes, **when** The clients page renders, **then** The subtitle uses 'changes need' with the count..
- **Given** No pending changes, **when** The clients page renders, **then** The subtitle reads 'Open a client to view or change their mailing address.'.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B04: The system filters the loaded client rows by a search text. Every word typed must appear in the client's name, ID, account number, email or formatted address.

- **Given** The list is loaded, **when** The user types words into 'Filter clients', **then** Only clients whose name, ID, account number, email or full address contain every word (case-insensitive) stay in the table..
- **Given** A filter hides some rows, **when** The list renders, **then** The count reads 'X of Y clients'. Without a filter it reads 'N clients' or '1 client'..
- **Given** The search box has text, **when** The user clicks 'Clear search', **then** The text is cleared and focus returns to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-CLIENTS-B05: The system lets the user switch the list between all clients and only clients with an address change to approve, and shows the number waiting on the switch.

- **Given** The list is loaded, **when** The user presses 'To approve', **then** Only clients with a pending address change are shown, and the button shows the count of waiting clients when it is above zero..
- **Given** 'To approve' is on, **when** The user presses 'All', **then** All clients that match the search text are shown again..
- **Given** The switch and the search text are both set, **when** The list renders, **then** A row must pass both to show..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`)

Tests: none yet

### CAP-CLIENTS-B06: The system shows an empty state when the filters hide every row, with a button that resets them.

- **Given** The search text matches no client, **when** The list renders, **then** The table is hidden and the 'No clients match' empty state shows 'Try a name, a client ID or a city.'.
- **Given** 'To approve' is on, the search is empty and nothing is pending, **when** The list renders, **then** The empty state is titled 'Nothing to approve' and says 'No address change is waiting for approval.'.
- **Given** An empty filter result is shown, **when** The user presses 'Show all clients', **then** The search text and the switch are reset and focus moves to the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B07: The system shows an empty state when there are no clients, and offers an Advisor a way to start an application.

- **Given** The API returns no clients, **when** The clients page renders, **then** The 'No clients yet' empty state shows 'A client shows up here once Operations approves their account application.'.
- **Given** No clients exist and the user is acting as Advisor, **when** The empty state renders, **then** A 'Start new application' link to /applications/new is shown..
- **Given** No clients exist and the user is not acting as Advisor, **when** The empty state renders, **then** No action link is shown..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B08: The system shows a loading placeholder while the client list loads and an error notice if it cannot load.

- **Given** The list request is in flight, **when** The clients page renders, **then** A status region labelled 'Loading clients' with placeholder blocks shows under the header..
- **Given** The list request fails, **when** The clients page renders, **then** An error notice with the error message shows and no summary or table is shown..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`ListLoading`, `Placeholder`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`ApiError`, `api`)

Tests: none yet

### CAP-CLIENTS-B09: The system opens a client profile when the user clicks the client's name or anywhere on the client's row.

- **Given** The client table is shown, **when** The user clicks the client name link, **then** The app goes to /clients/<id> without a full page load..
- **Given** The client table is shown, **when** The user clicks an empty part of a row, **then** The app goes to /clients/<id>..
- **Given** A row, **when** The user clicks with Cmd, Ctrl, Shift or Alt held, uses a non-primary button, clicks a link, button, input, select, textarea or label in the row, or has text selected, **then** The row does not navigate by itself..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/router.tsx` (`Link`, `navigate`), `src/App.tsx` (`Page`)

Tests: none yet

### CAP-CLIENTS-B10: The system shows a client profile with the client's ID, account number, account type, email and the date the client joined.

- **Given** A client exists, **when** The user opens /clients/<id>, **then** The header shows the avatar and name, with Client ID, Account, Account type (as its label), Email and Client since..
- **Given** The client has an openedAt timestamp, **when** The profile renders, **then** 'Client since' shows it as a medium date in the viewer's time zone..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`), `src/domain/types.ts` (`Client`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B11: The system shows the client's current effective mailing address on the profile. A change that is still waiting does not replace it.

- **Given** A client has an effective address, **when** The profile opens, **then** The 'Mailing address' card shows the address as 'line1, city, state ZIP'..
- **Given** The client has a change that is not effective yet, **when** The profile renders, **then** The old address stays shown, with a note that change <id> is waiting for approval and the address stays in effect until then..
- **Given** A pending change gets approved, **when** The profile reloads its data, **then** The card shows the newly effective address..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`), `src/domain/types.ts` (`Client`, `AddressChange`, `AddressChangeStatus`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B12: The system lists the client's address changes on the profile under 'Address changes', newest first, with a count, and shows an empty state when there are none.

- **Given** A client has address changes, **when** The profile opens, **then** Each change is an article named 'Address change <id>', the newest first, and a count of changes sits next to the 'Address changes' heading..
- **Given** A client has no address changes, **when** The profile opens, **then** The 'No address changes yet' empty state is shown and there is no count..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/PageState.tsx` (`EmptyState`), `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B13: The system shows a loading placeholder while a client profile loads, and an error with a way back when the client cannot be loaded.

- **Given** The client request is in flight, **when** The profile page renders, **then** A status region labelled 'Loading client…' with placeholder blocks is shown..
- **Given** The client ID does not exist or the request fails, **when** The profile page renders, **then** An error notice shows the API message and a 'Back to clients' link goes to /clients..
- **Given** The user goes from one client to another, **when** The client ID changes, **then** The old client's data is not shown and the loading state appears until the new data arrives..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `ApiError`)

Tests: none yet

### CAP-CLIENTS-B14: The system returns all clients from GET /api/clients, and adds pendingChangeStatus to each client that has an address change waiting for approval.

- **Given** A client has an address change in PENDING_PRINCIPAL_APPROVAL, **when** A caller requests GET /api/clients, **then** That client has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL' and the response has status 200..
- **Given** A client has no pending change, for example after a same-state change, **when** A caller requests GET /api/clients, **then** That client has no pendingChangeStatus..
- **Given** The data file does not exist yet and several requests arrive together, **when** They call GET /api/clients or GET /api/applications, **then** All answer 200..

Code: `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/domain/address.ts` (`isPending`), `src/domain/types.ts` (`Db`, `AddressChangeStatus`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B15: The system returns one client and that client's address changes, newest first, from GET /api/clients/:id, and answers 404 for an unknown client.

- **Given** A client exists, **when** A caller requests GET /api/clients/<id>, **then** The response is 200 with the client and the client's address changes, newest first..
- **Given** The ID matches no client, **when** A caller requests GET /api/clients/C-9999, **then** The response is 404 with error code NOT_FOUND and the message 'Client not found.'.

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ClientView`, `ApiErrorBody`), `src/domain/types.ts` (`Client`, `AddressChange`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

## Business rules

- An address change counts as waiting when its status is not EFFECTIVE. Today the only waiting status is PENDING_PRINCIPAL_APPROVAL.
- The list marks a client as pending by status from its waiting change. The list API gives each client at most one pendingChangeStatus.
- The list search and the 'To approve' switch work only on the rows already loaded in the browser. They make no new request.
- Search matching ignores case and requires every whitespace-separated word to appear somewhere in the searched values.
- The summary counts distinct state codes from clients' effective addresses. 'No open changes' is the client count minus the pending count.
- The profile shows the effective address. A pending change never replaces it until it is approved.
- A client's address changes are returned newest first.
- The route / shows the clients page, and the Clients nav item is active for / and for /clients/...
- Orange (needs-person) styling on the summary and rows appears only when something is waiting for a person.

## Workflows

### Find a client and open the profile

1. The user opens /clients and the list loads.
2. The user types words into 'Filter clients' or presses 'To approve' to narrow the rows.
3. The user clicks the client name or the row.
4. The app goes to /clients/<id> and loads the client and their address changes.
5. The profile shows the client's facts, the current mailing address and the list of address changes.

### See what is waiting for approval

1. The user opens /clients.
2. The subtitle and the 'Address changes to approve' figure show how many changes are waiting.
3. The user presses 'To approve' to show only clients with a waiting change, each with an 'Awaiting approval' badge.
4. The user opens a row to see the change on the client's profile.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists all clients. Each client with a waiting address change also has pendingChangeStatus. |
| GET | `/api/clients/:id` | Returns { client, addressChanges } with changes newest first. Answers 404 NOT_FOUND for an unknown client. |

## Security

- The app has no login. Both read endpoints need no actor and return data to any caller.
- The browser sends no actor on these reads. The role picker only changes what the UI offers, such as the Advisor action in the empty state and the summary wording.
- The :id route segment only matches letters, digits, underscore and hyphen. The browser client URL-encodes IDs.
- Unexpected server errors return a generic INTERNAL message and not the error details.

## Known issues

- TODO-VERIFY: ClientPage also holds the address-change form and approval card. Those belong to CAP-ADDRESS, and only the profile header, address card and change list are documented here.
- The page compares the role directly (actor.role === 'SUPERVISING_PRINCIPAL') to choose the summary note on ClientsPage, which AGENTS.md says not to do in pages.
- The list has no paging or sorting. Rows follow the stored order and all clients are loaded at once.
- The list page loads once per visit. It does not refresh when the role changes or another user changes data.

## Sources

- `server/api.ts`
- `src/App.tsx`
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
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
