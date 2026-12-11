---
id: CAP-SEARCH
title: Global search
description: A global search palette finds pages, clients and applications; the client and application lists also provide local text filters.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/components/Avatar.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The user opens the search palette from the top bar or with Cmd/Ctrl+K, and can close it with the same shortcut.
    criteria:
      - given: The palette is closed
        when: The user selects Search or presses Cmd+K or Ctrl+K
        then: The search palette opens.
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K
        then: The palette closes.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
            - onKeyDown
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The palette offers shortcuts to Clients, Account opening and New account application independently of record loading.
    criteria:
      - given: The palette is open and the query is empty
        when: Client and application records are loading, loaded or unavailable
        then: The Go to group contains Clients, Account opening and New account application.
      - given: The palette is open
        when: The user enters a query that does not match a page shortcut
        then: That shortcut is not shown.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - SearchPalette
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The palette reloads clients and applications whenever it opens.
    criteria:
      - given: The palette is closed
        when: The user opens it
        then: The system requests the client list and application list and adds the returned records to the searchable results.
      - given: The palette has been closed after a previous search
        when: The user opens it again
        then: The system requests both lists again and starts with an empty query.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The palette filters results as the user types, matching every query word without regard to case or word order.
    criteria:
      - given: A palette result has a title, subtitle and search text
        when: The user types words separated by whitespace
        then: The result remains visible only if every word occurs as a substring in the combined searchable text, ignoring case; the words may appear in any order.
      - given: Client records are loaded
        when: The user searches
        then: A client can match by name, client ID, account number, email or formatted effective address.
      - given: Application records are loaded
        when: The user searches
        then: An application can match by applicant name, application ID, email, account type or account number.
      - given: No page or loaded record matches the query
        when: Record loading has completed successfully
        then: The palette displays a no-match message containing the query.
      - given: No page matches the query and records are still loading
        when: The user views the results area
        then: The palette displays a loading message.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - PAGES
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The palette groups matching pages, clients and applications and identifies each result.
    criteria:
      - given: Matching results exist in multiple categories
        when: The user views the palette
        then: Results appear under Go to, Clients and Applications headings in that order; empty groups are not shown.
      - given: A result is visible
        when: The user inspects it
        then: A page shows an icon; a client or application shows initials and its record ID.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
            - Result
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records awaiting action with a dot and explains the marker in its footer.
    criteria:
      - given: A client has a pending address change or an application has submitted status
        when: That record appears in the palette
        then: Its result displays a waiting-for-someone dot.
      - given: The palette is open
        when: The user views its footer
        then: The dot is explained as Waiting for someone.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - Result
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/address.ts
          symbols:
            - isPending
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The user moves through palette results and opens or dismisses the palette with the keyboard while focus stays in the search input.
    criteria:
      - given: The palette has results
        when: The user presses Up or Down
        then: The highlighted result moves and wraps at either end; it is scrolled into view.
      - given: A result is highlighted
        when: The user presses Enter
        then: The system navigates to that result and closes the palette.
      - given: The palette is open
        when: The user presses Escape or Tab
        then: Escape dismisses the palette; Tab leaves focus in the search input.
      - given: The palette is open
        when: The user changes the query
        then: The first matching result becomes highlighted.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - open
            - activeIndex
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The user selects palette results with the mouse or dismisses the palette from its backdrop.
    criteria:
      - given: The palette displays results
        when: The user moves the pointer over a result
        then: That result becomes highlighted.
      - given: A result is visible
        when: The user clicks it
        then: The system navigates to the result and closes the palette.
      - given: The palette is open
        when: The user clicks inside the palette or on its backdrop
        then: A click inside does not move focus away from the search input; a click on the backdrop dismisses the palette.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onOptionMouseMove
            - open
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system restores focus after dismissal and moves it to main content after opening a result.
    criteria:
      - given: The user opens the palette from a focused element that remains connected
        when: The user dismisses it without navigating
        then: Focus returns to that element.
      - given: The palette is open
        when: The user opens a result
        then: Focus moves to the main content.
      - given: The element that opened the palette is no longer connected
        when: The user dismisses the palette
        then: Focus moves to the Search button.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
            - returnFocusTo
            - mainRef
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The palette reports a record-loading failure while keeping matching page shortcuts usable.
    criteria:
      - given: Either the client list or application list request fails
        when: The palette displays matching page shortcuts
        then: The shortcuts remain usable and the palette says clients and applications could not be loaded.
      - given: Record loading fails and no page shortcut matches the query
        when: The user views the results area
        then: The palette displays a record-loading error instead of a no-match message.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - PAGES
        - path: src/api/client.ts
          symbols:
            - api
            - request
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog, combobox and result options to assistive technology.
    criteria:
      - given: The palette opens
        when: A user inspects its accessibility semantics
        then: It is a modal dialog named Search with an automatically focused combobox named Search clients and applications.
      - given: The palette has results
        when: The highlighted result changes
        then: The combobox identifies the active option in the Results listbox and the option exposes its selected state.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - activeIndex
            - activeResult
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: Nonempty client and application lists provide a search box, waiting filter and result count.
    criteria:
      - given: The client or application list has loaded at least one record
        when: The user views its toolbar
        then: It shows a text filter, All and waiting choices, and a count of displayed records; the waiting choice shows its count when greater than zero.
      - given: The list filter contains text
        when: The user selects Clear search
        then: The text is cleared and focus returns to the search box.
      - given: The user has narrowed a list
        when: The toolbar count is displayed
        then: It reports the number shown out of the total; otherwise it reports the total.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B13
    description: The client and application lists filter already loaded rows and offer a way to reset an empty result.
    criteria:
      - given: The client list is loaded
        when: The user enters filter words or selects To approve
        then: The displayed rows match all query words against name, client ID, account number, email and formatted effective address, and the waiting filter restricts rows to clients with a pending change.
      - given: The application list is loaded
        when: The user enters filter words or selects In review
        then: The displayed rows match all query words against applicant name, application ID, email and account type, and the waiting filter restricts rows to submitted applications.
      - given: A nonempty list has no rows matching its active filters
        when: The user selects Show all clients or Show all applications
        then: The query and waiting filter are cleared and focus returns to the list search box.
      - given: A list filter is in use
        when: The user changes the query or waiting choice
        then: The system filters the rows already loaded in the browser rather than requesting a new list.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - loadClients
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
            - ListToolbar
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
---

