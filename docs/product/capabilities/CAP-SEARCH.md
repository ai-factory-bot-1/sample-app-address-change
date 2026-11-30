---
id: CAP-SEARCH
title: Global search
description: A search palette that opens from the top bar or with Cmd/Ctrl+K. It jumps to a page, client or application by name, ID, email, account number, address or city. It works with the keyboard or the mouse.
sources:
  - src/api/client.ts
  - src/api/contract.ts
  - src/components/Avatar.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/router.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette when the user clicks the Search button in the top bar.
    criteria:
      - given: The user is on any page
        when: They click the Search button in the top bar
        then: A modal dialog named "Search" opens, with the search box focused and empty.
      - given: The palette is open
        when: The user looks at the search box
        then: It shows the placeholder "Search by name, ID or city" and an "esc" key hint.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - searchButton
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The system opens and closes the palette with Cmd+K on macOS or Ctrl+K elsewhere, from anywhere in the app.
    criteria:
      - given: The palette is closed
        when: The user presses Cmd+K or Ctrl+K
        then: The default browser action is cancelled and the palette opens.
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The system shows the shortcut that fits the user's platform on the Search button.
    criteria:
      - given: The user agent contains Mac, iPhone or iPad
        when: The top bar renders
        then: The Search button shows "⌘K".
      - given: The user agent is anything else
        when: The top bar renders
        then: The Search button shows "Ctrl K".
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - SHORTCUT
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system lists three pages (Clients, Account opening, New account application) plus every client and application. It reloads the records each time the palette opens.
    criteria:
      - given: The palette opens
        when: The search box is empty
        then: The results show a "Go to" group with Clients, Account opening and New account application. Once the records load, "Clients" and "Applications" groups appear.
      - given: The palette opens
        when: It loads
        then: It fetches the client list and the application list together, so the records are current at that moment.
      - given: The user closes the palette and opens it again
        when: The palette opens
        then: The records are fetched again.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
            - Result
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: src/api/contract.ts
          symbols:
            - ClientsResponse
            - ApplicationsResponse
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system filters results as the user types. Every word typed must appear somewhere in the result's searchable text, ignoring case.
    criteria:
      - given: The palette has loaded the records
        when: The user types a client's name, client ID, account number, email, or any part of the address such as the city
        then: Only results containing all typed words are shown, and the client is among them.
      - given: The palette has loaded the records
        when: The user types an applicant's name, application ID, email, account type label or account number
        then: The matching application is shown.
      - given: The user types words separated by extra spaces or in upper case
        when: Matching runs
        then: Whitespace is ignored and the match is case-insensitive.
      - given: The user types a word that appears in no result
        when: Matching runs
        then: No results are shown.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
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
  - id: CAP-SEARCH-B06
    description: The system groups results under Go to, Clients and Applications. Each row shows a title, a sub line, the record ID, and an icon or initials.
    criteria:
      - given: Results from several kinds are shown
        when: The list renders
        then: Rows sit under the group headings "Go to", "Clients" and "Applications", in that order.
      - given: A page result
        when: It renders
        then: It shows an icon tile, with no record ID.
      - given: A client or application result
        when: It renders
        then: It shows the person's initials in an avatar and the ID (for example C-1001 or APP-1). A client's sub line is the formatted address. An application's sub line is "<account type> application".
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - groups
            - Result
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/Icon.tsx
          symbols:
            - Icon
            - ICONS
            - IconName
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The system marks records that are waiting for a person with an orange dot and explains it in the footer.
    criteria:
      - given: A client has an address change awaiting approval
        when: Its row renders
        then: The row shows a dot.
      - given: An application has status SUBMITTED
        when: Its row renders
        then: The row shows a dot.
      - given: A client has no pending change, or an application is approved
        when: The row renders
        then: The row shows no dot.
      - given: The palette is open
        when: The user looks at the footer
        then: It shows the hints "to move" and "to open" and the legend "Waiting for someone".
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - loadRecords
            - Result
            - SearchPalette
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The system lets the user move through results with the keyboard and open one. Focus stays in the search box.
    criteria:
      - given: Results are shown
        when: The user presses ArrowDown or ArrowUp
        then: The highlight moves one row and wraps from last to first, or first to last.
      - given: The user types a new query
        when: Results change
        then: The highlight returns to the first result.
      - given: A row is highlighted
        when: The user presses Enter
        then: The app goes to that result's page and the palette closes.
      - given: There are no results
        when: The user presses Enter or an arrow key
        then: Nothing happens.
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box.
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes.
      - given: The highlighted row moves out of view
        when: The highlight changes
        then: The list scrolls to keep the row visible.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - activeIndex
            - activeResult
            - open
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system lets the user use the mouse. Hovering highlights a row, clicking opens it, and clicking outside the dialog closes it.
    criteria:
      - given: Results are shown
        when: The user moves the pointer over a row
        then: That row becomes highlighted.
      - given: The list scrolls under a pointer that has not moved
        when: A mouse-move event fires with the same coordinates
        then: The highlight does not change.
      - given: A row is shown
        when: The user clicks it
        then: The app goes to that result's page and the palette closes.
      - given: The palette is open
        when: The user presses the mouse on the dark backdrop outside the dialog
        then: The palette closes.
      - given: The user presses the mouse on a row or the footer
        when: The press happens
        then: The search box keeps focus.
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
  - id: CAP-SEARCH-B10
    description: The system moves focus sensibly when the palette closes.
    criteria:
      - given: The palette closed by Escape, the backdrop or the shortcut
        when: The element that had focus before is still on the page
        then: Focus returns to that element.
      - given: The palette closed by Escape, the backdrop or the shortcut
        when: The previous element is gone, or there was none
        then: Focus goes to the Search button.
      - given: The user opened the palette with the Search button
        when: It closes without navigating
        then: Focus returns to the Search button.
      - given: The user opens a result
        when: The palette closes after navigating
        then: Focus moves to the main content area.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - closeSearch
            - returnFocusTo
            - mainRef
            - searchButton
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The system shows loading, empty and error states in the palette.
    criteria:
      - given: The records have not loaded and the query matches no page
        when: The palette is open
        then: It shows "Loading…".
      - given: The records have loaded and nothing matches the query
        when: The palette is open
        then: It shows `Nothing matches “<query>”.` and hides the results list.
      - given: Loading the records failed but some pages match the query
        when: The palette is open
        then: The pages are shown with an alert reading "Could not load clients and applications. Showing pages only."
      - given: Loading the records failed and no result matches
        when: The palette is open
        then: It shows "Could not load clients and applications.".
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.
    criteria:
      - given: The palette is open
        when: A screen reader inspects it
        then: The dialog is named "Search" and aria-modal is set. The input is a combobox named "Search clients and applications" that controls the "Results" listbox.
      - given: A row is highlighted
        when: The highlight moves
        then: The input's active descendant points to that row, which has aria-selected true.
      - given: The results change
        when: Text such as the empty message appears
        then: The message is announced through a polite live region. Dots and icons are hidden from screen readers.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - groups
        - path: src/components/Icon.tsx
          symbols:
            - Icon
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
      tests: []
    provenance: inferred
