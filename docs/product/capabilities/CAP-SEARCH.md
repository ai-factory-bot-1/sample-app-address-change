---
id: CAP-SEARCH
title: "CAP-SEARCH: Global search"
description: Search for pages, clients and applications in a global palette, or filter the loaded client and application lists.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/PageState.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/types.ts
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientsPage.tsx
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: Users open and close the search palette from the top bar or with a keyboard shortcut.
    criteria:
      - given: The palette is closed
        when: The user clicks Search or presses Cmd+K or Ctrl+K
        then: The search palette opens.
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K again
        then: The palette closes.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
            - SHORTCUT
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
        then: The three page shortcuts remain available.
      - given: A page shortcut matches the query
        when: The user opens it
        then: The system navigates to that page.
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
    description: The palette requests the full client and application lists each time it opens.
    criteria:
      - given: The palette is closed
        when: The user opens it
        then: The system requests both lists and adds their records to the palette after both requests succeed.
      - given: The user has closed the palette
        when: The user opens it again
        then: The system requests both lists again rather than reusing the previous palette results.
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
        - path: server/store.ts
          symbols:
            - JsonStore
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The palette filters results as the user types, matching every query word without regard to case or word order.
    criteria:
      - given: The palette contains pages and loaded records
        when: The user types a query
        then: A result remains visible only if every whitespace-separated query word occurs as a substring somewhere in its searchable values.
      - given: Client and application records are loaded
        when: The user searches
        then: Client matches can use name, ID, account number, email or formatted address; application matches can use applicant name, ID, email, account type or account number.
      - given: A query is entered
        when: The user changes the query
        then: The first matching result becomes the active result.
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
  - id: CAP-SEARCH-B14
    description: The palette reports when a query has no matching results.
    criteria:
      - given: The record lists have loaded successfully
        when: No page or record matches the query
        then: The palette displays a message containing the query and hides the results list.
      - given: Records are still loading and no page matches the query
        when: The user views the palette
        then: The palette displays a loading message.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The palette groups matching pages, clients and applications and identifies each result.
    criteria:
      - given: The query matches results in all three groups
        when: The user views the results
        then: The groups appear in the order Go to, Clients, Applications; page results show icons, people show initials and records show IDs.
      - given: No result matches in a group
        when: The user views the results
        then: That group is not shown.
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
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records waiting for someone with a dot.
    criteria:
      - given: A client has a pending address change or an application has submitted status
        when: That record appears in the palette
        then: The record has a dot, and the palette footer explains the dot as Waiting for someone.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/address.ts
          symbols:
            - isPending
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: Users navigate and open palette results with the keyboard while focus stays in the search box.
    criteria:
      - given: The palette has matching results
        when: The user presses Up or Down
        then: The active result moves, wraps at the ends and is scrolled into view.
      - given: A result is active
        when: The user presses Enter
        then: The system opens that result and closes the palette.
      - given: The palette is open
        when: The user presses Tab or Escape
        then: Tab keeps focus in the search box; Escape dismisses the palette.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - open
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: Users select palette results with the pointer or dismiss the palette using the backdrop.
    criteria:
      - given: The palette has matching results
        when: The user moves the pointer over a result or clicks it
        then: Pointer movement makes the result active, and clicking opens it.
      - given: The palette is open
        when: The user presses the mouse on a non-input part of the palette or on the backdrop
        then: A press inside the palette does not move focus away from the input; a press on the backdrop dismisses the palette.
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
    description: The system restores or moves focus when the palette closes.
    criteria:
      - given: The user opens the palette from a focused control
        when: The user dismisses it without navigating
        then: Focus returns to that control if it is still connected, or otherwise to the Search button.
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The palette keeps page shortcuts usable when record loading fails.
    criteria:
      - given: Either the client or application list request fails
        when: The palette finishes attempting to load records
        then: No records are added, matching page shortcuts remain usable and the palette reports that clients and applications could not be loaded.
      - given: Record loading failed and no page matches the query
        when: The user views the palette
        then: The palette shows the load failure in place of a no-match message.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
            - PAGES
        - path: src/api/client.ts
          symbols:
            - api
            - request
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog and selectable results to assistive technology.
    criteria:
      - given: The palette is open
        when: A user inspects it with assistive technology
        then: It is a modal dialog named Search with a combobox named Search clients and applications and a results listbox.
      - given: The palette has matching results
        when: The active result changes
        then: The combobox identifies the active option and that option exposes its selected state.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The client and application lists provide a filter toolbar, waiting switch and result count.
    criteria:
      - given: A list has loaded and contains records
        when: The user views its toolbar
        then: It shows a text filter, All and waiting switches, and a result count; the waiting switch shows its total count when greater than zero.
      - given: The text filter is not empty
        when: The user selects Clear search
        then: The text is cleared and focus returns to the filter.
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
    description: Users filter loaded client and application rows and can reset a no-match result.
    criteria:
      - given: A list has loaded records
        when: The user types a filter or selects To approve or In review
        then: The browser narrows the loaded rows using the text and waiting filters together and updates the displayed count.
      - given: The user filters clients or applications by text
        when: The user enters multiple words
        then: Every word must match, ignoring case; client fields include name, ID, account number, email and address, while application fields include applicant name, ID, email and account type.
      - given: Filters leave no matching rows
        when: The user selects Show all clients or Show all applications
        then: The system clears the text and waiting filters and focuses the search field.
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
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B15
    description: Users open a record from a filtered list.
    criteria:
      - given: A client or application row is visible
        when: The user follows its name link or clicks a non-interactive part of the row
        then: The system navigates to that record.
      - given: A client or application row is visible
        when: The user clicks an interactive control, uses a modified or non-primary click, or selects text
        then: The row click handler does not navigate.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/router.tsx
          symbols:
            - Link
            - navigate
      tests: []
    provenance: inferred
