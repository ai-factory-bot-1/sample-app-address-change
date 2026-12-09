---
id: CAP-CLIENTS
title: Client list and profile
description: Users browse and filter clients and see which have an address change waiting for approval. A client page shows the profile, current mailing address, email address and histories of address and email changes.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/Toast.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients through the API. A client that has an address change waiting for approval carries that change's status as pendingChangeStatus.
    criteria:
      - given: A client has an address change with status PENDING_PRINCIPAL_APPROVAL
        when: A caller requests GET /api/clients
        then: The response is 200 and that client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A client has no address change waiting for approval, for example after a same-state change that took effect at once
        when: A caller requests GET /api/clients
        then: That client has no pendingChangeStatus.
      - given: The data file does not exist yet and several requests arrive together
        when: The requests call the list routes
        then: All of them answer 200.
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
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The client list page shows a summary strip with the number of clients (and how many states they are in), the number of address changes to approve, and the number of clients with no open change.
    criteria:
      - given: The clients have loaded and two clients have a pending change
        when: The user opens the client list
        then: The strip shows Clients with the total and 'In N states', Address changes to approve with 2, and No open changes with the total minus 2.
      - given: No change is waiting
        when: The user opens the client list
        then: The approval figure is 0 with the note 'Nothing is waiting' and it is not drawn as needing a person.
      - given: A change is waiting and the user acts as Supervising Principal
        when: The user views the strip
        then: The approval note reads 'Waiting for you'. For other roles it reads 'With the Supervising Principal'.
      - given: A change is waiting
        when: The page header renders
        then: The subtitle says how many address changes need approval and that the current address stays in effect until then. Otherwise it says 'Open a client to view or change their mailing address.'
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
    description: The client list is a table with the client name and current email, client ID, account number and account type, mailing address, and the status of the open address change.
    criteria:
      - given: Clients are loaded
        when: The table renders
        then: Each row shows an avatar with initials, the name as a link, the current email or 'No email address', the client ID, the account number with the account type label, street and 'city, state ZIP', and a chevron.
      - given: A client has a pending address change
        when: The row renders
        then: The row is marked as needing a person and the Address change column shows an 'Awaiting approval' badge.
      - given: A client has no pending address change
        when: The row renders
        then: The Address change column shows 'None open'.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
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
    description: The user filters the client list with a search box and an All / To approve switch. Both only narrow the rows already loaded in the page.
    criteria:
      - given: The client list is shown
        when: The user types words in 'Filter clients'
        then: Only clients whose name, client ID, account number, email or formatted address contain every word (case-insensitive) stay in the table.
      - given: The user turns on 'To approve'
        when: The list re-renders
        then: Only clients with a pendingChangeStatus are shown. The button shows the pending count when it is above zero.
      - given: A filter is active
        when: The toolbar renders
        then: The count reads 'X of Y clients'. With no filter it reads 'N client(s)'.
      - given: The search box has text
        when: The user clicks 'Clear search'
        then: The text is cleared and focus returns to the search box.
      - given: A filter matches no client
        when: The list renders
        then: An empty state appears ('Nothing to approve' if only the switch is on, else 'No clients match') with a 'Show all clients' button that clears both filters and focuses the search box.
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
    description: The client list shows a loading placeholder while loading, an error notice if loading fails, and an empty state when there are no clients.
    criteria:
      - given: The list request is in progress
        when: The page renders
        then: A placeholder with the status label 'Loading clients' is shown.
      - given: The list request fails
        when: The page renders
        then: An error notice shows the error message.
      - given: There are no clients and the user acts as Advisor
        when: The page renders
        then: The empty state 'No clients yet' offers a 'Start new application' link.
      - given: There are no clients and the user is not an Advisor
        when: The page renders
        then: The empty state 'No clients yet' appears without the link.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - EmptyState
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
  - id: CAP-CLIENTS-B06
    description: The user opens a client from the list by clicking the name link or anywhere on the row.
    criteria:
      - given: The client table is shown
        when: The user clicks a row outside any link or control
        then: The app navigates to /clients/{id}.
      - given: The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, or has text selected
        when: The user clicks the row
        then: The row does not navigate.
      - given: The user clicks the name link
        when: The click happens
        then: The link handles it and goes to /clients/{id}.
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
  - id: CAP-CLIENTS-B07
    description: The system returns one client with their address and email changes, newest first, through the API, and answers 404 when the client does not exist.
    criteria:
      - given: A client exists
        when: A caller requests GET /api/clients/{id}
        then: The response is 200 with client, addressChanges and emailChanges, with each change list newest first.
      - given: No client has the ID
        when: A caller requests GET /api/clients/C-9999
        then: The response is 404 with error code NOT_FOUND.
      - given: A client was just created by approving an application
        when: A caller requests GET /api/clients/C-1005
        then: The response is 200.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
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
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-CLIENTS-B08
    description: The client page shows a profile header with the avatar, name, client ID, account number, account type, current email and the date the client was opened ('Client since').
    criteria:
      - given: A client loads
        when: The page renders
        then: The header shows the avatar, the name as the page heading, and Client ID, Account, Account type label, Email and Client since. Email shows the current address or 'No email address'.
      - given: A client has an openedAt timestamp
        when: The page renders
        then: "'Client since' shows it as a medium date in the viewer's time zone."
      - given: The path is /clients/{id}
        when: The page renders
        then: A breadcrumb links back to Clients.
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
  - id: CAP-CLIENTS-B09
    description: The client page shows the current mailing address in a card, and a note when an address change is waiting for approval.
    criteria:
      - given: A client loads
        when: The page renders
        then: The Mailing address card shows the effective address as 'street, city, state ZIP' (element with test id effective-address).
      - given: The client has a pending change
        when: The page renders
        then: A note says 'Change {id} is waiting for approval. This address stays in effect until then.' and the shown address is still the old one.
      - given: The client has no pending change
        when: The page renders
        then: No waiting note is shown.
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
    description: The client page lists the client's address changes, newest first, each as a card with its status, steps, old and new address, flagged tax documents and history.
    criteria:
      - given: The client has address changes
        when: The page renders
        then: The 'Address changes' section shows a count and one article named 'Address change {id}' per change, newest first.
      - given: A change is a move to another state and waiting
        when: Its card renders
        then: The title is 'Move to another state', the badge is 'Awaiting approval', the Principal approval step is current, and the tax documents that may be affected are listed.
      - given: A change is a same-state change
        when: Its card renders
        then: The title is 'Same-state change', there is no approval step, and 'In effect' reads 'No approval needed'.
      - given: A change is stored
        when: Its card renders
        then: It shows Was and New addresses, who requested it and when, and the audit history oldest first with the actor and role (System for system events).
      - given: The client has no address changes
        when: The page renders
        then: The empty state 'No address changes yet' is shown.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
            - approverLabel
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/domain/address.ts
          symbols:
            - isPending
            - approverRole
            - formatAddress
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AuditEvent
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B11
    description: The client page shows a loading placeholder while it loads, and an error with a way back when the client cannot be loaded.
    criteria:
      - given: The client request is in progress
        when: The page renders
        then: A placeholder with the status label 'Loading client…' is shown.
      - given: The client does not exist or the request fails
        when: The page renders
        then: An error notice shows the message and a 'Back to clients' link to /clients.
      - given: The user moves from one client page to another
        when: The ID changes
        then: The old data is dropped and the loading placeholder shows until the new client loads.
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
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B12
    description: An Advisor can set a client's email address after validating and confirming it.
    criteria:
      - given: The user acts as Advisor and the client has an email address or no email address
        when: The user enters a valid address and selects 'Change email'
        then: A confirmation states the trimmed address that will become the client's email and says the change takes effect at once.
      - given: The Advisor enters an invalid email value
        when: The user selects 'Change email'
        then: "'Enter a valid email address' appears next to the field and no change is saved."
      - given: The confirmation is open
        when: The Advisor selects 'Cancel' or presses Escape
        then: The confirmation closes without saving.
      - given: The confirmation is open
        when: The Advisor selects 'Confirm email change' and the request succeeds
        then: The current email changes immediately, without an approval step or a message to the client. The page shows the toast 'Email updated' and the notice 'The new email address is effective.'
      - given: The submitted address equals the current address
        when: The server handles the confirmed change
        then: It returns a validation error for email, 'Enter a different email address.', and saves no change.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - EmailSection
        - path: src/domain/accountOpening.ts
          symbols:
            - emailSchema
        - path: src/components/Field.tsx
          symbols:
            - Field
            - describedBy
            - useFocusFirstError
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: server/api.ts
          symbols:
            - createApi
            - emailBodySchema
            - clientView
        - path: src/components/Toast.tsx
          symbols:
            - useToast
      tests:
        - path: server/api.test.ts
          name: changes, records and removes an email; only Advisors may
    provenance: inferred
  - id: CAP-CLIENTS-B13
    description: An Advisor can confirm removal of a client's email address and add another address later.
    criteria:
      - given: The user acts as Advisor and the client has an email address
        when: The user selects 'Remove email'
        then: A confirmation says the client will be left with no email address.
      - given: The removal confirmation is open
        when: The Advisor selects 'Confirm email removal' and the request succeeds
        then: The address is removed immediately without an approval step or a message to the client. The page shows 'No email address', the toast 'Email removed' and the notice 'The email address was removed.'
      - given: A client's email has been removed
        when: The client list is loaded
        then: The client's row shows 'No email address', not the removed address.
      - given: The client has no email address
        when: An Advisor enters and confirms a valid new address
        then: The new address becomes the client's current email.
      - given: The client has no email address
        when: An Advisor requests removal through the API
        then: The request returns a validation error for email, 'The client has no email address.', and saves no change.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - EmailSection
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/components/Toast.tsx
          symbols:
            - useToast
      tests:
        - path: server/api.test.ts
          name: changes, records and removes an email; only Advisors may
    provenance: inferred
  - id: CAP-CLIENTS-B14
    description: The system restricts email changes and removals to the Advisor role.
    criteria:
      - given: The acting role is not Advisor
        when: The client page renders
        then: The email form is replaced by 'Only an Advisor can change a client's email. Switch to Advisor in the top bar.'
      - given: A caller with a valid non-Advisor actor requests an email change or removal
        when: The server handles the request
        then: It returns 403 before validating the email and saves no change.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - EmailSection
        - path: src/components/PageState.tsx
          symbols:
            - Locked
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - emailBodySchema
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests:
        - path: server/api.test.ts
          name: changes, records and removes an email; only Advisors may
    provenance: inferred
  - id: CAP-CLIENTS-B15
    description: The client page shows an append-only history of email changes and removals, newest first.
    criteria:
      - given: An email change or removal succeeds
        when: The history is recorded
        then: A record contains the client, actor name and role, time, old value and new value. An empty value represents no email address.
      - given: A client has email history
        when: The client page renders
        then: The Email history section shows records newest first, labelled 'Email changed' or 'Email removed', with time, old and new values, actor and role. Empty values display as 'No email address'.
      - given: A client has no email changes
        when: The client page renders
        then: The Email history section shows 'No email changes yet.'
      - given: An email history record exists
        when: A user uses the app's email actions
        then: There is no action to edit or remove that record.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/domain/types.ts
          symbols:
            - EmailChange
            - Db
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - EmailSection
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: server/api.test.ts
          name: changes, records and removes an email; only Advisors may
    provenance: inferred