---

# Global search

A search palette that opens from the top bar or with Cmd/Ctrl+K. It jumps to a page, client or application by name, ID, email, account number, address or city. It works with the keyboard or the mouse.

## Purpose

Advisors, Supervising Principals and Operations use it to reach a client, an application or a main page without going through the lists. It also shows which records are waiting for a person to act.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette when the user clicks the Search button in the top bar.

- **Given** The user is on any page, **when** They click the Search button in the top bar, **then** A modal dialog named "Search" opens, with the search box focused and empty..
- **Given** The palette is open, **when** The user looks at the search box, **then** It shows the placeholder "Search by name, ID or city" and an "esc" key hint..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `searchButton`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system opens and closes the palette with Cmd+K on macOS or Ctrl+K elsewhere, from anywhere in the app.

- **Given** The palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The default browser action is cancelled and the palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B03: The system shows the shortcut that fits the user's platform on the Search button.

- **Given** The user agent contains Mac, iPhone or iPad, **when** The top bar renders, **then** The Search button shows "⌘K"..
- **Given** The user agent is anything else, **when** The top bar renders, **then** The Search button shows "Ctrl K"..

Code: `src/components/Shell.tsx` (`SHORTCUT`, `Shell`)

Tests: none yet

### CAP-SEARCH-B04: The system lists three pages (Clients, Account opening, New account application) plus every client and application. It reloads the records each time the palette opens.

