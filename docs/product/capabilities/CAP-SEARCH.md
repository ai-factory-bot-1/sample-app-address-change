---
id: CAP-SEARCH
title: Global search
description: Search for pages, clients and applications from a palette, or filter the loaded client and application lists.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The user opens and closes the search palette from the top bar or with a keyboard shortcut.
    criteria:
      - given: The palette is closed
        when: The user selects Search or presses Cmd+K or Ctrl+K
        then: The palette opens and the search input receives focus.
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
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The palette offers shortcuts to Clients, Account opening and New account application.
    criteria:
      - given: The palette is open with an empty query
        when: Records are loading, loaded or fail to load
        then: The three page shortcuts are available under Go to.
      - given: A page shortcut matches the query
        when: The user opens it
        then: The user navigates to its page.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - SearchPalette
            - open
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The palette requests all clients and applications each time it opens.
    criteria:
      - given: The user opens the palette
        when: Both record requests succeed
        then: The palette includes the returned clients and applications alongside the page shortcuts.
      - given: The palette has been closed
        when: The user opens it again
        then: The system requests both lists again.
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
    description: The palette filters results as the user types, matching every query word without regard to case or order.
    criteria:
      - given: The palette contains page and record results
        when: The user types multiple words
        then: A result remains if every word occurs somewhere in its title, subtitle or search text, ignoring case.
      - given: A client result
        when: The user searches
        then: The name, client ID, account number, email and formatted effective address are searchable.
      - given: An application result
        when: The user searches
        then: The applicant name, application ID, email, account type label and any account number are searchable.
      - given: A page shortcut
        when: The user searches
        then: Its title, subtitle and configured search terms are searchable.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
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
    description: The palette groups and identifies matching pages, clients and applications.
    criteria:
      - given: Matching results exist in multiple categories
        when: The palette displays them
        then: It shows the nonempty groups in Go to, Clients, Applications order.
      - given: A matching result is displayed
        when: The user examines it
        then: A page shows an icon; a client or application shows initials and its record ID.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - Result
            - PAGES
            - loadRecords
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records waiting for a person with a dot.
    criteria:
      - given: A client has a pending address change or an application is submitted
        when: The matching record appears in the palette
        then: It has a waiting indicator, explained in the footer as 'Waiting for someone'.
      - given: A client has no pending address change or an application is approved
        when: The matching record appears in the palette
        then: That record has no waiting indicator.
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
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The user navigates and opens palette results with the keyboard while focus stays in the search input.
    criteria:
      - given: The palette has results
        when: The user presses Up or Down
        then: The highlight moves through the results, wraps at the ends and is kept in view.
      - given: A result is highlighted
        when: The user presses Enter
        then: The result opens and the palette closes.
      - given: The palette is open
        when: The user presses Tab or Escape
        then: Tab keeps focus in the palette input; Escape dismisses the palette.
      - given: The palette is open with a highlighted result
        when: The user changes the query
        then: The highlight resets to the first matching result.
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
    description: The user selects palette results with the pointer or dismisses the palette using its backdrop.
    criteria:
      - given: The palette has results
        when: The user moves the pointer over a result and clicks it
        then: The result is highlighted, its destination opens and the palette closes.
      - given: The palette is open
        when: The user clicks inside it outside the input
        then: The click does not take focus away from the search input.
      - given: The palette is open
        when: The user clicks the backdrop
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
    description: The system restores focus appropriately when the palette closes.
    criteria:
      - given: The user opens a palette result
        when: The palette closes
        then: Focus moves to the main content.
      - given: The user dismisses the palette without opening a result
        when: The previously focused element is still connected
        then: Focus returns to that element; otherwise it returns to the Search button.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The palette reports record-loading failure while retaining matching page shortcuts.
    criteria:
      - given: Either the client or application request fails
        when: The palette has matching page shortcuts
        then: The user can still open those pages and sees a message that clients and applications could not be loaded.
      - given: Either record request fails
        when: The query matches no page shortcut
        then: The palette reports that clients and applications could not be loaded.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - PAGES
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog, combobox and result list to assistive technology.
    criteria:
      - given: The palette is open
        when: The user inspects its accessibility roles
        then: It is a modal dialog named Search with a combobox named Search clients and applications and a listbox named Results.
      - given: The palette has results
        when: The highlighted result changes
        then: The combobox identifies the active option and the option exposes its selected state.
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
    description: The client and application lists provide search, waiting filters and result counts.
    criteria:
      - given: A nonempty client or application list has loaded
        when: The user views its toolbar
        then: It shows a text filter, All and waiting switches, and the displayed result count; the waiting switch shows a count when greater than zero.
      - given: The user has entered a list query
        when: The user selects Clear search
        then: The query clears and focus returns to the filter input.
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
    description: The user filters the loaded client and application rows by text and waiting status.
    criteria:
      - given: The client list has loaded
        when: The user types in Filter clients
        then: Rows match all query words against client name, ID, account number, email and formatted effective address, ignoring case.
      - given: The application list has loaded
        when: The user types in Filter applications
        then: Rows match all query words against applicant name, application ID, email and account type label, ignoring case.
      - given: A list has loaded
        when: The user selects To approve for clients or In review for applications
        then: Only rows waiting for approval remain, further narrowed by any text query.
      - given: Filters leave no matching rows
        when: The user selects Show all clients or Show all applications
        then: The query and waiting filter clear, all rows return and focus moves to the filter input.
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
            - ListToolbar
            - matchesQuery
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B14
    description: The palette reports loading or an unmatched query when it has no visible results.
    criteria:
      - given: Records are still loading and the query matches no page shortcut
        when: The user views the palette
        then: It displays Loading.
      - given: Records loaded successfully and the query matches no result
        when: The user views the palette
        then: It displays a message that nothing matches the query.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
      tests: []
    provenance: inferred
