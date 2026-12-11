---
id: CAP-SEARCH
title: "CAP-SEARCH: Global search"
description: Search palette for navigating to pages, clients and applications, plus text filtering on the two record lists.
sources:
  - server/api.ts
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
behaviors:
  - id: CAP-SEARCH-B01
    description: Users open the search palette from the top bar or toggle it with Cmd/Ctrl+K.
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
            - SHORTCUT
            - openSearch
            - closeSearch
            - onKeyDown
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The palette offers shortcuts to Clients, Account opening and New account application.
    criteria:
      - given: The palette is open and its query is empty or matches a page shortcut
        when: Records are loading, have loaded or have failed to load
        then: The matching page shortcuts remain available.
      - given: A page shortcut is shown
        when: The user opens it
        then: Clients opens /clients, Account opening opens /applications, and New account application opens /applications/new.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - SearchPalette
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The palette requests the client and application lists each time it opens.
    criteria:
      - given: The palette is closed
        when: The user opens it
        then: The system requests both lists and adds their records to the results when both requests succeed.
      - given: Records change while the palette is closed
        when: The user opens the palette again
        then: The system requests both lists again rather than reusing the previous palette's records.
    evidence:
      code:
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The palette filters results as the user types using case-insensitive, all-word substring matching.
    criteria:
      - given: The palette contains page or record results
        when: The user types a query
        then: A result remains if every whitespace-separated query word occurs in its combined title, subtitle or search text, regardless of case or word order.
      - given: The palette contains results
        when: The query is empty or consists only of whitespace
        then: All available results match.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B14
    description: The palette searches record identifiers, contact and account details as well as displayed names.
    criteria:
      - given: Client records have loaded
        when: The user searches by client name, ID, account number, email or formatted effective address
        then: Clients whose combined search text matches the query appear.
      - given: Application records have loaded
        when: The user searches by applicant name, application ID, email, account type or available account number
        then: Applications whose combined search text matches the query appear.
      - given: Page shortcuts are available
        when: The user searches using a shortcut's title, subtitle or its additional search words
        then: Matching shortcuts appear.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - loadRecords
            - SearchPalette
            - Result
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The palette groups matching results by page, client and application, and identifies records by name and ID.
    criteria:
      - given: Matching results exist in multiple groups
        when: The palette displays them
        then: It shows the nonempty groups in Go to, Clients, Applications order; page results have icons, people have initials, and records show their IDs.
      - given: Client or application results are displayed
        when: The user reads a result
        then: A client shows its effective address and an application shows its account type as its subtitle.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
            - groups
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/Icon.tsx
          symbols:
            - Icon
            - ICONS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records waiting for a person with a dot and explains the marker in its footer.
    criteria:
      - given: A client has a pending address change or an application is submitted
        when: The record appears in the palette
        then: The result has a waiting dot, and the footer labels the dot 'Waiting for someone'.
      - given: A client has no pending address change or an application is approved
        when: The record appears in the palette
        then: Its result does not have a waiting dot.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
            - Result
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ApplicationsResponse
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: Users navigate and open palette results with the keyboard while focus stays in the search box.
    criteria:
      - given: The palette has results
        when: The user presses the up or down arrow
        then: The highlighted result changes, wraps at either end and is brought into view.
      - given: A result is highlighted
        when: The user presses Enter
        then: The palette opens that result.
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box.
      - given: A result other than the first is highlighted
        when: The user changes the query
        then: The first matching result becomes highlighted.
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - open
            - activeIndex
            - activeResult
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: Users highlight and open palette results with the mouse and dismiss the palette from its backdrop.
    criteria:
      - given: The palette has results
        when: The user moves the pointer over a result
        then: That result is highlighted.
      - given: A result is displayed
        when: The user clicks it
        then: The result opens and the palette closes.
      - given: The palette is open
        when: The user clicks inside it outside the input
        then: The click does not move focus away from the search box.
      - given: The palette is open
        when: The user clicks its backdrop
        then: The palette closes.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onOptionMouseMove
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system places focus appropriately after the palette closes.
    criteria:
      - given: The user opened the palette from a focused element
        when: The user dismisses it without navigating
        then: Focus returns to that element if it is still connected; otherwise it moves to the Search button.
      - given: The palette is open
        when: The user opens a result
        then: The palette closes and focus moves to the main content.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
            - mainRef
            - returnFocusTo
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The palette reports a failed record load and keeps matching page shortcuts usable.
    criteria:
      - given: Either the client or application list request fails
        when: The palette shows matching page shortcuts
        then: It reports that clients and applications could not be loaded and shows pages only.
      - given: Either record list request fails and no page shortcut matches the query
        when: The palette displays its empty state
        then: It reports that clients and applications could not be loaded.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
            - PAGES
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B15
    description: The palette reports loading or no matches when no result is available.
    criteria:
      - given: Record lists are still loading and no page shortcut matches
        when: The user views the results area
        then: It says 'Loading…'.
      - given: Record lists have loaded successfully
        when: No page or record matches the query
        then: The palette reports that nothing matches the query.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog, combobox and result list to assistive technology.
    criteria:
      - given: The palette opens
        when: A user inspects its accessible controls
        then: It is a modal dialog named 'Search' with an automatically focused combobox named 'Search clients and applications'.
      - given: The palette has matching results
        when: The user changes the highlighted result
        then: The combobox identifies the active option in the Results listbox, and that option is marked selected.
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
    description: The client and application lists provide a text filter, waiting switch and result count.
    criteria:
      - given: A nonempty client or application list has loaded
        when: The user views its toolbar
        then: It shows a text filter, All and waiting switches, and the number of results; the waiting switch shows its count when that count is greater than zero.
      - given: The toolbar filter contains text
        when: The user selects Clear search
        then: The text clears and focus returns to the filter.
      - given: The user changes a filter or waiting switch
        when: The number of shown rows differs from the total
        then: The toolbar shows the shown count and total count.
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
    description: The client and application lists filter already-loaded rows and offer a reset when nothing matches.
    criteria:
      - given: The client list has loaded
        when: The user filters by text or selects To approve
        then: The browser narrows rows using client name, ID, account number, email and formatted effective address, and optionally requires a pending address change.
      - given: The application list has loaded
        when: The user filters by text or selects In review
        then: The browser narrows rows using applicant first and last names, application ID, email and account type, and optionally requires submitted status.
      - given: A nonempty list has no rows matching its active filters
        when: The user selects Show all clients or Show all applications
        then: The text and waiting filters reset and focus returns to the list search box.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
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

