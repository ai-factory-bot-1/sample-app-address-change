---
id: CAP-SEARCH
title: Global search
description: A search palette that users open from the top bar or with Cmd/Ctrl+K. It jumps to a client, an application or a page. The same word-matching helper and list toolbar also filter the Clients and Account opening lists.
sources:
  - src/api/client.ts
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientsPage.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette from the Search button in the top bar or with Cmd+K (macOS) or Ctrl+K, and the shortcut closes it again.
    criteria:
      - given: The app is open and the palette is closed
        when: The user clicks the Search button in the top bar
        then: A dialog named "Search" opens and the search box has focus
      - given: The app is open and the palette is closed
        when: The user presses Cmd+K or Ctrl+K
        then: The browser's default action is prevented and the palette opens
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K
        then: The palette closes
      - given: The Search button is shown
        when: The user reads its shortcut hint
        then: It shows ⌘K on Mac, iPhone or iPad user agents and "Ctrl K" otherwise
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
    description: "The system always offers three page shortcuts: Clients, Account opening and New account application."
    criteria:
      - given: The palette is open with an empty search box
        when: The user looks at the results
        then: A "Go to" group lists Clients, Account opening and New account application
      - given: The palette is open
        when: The user types "start" or "open"
        then: New account application matches because of its hidden search words
      - given: The records have not loaded or failed to load
        when: The user types a page name
        then: The matching page is still listed
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - SearchPalette
            - Result
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The system loads every client and every application each time the palette opens, so the results are current.
    criteria:
      - given: The palette has just opened
        when: The client and application requests are still running
        then: If nothing matches yet, the palette shows "Loading…"
      - given: A client or application was added since the palette last opened
        when: The user opens the palette again
        then: The new record can be found
      - given: The palette is open
        when: It loads data
        then: It calls GET /api/clients and GET /api/applications through the browser API client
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
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system filters results as the user types. Every word typed must appear, in any order and ignoring case, in the title, the subtitle or the record's search text.
    criteria:
      - given: The palette is open
        when: The user types a client's name, client ID, account number, email, or part of the address or city
        then: That client is listed under "Clients"
      - given: The palette is open
        when: The user types an applicant's name, an application ID, email, account type label or account number
        then: That application is listed under "Applications"
      - given: The palette is open
        when: The user types two words that both appear somewhere in one record
        then: The record is listed
      - given: The palette is open
        when: The user types a word that appears in no record
        then: Nothing is listed and the palette shows "Nothing matches “<query>”."
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - Result
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system groups results under "Go to", "Clients" and "Applications" headings, in that order. It shows an icon for pages and initials for people, and an ID code on records.
    criteria:
      - given: Results from more than one kind match
        when: The list is shown
        then: Each kind appears under its own heading
      - given: A page result
        when: It is shown
        then: It has an icon tile and no ID code
      - given: A client or application result
        when: It is shown
        then: It has a round initials mark (first and last name letters, upper case, hidden from screen readers) and its ID on the right
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - Result
            - PAGES
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The system marks records that are waiting for someone with an orange dot and explains it in the footer.
    criteria:
      - given: A client has an address change waiting for approval
        when: The client appears in the results
        then: An orange dot is shown on the row
      - given: An application has status SUBMITTED
        when: The application appears in the results
        then: An orange dot is shown on the row
      - given: An application is approved or a client has no open change
        when: The record appears in the results
        then: No dot is shown
      - given: The palette is open
        when: The user reads the footer
        then: It shows "Waiting for someone" next to a dot
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - SearchPalette
            - Result
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The system lets the user move through the results and open one with the keyboard, while focus stays in the search box.
    criteria:
      - given: Results are listed
        when: The user presses ArrowDown or ArrowUp
        then: The highlighted row moves down or up and wraps from the last to the first row and back
      - given: A row is highlighted
        when: The user presses Enter
        then: The app navigates to that row's page and the palette closes
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box
      - given: The user changes the search text
        when: The results update
        then: The first result is highlighted
      - given: No result matches
        when: The user presses Enter or an arrow key
        then: Nothing happens
      - given: The arrow keys move the highlight past the visible edge of the list
        when: The highlight changes
        then: The highlighted row is scrolled into view
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - activeIndex
            - activeResult
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The system lets the user highlight a row by moving the mouse over it and open it with a click. Clicks inside the palette do not take focus from the search box.
    criteria:
      - given: Results are listed
        when: The user moves the mouse over a row
        then: That row becomes highlighted
      - given: The list scrolls under a mouse that has not moved
        when: A row passes under the pointer
        then: The highlight does not change, because the pointer position is unchanged
      - given: Results are listed
        when: The user clicks a row
        then: The app navigates to that row's page and the palette closes
      - given: The palette is open
        when: The user clicks the dark area outside the dialog
        then: The palette closes
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onOptionMouseMove
            - lastPointer
            - open
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system manages focus when the palette closes. After opening a result, focus moves to the main content. After dismissing, focus returns to where it was.
    criteria:
      - given: The palette was opened from the Search button
        when: The user dismisses it with Escape, the shortcut or a click outside
        then: Focus returns to the Search button
      - given: The palette was opened with the shortcut while a control had focus
        when: The user dismisses it
        then: Focus returns to that control if it is still on the page, otherwise to the Search button
      - given: The user opens a result
        when: The palette closes
        then: The main content area receives focus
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
    description: The system handles a failed load by keeping the page shortcuts usable and telling the user.
    criteria:
      - given: Loading clients or applications fails
        when: At least one result (a page) is listed
        then: A red bar reads "Could not load clients and applications. Showing pages only."
      - given: Loading fails
        when: The current text matches no result
        then: The palette shows "Could not load clients and applications." in an error style
      - given: The palette is open
        when: The user opens it again
        then: It tries to load the records again
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
            - api
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.
    criteria:
      - given: The palette is open
        when: A screen reader inspects it
        then: There is a modal dialog named "Search" and a combobox named "Search clients and applications" that controls a listbox named "Results"
      - given: A row is highlighted
        when: A screen reader inspects the combobox
        then: Its active descendant is the highlighted option, which is marked selected
      - given: The result list changes
        when: A screen reader is listening
        then: The empty or loading message is announced politely
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The system shows a search toolbar above the Clients and Account opening lists. It has a text filter with a clear button, an All / waiting switch with a count, and a result count.
    criteria:
      - given: A list page has rows
        when: The user types in the filter box ("Filter clients" or "Filter applications")
        then: Only rows where every typed word matches the row's values are shown
      - given: The filter box has text
        when: The user clicks "Clear search"
        then: The text is cleared and focus returns to the filter box
      - given: Some rows are waiting for someone
        when: The user presses the waiting button ("To approve" or "In review")
        then: Only waiting rows are shown, and the button shows the waiting count when it is above zero
      - given: The list is filtered
        when: Fewer rows are shown than loaded
        then: The count reads "<shown> of <total> clients" or "... applications"; otherwise it shows the total
      - given: No rows match
        when: The list is empty because of the filter
        then: An empty state offers a "Show all clients" or "Show all applications" button that clears the filter and the switch
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
---

