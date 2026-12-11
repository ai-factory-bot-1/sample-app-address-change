---
id: CAP-SEARCH
title: "CAP-SEARCH: Global search"
description: A global search palette finds pages, clients and applications. The client and application lists use the same word-matching helper for local filters.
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
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette from the top bar or a keyboard shortcut, and the shortcut also closes it.
    criteria:
      - given: The palette is closed
        when: The user selects Search or presses Cmd+K or Ctrl+K
        then: The Search dialog opens.
      - given: The palette is open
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
      - given: The palette opens with an empty query
        when: Records are loading, loaded or failed to load
        then: The three page shortcuts appear and can be opened.
      - given: The palette has a query
        when: A page shortcut does not match the query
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
    description: The palette requests all clients and applications each time it opens.
    criteria:
      - given: The palette is closed
        when: The user opens it
        then: The system requests the client and application lists and adds the returned records to the searchable results.
      - given: The palette was closed after a previous search
        when: The user opens it again
        then: The system requests both lists again.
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The palette filters results as the user types using case-insensitive, unordered word matching.
    criteria:
      - given: A query contains multiple whitespace-separated words
        when: The user types it in the palette
        then: A result remains only if every word is a substring of its combined title, subtitle and search text, regardless of case or word order.
      - given: Client and application records are loaded
        when: The user searches for a client name, ID, account number, email or formatted address, or an applicant name, application ID, email, account type or account number
        then: Matching records appear.
      - given: A result is highlighted
        when: The user changes the query
        then: The first matching result becomes active.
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
    description: The palette groups matching pages, clients and applications and identifies their result types.
    criteria:
      - given: Matching results exist in each category
        when: The palette displays them
        then: It shows Go to, Clients and Applications groups in that order; page results have icons, people have initials, and record results show their IDs.
      - given: A category has no matching results
        when: The palette displays results
        then: That category's heading is absent.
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
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The palette marks records waiting for a person and explains the marker.
    criteria:
      - given: A client has a pending address change or an application has submitted status
        when: The record appears in search results
        then: Its result has a dot, and the palette footer explains the dot as Waiting for someone.
      - given: A client has no pending address change or an application is approved
        when: The record appears in search results
        then: Its result has no waiting dot.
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
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The user can navigate and open search results with the keyboard while focus stays in the search box.
    criteria:
      - given: The palette has matching results
        when: The user presses the up or down arrow
        then: The active result moves, wrapping at either end, and is scrolled into view.
      - given: A result is active
        when: The user presses Enter
        then: The system opens its destination and closes the palette.
      - given: The palette is open
        when: The user presses Tab or Escape
        then: Tab keeps focus in the search box; Escape dismisses the palette.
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
    description: The user can highlight and open a result with the pointer or dismiss the palette using its backdrop.
    criteria:
      - given: The palette has matching results
        when: The user moves the pointer over a result and clicks it
        then: The result is highlighted and its destination opens.
      - given: The palette is open
        when: The user presses the mouse inside the palette outside the input
        then: The action does not move focus away from the search box.
      - given: The palette is open
        when: The user clicks the backdrop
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
  - id: CAP-SEARCH-B09
    description: The system restores or moves focus when the palette closes.
    criteria:
      - given: The user opens a search result
        when: The palette closes
        then: Focus moves to the main content.
      - given: The user dismisses the palette without opening a result
        when: The previous focus target is still connected
        then: Focus returns to that target; otherwise it returns to the Search button.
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
    description: The palette reports a record-load failure while keeping matching page shortcuts available.
    criteria:
      - given: Either record-list request fails
        when: The palette displays a matching page shortcut
        then: The shortcut remains usable and an alert says clients and applications could not be loaded and pages only are shown.
      - given: Either record-list request fails and no page shortcut matches the query
        when: The palette displays its empty state
        then: It says clients and applications could not be loaded.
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The palette exposes a modal search dialog and selectable results to assistive technology.
    criteria:
      - given: The palette is open
        when: A user inspects its accessible controls
        then: It is a modal dialog named Search containing a combobox named Search clients and applications and a results listbox with grouped options.
      - given: The palette has an active result
        when: The user moves the active selection
        then: The combobox identifies the active descendant and the selected option is updated.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The client and application list toolbars provide text filtering, waiting switches and counts.
    criteria:
      - given: A populated client or application list is loaded
        when: The user views its toolbar
        then: It shows a text filter, All and waiting switches, and a result count; the waiting switch shows its count when greater than zero.
      - given: A list filter contains text
        when: The user selects Clear search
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
    description: The client and application lists filter loaded rows in the browser and offer a way to reset an empty result.
    criteria:
      - given: A client list is loaded
        when: The user enters filter words or selects To approve
        then: The list matches words against client name, ID, account number, email and formatted address, and restricts results to pending address changes when To approve is selected.
      - given: An application list is loaded
        when: The user enters filter words or selects In review
        then: The list matches words against applicant first name, last name, application ID, email and account type, and restricts results to submitted applications when In review is selected.
      - given: A populated list has no rows matching its filters
        when: The user selects Show all clients or Show all applications
        then: The text and waiting filters are cleared and focus returns to the filter input.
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
  - id: CAP-SEARCH-B14
    description: The palette shows loading or no-match feedback when there are no visible results.
    criteria:
      - given: Records are still loading and no page shortcut matches
        when: The user views the palette
        then: It displays Loading.
      - given: Records have loaded successfully and no result matches
        when: The user views the palette
        then: It displays Nothing matches followed by the query.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
