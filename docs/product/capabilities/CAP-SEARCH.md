---
id: CAP-SEARCH
title: Global search
description: A search palette that opens from the top bar or with Cmd/Ctrl+K. It jumps to a client, an account application or a page, by keyboard or mouse.
sources:
  - src/components/Avatar.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette when the user clicks the Search button in the top bar.
    criteria:
      - given: The user is on any page and the palette is closed
        when: The user clicks the Search button in the top bar
        then: A modal dialog named "Search" opens. It has a search box that is focused, labelled "Search clients and applications", with the placeholder "Search by name, ID or city".
      - given: The top bar is shown
        when: The user looks at the Search button
        then: It shows the shortcut hint "⌘K" on Mac, iPhone and iPad user agents, and "Ctrl K" on other platforms.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
            - SHORTCUT
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The system opens and closes the palette with Cmd+K (macOS) or Ctrl+K from anywhere in the app.
    criteria:
      - given: The palette is closed
        when: The user presses Cmd+K or Ctrl+K
        then: The browser default is prevented and the palette opens.
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K again
        then: The palette closes and focus goes back to where it was before it opened.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B03
    description: The system loads all clients and applications each time the palette opens, so the results are current.
    criteria:
      - given: The palette has just opened
        when: The records are still loading
        then: Pages are listed and the palette shows "Loading…" only if nothing matches the current query.
      - given: The palette opens
        when: The load finishes
        then: Every client and every application can be found, in addition to the three pages.
      - given: A client or application changed since the palette was last open
        when: The user opens the palette again
        then: The results reflect the latest data, because the records are fetched again.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system filters results as the user types. A result matches when every word typed appears, in any case, in its title, its sub-line or its searchable text.
    criteria:
      - given: The palette is open
        when: The user types "jordan princeton"
        then: Only results containing both words somewhere in their title, sub-line or searchable text are listed.
      - given: The palette is open
        when: The user types text in a different letter case
        then: The results are the same, because matching ignores case.
      - given: The search box is empty
        when: The palette shows its results
        then: All pages, clients and applications are listed.
      - given: A client
        when: The user searches by client ID, account number, email or any part of the mailing address such as the city
        then: The client is listed.
      - given: An application
        when: The user searches by application ID, applicant name, email, account type label or account number
        then: The application is listed. The account number is set only after approval.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - Result
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system groups results under "Go to", "Clients" and "Applications". Each result shows a title, a sub-line and, for records, an ID code.
    criteria:
      - given: The palette is open with no query
        when: The user views the list
        then: The "Go to" group lists Clients, Account opening and New account application. The Clients and Applications groups list the records.
      - given: A client result
        when: It is displayed
        then: It shows the client name, the formatted mailing address and the client ID.
      - given: An application result
        when: It is displayed
        then: It shows the applicant's full name, "<account type label> application" and the application ID.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - PAGES
            - Result
            - loadRecords
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The system shows an orange dot on records that are waiting for a person, and explains it in the footer.
    criteria:
      - given: A client has an address change waiting for approval
        when: The client appears in the results
        then: The row shows the dot.
      - given: An application has the status SUBMITTED
        when: The application appears in the results
        then: The row shows the dot.
      - given: The palette is open
        when: The user looks at the footer
        then: It shows the hints "↑ ↓ to move" and "↵ to open" and the legend "Waiting for someone".
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - Result
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The system shows pages with an icon tile, and clients and applicants with a round initials avatar.
    criteria:
      - given: A page result such as "Clients"
        when: It is displayed
        then: It shows an icon tile and no avatar.
      - given: A client or application result, for example "Jordan Lee"
        when: It is displayed
        then: It shows a small avatar with the first letter of the first name and of the last name in upper case ("JL"). The avatar is hidden from screen readers.
      - given: A name with a single word
        when: The avatar is drawn
        then: It shows one initial.
    evidence:
      code:
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The user moves through the results with the keyboard and opens one with Enter.
    criteria:
      - given: The palette has results
        when: The user presses ArrowDown or ArrowUp
        then: The highlighted result moves by one and wraps from the last to the first and the reverse. The highlighted row is scrolled into view.
      - given: The palette has no results
        when: The user presses an arrow key
        then: Nothing changes.
      - given: A result is highlighted
        when: The user presses Enter
        then: The app navigates to that result and the palette closes.
      - given: The user changes the query
        when: The results update
        then: The first result is highlighted.
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B09
    description: The user can use the mouse to highlight, open and dismiss.
    criteria:
      - given: The palette is open
        when: The user moves the mouse over a row
        then: That row is highlighted. A mouse event with the same pointer position, such as a scroll, does not change the highlight.
      - given: The palette is open
        when: The user clicks a result
        then: The app navigates to it and the palette closes. The search box keeps keyboard focus until then.
      - given: The palette is open
        when: The user presses the mouse button on the dark background outside the dialog
        then: The palette closes.
      - given: The palette is open
        when: The user presses Escape in the dialog
        then: The palette closes.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B10
    description: The system moves focus sensibly when the palette closes.
    criteria:
      - given: The user opened the palette from the Search button or with the shortcut, and dismissed it
        when: The palette closes
        then: Focus returns to the element that was focused before it opened, or to the Search button if that element is gone.
      - given: The user opened a result
        when: The palette closes
        then: Focus moves to the main content area and does not return to the previous element.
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
  - id: CAP-SEARCH-B11
    description: The system tells the user when nothing matches.
    criteria:
      - given: The records have loaded
        when: The query matches no page, client or application
        then: The result list is hidden and the palette shows "Nothing matches “<query>”."
      - given: The records are still loading and nothing matches
        when: The palette is empty
        then: It shows "Loading…".
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The system keeps the palette usable when clients and applications cannot be loaded.
    criteria:
      - given: The request for clients or applications fails
        when: Pages still match the query
        then: The pages are listed and an alert bar says "Could not load clients and applications. Showing pages only."
      - given: The load failed
        when: No page matches the query
        then: The palette shows "Could not load clients and applications." and no "Nothing matches" text.
      - given: The load failed with an error that has a message
        when: The failure is reported
        then: The message from the error is stored as the load error, but the displayed text is still the fixed message above.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B13
    description: The palette is exposed to assistive technology as a modal dialog with a combobox and a listbox.
    criteria:
      - given: The palette is open
        when: A screen reader inspects it
        then: The dialog is named "Search" and the search box is a combobox. It reports whether it is expanded and points to the highlighted option. Results are options inside labelled groups in a listbox named "Results".
      - given: The results change
        when: The empty or loading message changes
        then: It is announced politely, through an aria-live region.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