# Global search

A search palette that users open from the top bar or with Cmd/Ctrl+K. It jumps to a client, an application or a page. The same word-matching helper and list toolbar also filter the Clients and Account opening lists.

## Purpose

Advisors, Supervising Principals and Operations users use it to reach a client, an application or a main page without going through the lists. It also shows which records are waiting for someone.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette from the Search button in the top bar or with Cmd+K (macOS) or Ctrl+K, and the shortcut closes it again.

- **Given** The app is open and the palette is closed, **when** The user clicks the Search button in the top bar, **then** A dialog named "Search" opens and the search box has focus.
- **Given** The app is open and the palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The browser's default action is prevented and the palette opens.
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes.
- **Given** The Search button is shown, **when** The user reads its shortcut hint, **then** It shows ⌘K on Mac, iPhone or iPad user agents and "Ctrl K" otherwise.

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`, `closeSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system always offers three page shortcuts: Clients, Account opening and New account application.

- **Given** The palette is open with an empty search box, **when** The user looks at the results, **then** A "Go to" group lists Clients, Account opening and New account application.
- **Given** The palette is open, **when** The user types "start" or "open", **then** New account application matches because of its hidden search words.
- **Given** The records have not loaded or failed to load, **when** The user types a page name, **then** The matching page is still listed.

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`, `Result`)

Tests: none yet

### CAP-SEARCH-B03: The system loads every client and every application each time the palette opens, so the results are current.

- **Given** The palette has just opened, **when** The client and application requests are still running, **then** If nothing matches yet, the palette shows "Loading…".
- **Given** A client or application was added since the palette last opened, **when** The user opens the palette again, **then** The new record can be found.
- **Given** The palette is open, **when** It loads data, **then** It calls GET /api/clients and GET /api/applications through the browser API client.

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `src/api/client.ts` (`api`, `request`, `ApiError`)

Tests: none yet

### CAP-SEARCH-B04: The system filters results as the user types. Every word typed must appear, in any order and ignoring case, in the title, the subtitle or the record's search text.

- **Given** The palette is open, **when** The user types a client's name, client ID, account number, email, or part of the address or city, **then** That client is listed under "Clients".
- **Given** The palette is open, **when** The user types an applicant's name, an application ID, email, account type label or account number, **then** That application is listed under "Applications".
- **Given** The palette is open, **when** The user types two words that both appear somewhere in one record, **then** The record is listed.
- **Given** The palette is open, **when** The user types a word that appears in no record, **then** Nothing is listed and the palette shows "Nothing matches “<query>”.".

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`)