# Global search

A global search palette finds pages, clients and applications; the client and application lists also provide local text filters.

## Purpose

Users search for a page or record and open it directly. They can also narrow the client and application lists to find records or work awaiting review.

## Behaviors

### CAP-SEARCH-B01: The user opens the search palette from the top bar or with Cmd/Ctrl+K, and can close it with the same shortcut.

- **Given** The palette is closed, **when** The user selects Search or presses Cmd+K or Ctrl+K, **then** The search palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `onKeyDown`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application independently of record loading.

- **Given** The palette is open and the query is empty, **when** Client and application records are loading, loaded or unavailable, **then** The Go to group contains Clients, Account opening and New account application..
- **Given** The palette is open, **when** The user enters a query that does not match a page shortcut, **then** That shortcut is not shown..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B03: The palette reloads clients and applications whenever it opens.

- **Given** The palette is closed, **when** The user opens it, **then** The system requests the client list and application list and adds the returned records to the searchable results..
- **Given** The palette has been closed after a previous search, **when** The user opens it again, **then** The system requests both lists again and starts with an empty query..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types, matching every query word without regard to case or word order.

- **Given** A palette result has a title, subtitle and search text, **when** The user types words separated by whitespace, **then** The result remains visible only if every word occurs as a substring in the combined searchable text, ignoring case; the words may appear in any order..
- **Given** Client records are loaded, **when** The user searches, **then** A client can match by name, client ID, account number, email or formatted effective address..
- **Given** Application records are loaded, **when** The user searches, **then** An application can match by applicant name, application ID, email, account type or account number..
- **Given** No page or loaded record matches the query, **when** Record loading has completed successfully, **then** The palette displays a no-match message containing the query..
- **Given** No page matches the query and records are still loading, **when** The user views the results area, **then** The palette displays a loading message..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`), `src/components/ListToolbar.tsx` (`matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups matching pages, clients and applications and identifies each result.