---

# CAP-SEARCH: Global search

Search for pages, clients and applications in a global palette, or filter the loaded client and application lists.

## Purpose

Users find and open a page or record without navigating through the lists. They can also narrow each list to matching records or items awaiting action.

## Behaviors

### CAP-SEARCH-B01: Users open and close the search palette from the top bar or with a keyboard shortcut.

- **Given** The palette is closed, **when** The user clicks Search or presses Cmd+K or Ctrl+K, **then** The search palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K again, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `SHORTCUT`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application.

- **Given** The palette is open with an empty query, **when** Records are loading, loaded or fail to load, **then** The three page shortcuts remain available..
- **Given** A page shortcut matches the query, **when** The user opens it, **then** The system navigates to that page..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B03: The palette requests the full client and application lists each time it opens.

- **Given** The palette is closed, **when** The user opens it, **then** The system requests both lists and adds their records to the palette after both requests succeed..
- **Given** The user has closed the palette, **when** The user opens it again, **then** The system requests both lists again rather than reusing the previous palette results..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types, matching every query word without regard to case or word order.

- **Given** The palette contains pages and loaded records, **when** The user types a query, **then** A result remains visible only if every whitespace-separated query word occurs as a substring somewhere in its searchable values..
- **Given** Client and application records are loaded, **when** The user searches, **then** Client matches can use name, ID, account number, email or formatted address; application matches can use applicant name, ID, email, account type or account number..
- **Given** A query is entered, **when** The user changes the query, **then** The first matching result becomes the active result..

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`PAGES`, `loadRecords`, `SearchPalette`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B14: The palette reports when a query has no matching results.

- **Given** The record lists have loaded successfully, **when** No page or record matches the query, **then** The palette displays a message containing the query and hides the results list..
- **Given** Records are still loading and no page matches the query, **when** The user views the palette, **then** The palette displays a loading message..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups matching pages, clients and applications and identifies each result.

- **Given** The query matches results in all three groups, **when** The user views the results, **then** The groups appear in the order Go to, Clients, Applications; page results show icons, people show initials and records show IDs..
- **Given** No result matches in a group, **when** The user views the results, **then** That group is not shown..