---

# Global search

Search for pages, clients and applications from a palette, or filter the loaded client and application lists.

## Purpose

Users find and open pages or records across the workstation, or narrow a list to the records they need.

## Behaviors

### CAP-SEARCH-B01: The user opens and closes the search palette from the top bar or with a keyboard shortcut.

- **Given** The palette is closed, **when** The user selects Search or presses Cmd+K or Ctrl+K, **then** The palette opens and the search input receives focus..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`, `closeSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application.

- **Given** The palette is open with an empty query, **when** Records are loading, loaded or fail to load, **then** The three page shortcuts are available under Go to..
- **Given** A page shortcut matches the query, **when** The user opens it, **then** The user navigates to its page..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B03: The palette requests all clients and applications each time it opens.

- **Given** The user opens the palette, **when** Both record requests succeed, **then** The palette includes the returned clients and applications alongside the page shortcuts..
- **Given** The palette has been closed, **when** The user opens it again, **then** The system requests both lists again..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types, matching every query word without regard to case or order.

- **Given** The palette contains page and record results, **when** The user types multiple words, **then** A result remains if every word occurs somewhere in its title, subtitle or search text, ignoring case..
- **Given** A client result, **when** The user searches, **then** The name, client ID, account number, email and formatted effective address are searchable..
- **Given** An application result, **when** The user searches, **then** The applicant name, application ID, email, account type label and any account number are searchable..
- **Given** A page shortcut, **when** The user searches, **then** Its title, subtitle and configured search terms are searchable..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`), `src/components/ListToolbar.tsx` (`matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups and identifies matching pages, clients and applications.

- **Given** Matching results exist in multiple categories, **when** The palette displays them, **then** It shows the nonempty groups in Go to, Clients, Applications order..
- **Given** A matching result is displayed, **when** The user examines it, **then** A page shows an icon; a client or application shows initials and its record ID..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`, `loadRecords`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records waiting for a person with a dot.

- **Given** A client has a pending address change or an application is submitted, **when** The matching record appears in the palette, **then** It has a waiting indicator, explained in the footer as 'Waiting for someone'..
- **Given** A client has no pending address change or an application is approved, **when** The matching record appears in the palette, **then** That record has no waiting indicator..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`)

Tests: none yet

### CAP-SEARCH-B07: The user navigates and opens palette results with the keyboard while focus stays in the search input.

- **Given** The palette has results, **when** The user presses Up or Down, **then** The highlight moves through the results, wraps at the ends and is kept in view..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The result opens and the palette closes..
- **Given** The palette is open, **when** The user presses Tab or Escape, **then** Tab keeps focus in the palette input; Escape dismisses the palette..
- **Given** The palette is open with a highlighted result, **when** The user changes the query, **then** The highlight resets to the first matching result..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: The user selects palette results with the pointer or dismisses the palette using its backdrop.