# CAP-SEARCH: Global search

Search palette for navigating to pages, clients and applications, plus text filtering on the two record lists.

## Purpose

Users can find and open a page or record from anywhere in the app, or narrow the rows on the client and application lists.

## Behaviors

### CAP-SEARCH-B01: Users open the search palette from the top bar or toggle it with Cmd/Ctrl+K.

- **Given** The palette is closed, **when** The user selects Search or presses Cmd+K or Ctrl+K, **then** The search palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`, `closeSearch`, `onKeyDown`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application.

- **Given** The palette is open and its query is empty or matches a page shortcut, **when** Records are loading, have loaded or have failed to load, **then** The matching page shortcuts remain available..
- **Given** A page shortcut is shown, **when** The user opens it, **then** Clients opens /clients, Account opening opens /applications, and New account application opens /applications/new..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`, `open`)

Tests: none yet

### CAP-SEARCH-B03: The palette requests the client and application lists each time it opens.

- **Given** The palette is closed, **when** The user opens it, **then** The system requests both lists and adds their records to the results when both requests succeed..
- **Given** Records change while the palette is closed, **when** The user opens the palette again, **then** The system requests both lists again rather than reusing the previous palette's records..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types using case-insensitive, all-word substring matching.

- **Given** The palette contains page or record results, **when** The user types a query, **then** A result remains if every whitespace-separated query word occurs in its combined title, subtitle or search text, regardless of case or word order..
- **Given** The palette contains results, **when** The query is empty or consists only of whitespace, **then** All available results match..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B14: The palette searches record identifiers, contact and account details as well as displayed names.

- **Given** Client records have loaded, **when** The user searches by client name, ID, account number, email or formatted effective address, **then** Clients whose combined search text matches the query appear..
- **Given** Application records have loaded, **when** The user searches by applicant name, application ID, email, account type or available account number, **then** Applications whose combined search text matches the query appear..
- **Given** Page shortcuts are available, **when** The user searches using a shortcut's title, subtitle or its additional search words, **then** Matching shortcuts appear..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `loadRecords`, `SearchPalette`, `Result`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/domain/address.ts` (`formatAddress`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups matching results by page, client and application, and identifies records by name and ID.

- **Given** Matching results exist in multiple groups, **when** The palette displays them, **then** It shows the nonempty groups in Go to, Clients, Applications order; page results have icons, people have initials, and records show their IDs..
- **Given** Client or application results are displayed, **when** The user reads a result, **then** A client shows its effective address and an application shows its account type as its subtitle..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`, `groups`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`, `ICONS`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records waiting for a person with a dot and explains the marker in its footer.

- **Given** A client has a pending address change or an application is submitted, **when** The record appears in the palette, **then** The result has a waiting dot, and the footer labels the dot 'Waiting for someone'..
- **Given** A client has no pending address change or an application is approved, **when** The record appears in the palette, **then** Its result does not have a waiting dot..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`, `Result`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ApplicationsResponse`)

Tests: none yet

### CAP-SEARCH-B07: Users navigate and open palette results with the keyboard while focus stays in the search box.