---

# Client list and profile

Users browse and filter clients and see which have an address change waiting for approval. A client page shows the profile, current mailing address, email address and histories of address and email changes.

## Purpose

Advisors, Supervising Principals and Operations use it to find clients and see their current contact details and change histories. Advisors can set or remove a client's email address.

## Behaviors

### CAP-CLIENTS-B01: The system lists all clients through the API. A client that has an address change waiting for approval carries that change's status as pendingChangeStatus.

- **Given** A client has an address change with status PENDING_PRINCIPAL_APPROVAL, **when** A caller requests GET /api/clients, **then** The response is 200 and that client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A client has no address change waiting for approval, for example after a same-state change that took effect at once, **when** A caller requests GET /api/clients, **then** That client has no pendingChangeStatus..
- **Given** The data file does not exist yet and several requests arrive together, **when** The requests call the list routes, **then** All of them answer 200..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/api/client.ts` (`api`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-CLIENTS-B02: The client list page shows a summary strip with the number of clients (and how many states they are in), the number of address changes to approve, and the number of clients with no open change.

- **Given** The clients have loaded and two clients have a pending change, **when** The user opens the client list, **then** The strip shows Clients with the total and 'In N states', Address changes to approve with 2, and No open changes with the total minus 2..
- **Given** No change is waiting, **when** The user opens the client list, **then** The approval figure is 0 with the note 'Nothing is waiting' and it is not drawn as needing a person..
- **Given** A change is waiting and the user acts as Supervising Principal, **when** The user views the strip, **then** The approval note reads 'Waiting for you'. For other roles it reads 'With the Supervising Principal'..
- **Given** A change is waiting, **when** The page header renders, **then** The subtitle says how many address changes need approval and that the current address stays in effect until then. Otherwise it says 'Open a client to view or change their mailing address.'.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-CLIENTS-B03: The client list is a table with the client name and current email, client ID, account number and account type, mailing address, and the status of the open address change.

- **Given** Clients are loaded, **when** The table renders, **then** Each row shows an avatar with initials, the name as a link, the current email or 'No email address', the client ID, the account number with the account type label, street and 'city, state ZIP', and a chevron..
- **Given** A client has a pending address change, **when** The row renders, **then** The row is marked as needing a person and the Address change column shows an 'Awaiting approval' badge..
- **Given** A client has no pending address change, **when** The row renders, **then** The Address change column shows 'None open'..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/Avatar.tsx` (`Avatar`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-CLIENTS-B04: The user filters the client list with a search box and an All / To approve switch. Both only narrow the rows already loaded in the page.

- **Given** The client list is shown, **when** The user types words in 'Filter clients', **then** Only clients whose name, client ID, account number, email or formatted address contain every word (case-insensitive) stay in the table..
- **Given** The user turns on 'To approve', **when** The list re-renders, **then** Only clients with a pendingChangeStatus are shown. The button shows the pending count when it is above zero..
- **Given** A filter is active, **when** The toolbar renders, **then** The count reads 'X of Y clients'. With no filter it reads 'N client(s)'..
- **Given** The search box has text, **when** The user clicks 'Clear search', **then** The text is cleared and focus returns to the search box..
- **Given** A filter matches no client, **when** The list renders, **then** An empty state appears ('Nothing to approve' if only the switch is on, else 'No clients match') with a 'Show all clients' button that clears both filters and focuses the search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-CLIENTS-B05: The client list shows a loading placeholder while loading, an error notice if loading fails, and an empty state when there are no clients.

- **Given** The list request is in progress, **when** The page renders, **then** A placeholder with the status label 'Loading clients' is shown..
- **Given** The list request fails, **when** The page renders, **then** An error notice shows the error message..
- **Given** There are no clients and the user acts as Advisor, **when** The page renders, **then** The empty state 'No clients yet' offers a 'Start new application' link..
- **Given** There are no clients and the user is not an Advisor, **when** The page renders, **then** The empty state 'No clients yet' appears without the link..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`ApiError`, `api`)