---

# CAP-SEARCH: Global search

A global search palette finds pages, clients and applications. The client and application lists use the same word-matching helper for local filters.

## Purpose

Users find and open a page or record from anywhere in the app, or narrow the rows on a client or application list.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette from the top bar or a keyboard shortcut, and the shortcut also closes it.

- **Given** The palette is closed, **when** The user selects Search or presses Cmd+K or Ctrl+K, **then** The Search dialog opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`)

Tests: none yet

### CAP-SEARCH-B02: The palette offers shortcuts to Clients, Account opening and New account application independently of record loading.

- **Given** The palette opens with an empty query, **when** Records are loading, loaded or failed to load, **then** The three page shortcuts appear and can be opened..
- **Given** The palette has a query, **when** A page shortcut does not match the query, **then** That shortcut is not shown..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B03: The palette requests all clients and applications each time it opens.

- **Given** The palette is closed, **when** The user opens it, **then** The system requests the client and application lists and adds the returned records to the searchable results..
- **Given** The palette was closed after a previous search, **when** The user opens it again, **then** The system requests both lists again..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`, `request`), `server/api.ts` (`createApi`)

Tests: none yet

### CAP-SEARCH-B04: The palette filters results as the user types using case-insensitive, unordered word matching.

- **Given** A query contains multiple whitespace-separated words, **when** The user types it in the palette, **then** A result remains only if every word is a substring of its combined title, subtitle and search text, regardless of case or word order..
- **Given** Client and application records are loaded, **when** The user searches for a client name, ID, account number, email or formatted address, or an applicant name, application ID, email, account type or account number, **then** Matching records appear..
- **Given** A result is highlighted, **when** The user changes the query, **then** The first matching result becomes active..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`), `src/components/ListToolbar.tsx` (`matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B05: The palette groups matching pages, clients and applications and identifies their result types.

- **Given** Matching results exist in each category, **when** The palette displays them, **then** It shows Go to, Clients and Applications groups in that order; page results have icons, people have initials, and record results show their IDs..
- **Given** A category has no matching results, **when** The palette displays results, **then** That category's heading is absent..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`, `loadRecords`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-SEARCH-B06: The palette marks records waiting for a person and explains the marker.

- **Given** A client has a pending address change or an application has submitted status, **when** The record appears in search results, **then** Its result has a dot, and the palette footer explains the dot as Waiting for someone..
- **Given** A client has no pending address change or an application is approved, **when** The record appears in search results, **then** Its result has no waiting dot..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-SEARCH-B07: The user can navigate and open search results with the keyboard while focus stays in the search box.

- **Given** The palette has matching results, **when** The user presses the up or down arrow, **then** The active result moves, wrapping at either end, and is scrolled into view..
- **Given** A result is active, **when** The user presses Enter, **then** The system opens its destination and closes the palette..
- **Given** The palette is open, **when** The user presses Tab or Escape, **then** Tab keeps focus in the search box; Escape dismisses the palette..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: The user can highlight and open a result with the pointer or dismiss the palette using its backdrop.