---

# Global search

A search palette that opens from the top bar or with Cmd/Ctrl+K. It jumps to a client, an account application or a page, by keyboard or mouse.

## Purpose

Advisors, Supervising Principals and Operations staff use it to reach a client, an application or a main page without going through the lists. It searches by name, ID, email, account number, city and similar text.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette when the user clicks the Search button in the top bar.

- **Given** The user is on any page and the palette is closed, **when** The user clicks the Search button in the top bar, **then** A modal dialog named "Search" opens. It has a search box that is focused, labelled "Search clients and applications", with the placeholder "Search by name, ID or city"..
- **Given** The top bar is shown, **when** The user looks at the Search button, **then** It shows the shortcut hint "⌘K" on Mac, iPhone and iPad user agents, and "Ctrl K" on other platforms..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system opens and closes the palette with Cmd+K (macOS) or Ctrl+K from anywhere in the app.

- **Given** The palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The browser default is prevented and the palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K again, **then** The palette closes and focus goes back to where it was before it opened..

Code: `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-SEARCH-B03: The system loads all clients and applications each time the palette opens, so the results are current.

- **Given** The palette has just opened, **when** The records are still loading, **then** Pages are listed and the palette shows "Loading…" only if nothing matches the current query..
- **Given** The palette opens, **when** The load finishes, **then** Every client and every application can be found, in addition to the three pages..
- **Given** A client or application changed since the palette was last open, **when** The user opens the palette again, **then** The results reflect the latest data, because the records are fetched again..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B04: The system filters results as the user types. A result matches when every word typed appears, in any case, in its title, its sub-line or its searchable text.

- **Given** The palette is open, **when** The user types "jordan princeton", **then** Only results containing both words somewhere in their title, sub-line or searchable text are listed..
- **Given** The palette is open, **when** The user types text in a different letter case, **then** The results are the same, because matching ignores case..
- **Given** The search box is empty, **when** The palette shows its results, **then** All pages, clients and applications are listed..
- **Given** A client, **when** The user searches by client ID, account number, email or any part of the mailing address such as the city, **then** The client is listed..
- **Given** An application, **when** The user searches by application ID, applicant name, email, account type label or account number, **then** The application is listed. The account number is set only after approval..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`), `src/components/ListToolbar.tsx` (`matchesQuery`)

