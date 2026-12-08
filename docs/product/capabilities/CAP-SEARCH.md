---
id: CAP-SEARCH
title: "CAP-SEARCH: Global search"
description: Search palette and local filters for finding pages, clients and applications.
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
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: Users open the search palette from the top bar or with Cmd/Ctrl+K, and the shortcut also closes it.
    criteria:
      - given: The search palette is closed
        when: The user clicks Search or presses Cmd+K or Ctrl+K
        then: The search palette opens.
      - given: The search palette is open
        when: The user presses Cmd+K or Ctrl+K
        then: The palette closes.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - SHORTCUT
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The palette offers shortcuts to Clients, Account opening and New account application independently of record loading.
    criteria:
      - given: The palette is open with an empty query
        when: Records are loading, loaded or unavailable
        then: The three page shortcuts are available.
      - given: A page shortcut is in the results
        when: The user opens it
        then: The corresponding page opens.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - SearchPalette
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The palette loads the client and application lists each time it opens.
    criteria:
      - given: The palette is closed
        when: The user opens it
        then: The system requests both client and application lists and adds the returned records to the search results.
      - given: The user closes and reopens the palette
        when: It opens again
        then: Both lists are requested again.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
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
    description: The palette filters results as the user types, matching every query word without regard to case or word order.
    criteria:
      - given: A palette result has searchable title, subtitle or text
        when: The user enters whitespace-separated words
        then: The result remains visible only if every word occurs somewhere in the combined searchable values, ignoring case.
      - given: The palette contains client and application records
        when: The user searches by a supported record value
        then: Clients match by name, ID, account number, email or formatted effective address; applications match by applicant name, application ID, email, account type or account number.
      - given: The palette contains page shortcuts
        when: The user searches by a shortcut's title, subtitle or configured search text
        then: Matching shortcuts appear alongside matching records.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - loadRecords
            - SearchPalette
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The palette groups results as Go to, Clients and Applications and identifies records by name and ID.
    criteria:
      - given: Results from multiple groups match
        when: The palette displays them
        then: The available groups appear in Go to, Clients, Applications order.
      - given: A page or person appears in the results
        when: The user views its row
        then: Pages show an icon; clients and applicants show initials and their record ID.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - Result
            - PAGES
            - loadRecords
            - SearchPalette
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records waiting for a person and explains the marker in its footer.
    criteria:
      - given: A client has a pending address change or an application is submitted
        when: The record appears in the palette
        then: Its row shows an orange dot, and the footer labels the dot 'Waiting for someone'.
      - given: A client has no pending address change or an application is approved
        when: The record appears in the palette
        then: Its row does not show the waiting dot.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: Users move through and open palette results with the keyboard while focus stays in the search box.
    criteria:
      - given: The palette has results
        when: The user presses Up or Down
        then: The highlighted result moves, wrapping at the ends and scrolling into view when needed.
      - given: A result is highlighted
        when: The user presses Enter
        then: The result opens and the palette closes.
      - given: The palette is open
        when: The user presses Tab or Shift+Tab
        then: Focus stays in the search box.
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: Users highlight and open results with the mouse and dismiss the palette from its backdrop.
    criteria:
      - given: The palette has results
        when: The user moves the pointer over a result and clicks it
        then: The row highlights and its destination opens.
      - given: The palette is open
        when: The user clicks inside it without opening a result
        then: The search box retains focus.
      - given: The palette is open
        when: The user clicks the backdrop
        then: The palette closes.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system moves focus appropriately when the palette closes.
    criteria:
      - given: The palette was opened from a focused control
        when: The user dismisses it
        then: Focus returns to that control if it is still connected; otherwise it returns to the Search button.
      - given: The palette is open
        when: The user opens a result
        then: The palette closes and focus moves to the main content.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The palette reports a record-loading failure while retaining matching page shortcuts.
    criteria:
      - given: Either client or application loading fails
        when: The palette displays a matching page shortcut
        then: It reports that clients and applications could not be loaded and shows pages only.
      - given: Record loading fails and no page shortcut matches the query
        when: The palette displays its empty area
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
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog with a combobox and selectable results to assistive technology.
    criteria:
      - given: The palette is open
        when: A user inspects its accessibility roles
        then: It is a modal dialog named Search with a combobox named Search clients and applications and a results listbox.
      - given: The palette has results
        when: The highlighted result changes
        then: The combobox identifies the active descendant and the corresponding option is marked selected.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B14
    description: The palette shows loading or no-match feedback when no results are available.
    criteria:
      - given: Records are still loading and no page matches the query
        when: The user views the results area
        then: The palette shows 'Loading…'.
      - given: Records have loaded and no page or record matches the query
        when: The user views the results area
        then: The palette says that nothing matches the query.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The client and application lists provide a text filter, waiting switch and result count.
    criteria:
      - given: A client or application list has loaded and contains records
        when: The user views its toolbar
        then: It shows a text filter, All and waiting options, and a result count; the waiting option shows its count when greater than zero.
      - given: The user has entered filter text
        when: The user clicks Clear search
        then: The text is cleared and focus returns to the filter input.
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
    description: The client and application lists filter loaded rows locally and offer a way to restore all rows.
    criteria:
      - given: The client list has loaded
        when: The user filters by text or selects To approve
        then: Only rows matching all query words and, if selected, having a pending address change remain visible. Text matches client name, ID, account number, email or formatted effective address.
      - given: The application list has loaded
        when: The user filters by text or selects In review
        then: Only rows matching all query words and, if selected, having submitted status remain visible. Text matches applicant name, application ID, email or account type.
      - given: A list filter leaves no visible rows
        when: The user selects Show all clients or Show all applications
        then: The text and waiting filters clear and focus returns to the filter input.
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
      tests: []
    provenance: inferred