- **Given** Matching results exist in multiple categories, **when** The user views the palette, **then** Results appear under Go to, Clients and Applications headings in that order; empty groups are not shown..
- **Given** A result is visible, **when** The user inspects it, **then** A page shows an icon; a client or application shows initials and its record ID..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`, `Result`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records awaiting action with a dot and explains the marker in its footer.

- **Given** A client has a pending address change or an application has submitted status, **when** That record appears in the palette, **then** Its result displays a waiting-for-someone dot..
- **Given** The palette is open, **when** The user views its footer, **then** The dot is explained as Waiting for someone..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`), `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`), `src/api/contract.ts` (`ClientSummary`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-SEARCH-B07: The user moves through palette results and opens or dismisses the palette with the keyboard while focus stays in the search input.

- **Given** The palette has results, **when** The user presses Up or Down, **then** The highlighted result moves and wraps at either end; it is scrolled into view..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The system navigates to that result and closes the palette..
- **Given** The palette is open, **when** The user presses Escape or Tab, **then** Escape dismisses the palette; Tab leaves focus in the search input..
- **Given** The palette is open, **when** The user changes the query, **then** The first matching result becomes highlighted..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: The user selects palette results with the mouse or dismisses the palette from its backdrop.

- **Given** The palette displays results, **when** The user moves the pointer over a result, **then** That result becomes highlighted..
- **Given** A result is visible, **when** The user clicks it, **then** The system navigates to the result and closes the palette..
- **Given** The palette is open, **when** The user clicks inside the palette or on its backdrop, **then** A click inside does not move focus away from the search input; a click on the backdrop dismisses the palette..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B09: The system restores focus after dismissal and moves it to main content after opening a result.

- **Given** The user opens the palette from a focused element that remains connected, **when** The user dismisses it without navigating, **then** Focus returns to that element..
- **Given** The palette is open, **when** The user opens a result, **then** Focus moves to the main content..
- **Given** The element that opened the palette is no longer connected, **when** The user dismisses the palette, **then** Focus moves to the Search button..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`, `open`)

Tests: none yet

### CAP-SEARCH-B10: The palette reports a record-loading failure while keeping matching page shortcuts usable.

- **Given** Either the client list or application list request fails, **when** The palette displays matching page shortcuts, **then** The shortcuts remain usable and the palette says clients and applications could not be loaded..
- **Given** Record loading fails and no page shortcut matches the query, **when** The user views the results area, **then** The palette displays a record-loading error instead of a no-match message..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog, combobox and result options to assistive technology.

- **Given** The palette opens, **when** A user inspects its accessibility semantics, **then** It is a modal dialog named Search with an automatically focused combobox named Search clients and applications..
- **Given** The palette has results, **when** The highlighted result changes, **then** The combobox identifies the active option in the Results listbox and the option exposes its selected state..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B12: Nonempty client and application lists provide a search box, waiting filter and result count.

- **Given** The client or application list has loaded at least one record, **when** The user views its toolbar, **then** It shows a text filter, All and waiting choices, and a count of displayed records; the waiting choice shows its count when greater than zero..
- **Given** The list filter contains text, **when** The user selects Clear search, **then** The text is cleared and focus returns to the search box..
- **Given** The user has narrowed a list, **when** The toolbar count is displayed, **then** It reports the number shown out of the total; otherwise it reports the total..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The client and application lists filter already loaded rows and offer a way to reset an empty result.

- **Given** The client list is loaded, **when** The user enters filter words or selects To approve, **then** The displayed rows match all query words against name, client ID, account number, email and formatted effective address, and the waiting filter restricts rows to clients with a pending change..
- **Given** The application list is loaded, **when** The user enters filter words or selects In review, **then** The displayed rows match all query words against applicant name, application ID, email and account type, and the waiting filter restricts rows to submitted applications..
- **Given** A nonempty list has no rows matching its active filters, **when** The user selects Show all clients or Show all applications, **then** The query and waiting filter are cleared and focus returns to the list search box..
- **Given** A list filter is in use, **when** The user changes the query or waiting choice, **then** The system filters the rows already loaded in the browser rather than requesting a new list..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

## Business rules

- Matching is case-insensitive: every whitespace-separated query word must be a substring of the combined searchable values, in any order.
- Palette search includes page shortcuts plus the clients and applications returned by both list requests. The two record lists are loaded together.
- A client is marked as waiting when its list entry has a pending address-change status; an application is marked as waiting when its status is SUBMITTED.
- The client list's To approve filter and the application list's In review filter combine with their text filters.
- The application list's text filter does not search account numbers, although the global palette does.
- Page shortcuts are offered regardless of the selected role; access to the destination is determined by that page.

## Workflows

### Find and open a page or record

1. Select Search or press Cmd/Ctrl+K.
2. Type search words and inspect the grouped results.
3. Use the pointer or arrow keys to select a result, then click it or press Enter.
4. The palette closes and the selected destination opens.

### Filter a list

1. Open Clients or Account opening.
2. Enter search words and optionally select To approve or In review.
3. Open a matching record, or clear the search and waiting filter to show all rows.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pendingChangeStatus where an address change is waiting. |
| GET | `/api/applications` | Returns applications in newest-first order. |

## Security

- The client and application list endpoints do not check an actor or role; the global palette requests both lists for any selected role.
- The app uses a selectable demo role rather than login. The palette does not restrict the New account application shortcut by role.

## Known issues

- No supplied test directly covers the palette, its keyboard and focus behavior, or the list filtering controls.
- If either list request fails, the palette discards both record results and shows only matching page shortcuts.
- The palette loads both complete lists on every opening; there is no server-side search or pagination in these endpoints.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