- **Given** The palette has matching results, **when** The user moves the pointer over a result and clicks it, **then** The result is highlighted and its destination opens..
- **Given** The palette is open, **when** The user presses the mouse inside the palette outside the input, **then** The action does not move focus away from the search box..
- **Given** The palette is open, **when** The user clicks the backdrop, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B09: The system restores or moves focus when the palette closes.

- **Given** The user opens a search result, **when** The palette closes, **then** Focus moves to the main content..
- **Given** The user dismisses the palette without opening a result, **when** The previous focus target is still connected, **then** Focus returns to that target; otherwise it returns to the Search button..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The palette reports a record-load failure while keeping matching page shortcuts available.

- **Given** Either record-list request fails, **when** The palette displays a matching page shortcut, **then** The shortcut remains usable and an alert says clients and applications could not be loaded and pages only are shown..
- **Given** Either record-list request fails and no page shortcut matches the query, **when** The palette displays its empty state, **then** It says clients and applications could not be loaded..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`), `src/api/client.ts` (`api`, `request`)

Tests: none yet

### CAP-SEARCH-B11: The palette exposes a modal search dialog and selectable results to assistive technology.

- **Given** The palette is open, **when** A user inspects its accessible controls, **then** It is a modal dialog named Search containing a combobox named Search clients and applications and a results listbox with grouped options..
- **Given** The palette has an active result, **when** The user moves the active selection, **then** The combobox identifies the active descendant and the selected option is updated..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The client and application list toolbars provide text filtering, waiting switches and counts.

- **Given** A populated client or application list is loaded, **when** The user views its toolbar, **then** It shows a text filter, All and waiting switches, and a result count; the waiting switch shows its count when greater than zero..
- **Given** A list filter contains text, **when** The user selects Clear search, **then** The text is cleared and focus returns to the filter input..

Code: `src/components/ListToolbar.tsx` (`ListToolbar`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The client and application lists filter loaded rows in the browser and offer a way to reset an empty result.

- **Given** A client list is loaded, **when** The user enters filter words or selects To approve, **then** The list matches words against client name, ID, account number, email and formatted address, and restricts results to pending address changes when To approve is selected..
- **Given** An application list is loaded, **when** The user enters filter words or selects In review, **then** The list matches words against applicant first name, last name, application ID, email and account type, and restricts results to submitted applications when In review is selected..
- **Given** A populated list has no rows matching its filters, **when** The user selects Show all clients or Show all applications, **then** The text and waiting filters are cleared and focus returns to the filter input..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B14: The palette shows loading or no-match feedback when there are no visible results.

- **Given** Records are still loading and no page shortcut matches, **when** The user views the palette, **then** It displays Loading..
- **Given** Records have loaded successfully and no result matches, **when** The user views the palette, **then** It displays Nothing matches followed by the query..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

## Business rules

- Search splits the query on whitespace and requires every nonempty word to occur as a case-insensitive substring in the combined searchable values. Words can occur in any order.
- Palette results include three fixed page shortcuts and the clients and applications returned by the list endpoints.
- A client is marked as waiting when its list record has a pending change status; an application is marked as waiting when its status is SUBMITTED.
- List text and waiting filters are combined and applied to the rows already loaded in the browser.

## Workflows

### Find and open a result

1. Select Search or press Cmd+K or Ctrl+K.
2. Enter search words; matching pages and loaded records appear in groups.
3. Use the pointer or arrow keys to select a result, then click it or press Enter.
4. The destination opens and focus moves to the main content.

### Filter a list

1. Open Clients or Account opening.
2. Enter words in the list filter and optionally select the waiting switch.
3. Open a matching row, or use the Show all action if no rows match.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pendingChangeStatus when an address change is waiting. |
| GET | `/api/applications` | Returns applications in newest-first order. |

## Security

- The client and application list routes in server/api.ts createApi do not check an actor or role.
- The New account application shortcut is available in search regardless of role; src/pages/NewApplicationPage.tsx NewApplicationPage restricts the form to the Advisor role.

## Known issues

- If either list request fails, src/components/SearchPalette.tsx loadRecords rejects the combined load, so results from the successful request are not shown.
- The supplied tests do not directly cover palette interaction or list filtering.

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
- `src/router.tsx`