Tests: none yet

### CAP-SEARCH-B05: The system groups results under "Go to", "Clients" and "Applications" headings, in that order. It shows an icon for pages and initials for people, and an ID code on records.

- **Given** Results from more than one kind match, **when** The list is shown, **then** Each kind appears under its own heading.
- **Given** A page result, **when** It is shown, **then** It has an icon tile and no ID code.
- **Given** A client or application result, **when** It is shown, **then** It has a round initials mark (first and last name letters, upper case, hidden from screen readers) and its ID on the right.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-SEARCH-B06: The system marks records that are waiting for someone with an orange dot and explains it in the footer.

- **Given** A client has an address change waiting for approval, **when** The client appears in the results, **then** An orange dot is shown on the row.
- **Given** An application has status SUBMITTED, **when** The application appears in the results, **then** An orange dot is shown on the row.
- **Given** An application is approved or a client has no open change, **when** The record appears in the results, **then** No dot is shown.
- **Given** The palette is open, **when** The user reads the footer, **then** It shows "Waiting for someone" next to a dot.

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`, `Result`)

Tests: none yet

### CAP-SEARCH-B07: The system lets the user move through the results and open one with the keyboard, while focus stays in the search box.

- **Given** Results are listed, **when** The user presses ArrowDown or ArrowUp, **then** The highlighted row moves down or up and wraps from the last to the first row and back.
- **Given** A row is highlighted, **when** The user presses Enter, **then** The app navigates to that row's page and the palette closes.
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes.
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box.
- **Given** The user changes the search text, **when** The results update, **then** The first result is highlighted.
- **Given** No result matches, **when** The user presses Enter or an arrow key, **then** Nothing happens.
- **Given** The arrow keys move the highlight past the visible edge of the list, **when** The highlight changes, **then** The highlighted row is scrolled into view.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `activeIndex`, `activeResult`, `open`)

Tests: none yet

### CAP-SEARCH-B08: The system lets the user highlight a row by moving the mouse over it and open it with a click. Clicks inside the palette do not take focus from the search box.

- **Given** Results are listed, **when** The user moves the mouse over a row, **then** That row becomes highlighted.
- **Given** The list scrolls under a mouse that has not moved, **when** A row passes under the pointer, **then** The highlight does not change, because the pointer position is unchanged.
- **Given** Results are listed, **when** The user clicks a row, **then** The app navigates to that row's page and the palette closes.
- **Given** The palette is open, **when** The user clicks the dark area outside the dialog, **then** The palette closes.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `lastPointer`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system manages focus when the palette closes. After opening a result, focus moves to the main content. After dismissing, focus returns to where it was.

- **Given** The palette was opened from the Search button, **when** The user dismisses it with Escape, the shortcut or a click outside, **then** Focus returns to the Search button.
- **Given** The palette was opened with the shortcut while a control had focus, **when** The user dismisses it, **then** Focus returns to that control if it is still on the page, otherwise to the Search button.
- **Given** The user opens a result, **when** The palette closes, **then** The main content area receives focus.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system handles a failed load by keeping the page shortcuts usable and telling the user.

- **Given** Loading clients or applications fails, **when** At least one result (a page) is listed, **then** A red bar reads "Could not load clients and applications. Showing pages only.".
- **Given** Loading fails, **when** The current text matches no result, **then** The palette shows "Could not load clients and applications." in an error style.
- **Given** The palette is open, **when** The user opens it again, **then** It tries to load the records again.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`ApiError`, `request`, `api`)

Tests: none yet

### CAP-SEARCH-B11: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.

- **Given** The palette is open, **when** A screen reader inspects it, **then** There is a modal dialog named "Search" and a combobox named "Search clients and applications" that controls a listbox named "Results".
- **Given** A row is highlighted, **when** A screen reader inspects the combobox, **then** Its active descendant is the highlighted option, which is marked selected.
- **Given** The result list changes, **when** A screen reader is listening, **then** The empty or loading message is announced politely.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The system shows a search toolbar above the Clients and Account opening lists. It has a text filter with a clear button, an All / waiting switch with a count, and a result count.

- **Given** A list page has rows, **when** The user types in the filter box ("Filter clients" or "Filter applications"), **then** Only rows where every typed word matches the row's values are shown.
- **Given** The filter box has text, **when** The user clicks "Clear search", **then** The text is cleared and focus returns to the filter box.
- **Given** Some rows are waiting for someone, **when** The user presses the waiting button ("To approve" or "In review"), **then** Only waiting rows are shown, and the button shows the waiting count when it is above zero.
- **Given** The list is filtered, **when** Fewer rows are shown than loaded, **then** The count reads "<shown> of <total> clients" or "... applications"; otherwise it shows the total.
- **Given** No rows match, **when** The list is empty because of the filter, **then** An empty state offers a "Show all clients" or "Show all applications" button that clears the filter and the switch.

Code: `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