Code: `src/components/SearchPalette.tsx` (`Result`, `PAGES`, `loadRecords`, `SearchPalette`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records waiting for someone with a dot.

- **Given** A client has a pending address change or an application has submitted status, **when** That record appears in the palette, **then** The record has a dot, and the palette footer explains the dot as Waiting for someone..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

### CAP-SEARCH-B07: Users navigate and open palette results with the keyboard while focus stays in the search box.

- **Given** The palette has matching results, **when** The user presses Up or Down, **then** The active result moves, wraps at the ends and is scrolled into view..
- **Given** A result is active, **when** The user presses Enter, **then** The system opens that result and closes the palette..
- **Given** The palette is open, **when** The user presses Tab or Escape, **then** Tab keeps focus in the search box; Escape dismisses the palette..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: Users select palette results with the pointer or dismiss the palette using the backdrop.

- **Given** The palette has matching results, **when** The user moves the pointer over a result or clicks it, **then** Pointer movement makes the result active, and clicking opens it..
- **Given** The palette is open, **when** The user presses the mouse on a non-input part of the palette or on the backdrop, **then** A press inside the palette does not move focus away from the input; a press on the backdrop dismisses the palette..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system restores or moves focus when the palette closes.

- **Given** The user opens the palette from a focused control, **when** The user dismisses it without navigating, **then** Focus returns to that control if it is still connected, or otherwise to the Search button..
- **Given** The palette is open, **when** The user opens a result, **then** The palette closes and focus moves to the main content..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B10: The palette keeps page shortcuts usable when record loading fails.

- **Given** Either the client or application list request fails, **when** The palette finishes attempting to load records, **then** No records are added, matching page shortcuts remain usable and the palette reports that clients and applications could not be loaded..
- **Given** Record loading failed and no page matches the query, **when** The user views the palette, **then** The palette shows the load failure in place of a no-match message..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`, `PAGES`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog and selectable results to assistive technology.

- **Given** The palette is open, **when** A user inspects it with assistive technology, **then** It is a modal dialog named Search with a combobox named Search clients and applications and a results listbox..
- **Given** The palette has matching results, **when** The active result changes, **then** The combobox identifies the active option and that option exposes its selected state..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The client and application lists provide a filter toolbar, waiting switch and result count.

- **Given** A list has loaded and contains records, **when** The user views its toolbar, **then** It shows a text filter, All and waiting switches, and a result count; the waiting switch shows its total count when greater than zero..
- **Given** The text filter is not empty, **when** The user selects Clear search, **then** The text is cleared and focus returns to the filter..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: Users filter loaded client and application rows and can reset a no-match result.

- **Given** A list has loaded records, **when** The user types a filter or selects To approve or In review, **then** The browser narrows the loaded rows using the text and waiting filters together and updates the displayed count..
- **Given** The user filters clients or applications by text, **when** The user enters multiple words, **then** Every word must match, ignoring case; client fields include name, ID, account number, email and address, while application fields include applicant name, ID, email and account type..
- **Given** Filters leave no matching rows, **when** The user selects Show all clients or Show all applications, **then** The system clears the text and waiting filters and focuses the search field..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`), `src/components/PageState.tsx` (`EmptyState`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-SEARCH-B15: Users open a record from a filtered list.

- **Given** A client or application row is visible, **when** The user follows its name link or clicks a non-interactive part of the row, **then** The system navigates to that record..
- **Given** A client or application row is visible, **when** The user clicks an interactive control, uses a modified or non-primary click, or selects text, **then** The row click handler does not navigate..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/router.tsx` (`Link`, `navigate`)

Tests: none yet

## Business rules

- Search matching is case-insensitive and requires every whitespace-separated word to occur as a substring in the result's combined searchable values.
- Palette record results are available only after both list requests succeed; page shortcuts are independent of those requests.
- The palette marks clients with pending address changes and submitted applications as waiting for someone.
- List text and waiting filters apply together to records already loaded in the browser. Waiting counts reflect the complete loaded list, not the filtered subset.
- The palette searches application account numbers, but the application list filter does not.

## Workflows

### Find a page or record

1. Open Search from the top bar or press Cmd+K or Ctrl+K.
2. Optionally type words from the page or record.
3. Select a result by pointer or use the arrow keys and Enter.

### Filter a list

1. Open Clients or Account opening and wait for the list to load.
2. Enter search words, select the waiting filter, or use both.
3. Open a matching record, or clear the filters to show all records.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pendingChangeStatus when an address change is waiting. Used by the palette and client list. |
| GET | `/api/applications` | Returns applications in newest-first order. Used by the palette and application list. |

## Security

- The client and application list endpoints do not check an actor or role; the palette requests both lists without actor credentials.
- Page shortcuts are shown independently of the acting role. Opening a destination does not itself grant permission to perform actions there.

## Known issues

- The supplied tests do not directly cover the search palette or list-filter interactions.
- If either list request fails, the palette discards both sets of record results, even if the other request succeeds.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/PageState.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/types.ts`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/router.tsx`