---

# CAP-SEARCH: Global search

Search palette and local filters for finding pages, clients and applications.

## Purpose

Users find and open pages, clients and applications from anywhere in the app. They can also narrow the client and application lists using the same word-matching rules.

## Behaviors

### CAP-SEARCH-B01: Users open the search palette from the top bar or with Cmd/Ctrl+K, and the shortcut also closes it.

- **Given** The search palette is closed, **when** The user clicks Search or presses Cmd+K or Ctrl+K, **then** The search palette opens..
- **Given** The search palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application independently of record loading.

- **Given** The palette is open with an empty query, **when** Records are loading, loaded or unavailable, **then** The three page shortcuts are available..
- **Given** A page shortcut is in the results, **when** The user opens it, **then** The corresponding page opens..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B03: The palette loads the client and application lists each time it opens.

- **Given** The palette is closed, **when** The user opens it, **then** The system requests both client and application lists and adds the returned records to the search results..
- **Given** The user closes and reopens the palette, **when** It opens again, **then** Both lists are requested again..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types, matching every query word without regard to case or word order.

- **Given** A palette result has searchable title, subtitle or text, **when** The user enters whitespace-separated words, **then** The result remains visible only if every word occurs somewhere in the combined searchable values, ignoring case..
- **Given** The palette contains client and application records, **when** The user searches by a supported record value, **then** Clients match by name, ID, account number, email or formatted effective address; applications match by applicant name, application ID, email, account type or account number..
- **Given** The palette contains page shortcuts, **when** The user searches by a shortcut's title, subtitle or configured search text, **then** Matching shortcuts appear alongside matching records..

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`PAGES`, `loadRecords`, `SearchPalette`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups results as Go to, Clients and Applications and identifies records by name and ID.

- **Given** Results from multiple groups match, **when** The palette displays them, **then** The available groups appear in Go to, Clients, Applications order..
- **Given** A page or person appears in the results, **when** The user views its row, **then** Pages show an icon; clients and applicants show initials and their record ID..