Tests: none yet

### CAP-CLIENTS-B06: The user opens a client from the list by clicking the name link or anywhere on the row.

- **Given** The client table is shown, **when** The user clicks a row outside any link or control, **then** The app navigates to /clients/{id}..
- **Given** The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, or has text selected, **when** The user clicks the row, **then** The row does not navigate..
- **Given** The user clicks the name link, **when** The click happens, **then** The link handles it and goes to /clients/{id}..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ClientsPage.tsx` (`ClientsPage`)

Tests: none yet

### CAP-CLIENTS-B07: The system returns one client with their address and email changes, newest first, through the API, and answers 404 when the client does not exist.

- **Given** A client exists, **when** A caller requests GET /api/clients/{id}, **then** The response is 200 with client, addressChanges and emailChanges, with each change list newest first..
- **Given** No client has the ID, **when** A caller requests GET /api/clients/C-9999, **then** The response is 404 with error code NOT_FOUND..
- **Given** A client was just created by approving an application, **when** A caller requests GET /api/clients/C-1005, **then** The response is 200..

Code: `server/api.ts` (`createApi`, `clientView`, `STATUS`), `src/api/contract.ts` (`ClientView`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-CLIENTS-B08: The client page shows a profile header with the avatar, name, client ID, account number, account type, current email and the date the client was opened ('Client since').

- **Given** A client loads, **when** The page renders, **then** The header shows the avatar, the name as the page heading, and Client ID, Account, Account type label, Email and Client since. Email shows the current address or 'No email address'..
- **Given** A client has an openedAt timestamp, **when** The page renders, **then** 'Client since' shows it as a medium date in the viewer's time zone..
- **Given** The path is /clients/{id}, **when** The page renders, **then** A breadcrumb links back to Clients..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/Avatar.tsx` (`Avatar`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDate`), `src/domain/types.ts` (`Client`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B09: The client page shows the current mailing address in a card, and a note when an address change is waiting for approval.

- **Given** A client loads, **when** The page renders, **then** The Mailing address card shows the effective address as 'street, city, state ZIP' (element with test id effective-address)..
- **Given** The client has a pending change, **when** The page renders, **then** A note says 'Change {id} is waiting for approval. This address stays in effect until then.' and the shown address is still the old one..
- **Given** The client has no pending change, **when** The page renders, **then** No waiting note is shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/domain/address.ts` (`formatAddress`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-CLIENTS-B10: The client page lists the client's address changes, newest first, each as a card with its status, steps, old and new address, flagged tax documents and history.

- **Given** The client has address changes, **when** The page renders, **then** The 'Address changes' section shows a count and one article named 'Address change {id}' per change, newest first..
- **Given** A change is a move to another state and waiting, **when** Its card renders, **then** The title is 'Move to another state', the badge is 'Awaiting approval', the Principal approval step is current, and the tax documents that may be affected are listed..
- **Given** A change is a same-state change, **when** Its card renders, **then** The title is 'Same-state change', there is no approval step, and 'In effect' reads 'No approval needed'..
- **Given** A change is stored, **when** Its card renders, **then** It shows Was and New addresses, who requested it and when, and the audit history oldest first with the actor and role (System for system events)..
- **Given** The client has no address changes, **when** The page renders, **then** The empty state 'No address changes yet' is shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`, `approverLabel`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`EmptyState`), `src/domain/address.ts` (`isPending`, `approverRole`, `formatAddress`), `src/domain/types.ts` (`AddressChange`, `AuditEvent`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-CLIENTS-B11: The client page shows a loading placeholder while it loads, and an error with a way back when the client cannot be loaded.

- **Given** The client request is in progress, **when** The page renders, **then** A placeholder with the status label 'Loading client…' is shown..
- **Given** The client does not exist or the request fails, **when** The page renders, **then** An error notice shows the message and a 'Back to clients' link to /clients..
- **Given** The user moves from one client page to another, **when** The ID changes, **then** The old data is dropped and the loading placeholder shows until the new client loads..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/api/useResource.ts` (`useResource`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-CLIENTS-B12: An Advisor can set a client's email address after validating and confirming it.

- **Given** The user acts as Advisor and the client has an email address or no email address, **when** The user enters a valid address and selects 'Change email', **then** A confirmation states the trimmed address that will become the client's email and says the change takes effect at once..
- **Given** The Advisor enters an invalid email value, **when** The user selects 'Change email', **then** 'Enter a valid email address' appears next to the field and no change is saved..
- **Given** The confirmation is open, **when** The Advisor selects 'Cancel' or presses Escape, **then** The confirmation closes without saving..
- **Given** The confirmation is open, **when** The Advisor selects 'Confirm email change' and the request succeeds, **then** The current email changes immediately, without an approval step or a message to the client. The page shows the toast 'Email updated' and the notice 'The new email address is effective.'.
- **Given** The submitted address equals the current address, **when** The server handles the confirmed change, **then** It returns a validation error for email, 'Enter a different email address.', and saves no change..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `EmailSection`), `src/domain/accountOpening.ts` (`emailSchema`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`api`, `ApiError`), `server/api.ts` (`createApi`, `emailBodySchema`, `clientView`), `src/components/Toast.tsx` (`useToast`)

Tests: `server/api.test.ts`: "changes, records and removes an email; only Advisors may"

### CAP-CLIENTS-B13: An Advisor can confirm removal of a client's email address and add another address later.

- **Given** The user acts as Advisor and the client has an email address, **when** The user selects 'Remove email', **then** A confirmation says the client will be left with no email address..
- **Given** The removal confirmation is open, **when** The Advisor selects 'Confirm email removal' and the request succeeds, **then** The address is removed immediately without an approval step or a message to the client. The page shows 'No email address', the toast 'Email removed' and the notice 'The email address was removed.'.
- **Given** A client's email has been removed, **when** The client list is loaded, **then** The client's row shows 'No email address', not the removed address..
- **Given** The client has no email address, **when** An Advisor enters and confirms a valid new address, **then** The new address becomes the client's current email..
- **Given** The client has no email address, **when** An Advisor requests removal through the API, **then** The request returns a validation error for email, 'The client has no email address.', and saves no change..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `EmailSection`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `server/api.ts` (`createApi`, `clientView`), `src/api/client.ts` (`api`), `src/components/Toast.tsx` (`useToast`)

Tests: `server/api.test.ts`: "changes, records and removes an email; only Advisors may"

### CAP-CLIENTS-B14: The system restricts email changes and removals to the Advisor role.

- **Given** The acting role is not Advisor, **when** The client page renders, **then** The email form is replaced by 'Only an Advisor can change a client's email. Switch to Advisor in the top bar.'.
- **Given** A caller with a valid non-Advisor actor requests an email change or removal, **when** The server handles the request, **then** It returns 403 before validating the email and saves no change..

Code: `src/pages/ClientPage.tsx` (`EmailSection`), `src/components/PageState.tsx` (`Locked`), `server/api.ts` (`createApi`, `readActor`, `emailBodySchema`), `src/domain/roles.ts` (`requireRole`)

Tests: `server/api.test.ts`: "changes, records and removes an email; only Advisors may"

### CAP-CLIENTS-B15: The client page shows an append-only history of email changes and removals, newest first.

- **Given** An email change or removal succeeds, **when** The history is recorded, **then** A record contains the client, actor name and role, time, old value and new value. An empty value represents no email address..
- **Given** A client has email history, **when** The client page renders, **then** The Email history section shows records newest first, labelled 'Email changed' or 'Email removed', with time, old and new values, actor and role. Empty values display as 'No email address'..
- **Given** A client has no email changes, **when** The client page renders, **then** The Email history section shows 'No email changes yet.'.
- **Given** An email history record exists, **when** A user uses the app's email actions, **then** There is no action to edit or remove that record..

Code: `server/api.ts` (`createApi`, `clientView`), `src/domain/types.ts` (`EmailChange`, `Db`), `src/api/contract.ts` (`ClientView`), `src/pages/ClientPage.tsx` (`EmailSection`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/format.ts` (`formatDateTime`)

Tests: `server/api.test.ts`: "changes, records and removes an email; only Advisors may"

## Business rules

- A client counts as having a waiting change when it has an address change whose status is not EFFECTIVE (isPending). Today that status is PENDING_PRINCIPAL_APPROVAL.
- pendingChangeStatus is added to the list only for clients with a pending change.
- Address and email changes in a client view are returned newest first.
- Only an Advisor can set or remove a client's email address. The server checks the role before validating the email.
- An email must pass emailSchema. The client page trims the entered value before validation and submission.
- An email equal to the current value is rejected. Removing an email when none is on file is also rejected.
- An email change or removal takes effect immediately. The app sends no message to the client and has no approval step for it.
- Each successful email change appends a record of the actor, time, old value and new value. An empty string represents no email address.
- List filtering is client-side. Every word typed must appear in the row's text, ignoring case.
- The 'No open changes' count is the number of clients minus the number with a pending change.
- The 'In N states' note counts distinct states across the clients' effective addresses.
- The 'To approve' count and row highlight (orange) mean a person needs to act. Orange shows only when the count is above zero.
- The page shows account type labels from ACCOUNT_TYPE_LABELS (Individual brokerage, Traditional IRA, Roth IRA).

## Workflows

### Find and open a client

1. The user opens /clients (or /).
2. The page loads the list and shows the summary strip and the table.
3. The user types a search or turns on 'To approve' to narrow the rows.
4. The user clicks the name or the row.
5. The client page loads the client and their address and email changes.

### Read a client's address history

1. The user opens /clients/{id}.
2. The profile header and the current mailing address show.
3. If a change is waiting, a note says the address stays in effect until approval.
4. The user reads the change cards, newest first, for status, steps, addresses, flagged documents and history.

### Set or remove a client's email

1. An Advisor opens the client page.
2. To set an email, the Advisor enters an address and selects 'Change email'. To remove the current address, the Advisor selects 'Remove email'.
3. The page validates an entered address and shows a confirmation describing the change or removal.
4. The Advisor confirms. The server checks the role and value, updates the client and appends an email history record.
5. The page shows the current email or 'No email address', a success notice and the updated history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists clients. Each carries pendingChangeStatus when an address change awaits approval. |
| GET | `/api/clients/:id` | Returns one client and their address and email changes, each newest first. Answers 404 NOT_FOUND for an unknown ID. |
| POST | `/api/clients/:id/email` | Body { actor, email }, where email is a valid address or null for removal. Advisor only. Returns 200 with the updated client view, or 400, 403 or 404. |

## Security

- There is no login. The acting role is chosen in the top bar, and the two read routes do not check a role, so anyone who can reach the server can read all clients.
- The email write route checks for the Advisor role, but trusts the actor name and role supplied in the request body.
- The confirmation is enforced by the client page, not by the email API.
- Client IDs in the path are matched with [\w-]+ and URL-encoded by the browser client.
- Responses from the API plugin are sent with cache-control no-store.
- Unexpected server errors return a generic 500 message and are not shown to the user in detail.

## Known issues

- The client list has no pagination. It loads and filters every client in the browser.
- ClientsPage compares actor.role to 'SUPERVISING_PRINCIPAL' directly to choose the 'Waiting for you' note. AGENTS.md says pages should ask the domain who may act.
- ClientPage shows any load failure (404 or other) with the server's message and the same 'Back to clients' link. It does not tell them apart.
- The History component keys events by array index. This is fine because history is append-only.
- TODO-VERIFY: the seed data (seed/db.json) is not in the files given, so the exact seed clients and their states could not be checked.
- The client page also holds the address-change form and the approval button. They belong to CAP-ADDRESS and are not described here.
- The email API does not require proof of confirmation; a caller can submit a change directly.
- TODO-VERIFY: UI and end-to-end test coverage for email confirmation, history and the no-email display.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/Toast.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