## Business rules

- A search matches a result only when every whitespace-separated word of the query is found, ignoring case, in the joined title, subtitle and search text. An empty query matches everything.
- The palette always includes three page results: Clients (/clients), Account opening (/applications) and New account application (/applications/new).
- Client results search the client ID, account number, email and formatted address, plus the name and address shown as title and subtitle.
- Application results search the application ID, applicant email, account type label and account number (if any), plus the applicant name and "<type> application" subtitle.
- A client result is marked as waiting when the client has a pending address change status. An application result is marked as waiting when its status is SUBMITTED.
- The palette loads clients and applications together. If either request fails, no records are shown.
- Search runs in the browser on the loaded rows. The server has no search endpoint.
- The list toolbar filters only rows the page has already loaded.
- Initials in the avatar are the first letter of the first and last word of the name, in upper case.

## Workflows

### Jump to a record with the keyboard

1. Press Cmd+K or Ctrl+K from any page.
2. The palette opens, the search box has focus and the records start loading.
3. Type a name, ID or city.
4. Press ArrowDown or ArrowUp to highlight a result.
5. Press Enter. The app navigates to the client, application or page and focus moves to the main content.

### Jump to a record with the mouse

1. Click the Search button in the top bar.
2. Type in the search box.
3. Click a result row. The app navigates and the palette closes.

### Dismiss the palette

1. Open the palette.
2. Press Escape, press the shortcut again, or click outside the dialog.
3. The palette closes and focus returns to the element that opened it.

### Filter a list page

1. Open Clients or Account opening.
2. Type in the filter box and/or press the waiting button.
3. The table narrows and the count updates.
4. Press "Clear search" or "Show all …" to go back to the full list.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Called by the palette (loadRecords) to get all clients, including pendingChangeStatus. |
| GET | `/api/applications` | Called by the palette (loadRecords) to get all applications, newest first. |

## Security

- Search needs no login and has no role check. Anyone using the app can search all clients and applications, because the demo has no login and the two list endpoints take no actor.
- The palette only reads data (GET requests). It sends no actor and changes nothing.
- Opening a result is plain navigation. The destination pages apply their own role rules.

## Known issues

- No test in the repo covers the search palette, the Cmd/Ctrl+K shortcut, or ListToolbar. src/App.test.tsx and server/api.test.ts do not mention them.
- The palette loads clients and applications with Promise.all, so one failed request hides both lists.
- The records are fetched again every time the palette opens, and nothing is cached.
- The "Could not load…" message in the empty area also appears when a query merely matches nothing after a load failure.
- Typing in the palette does not search on the server, so results depend on every record being returned by the list endpoints. TODO-VERIFY: behavior with large data sets.
- The palette's placeholder ("Search by name, ID or city") does not mention that email, account number and account type also match.

## Sources

- `src/api/client.ts`
- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientsPage.tsx`