Code: `src/components/SearchPalette.tsx` (`Result`, `PAGES`, `loadRecords`, `SearchPalette`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records waiting for a person and explains the marker in its footer.

- **Given** A client has a pending address change or an application is submitted, **when** The record appears in the palette, **then** Its row shows an orange dot, and the footer labels the dot 'Waiting for someone'..
- **Given** A client has no pending address change or an application is approved, **when** The record appears in the palette, **then** Its row does not show the waiting dot..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-SEARCH-B07: Users move through and open palette results with the keyboard while focus stays in the search box.

- **Given** The palette has results, **when** The user presses Up or Down, **then** The highlighted result moves, wrapping at the ends and scrolling into view when needed..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The result opens and the palette closes..
- **Given** The palette is open, **when** The user presses Tab or Shift+Tab, **then** Focus stays in the search box..
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: Users highlight and open results with the mouse and dismiss the palette from its backdrop.

- **Given** The palette has results, **when** The user moves the pointer over a result and clicks it, **then** The row highlights and its destination opens..
- **Given** The palette is open, **when** The user clicks inside it without opening a result, **then** The search box retains focus..
- **Given** The palette is open, **when** The user clicks the backdrop, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B09: The system moves focus appropriately when the palette closes.

- **Given** The palette was opened from a focused control, **when** The user dismisses it, **then** Focus returns to that control if it is still connected; otherwise it returns to the Search button..
- **Given** The palette is open, **when** The user opens a result, **then** The palette closes and focus moves to the main content..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The palette reports a record-loading failure while retaining matching page shortcuts.

- **Given** Either client or application loading fails, **when** The palette displays a matching page shortcut, **then** It reports that clients and applications could not be loaded and shows pages only..
- **Given** Record loading fails and no page shortcut matches the query, **when** The palette displays its empty area, **then** It reports that clients and applications could not be loaded..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`, `PAGES`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog with a combobox and selectable results to assistive technology.

- **Given** The palette is open, **when** A user inspects its accessibility roles, **then** It is a modal dialog named Search with a combobox named Search clients and applications and a results listbox..
- **Given** The palette has results, **when** The highlighted result changes, **then** The combobox identifies the active descendant and the corresponding option is marked selected..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B14: The palette shows loading or no-match feedback when no results are available.

- **Given** Records are still loading and no page matches the query, **when** The user views the results area, **then** The palette shows 'Loading…'..
- **Given** Records have loaded and no page or record matches the query, **when** The user views the results area, **then** The palette says that nothing matches the query..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The client and application lists provide a text filter, waiting switch and result count.

- **Given** A client or application list has loaded and contains records, **when** The user views its toolbar, **then** It shows a text filter, All and waiting options, and a result count; the waiting option shows its count when greater than zero..
- **Given** The user has entered filter text, **when** The user clicks Clear search, **then** The text is cleared and focus returns to the filter input..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The client and application lists filter loaded rows locally and offer a way to restore all rows.

- **Given** The client list has loaded, **when** The user filters by text or selects To approve, **then** Only rows matching all query words and, if selected, having a pending address change remain visible. Text matches client name, ID, account number, email or formatted effective address..
- **Given** The application list has loaded, **when** The user filters by text or selects In review, **then** Only rows matching all query words and, if selected, having submitted status remain visible. Text matches applicant name, application ID, email or account type..
- **Given** A list filter leaves no visible rows, **when** The user selects Show all clients or Show all applications, **then** The text and waiting filters clear and focus returns to the filter input..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `loadClients`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`)

Tests: none yet

## Business rules

- A query is split on whitespace; every nonempty word must occur as a case-insensitive substring in the combined searchable values. Word order does not matter.
- Palette searches include page shortcuts and the client and application records returned when the palette opens.
- A client waiting marker means it has a pending address change; an application waiting marker means its status is submitted.
- Client and application list text filters and waiting switches apply together to rows already loaded in the browser.
- List waiting counts represent all loaded waiting records, not only rows matching the text filter.

## Workflows

### Find and open a destination

1. Open Search from the top bar or press Cmd/Ctrl+K.
2. Enter words to narrow pages, clients and applications.
3. Choose a result with the mouse or arrow keys and Enter.
4. The destination opens and focus moves to the main content.

### Filter a list

1. Open Clients or Account opening.
2. Enter filter text and optionally select To approve or In review.
3. Open a matching row, or clear the filters to show all rows.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pending address-change status where applicable, for palette and client-list search. |
| GET | `/api/applications` | Returns applications newest first for palette and application-list search. |

## Security

- The client and application list endpoints do not require an actor or check a role before returning records.
- The New account application shortcut is visible regardless of the selected role; the destination page restricts starting an application to the Advisor role.

## Known issues

- The palette uses one combined load for both record lists. If either request fails, it shows page shortcuts only, even if the other request succeeded.
- No tests directly exercise the search palette or list-filter interactions.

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
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