Tests: none yet

### CAP-SEARCH-B05: The system groups results under "Go to", "Clients" and "Applications". Each result shows a title, a sub-line and, for records, an ID code.

- **Given** The palette is open with no query, **when** The user views the list, **then** The "Go to" group lists Clients, Account opening and New account application. The Clients and Applications groups list the records..
- **Given** A client result, **when** It is displayed, **then** It shows the client name, the formatted mailing address and the client ID..
- **Given** An application result, **when** It is displayed, **then** It shows the applicant's full name, "<account type label> application" and the application ID..

Code: `src/components/SearchPalette.tsx` (`PAGES`, `Result`, `loadRecords`, `SearchPalette`)

Tests: none yet

### CAP-SEARCH-B06: The system shows an orange dot on records that are waiting for a person, and explains it in the footer.

- **Given** A client has an address change waiting for approval, **when** The client appears in the results, **then** The row shows the dot..
- **Given** An application has the status SUBMITTED, **when** The application appears in the results, **then** The row shows the dot..
- **Given** The palette is open, **when** The user looks at the footer, **then** It shows the hints "↑ ↓ to move" and "↵ to open" and the legend "Waiting for someone"..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`)

Tests: none yet

### CAP-SEARCH-B07: The system shows pages with an icon tile, and clients and applicants with a round initials avatar.

- **Given** A page result such as "Clients", **when** It is displayed, **then** It shows an icon tile and no avatar..
- **Given** A client or application result, for example "Jordan Lee", **when** It is displayed, **then** It shows a small avatar with the first letter of the first name and of the last name in upper case ("JL"). The avatar is hidden from screen readers..
- **Given** A name with a single word, **when** The avatar is drawn, **then** It shows one initial..

Code: `src/components/Avatar.tsx` (`Avatar`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B08: The user moves through the results with the keyboard and opens one with Enter.

- **Given** The palette has results, **when** The user presses ArrowDown or ArrowUp, **then** The highlighted result moves by one and wraps from the last to the first and the reverse. The highlighted row is scrolled into view..
- **Given** The palette has no results, **when** The user presses an arrow key, **then** Nothing changes..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The app navigates to that result and the palette closes..
- **Given** The user changes the query, **when** The results update, **then** The first result is highlighted..
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B09: The user can use the mouse to highlight, open and dismiss.

- **Given** The palette is open, **when** The user moves the mouse over a row, **then** That row is highlighted. A mouse event with the same pointer position, such as a scroll, does not change the highlight..
- **Given** The palette is open, **when** The user clicks a result, **then** The app navigates to it and the palette closes. The search box keeps keyboard focus until then..
- **Given** The palette is open, **when** The user presses the mouse button on the dark background outside the dialog, **then** The palette closes..
- **Given** The palette is open, **when** The user presses Escape in the dialog, **then** The palette closes..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system moves focus sensibly when the palette closes.

- **Given** The user opened the palette from the Search button or with the shortcut, and dismissed it, **when** The palette closes, **then** Focus returns to the element that was focused before it opened, or to the Search button if that element is gone..
- **Given** The user opened a result, **when** The palette closes, **then** Focus moves to the main content area and does not return to the previous element..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B11: The system tells the user when nothing matches.

- **Given** The records have loaded, **when** The query matches no page, client or application, **then** The result list is hidden and the palette shows "Nothing matches “<query>”.".
- **Given** The records are still loading and nothing matches, **when** The palette is empty, **then** It shows "Loading…"..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The system keeps the palette usable when clients and applications cannot be loaded.

- **Given** The request for clients or applications fails, **when** Pages still match the query, **then** The pages are listed and an alert bar says "Could not load clients and applications. Showing pages only.".
- **Given** The load failed, **when** No page matches the query, **then** The palette shows "Could not load clients and applications." and no "Nothing matches" text..
- **Given** The load failed with an error that has a message, **when** The failure is reported, **then** The message from the error is stored as the load error, but the displayed text is still the fixed message above..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B13: The palette is exposed to assistive technology as a modal dialog with a combobox and a listbox.

- **Given** The palette is open, **when** A screen reader inspects it, **then** The dialog is named "Search" and the search box is a combobox. It reports whether it is expanded and points to the highlighted option. Results are options inside labelled groups in a listbox named "Results"..
- **Given** The results change, **when** The empty or loading message changes, **then** It is announced politely, through an aria-live region..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

## Business rules

- Search is done in the browser, over the full lists of clients and applications loaded when the palette opens. There is no server-side search.
- A result matches only when every whitespace-separated word of the query is found, in any case, in the joined title, sub-line and searchable text.
- Searchable text for a client is the client ID, account number, email and formatted address. For an application it is the application ID, applicant email, account type label and account number (empty until approval).
- The "Go to" pages are Clients (/clients), Account opening (/applications) and New account application (/applications/new). "Applications", "start" and "open" are extra search words for the last two, and the page rows also match their own title and sub-line.
- Results keep a fixed order: the pages, then clients, then applications, each in the order the API returned them. Applications come newest first.
- The orange dot means a person has to act: a client with a pending address change, or an application with the status SUBMITTED.
- The same matchesQuery helper (word-based, case-insensitive) also filters the Clients and Applications list pages through ListToolbar.

## Workflows

### Find and open a record

1. The user clicks Search in the top bar, or presses Cmd/Ctrl+K.
2. The palette opens with the search box focused, and loads clients and applications.
3. The user types part of a name, ID, email, account number or city.
4. The list narrows to the matching pages, clients and applications.
5. The user moves with ArrowUp and ArrowDown, or hovers with the mouse.
6. The user presses Enter or clicks the row.
7. The app navigates to /clients/:id, /applications/:id or the page, the palette closes, and focus moves to the main content.

### Dismiss the palette

1. The palette is open.
2. The user presses Escape, presses Cmd/Ctrl+K again, or clicks outside the dialog.
3. The palette closes and focus returns to the previously focused element, or to the Search button.

## API

None identified.

## Security

- There is no login. The palette shows every client and application to any acting role, and nothing is hidden by role.
- The palette only reads data through the existing list endpoints GET /api/clients and GET /api/applications, which are served by another capability. It never changes data.
- Navigation targets are built from record IDs returned by the API. The palette does not check roles. Role checks happen on the destination pages.

## Known issues

- No test in the repo covers the palette, the Cmd/Ctrl+K shortcut or the matching helper matchesQuery.
- The "New account application" page is listed for every role, but only the Advisor role can use it. Other roles reach a locked page.
- The records are fetched in full each time the palette opens. There is no retry button: a failed load can only be retried by closing and reopening it.
- ListToolbar is listed as part of this capability, but only its matchesQuery function is used by the palette. The toolbar component belongs to the list pages (CAP-CLIENTS, CAP-ACCOUNT).
- The Cmd/Ctrl+K handler is on the window, so it also fires while the user is typing in a form field.
- TODO-VERIFY: whether the "Clients" page row should also match client-related words such as "address" or "change". Its searchable text is empty and only its title and sub-line are searched.

## Sources

- `src/components/Avatar.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
