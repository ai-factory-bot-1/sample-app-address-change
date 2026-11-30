---
id: CAP-SEARCH
title: Global search
description: A search palette that opens from the top bar or with Cmd/Ctrl+K. It searches clients, applications and app pages, supports keyboard navigation, and opens the record or page the user picks.
sources:
  - src/api/client.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette when the user clicks the Search button in the top bar.
    criteria:
      - given: The user is on any page and the palette is closed
        when: The user clicks the top bar "Search" button
        then: A modal dialog named "Search" opens and the search box has focus
      - given: The top bar is shown
        when: The user looks at the Search button
        then: It shows the shortcut hint "⌘K" on Mac, iPhone and iPad user agents, and "Ctrl K" on other systems
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - SHORTCUT
            - openSearch
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The system opens and closes the palette with Cmd+K (Mac) or Ctrl+K from anywhere in the app.
    criteria:
      - given: The palette is closed
        when: The user presses Cmd+K or Ctrl+K
        then: The palette opens and the browser's default action for the key is prevented
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K
        then: The palette closes as a dismissal
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The system lists pages, clients and applications in the palette, grouped under the headings "Go to", "Clients" and "Applications".
    criteria:
      - given: The palette is open and the search box is empty
        when: The records have loaded
        then: The results show the three pages (Clients, Account opening, New account application) under "Go to", then every client under "Clients", then every application under "Applications"
      - given: The palette is open and the records have not loaded yet
        when: The user looks at the list
        then: The three page results are already available
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
            - Result
            - groups
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system loads the current clients and applications each time the palette opens.
    criteria:
      - given: A client or application was added or changed since the palette was last opened
        when: The user opens the palette
        then: The palette fetches the client list and the application list again and shows the current records
      - given: The palette is open
        when: The data loads
        then: Each client result shows the name, the formatted mailing address and the client ID, and each application result shows the applicant name, "<account type> application" and the application ID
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system filters results as the user types. A result stays only if every typed word appears, in any order and ignoring case, in its title, subtitle or searchable text.
    criteria:
      - given: The palette is open and records have loaded
        when: The user types a client's name, client ID, account number, email or part of the address (such as the city)
        then: Only the results containing every typed word remain
      - given: The palette is open
        when: The user types an application ID, applicant name, applicant email, account type label or the account number of an approved application
        then: The matching application results remain
      - given: The palette is open
        when: The user types words separated by extra spaces or in mixed case
        then: Extra spaces are ignored and the match is case-insensitive
      - given: The user has moved the highlight down the list
        when: The user changes the search text
        then: The highlight returns to the first result
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - PAGES
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The system lets the user move through results with the keyboard and open the highlighted one.
    criteria:
      - given: The palette has results
        when: The user presses ArrowDown or ArrowUp
        then: The highlight moves one result down or up and wraps from the last to the first and the first to the last
      - given: A result is highlighted
        when: The user presses Enter
        then: The app navigates to that result's page and the palette closes
      - given: There are no results
        when: The user presses an arrow key or Enter
        then: Nothing happens
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box
      - given: The highlighted result is outside the visible part of the list
        when: The highlight moves
        then: The list scrolls so the highlighted result is in view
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
  - id: CAP-SEARCH-B07
    description: The system lets the user pick a result with the mouse. Hovering highlights a result and clicking opens it.
    criteria:
      - given: The palette has results
        when: The user moves the mouse pointer over a result
        then: That result becomes highlighted
      - given: The list scrolls under a pointer that has not moved
        when: A mouse move event fires with the same coordinates
        then: The highlight does not change
      - given: The palette has results
        when: The user clicks a result
        then: The app navigates to that result's page and the palette closes
      - given: The user clicks a result row or the footer
        when: The mouse button goes down
        then: Focus stays in the search box
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onOptionMouseMove
            - open
            - lastPointer
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The system closes the palette without navigating when the user presses Escape or clicks outside it.
    criteria:
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes and the page does not change
      - given: The palette is open
        when: The user presses the mouse button on the dimmed backdrop outside the dialog
        then: The palette closes and the page does not change
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
        - path: src/components/Shell.tsx
          symbols:
            - closeSearch
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system manages focus when the palette closes.
    criteria:
      - given: The palette was opened from the Search button or from an element that had focus
        when: The user dismisses it (Escape, backdrop click or Cmd/Ctrl+K)
        then: Focus returns to that element, or to the Search button if the element is no longer on the page
      - given: The user picked a result
        when: The palette closes
        then: Focus moves to the main content area instead of the previous element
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The system marks records that are waiting for a person with an orange dot, and shows the record's ID as a code.
    criteria:
      - given: A client has an address change waiting for approval
        when: The client appears in the results
        then: The result shows the waiting dot
      - given: An application has the status SUBMITTED
        when: The application appears in the results
        then: The result shows the waiting dot
      - given: The palette is open
        when: The user reads the footer
        then: It shows hints for moving (↑ ↓), opening (↵) and the legend "Waiting for someone"
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - Result
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The system shows an icon for page results and the person's initials for client and application results.
    criteria:
      - given: A page result is shown
        when: The user looks at the row
        then: It shows an icon tile (users, file-plus or plus)
      - given: A client or application result is shown
        when: The user looks at the row
        then: It shows a small round avatar with the first letters of the first and last name in upper case, hidden from screen readers
    evidence:
      code:
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The system shows loading, empty and error states inside the palette.
    criteria:
      - given: The records are still loading and no result matches
        when: The user looks at the palette
        then: It shows "Loading…"
      - given: The records have loaded and nothing matches the search text
        when: The user looks at the palette
        then: It shows "Nothing matches “<query>”." and hides the result list
      - given: Loading the clients or applications failed and no result matches
        when: The user looks at the palette
        then: It shows the error message, or "Could not load clients and applications." if there is none
      - given: Loading failed but page results still match
        when: The user looks at the palette
        then: It shows an alert bar "Could not load clients and applications. Showing pages only." above the page results
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B13
    description: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.
    criteria:
      - given: The palette is open
        when: A screen reader reads it
        then: The dialog is named "Search", the input is a combobox named "Search clients and applications", and the results are a listbox named "Results" in labelled groups
      - given: A result is highlighted
        when: A screen reader reads the input
        then: The input's active descendant points to the highlighted option, which is marked selected
      - given: The result count changes
        when: The empty message appears or disappears
        then: It is announced through a polite live region
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - groups
            - activeIndex
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B14
    description: The system provides the shared word-matching helper that the list pages also use for their own filter boxes.
    criteria:
      - given: A list page has rows loaded
        when: The user types words in its filter box
        then: Rows are kept only when every word is found in one of the row's values, ignoring case
      - given: The query is empty or only spaces
        when: The helper runs
        then: Every row matches
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
            - ListToolbar
      tests: []
    provenance: inferred