- **Given** The palette has results, **when** The user moves the pointer over a result and clicks it, **then** The result is highlighted, its destination opens and the palette closes..
- **Given** The palette is open, **when** The user clicks inside it outside the input, **then** The click does not take focus away from the search input..
- **Given** The palette is open, **when** The user clicks the backdrop, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system restores focus appropriately when the palette closes.

- **Given** The user opens a palette result, **when** The palette closes, **then** Focus moves to the main content..
- **Given** The user dismisses the palette without opening a result, **when** The previously focused element is still connected, **then** Focus returns to that element; otherwise it returns to the Search button..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`, `open`)

Tests: none yet

### CAP-SEARCH-B10: The palette reports record-loading failure while retaining matching page shortcuts.

- **Given** Either the client or application request fails, **when** The palette has matching page shortcuts, **then** The user can still open those pages and sees a message that clients and applications could not be loaded..
- **Given** Either record request fails, **when** The query matches no page shortcut, **then** The palette reports that clients and applications could not be loaded..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog, combobox and result list to assistive technology.

- **Given** The palette is open, **when** The user inspects its accessibility roles, **then** It is a modal dialog named Search with a combobox named Search clients and applications and a listbox named Results..
- **Given** The palette has results, **when** The highlighted result changes, **then** The combobox identifies the active option and the option exposes its selected state..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B12: The client and application lists provide search, waiting filters and result counts.

- **Given** A nonempty client or application list has loaded, **when** The user views its toolbar, **then** It shows a text filter, All and waiting switches, and the displayed result count; the waiting switch shows a count when greater than zero..
- **Given** The user has entered a list query, **when** The user selects Clear search, **then** The query clears and focus returns to the filter input..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The user filters the loaded client and application rows by text and waiting status.

- **Given** The client list has loaded, **when** The user types in Filter clients, **then** Rows match all query words against client name, ID, account number, email and formatted effective address, ignoring case..
- **Given** The application list has loaded, **when** The user types in Filter applications, **then** Rows match all query words against applicant name, application ID, email and account type label, ignoring case..
- **Given** A list has loaded, **when** The user selects To approve for clients or In review for applications, **then** Only rows waiting for approval remain, further narrowed by any text query..
- **Given** Filters leave no matching rows, **when** The user selects Show all clients or Show all applications, **then** The query and waiting filter clear, all rows return and focus moves to the filter input..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B14: The palette reports loading or an unmatched query when it has no visible results.

- **Given** Records are still loading and the query matches no page shortcut, **when** The user views the palette, **then** It displays Loading..
- **Given** Records loaded successfully and the query matches no result, **when** The user views the palette, **then** It displays a message that nothing matches the query..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

## Business rules

- Search words are whitespace-separated, matched as case-insensitive substrings, and must all occur somewhere in the combined searchable values.
- Palette record results are loaded together on each opening; list filters operate on rows already loaded by their respective pages.
- A client result is marked waiting when it has a pending address-change status; an application result is marked waiting when its status is SUBMITTED.
- The client waiting filter shows clients with a pending address-change status. The application waiting filter shows submitted applications.
- The client list searches account number and effective address; the application list searches account type but not account number. Palette application search includes an account number when present.
- Page shortcuts remain searchable even if record loading fails.

## Workflows

### Find and open a page or record

1. Select Search or press Cmd+K or Ctrl+K.
2. Type search words to narrow the page, client and application results.
3. Use the arrow keys and Enter, or click a result, to open it.
4. Alternatively, dismiss the palette with Escape, the shortcut or the backdrop.

### Filter a list

1. Open Clients or Account opening and wait for the list to load.
2. Enter text and optionally select To approve or In review.
3. Open a matching row, or clear the filters to show all rows.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including a pending address-change status when applicable, for the palette and client list. |
| GET | `/api/applications` | Returns applications newest first for the palette and application list. |

## Security

- The client and application list endpoints do not check the acting role; the palette loads both lists regardless of the selected role.
- The New account application shortcut is visible regardless of role; the destination page restricts starting an application to an Advisor.

## Known issues

- The supplied tests do not directly cover palette or list-filter behavior.
- If either palette record request fails, neither set of record results is shown, even if the other request succeeds.
- The palette holds a snapshot until it is closed and reopened; it does not refresh records while open.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