- **Given** The palette opens, **when** The search box is empty, **then** The results show a "Go to" group with Clients, Account opening and New account application. Once the records load, "Clients" and "Applications" groups appear..
- **Given** The palette opens, **when** It loads, **then** It fetches the client list and the application list together, so the records are current at that moment..
- **Given** The user closes the palette and opens it again, **when** The palette opens, **then** The records are fetched again..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`, `Result`), `src/api/client.ts` (`api`, `request`), `src/api/contract.ts` (`ClientsResponse`, `ApplicationsResponse`, `ClientSummary`)

Tests: none yet

### CAP-SEARCH-B05: The system filters results as the user types. Every word typed must appear somewhere in the result's searchable text, ignoring case.

- **Given** The palette has loaded the records, **when** The user types a client's name, client ID, account number, email, or any part of the address such as the city, **then** Only results containing all typed words are shown, and the client is among them..
- **Given** The palette has loaded the records, **when** The user types an applicant's name, application ID, email, account type label or account number, **then** The matching application is shown..
- **Given** The user types words separated by extra spaces or in upper case, **when** Matching runs, **then** Whitespace is ignored and the match is case-insensitive..
- **Given** The user types a word that appears in no result, **when** Matching runs, **then** No results are shown..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/components/ListToolbar.tsx` (`matchesQuery`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B06: The system groups results under Go to, Clients and Applications. Each row shows a title, a sub line, the record ID, and an icon or initials.

- **Given** Results from several kinds are shown, **when** The list renders, **then** Rows sit under the group headings "Go to", "Clients" and "Applications", in that order..
- **Given** A page result, **when** It renders, **then** It shows an icon tile, with no record ID..
- **Given** A client or application result, **when** It renders, **then** It shows the person's initials in an avatar and the ID (for example C-1001 or APP-1). A client's sub line is the formatted address. An application's sub line is "<account type> application"..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `groups`, `Result`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`, `ICONS`, `IconName`)

Tests: none yet

### CAP-SEARCH-B07: The system marks records that are waiting for a person with an orange dot and explains it in the footer.

- **Given** A client has an address change awaiting approval, **when** Its row renders, **then** The row shows a dot..
- **Given** An application has status SUBMITTED, **when** Its row renders, **then** The row shows a dot..
- **Given** A client has no pending change, or an application is approved, **when** The row renders, **then** The row shows no dot..
- **Given** The palette is open, **when** The user looks at the footer, **then** It shows the hints "to move" and "to open" and the legend "Waiting for someone"..

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `Result`, `SearchPalette`), `src/api/contract.ts` (`ClientSummary`)

Tests: none yet

### CAP-SEARCH-B08: The system lets the user move through results with the keyboard and open one. Focus stays in the search box.

- **Given** Results are shown, **when** The user presses ArrowDown or ArrowUp, **then** The highlight moves one row and wraps from last to first, or first to last..
- **Given** The user types a new query, **when** Results change, **then** The highlight returns to the first result..
- **Given** A row is highlighted, **when** The user presses Enter, **then** The app goes to that result's page and the palette closes..
- **Given** There are no results, **when** The user presses Enter or an arrow key, **then** Nothing happens..
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box..
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes..
- **Given** The highlighted row moves out of view, **when** The highlight changes, **then** The list scrolls to keep the row visible..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `activeIndex`, `activeResult`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B09: The system lets the user use the mouse. Hovering highlights a row, clicking opens it, and clicking outside the dialog closes it.

- **Given** Results are shown, **when** The user moves the pointer over a row, **then** That row becomes highlighted..
- **Given** The list scrolls under a pointer that has not moved, **when** A mouse-move event fires with the same coordinates, **then** The highlight does not change..
- **Given** A row is shown, **when** The user clicks it, **then** The app goes to that result's page and the palette closes..
- **Given** The palette is open, **when** The user presses the mouse on the dark backdrop outside the dialog, **then** The palette closes..
- **Given** The user presses the mouse on a row or the footer, **when** The press happens, **then** The search box keeps focus..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `lastPointer`, `open`)

Tests: none yet

### CAP-SEARCH-B10: The system moves focus sensibly when the palette closes.