---

# Global search

A search palette that opens from the top bar or with Cmd/Ctrl+K. It searches clients, applications and app pages, supports keyboard navigation, and opens the record or page the user picks.

## Purpose

Advisors, Supervising Principals and Operations users use it to jump to a client, an application or a page without going through the lists. It also shows which records are waiting for someone to act.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette when the user clicks the Search button in the top bar.

- **Given** The user is on any page and the palette is closed, **when** The user clicks the top bar "Search" button, **then** A modal dialog named "Search" opens and the search box has focus.
- **Given** The top bar is shown, **when** The user looks at the Search button, **then** It shows the shortcut hint "⌘K" on Mac, iPhone and iPad user agents, and "Ctrl K" on other systems.

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system opens and closes the palette with Cmd+K (Mac) or Ctrl+K from anywhere in the app.

- **Given** The palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The palette opens and the browser's default action for the key is prevented.
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes as a dismissal.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B03: The system lists pages, clients and applications in the palette, grouped under the headings "Go to", "Clients" and "Applications".

- **Given** The palette is open and the search box is empty, **when** The records have loaded, **then** The results show the three pages (Clients, Account opening, New account application) under "Go to", then every client under "Clients", then every application under "Applications".
- **Given** The palette is open and the records have not loaded yet, **when** The user looks at the list, **then** The three page results are already available.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`, `Result`, `groups`)

Tests: none yet

### CAP-SEARCH-B04: The system loads the current clients and applications each time the palette opens.

- **Given** A client or application was added or changed since the palette was last opened, **when** The user opens the palette, **then** The palette fetches the client list and the application list again and shows the current records.
- **Given** The palette is open, **when** The data loads, **then** Each client result shows the name, the formatted mailing address and the client ID, and each application result shows the applicant name, "<account type> application" and the application ID.

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `src/api/client.ts` (`api`, `request`)

Tests: none yet

### CAP-SEARCH-B05: The system filters results as the user types. A result stays only if every typed word appears, in any order and ignoring case, in its title, subtitle or searchable text.

- **Given** The palette is open and records have loaded, **when** The user types a client's name, client ID, account number, email or part of the address (such as the city), **then** Only the results containing every typed word remain.
- **Given** The palette is open, **when** The user types an application ID, applicant name, applicant email, account type label or the account number of an approved application, **then** The matching application results remain.
- **Given** The palette is open, **when** The user types words separated by extra spaces or in mixed case, **then** Extra spaces are ignored and the match is case-insensitive.
- **Given** The user has moved the highlight down the list, **when** The user changes the search text, **then** The highlight returns to the first result.

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`)