- **Given** The palette has results, **when** The user presses the up or down arrow, **then** The highlighted result changes, wraps at either end and is brought into view..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The palette opens that result..
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box..
- **Given** A result other than the first is highlighted, **when** The user changes the query, **then** The first matching result becomes highlighted..
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B08: Users highlight and open palette results with the mouse and dismiss the palette from its backdrop.

- **Given** The palette has results, **when** The user moves the pointer over a result, **then** That result is highlighted..
- **Given** A result is displayed, **when** The user clicks it, **then** The result opens and the palette closes..
- **Given** The palette is open, **when** The user clicks inside it outside the input, **then** The click does not move focus away from the search box..
- **Given** The palette is open, **when** The user clicks its backdrop, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system places focus appropriately after the palette closes.

- **Given** The user opened the palette from a focused element, **when** The user dismisses it without navigating, **then** Focus returns to that element if it is still connected; otherwise it moves to the Search button..
- **Given** The palette is open, **when** The user opens a result, **then** The palette closes and focus moves to the main content..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `mainRef`, `returnFocusTo`), `src/components/SearchPalette.tsx` (`SearchPalette`, `open`)

Tests: none yet

### CAP-SEARCH-B10: The palette reports a failed record load and keeps matching page shortcuts usable.

- **Given** Either the client or application list request fails, **when** The palette shows matching page shortcuts, **then** It reports that clients and applications could not be loaded and shows pages only..
- **Given** Either record list request fails and no page shortcut matches the query, **when** The palette displays its empty state, **then** It reports that clients and applications could not be loaded..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`, `PAGES`)

Tests: none yet

### CAP-SEARCH-B15: The palette reports loading or no matches when no result is available.

- **Given** Record lists are still loading and no page shortcut matches, **when** The user views the results area, **then** It says 'Loading…'..
- **Given** Record lists have loaded successfully, **when** No page or record matches the query, **then** The palette reports that nothing matches the query..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog, combobox and result list to assistive technology.

- **Given** The palette opens, **when** A user inspects its accessible controls, **then** It is a modal dialog named 'Search' with an automatically focused combobox named 'Search clients and applications'..
- **Given** The palette has matching results, **when** The user changes the highlighted result, **then** The combobox identifies the active option in the Results listbox, and that option is marked selected..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B12: The client and application lists provide a text filter, waiting switch and result count.

- **Given** A nonempty client or application list has loaded, **when** The user views its toolbar, **then** It shows a text filter, All and waiting switches, and the number of results; the waiting switch shows its count when that count is greater than zero..
- **Given** The toolbar filter contains text, **when** The user selects Clear search, **then** The text clears and focus returns to the filter..
- **Given** The user changes a filter or waiting switch, **when** The number of shown rows differs from the total, **then** The toolbar shows the shown count and total count..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The client and application lists filter already-loaded rows and offer a reset when nothing matches.

- **Given** The client list has loaded, **when** The user filters by text or selects To approve, **then** The browser narrows rows using client name, ID, account number, email and formatted effective address, and optionally requires a pending address change..
- **Given** The application list has loaded, **when** The user filters by text or selects In review, **then** The browser narrows rows using applicant first and last names, application ID, email and account type, and optionally requires submitted status..
- **Given** A nonempty list has no rows matching its active filters, **when** The user selects Show all clients or Show all applications, **then** The text and waiting filters reset and focus returns to the list search box..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

## Business rules

- Search splits queries on whitespace and requires every nonempty word to be a case-insensitive substring of the combined searchable values. Words may match different values.
- The palette fetches both record lists together on each opening; it does not refresh them while it remains open.
- Page shortcuts are filtered by the same matching rule as records and are available independently of record loading.
- A client result is marked waiting when it has a pending change status; an application result is marked waiting when its status is SUBMITTED.
- List filters operate on loaded rows. The waiting switch can be combined with the text filter.

## Workflows

### Find and open a page or record

1. Open Search from the top bar or press Cmd/Ctrl+K.
2. Type words from the page or record, or browse the available results.
3. Use the arrow keys and Enter, or click a result, to open it.

### Filter a list

1. Open Clients or Account opening.
2. Enter search text and optionally select To approve or In review.
3. Clear the search or use the Show all action in the no-match state to reset filters.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pending address-change status where present, for palette and list filtering. |
| GET | `/api/applications` | Returns applications newest first for palette and list filtering. |

## Security

- The client and application list endpoints do not check an actor or role before returning records.
- The palette offers page shortcuts regardless of the selected role; access restrictions on destination actions are handled outside search.

## Known issues

- No supplied tests directly cover palette interaction, search matching or list filtering.
- If either record-list request fails, the palette shows no records from either list, even if the other request succeeded.

## Sources

- `server/api.ts`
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
