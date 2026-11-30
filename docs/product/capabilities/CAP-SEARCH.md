---
id: CAP-SEARCH
title: Global search
description: A search palette that opens from the top bar or with Cmd/Ctrl+K. It searches clients, applications and app pages, supports keyboard navigation, and opens the record or page the user picks.
sources:
  - src/api/client.ts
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
      - given: The user is on any page and the palette is closed
        when: The user clicks the top bar Search button
        then: A dialog named Search opens with the search box focused and the placeholder "Search by name, ID or city"
      - given: The palette is closed
        when: The user looks at the Search button
        then: It shows the shortcut hint ⌘K on Mac, iPhone and iPad, and Ctrl K on other platforms
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - openSearch
            - SHORTCUT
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
        then: The palette closes as a dismiss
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
        then: The list shows the "Go to" group (Clients, Account opening, New account application), then every client, then every application
      - given: A client or application is listed
        when: The user reads the row
        then: A client shows its name, its formatted mailing address and its client ID. An application shows the applicant name, "<account type label> application" and its application ID
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - Result
            - loadRecords
            - groups
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system loads the current clients and applications each time the palette opens.
    criteria:
      - given: The palette has just opened
        when: It mounts
        then: It requests the client list and the application list together and adds the records to the results when both succeed
      - given: A client or application changed since the palette was last open
        when: The user opens the palette again
        then: The new data is requested again and shown
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
        - path: src/api/client.ts
          symbols:
            - api
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system filters results as the user types. A result stays only if every typed word appears, in any order and ignoring case, in its title, subtitle or searchable text.
    criteria:
      - given: The palette is open
        when: The user types several words
        then: Only results that contain every word, in any order and in any case, in the title, subtitle or search text remain
      - given: The palette is open
        when: The user clears the box or types only spaces
        then: All results show
      - given: A client is listed
        when: The user types its client ID, account number, email or part of its address
        then: The client stays in the list
      - given: An application is listed
        when: The user types its application ID, the applicant's email, the account type label or its account number
        then: The application stays in the list
      - given: The user types text
        when: The results change
        then: The highlighted row goes back to the first result
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - Result
            - PAGES
            - loadRecords
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The system lets the user move through results with the keyboard and open the highlighted one.
    criteria:
      - given: The palette shows results
        when: The user presses ArrowDown or ArrowUp
        then: The highlight moves one row and wraps from last to first and first to last, and the row is scrolled into view
      - given: A result is highlighted
        when: The user presses Enter
        then: The app navigates to that result's page and the palette closes
      - given: No result matches
        when: The user presses an arrow key or Enter
        then: Nothing is highlighted and nothing opens
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box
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
      - given: The palette shows results
        when: The user moves the pointer over a row
        then: That row is highlighted
      - given: The pointer is still but the list scrolls under it
        when: A mouse move event fires with the same coordinates
        then: The highlight does not change
      - given: A row is visible
        when: The user clicks it
        then: The app navigates to that result's page and the palette closes
      - given: The user presses the mouse on a row or the footer
        when: The press happens
        then: Focus stays in the search box
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onOptionMouseMove
            - lastPointer
            - open
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The system closes the palette without navigating when the user presses Escape or clicks outside it.
    criteria:
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes and the page does not change
      - given: The palette is open
        when: The user presses the mouse on the dark backdrop outside the dialog
        then: The palette closes and the page does not change
      - given: The palette is open
        when: The user presses the mouse inside the dialog
        then: The palette stays open
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - closeSearch
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The system manages focus when the palette closes.
    criteria:
      - given: The palette was opened from the Search button or by shortcut
        when: The user dismisses it (Escape, backdrop, or Cmd/Ctrl+K)
        then: Focus returns to the element that was focused before it opened, or to the Search button if that element is gone or none was focused
      - given: The user picks a result
        when: The palette closes after navigation
        then: Focus moves to the main content area, not back to the trigger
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
        when: The client row shows
        then: It has the dot and the client ID code
      - given: An application has status SUBMITTED
        when: The application row shows
        then: It has the dot and the application ID code
      - given: A client has no pending change, or an application is approved
        when: The row shows
        then: It has the ID code but no dot
      - given: The palette is open
        when: The user reads the footer
        then: It explains the dot as "Waiting for someone" and shows the hints for moving (↑ ↓) and opening (↵)
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - Result
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The system shows an icon for page results and the person's initials for client and application results.
    criteria:
      - given: A page result is listed
        when: The row shows
        then: It shows an icon tile (users, file-plus or plus)
      - given: A client or application result is listed
        when: The row shows
        then: It shows a small round avatar with the first letter of the first and last name in upper case
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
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
  - id: CAP-SEARCH-B12
    description: The system shows loading, empty and error states inside the palette.
    criteria:
      - given: The records have not loaded yet
        when: The typed text matches no page
        then: The palette shows "Loading…"
      - given: The records have loaded
        when: Nothing matches the typed text
        then: The palette hides the list and shows "Nothing matches “<text>”."
      - given: Loading the records failed and pages still match
        when: The palette shows results
        then: An alert bar reads "Could not load clients and applications. Showing pages only."
      - given: Loading failed and nothing matches
        when: The palette shows the empty area
        then: It shows "Could not load clients and applications."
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
        then: The container is a modal dialog named Search, and the input is a combobox named "Search clients and applications" that controls the listbox named Results
      - given: A result is highlighted
        when: A screen reader reads the input
        then: The input's active descendant is that option and the option is marked selected
      - given: Results are grouped
        when: A screen reader reads the list
        then: Each group is labelled by its heading, and the empty message area is a polite live region
      - given: The top bar is shown
        when: A screen reader reads the Search button
        then: It declares a dialog popup and the keyboard shortcut Meta+K / Control+K
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - groups
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B14
    description: The system provides the shared word-matching helper that the list pages also use for their own filter boxes.
    criteria:
      - given: A query and a list of strings
        when: matchesQuery runs
        then: It returns true only if every whitespace-separated word of the query is found, ignoring case, in the strings joined together
      - given: A query that is empty or only spaces
        when: matchesQuery runs
        then: It returns true
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
            - ListToolbar
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
---