Tests: none yet

### CAP-SEARCH-B06: The system lets the user move through results with the keyboard and open the highlighted one.

- **Given** The palette has results, **when** The user presses ArrowDown or ArrowUp, **then** The highlight moves one result down or up and wraps from the last to the first and the first to the last.
- **Given** A result is highlighted, **when** The user presses Enter, **then** The app navigates to that result's page and the palette closes.
- **Given** There are no results, **when** The user presses an arrow key or Enter, **then** Nothing happens.
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box.
- **Given** The highlighted result is outside the visible part of the list, **when** The highlight moves, **then** The list scrolls so the highlighted result is in view.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B07: The system lets the user pick a result with the mouse. Hovering highlights a result and clicking opens it.

- **Given** The palette has results, **when** The user moves the mouse pointer over a result, **then** That result becomes highlighted.
- **Given** The list scrolls under a pointer that has not moved, **when** A mouse move event fires with the same coordinates, **then** The highlight does not change.
- **Given** The palette has results, **when** The user clicks a result, **then** The app navigates to that result's page and the palette closes.
- **Given** The user clicks a result row or the footer, **when** The mouse button goes down, **then** Focus stays in the search box.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `open`, `lastPointer`)

Tests: none yet

### CAP-SEARCH-B08: The system closes the palette without navigating when the user presses Escape or clicks outside it.

- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes and the page does not change.
- **Given** The palette is open, **when** The user presses the mouse button on the dimmed backdrop outside the dialog, **then** The palette closes and the page does not change.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`), `src/components/Shell.tsx` (`closeSearch`)

Tests: none yet

### CAP-SEARCH-B09: The system manages focus when the palette closes.

- **Given** The palette was opened from the Search button or from an element that had focus, **when** The user dismisses it (Escape, backdrop click or Cmd/Ctrl+K), **then** Focus returns to that element, or to the Search button if the element is no longer on the page.
- **Given** The user picked a result, **when** The palette closes, **then** Focus moves to the main content area instead of the previous element.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system marks records that are waiting for a person with an orange dot, and shows the record's ID as a code.

- **Given** A client has an address change waiting for approval, **when** The client appears in the results, **then** The result shows the waiting dot.
- **Given** An application has the status SUBMITTED, **when** The application appears in the results, **then** The result shows the waiting dot.
- **Given** The palette is open, **when** The user reads the footer, **then** It shows hints for moving (↑ ↓), opening (↵) and the legend "Waiting for someone".

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `Result`, `SearchPalette`)

Tests: none yet

### CAP-SEARCH-B11: The system shows an icon for page results and the person's initials for client and application results.

- **Given** A page result is shown, **when** The user looks at the row, **then** It shows an icon tile (users, file-plus or plus).
- **Given** A client or application result is shown, **when** The user looks at the row, **then** It shows a small round avatar with the first letters of the first and last name in upper case, hidden from screen readers.

Code: `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`)

Tests: none yet

### CAP-SEARCH-B12: The system shows loading, empty and error states inside the palette.

- **Given** The records are still loading and no result matches, **when** The user looks at the palette, **then** It shows "Loading…".
- **Given** The records have loaded and nothing matches the search text, **when** The user looks at the palette, **then** It shows "Nothing matches “<query>”." and hides the result list.
- **Given** Loading the clients or applications failed and no result matches, **when** The user looks at the palette, **then** It shows the error message, or "Could not load clients and applications." if there is none.
- **Given** Loading failed but page results still match, **when** The user looks at the palette, **then** It shows an alert bar "Could not load clients and applications. Showing pages only." above the page results.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B13: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.

- **Given** The palette is open, **when** A screen reader reads it, **then** The dialog is named "Search", the input is a combobox named "Search clients and applications", and the results are a listbox named "Results" in labelled groups.
- **Given** A result is highlighted, **when** A screen reader reads the input, **then** The input's active descendant points to the highlighted option, which is marked selected.
- **Given** The result count changes, **when** The empty message appears or disappears, **then** It is announced through a polite live region.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `groups`, `activeIndex`)

Tests: none yet

### CAP-SEARCH-B14: The system provides the shared word-matching helper that the list pages also use for their own filter boxes.

- **Given** A list page has rows loaded, **when** The user types words in its filter box, **then** Rows are kept only when every word is found in one of the row's values, ignoring case.
- **Given** The query is empty or only spaces, **when** The helper runs, **then** Every row matches.

Code: `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`)

Tests: none yet

## Business rules

- A search matches a result when every whitespace-separated word of the query is found, case-insensitively, in the result's title, subtitle or extra search text.
- Page results are always available. Their extra search text is: Clients (none), Account opening ("applications"), New account application ("start", "open").
- Client results search the name, formatted address, client ID, account number and email. Application results search the applicant name, account-type label, application ID, applicant email and account number (when set).
- Results are ordered as pages, then clients, then applications, and grouped under headings in that order. Within a group they keep the API order (applications come newest first).
- The palette shows no cap on the number of results.
- A client counts as waiting when it has a pendingChangeStatus. An application counts as waiting when its status is SUBMITTED.
- Picking a result navigates to /clients/<id>, /applications/<id> or the page path. The palette then closes and focus moves to the main content area.
- The palette is read-only. It does not create or change any record.
- The palette is available to every role and shows the same results to all of them.

## Workflows

### Find a record and open it with the keyboard

1. Press Cmd+K or Ctrl+K from any page.
2. The palette opens, with the search box focused and the pages listed. Clients and applications load in the background.
3. Type a name, an ID, an email or a city.
4. Press ArrowDown or ArrowUp to move the highlight.
5. Press Enter to open the highlighted result.
6. The app navigates to that page, the palette closes and focus moves to the main content.

### Open search with the mouse and dismiss it

1. Click the Search button in the top bar.
2. Hover over a result to highlight it, then click it to open it.
3. Or press Escape, click the backdrop, or press Cmd/Ctrl+K again to close the palette.
4. On dismissal, focus returns to the Search button or to the element that had focus before.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Called through api.listClients each time the palette opens, to get the clients (with pendingChangeStatus) to search. Served by server/api.ts. |
| GET | `/api/applications` | Called through api.listApplications each time the palette opens, to get the applications to search. Served by server/api.ts. |

## Security

- The demo has no login, and the two list endpoints the palette calls do not check the role. Any role can search every client and application.
- The palette only reads data. Writes are role-checked elsewhere.

## Known issues

- No test covers the search palette, the Cmd/Ctrl+K shortcut or matchesQuery. src/App.test.tsx and server/api.test.ts do not exercise them.
- The search box placeholder says "Search by name, ID or city", but application results do not search the applicant's address. A city only matches clients.
- The "New account application" page result is shown to every role, although only an Advisor can use that page. Other roles get a locked screen after picking it.
- The palette does not limit the number of results or rank them. It lists every match in load order.
- If the records fail to load, there is no retry in the palette. The user has to close and reopen it.
- While records are loading, a query that matches no page shows "Loading…" rather than a no-match message.

## Sources

- `src/api/client.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