- **Given** The palette closed by Escape, the backdrop or the shortcut, **when** The element that had focus before is still on the page, **then** Focus returns to that element..
- **Given** The palette closed by Escape, the backdrop or the shortcut, **when** The previous element is gone, or there was none, **then** Focus goes to the Search button..
- **Given** The user opened the palette with the Search button, **when** It closes without navigating, **then** Focus returns to the Search button..
- **Given** The user opens a result, **when** The palette closes after navigating, **then** Focus moves to the main content area..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`, `searchButton`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B11: The system shows loading, empty and error states in the palette.

- **Given** The records have not loaded and the query matches no page, **when** The palette is open, **then** It shows "Loading…"..
- **Given** The records have loaded and nothing matches the query, **when** The palette is open, **then** It shows `Nothing matches “<query>”.` and hides the results list..
- **Given** Loading the records failed but some pages match the query, **when** The palette is open, **then** The pages are shown with an alert reading "Could not load clients and applications. Showing pages only.".
- **Given** Loading the records failed and no result matches, **when** The palette is open, **then** It shows "Could not load clients and applications."..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B12: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.

- **Given** The palette is open, **when** A screen reader inspects it, **then** The dialog is named "Search" and aria-modal is set. The input is a combobox named "Search clients and applications" that controls the "Results" listbox..
- **Given** A row is highlighted, **when** The highlight moves, **then** The input's active descendant points to that row, which has aria-selected true..
- **Given** The results change, **when** Text such as the empty message appears, **then** The message is announced through a polite live region. Dots and icons are hidden from screen readers..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `groups`), `src/components/Icon.tsx` (`Icon`), `src/components/Avatar.tsx` (`Avatar`)

Tests: none yet

## Business rules

- Search runs in the browser over rows loaded when the palette opens. There is no server-side search endpoint.
- A result matches only if every whitespace-separated word of the query appears, case-insensitively, in the combined title, sub line and extra text of that result.
- A client matches on name, client ID, account number, email and the formatted address (street, city, state, ZIP).
- An application matches on applicant name, application ID, email, account type label and account number if set.
- Page results match on title, sub line and a few keywords. New account application also matches "start" and "open"; Account opening also matches "applications".
- Results always appear in the order Go to, Clients, Applications. Within a group they follow the order the lists return them: clients in stored order, applications newest first.
- The orange dot means a person has to act. It shows for a client with a pending address change and for an application with status SUBMITTED.
- The palette is the same for every role. It does not depend on the acting role.

## Workflows

### Find and open a record by keyboard

1. Press Cmd+K or Ctrl+K anywhere in the app.
2. The palette opens and loads clients and applications.
3. Type a name, ID, email or city.
4. Press ArrowDown or ArrowUp to highlight a result.
5. Press Enter to go to that page.
6. The palette closes and focus moves to the main content.

### Find and open a record by mouse

1. Click Search in the top bar.
2. Type a query.
3. Click a result row.
4. The app goes to that page and the palette closes.

### Dismiss without choosing

1. Open the palette.
2. Press Escape, press Cmd/Ctrl+K again, or click the backdrop.
3. The palette closes and focus returns to the previous element or the Search button.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Read by the palette each time it opens, to build the Clients results. Each client's pendingChangeStatus drives the waiting dot. |
| GET | `/api/applications` | Read by the palette each time it opens, to build the Applications results. Status SUBMITTED drives the waiting dot. |

## Security

- The palette sends no actor and does no role check, so every role sees the same clients and applications.
- The two endpoints it reads are unauthenticated GET routes. The app has no login; the role is picked in the top bar.
- Search text stays in the browser and is never sent to the server.

## Known issues

- No test covers the search palette. The only UI tests are in src/App.test.tsx, and none opens the palette. The shortcut, filtering, keyboard use and error states are untested.
- The palette loads clients and applications with Promise.all. If one request fails, neither list is shown and only pages remain.
- Results are not capped or paged, so a very large data set renders every matching row.
- The waiting dot is hidden from screen readers (aria-hidden), so its meaning is not announced for each row.
- The "Go to" rows for pages are filtered by the query as well, so a query like "john" hides the page shortcuts.
- matchesQuery lives in ListToolbar.tsx and is also used by the list pages, so a change to it affects those lists too.
- TODO-VERIFY: whether Cmd/Ctrl+K should also fire while the user types in a form field. The code intercepts it everywhere.

## Sources

- `src/api/client.ts`
- `src/api/contract.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/router.tsx`