# Global search

A search palette that opens from the top bar or with Cmd/Ctrl+K. It searches clients, applications and app pages, supports keyboard navigation, and opens the record or page the user picks.

## Purpose

Advisors, Supervising Principals and Operations staff use it to jump to a client, an application or a page without going through the lists. It also shows which records are waiting for a person.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette when the user clicks the Search button in the top bar.

- **Given** The user is on any page and the palette is closed, **when** The user clicks the top bar Search button, **then** A dialog named Search opens with the search box focused and the placeholder "Search by name, ID or city".
- **Given** The palette is closed, **when** The user looks at the Search button, **then** It shows the shortcut hint ⌘K on Mac, iPhone and iPad, and Ctrl K on other platforms.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `SHORTCUT`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system opens and closes the palette with Cmd+K (Mac) or Ctrl+K from anywhere in the app.

- **Given** The palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The palette opens and the browser's default action for the key is prevented.
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes as a dismiss.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B03: The system lists pages, clients and applications in the palette, grouped under the headings "Go to", "Clients" and "Applications".

- **Given** The palette is open and the search box is empty, **when** The records have loaded, **then** The list shows the "Go to" group (Clients, Account opening, New account application), then every client, then every application.
- **Given** A client or application is listed, **when** The user reads the row, **then** A client shows its name, its formatted mailing address and its client ID. An application shows the applicant name, "<account type label> application" and its application ID.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `Result`, `loadRecords`, `groups`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-SEARCH-B04: The system loads the current clients and applications each time the palette opens.

- **Given** The palette has just opened, **when** It mounts, **then** It requests the client list and the application list together and adds the records to the results when both succeed.
- **Given** A client or application changed since the palette was last open, **when** The user opens the palette again, **then** The new data is requested again and shown.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`api`)

Tests: none yet

### CAP-SEARCH-B05: The system filters results as the user types. A result stays only if every typed word appears, in any order and ignoring case, in its title, subtitle or searchable text.

- **Given** The palette is open, **when** The user types several words, **then** Only results that contain every word, in any order and in any case, in the title, subtitle or search text remain.
- **Given** The palette is open, **when** The user clears the box or types only spaces, **then** All results show.
- **Given** A client is listed, **when** The user types its client ID, account number, email or part of its address, **then** The client stays in the list.
- **Given** An application is listed, **when** The user types its application ID, the applicant's email, the account type label or its account number, **then** The application stays in the list.
- **Given** The user types text, **when** The results change, **then** The highlighted row goes back to the first result.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`, `loadRecords`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B06: The system lets the user move through results with the keyboard and open the highlighted one.

- **Given** The palette shows results, **when** The user presses ArrowDown or ArrowUp, **then** The highlight moves one row and wraps from last to first and first to last, and the row is scrolled into view.
- **Given** A result is highlighted, **when** The user presses Enter, **then** The app navigates to that result's page and the palette closes.
- **Given** No result matches, **when** The user presses an arrow key or Enter, **then** Nothing is highlighted and nothing opens.
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`, `activeResult`)

Tests: none yet

### CAP-SEARCH-B07: The system lets the user pick a result with the mouse. Hovering highlights a result and clicking opens it.

- **Given** The palette shows results, **when** The user moves the pointer over a row, **then** That row is highlighted.
- **Given** The pointer is still but the list scrolls under it, **when** A mouse move event fires with the same coordinates, **then** The highlight does not change.
- **Given** A row is visible, **when** The user clicks it, **then** The app navigates to that result's page and the palette closes.
- **Given** The user presses the mouse on a row or the footer, **when** The press happens, **then** Focus stays in the search box.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `lastPointer`, `open`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: The system closes the palette without navigating when the user presses Escape or clicks outside it.

- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes and the page does not change.
- **Given** The palette is open, **when** The user presses the mouse on the dark backdrop outside the dialog, **then** The palette closes and the page does not change.
- **Given** The palette is open, **when** The user presses the mouse inside the dialog, **then** The palette stays open.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`), `src/components/Shell.tsx` (`Shell`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B09: The system manages focus when the palette closes.

- **Given** The palette was opened from the Search button or by shortcut, **when** The user dismisses it (Escape, backdrop, or Cmd/Ctrl+K), **then** Focus returns to the element that was focused before it opened, or to the Search button if that element is gone or none was focused.
- **Given** The user picks a result, **when** The palette closes after navigation, **then** Focus moves to the main content area, not back to the trigger.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system marks records that are waiting for a person with an orange dot, and shows the record's ID as a code.

- **Given** A client has an address change waiting for approval, **when** The client row shows, **then** It has the dot and the client ID code.
- **Given** An application has status SUBMITTED, **when** The application row shows, **then** It has the dot and the application ID code.
- **Given** A client has no pending change, or an application is approved, **when** The row shows, **then** It has the ID code but no dot.
- **Given** The palette is open, **when** The user reads the footer, **then** It explains the dot as "Waiting for someone" and shows the hints for moving (↑ ↓) and opening (↵).

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B11: The system shows an icon for page results and the person's initials for client and application results.

- **Given** A page result is listed, **when** The row shows, **then** It shows an icon tile (users, file-plus or plus).
- **Given** A client or application result is listed, **when** The row shows, **then** It shows a small round avatar with the first letter of the first and last name in upper case.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`, `ICONS`, `IconName`)

Tests: none yet

### CAP-SEARCH-B12: The system shows loading, empty and error states inside the palette.

- **Given** The records have not loaded yet, **when** The typed text matches no page, **then** The palette shows "Loading…".
- **Given** The records have loaded, **when** Nothing matches the typed text, **then** The palette hides the list and shows "Nothing matches “<text>”.".
- **Given** Loading the records failed and pages still match, **when** The palette shows results, **then** An alert bar reads "Could not load clients and applications. Showing pages only.".
- **Given** Loading failed and nothing matches, **when** The palette shows the empty area, **then** It shows "Could not load clients and applications.".

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B13: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox.

- **Given** The palette is open, **when** A screen reader reads it, **then** The container is a modal dialog named Search, and the input is a combobox named "Search clients and applications" that controls the listbox named Results.
- **Given** A result is highlighted, **when** A screen reader reads the input, **then** The input's active descendant is that option and the option is marked selected.
- **Given** Results are grouped, **when** A screen reader reads the list, **then** Each group is labelled by its heading, and the empty message area is a polite live region.
- **Given** The top bar is shown, **when** A screen reader reads the Search button, **then** It declares a dialog popup and the keyboard shortcut Meta+K / Control+K.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `groups`), `src/components/Shell.tsx` (`Shell`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-SEARCH-B14: The system provides the shared word-matching helper that the list pages also use for their own filter boxes.

- **Given** A query and a list of strings, **when** matchesQuery runs, **then** It returns true only if every whitespace-separated word of the query is found, ignoring case, in the strings joined together.
- **Given** A query that is empty or only spaces, **when** matchesQuery runs, **then** It returns true.

Code: `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

## Business rules

- A result matches only if every word of the query is a substring of the joined title, subtitle and extra search text, ignoring case.
- Pages are always searchable. Client and application records are added once they load.
- Results keep a fixed order: pages, then clients, then applications. Results are grouped by consecutive group name.
- A client shows the dot when it has a pending address change. An application shows the dot when its status is SUBMITTED.
- Choosing a result goes to /clients/<id>, /applications/<id>, /clients, /applications or /applications/new.
- Search runs in the browser on the records loaded when the palette opened. Filtering does not call the server.

## Workflows

### Find and open a record

1. The user clicks Search in the top bar or presses Cmd/Ctrl+K.
2. The palette opens with the search box focused and loads clients and applications.
3. The user types words. The list filters and the first match is highlighted.
4. The user moves with ↑ and ↓ or hovers a row.
5. The user presses Enter or clicks the row.
6. The app navigates to that page, the palette closes and focus moves to the main content.

### Dismiss the palette

1. The palette is open.
2. The user presses Escape, clicks the backdrop, or presses Cmd/Ctrl+K again.
3. The palette closes without navigating.
4. Focus returns to the previous element, or to the Search button.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Called by the palette each time it opens to load clients and their pending-change status. Served by the client capability. |
| GET | `/api/applications` | Called by the palette each time it opens to load applications. Served by the account-opening capability. |

## Security

- Search is read-only and does not check the acting role. Every role sees all clients and applications that the list endpoints return.
- The two list requests carry no actor. The app has no login.

## Known issues

- No test covers the search palette. The tests in src/App.test.tsx do not open it.
- When loading fails, the specific error message is stored but the palette only shows fixed text.
- The palette does not retry a failed load. The user has to close and reopen it.
- "Loading…" appears only when no page matches the typed text, because the pages are always listed.
- SHORTCUT is chosen once from navigator.userAgent when Shell.tsx loads.

## Sources

- `src/api/client.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/router.tsx`
