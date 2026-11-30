---
id: CAP-SEARCH
title: Global search
description: A search palette, opened from the top bar or with Cmd/Ctrl+K, that finds clients, account applications and app pages. Users jump to a result with the keyboard or the mouse.
sources:
  - src/api/client.ts
  - src/components/Avatar.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/SearchPalette.tsx
  - src/components/Shell.tsx
behaviors:
  - id: CAP-SEARCH-B01
    description: The system opens the search palette when the user clicks the Search button in the top bar. The button shows the shortcut for the user's platform.
    criteria:
      - given: The user is on any page
        when: They click the Search button in the top bar
        then: A modal dialog named "Search" opens, with the search box focused and the placeholder "Search by name, ID or city".
      - given: The user's browser reports a Mac, iPhone or iPad
        when: The top bar renders
        then: The Search button shows the label ⌘K. On other platforms it shows "Ctrl K".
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
        - path: src/components/Icon.tsx
          symbols:
            - Icon
            - ICONS
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B02
    description: The system opens and closes the palette with Cmd+K (macOS) or Ctrl+K from anywhere in the app.
    criteria:
      - given: The palette is closed
        when: The user presses Cmd+K or Ctrl+K
        then: The browser's default action is prevented and the palette opens.
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K again
        then: The palette closes as a dismissal.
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
    description: The system loads all clients and all applications each time the palette opens, so results are current. Pages are searchable straight away.
    criteria:
      - given: The palette has just opened
        when: It mounts
        then: It requests the client list and the application list together. The three page entries (Clients, Account opening, New account application) are already listed while records load.
      - given: Records are still loading and nothing matches the query
        when: The list is empty
        then: The palette shows "Loading…".
      - given: The palette is closed and opened again
        when: It mounts
        then: It loads the records again.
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
  - id: CAP-SEARCH-B04
    description: The system filters results as the user types. A result matches when every word typed appears, in any order and ignoring case, somewhere in the fields searched for that result.
    criteria:
      - given: The palette is open
        when: The query is empty
        then: All pages and all loaded clients and applications are listed.
      - given: A client named in the records
        when: The user types part of the name, client ID, account number, email or address
        then: That client is listed. Every typed word must be found.
      - given: An application in the records
        when: The user types part of the applicant's name or email, the application ID, the account type label or the account number
        then: That application is listed.
      - given: The palette is open
        when: The user types "start" or "open"
        then: The page "New account application" is listed.
      - given: The palette is open
        when: The user types a query that matches nothing and records have loaded
        then: The palette shows Nothing matches “<query>”.
    evidence:
      code:
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - PAGES
            - loadRecords
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system groups results under the headings Go to, Clients and Applications, in that order. Each result shows its title, a sub line and, for records, an ID code.
    criteria:
      - given: Results from more than one group
        when: The list renders
        then: Each group has its own heading and the results keep the order pages, clients, applications.
      - given: A page result
        when: It renders
        then: It shows an icon tile with the page's icon and no ID code.
      - given: A client or application result
        when: It renders
        then: It shows the initials Avatar of the name. The sub line is the address for a client and "<account type> application" for an application. The client or application ID shows as a code.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - Result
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
            - IconName
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The system marks records that are waiting for a person with an orange dot, and explains the dot in the footer legend.
    criteria:
      - given: A client with an address change awaiting approval
        when: The client result renders
        then: It shows the dot.
      - given: An application with status SUBMITTED
        when: The application result renders
        then: It shows the dot.
      - given: A client with no pending change, or an approved application
        when: The result renders
        then: No dot is shown.
      - given: The palette is open
        when: The footer renders
        then: It shows the hints "to move" and "to open" and the legend "Waiting for someone".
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
    description: The system lets the user move through results and open one with the keyboard.
    criteria:
      - given: The palette has results
        when: The user presses ArrowDown or ArrowUp
        then: The highlight moves one result, wraps from last to first and first to last, and the highlighted row scrolls into view.
      - given: A result is highlighted
        when: The user presses Enter
        then: The app navigates to that result's page and the palette closes.
      - given: The palette is open
        when: The user changes the query text
        then: The highlight returns to the first result.
      - given: There are no results
        when: The user presses an arrow key or Enter
        then: Nothing happens.
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box.
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes as a dismissal.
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
    description: The system lets the user highlight and open a result with the mouse, and close the palette by clicking outside it.
    criteria:
      - given: The palette has results
        when: The user moves the pointer over a row
        then: That row becomes highlighted. A repeat event at the same pointer position, such as from scrolling, does not change the highlight.
      - given: A result row
        when: The user clicks it
        then: The app navigates to that result and the palette closes.
      - given: The palette is open
        when: The user presses the mouse on the dimmed area outside the dialog
        then: The palette closes as a dismissal.
      - given: The palette is open
        when: The user presses the mouse on a row or the footer
        then: The search box keeps keyboard focus.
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
    description: The system returns focus to a sensible place when the palette closes.
    criteria:
      - given: The palette was opened from the top bar button
        when: It is dismissed
        then: Focus returns to the Search button.
      - given: The palette was opened with the shortcut while another element had focus
        when: It is dismissed and that element is still on the page
        then: Focus returns to that element. Otherwise focus goes to the Search button.
      - given: The user opened a result
        when: The palette closes after navigation
        then: Focus moves to the main content area of the new page.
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
    description: The system shows an error state when clients and applications cannot be loaded, and keeps pages searchable.
    criteria:
      - given: The request for clients or applications fails
        when: At least one page entry matches the query
        then: An alert reads "Could not load clients and applications. Showing pages only." and the matching pages are listed.
      - given: The request fails
        when: No result matches the query
        then: The palette shows the error message from the failed request, or "Could not load clients and applications." if it has none.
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
    description: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox of options. Decorative icons and avatars are hidden.
    criteria:
      - given: The palette is open
        when: A screen reader inspects it
        then: The dialog is modal and named "Search". The input is a combobox named "Search clients and applications" that controls the listbox "Results", and its aria-activedescendant points to the highlighted option.
      - given: A result with an Avatar or Icon
        when: It renders
        then: The Avatar and Icon are aria-hidden, because the name is written next to them.
      - given: Results change
        when: The palette has an empty or loading message
        then: The message sits in a polite live region.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
---

# Global search

A search palette, opened from the top bar or with Cmd/Ctrl+K, that finds clients, account applications and app pages. Users jump to a result with the keyboard or the mouse.

## Purpose

Advisors, Supervising Principals and Operations staff use it to reach a client, an application or a main page without going through the lists. It also shows which records are waiting for someone.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette when the user clicks the Search button in the top bar. The button shows the shortcut for the user's platform.

- **Given** The user is on any page, **when** They click the Search button in the top bar, **then** A modal dialog named "Search" opens, with the search box focused and the placeholder "Search by name, ID or city"..
- **Given** The user's browser reports a Mac, iPhone or iPad, **when** The top bar renders, **then** The Search button shows the label ⌘K. On other platforms it shows "Ctrl K"..

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`), `src/components/Icon.tsx` (`Icon`, `ICONS`)

Tests: none yet

### CAP-SEARCH-B02: The system opens and closes the palette with Cmd+K (macOS) or Ctrl+K from anywhere in the app.

- **Given** The palette is closed, **when** The user presses Cmd+K or Ctrl+K, **then** The browser's default action is prevented and the palette opens..
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K again, **then** The palette closes as a dismissal..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`)

Tests: none yet

### CAP-SEARCH-B03: The system loads all clients and all applications each time the palette opens, so results are current. Pages are searchable straight away.

- **Given** The palette has just opened, **when** It mounts, **then** It requests the client list and the application list together. The three page entries (Clients, Account opening, New account application) are already listed while records load..
- **Given** Records are still loading and nothing matches the query, **when** The list is empty, **then** The palette shows "Loading…"..
- **Given** The palette is closed and opened again, **when** It mounts, **then** It loads the records again..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `PAGES`), `src/api/client.ts` (`api`, `request`)

Tests: none yet

### CAP-SEARCH-B04: The system filters results as the user types. A result matches when every word typed appears, in any order and ignoring case, somewhere in the fields searched for that result.

- **Given** The palette is open, **when** The query is empty, **then** All pages and all loaded clients and applications are listed..
- **Given** A client named in the records, **when** The user types part of the name, client ID, account number, email or address, **then** That client is listed. Every typed word must be found..
- **Given** An application in the records, **when** The user types part of the applicant's name or email, the application ID, the account type label or the account number, **then** That application is listed..
- **Given** The palette is open, **when** The user types "start" or "open", **then** The page "New account application" is listed..
- **Given** The palette is open, **when** The user types a query that matches nothing and records have loaded, **then** The palette shows Nothing matches “<query>”..

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`SearchPalette`, `PAGES`, `loadRecords`)

Tests: none yet

### CAP-SEARCH-B05: The system groups results under the headings Go to, Clients and Applications, in that order. Each result shows its title, a sub line and, for records, an ID code.

- **Given** Results from more than one group, **when** The list renders, **then** Each group has its own heading and the results keep the order pages, clients, applications..
- **Given** A page result, **when** It renders, **then** It shows an icon tile with the page's icon and no ID code..
- **Given** A client or application result, **when** It renders, **then** It shows the initials Avatar of the name. The sub line is the address for a client and "<account type> application" for an application. The client or application ID shows as a code..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`, `loadRecords`, `groups`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`, `IconName`)

Tests: none yet

### CAP-SEARCH-B06: The system marks records that are waiting for a person with an orange dot, and explains the dot in the footer legend.

- **Given** A client with an address change awaiting approval, **when** The client result renders, **then** It shows the dot..
- **Given** An application with status SUBMITTED, **when** The application result renders, **then** It shows the dot..
- **Given** A client with no pending change, or an approved application, **when** The result renders, **then** No dot is shown..
- **Given** The palette is open, **when** The footer renders, **then** It shows the hints "to move" and "to open" and the legend "Waiting for someone"..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`)

Tests: none yet

### CAP-SEARCH-B07: The system lets the user move through results and open one with the keyboard.

- **Given** The palette has results, **when** The user presses ArrowDown or ArrowUp, **then** The highlight moves one result, wraps from last to first and first to last, and the highlighted row scrolls into view..
- **Given** A result is highlighted, **when** The user presses Enter, **then** The app navigates to that result's page and the palette closes..
- **Given** The palette is open, **when** The user changes the query text, **then** The highlight returns to the first result..
- **Given** There are no results, **when** The user presses an arrow key or Enter, **then** Nothing happens..
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box..
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes as a dismissal..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `activeIndex`, `activeResult`, `open`)

Tests: none yet

### CAP-SEARCH-B08: The system lets the user highlight and open a result with the mouse, and close the palette by clicking outside it.

- **Given** The palette has results, **when** The user moves the pointer over a row, **then** That row becomes highlighted. A repeat event at the same pointer position, such as from scrolling, does not change the highlight..
- **Given** A result row, **when** The user clicks it, **then** The app navigates to that result and the palette closes..
- **Given** The palette is open, **when** The user presses the mouse on the dimmed area outside the dialog, **then** The palette closes as a dismissal..
- **Given** The palette is open, **when** The user presses the mouse on a row or the footer, **then** The search box keeps keyboard focus..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `lastPointer`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system returns focus to a sensible place when the palette closes.

- **Given** The palette was opened from the top bar button, **when** It is dismissed, **then** Focus returns to the Search button..
- **Given** The palette was opened with the shortcut while another element had focus, **when** It is dismissed and that element is still on the page, **then** Focus returns to that element. Otherwise focus goes to the Search button..
- **Given** The user opened a result, **when** The palette closes after navigation, **then** Focus moves to the main content area of the new page..

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system shows an error state when clients and applications cannot be loaded, and keeps pages searchable.

- **Given** The request for clients or applications fails, **when** At least one page entry matches the query, **then** An alert reads "Could not load clients and applications. Showing pages only." and the matching pages are listed..
- **Given** The request fails, **when** No result matches the query, **then** The palette shows the error message from the failed request, or "Could not load clients and applications." if it has none..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`ApiError`, `request`, `api`)

Tests: none yet

### CAP-SEARCH-B11: The system exposes the palette to assistive technology as a modal dialog with a combobox and a listbox of options. Decorative icons and avatars are hidden.

- **Given** The palette is open, **when** A screen reader inspects it, **then** The dialog is modal and named "Search". The input is a combobox named "Search clients and applications" that controls the listbox "Results", and its aria-activedescendant points to the highlighted option..
- **Given** A result with an Avatar or Icon, **when** It renders, **then** The Avatar and Icon are aria-hidden, because the name is written next to them..
- **Given** Results change, **when** The palette has an empty or loading message, **then** The message sits in a polite live region..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`), `src/components/Avatar.tsx` (`Avatar`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

## Business rules

- A result matches only if every whitespace-separated word of the query is found, case-insensitively, in the joined text of the result's title, sub line and search fields (matchesQuery).
- Client results search name, address, client ID, account number and email. Application results search applicant name, "<account type> application", application ID, email, account type label and account number (empty if none).
- Page results are always included. The "Applications" and "New account application" pages also match the extra words "applications", "start" and "open".
- A client result opens /clients/<id>. An application result opens /applications/<id>. Pages open /clients, /applications and /applications/new.
- A client counts as waiting when it has a pendingChangeStatus. An application counts as waiting when its status is SUBMITTED.
- Results are not limited by the acting role. Every role sees the same results.
- The records are fetched fresh each time the palette mounts. They are not cached between openings.

## Workflows

### Find a record and open it with the keyboard

1. The user presses Cmd/Ctrl+K from any page.
2. The palette opens with the search box focused and loads clients and applications.
3. The user types words from a name, ID, email or address.
4. The list narrows and the first result is highlighted.
5. The user presses ArrowDown or ArrowUp to change the highlight.
6. The user presses Enter.
7. The app navigates to the client or application page, the palette closes and focus moves to the main content.

### Find a record with the mouse

1. The user clicks Search in the top bar.
2. The user types a query.
3. The user hovers a result and clicks it.
4. The app navigates to that page and the palette closes.

### Dismiss the palette

1. The user presses Escape, presses Cmd/Ctrl+K again, or clicks outside the dialog.
2. The palette closes.
3. Focus returns to the element that had focus before, or to the Search button.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Read when the palette opens, to build the client results. The palette uses each client's id, name, email, account number, effective address and pendingChangeStatus. |
| GET | `/api/applications` | Read when the palette opens, to build the application results. The palette uses id, applicant name and email, account type, account number and status. |

## Security

- The palette only reads data. It sends no actor and changes no records.
- The two endpoints it reads have no role check. The search shows the same clients and applications to every acting role.
- The app has no login. The acting role comes from the top-bar picker and is kept in browser storage, so search results are not access-controlled.

## Known issues

- No test covers the search palette. The tests in src/App.test.tsx and server/api.test.ts do not open it.
- The search box placeholder says "Search by name, ID or city", but application results do not search the applicant's address, so a city only finds clients.
- Client results do not search the account type. Application results do not search the phone number or the applicant's address.
- The ListToolbar component in src/components/ListToolbar.tsx is not used by the palette. The palette only reuses matchesQuery from that file. ListToolbar belongs to the list-page filters.
- If loading fails, the palette does not retry until it is closed and opened again.
- The palette loads every client and application on each open and has no limit on the number of results shown.
- The Cmd/Ctrl+K handler lives in Shell.tsx, which is not in this capability's file list. TODO-VERIFY: ownership of Shell.tsx between this capability and CAP-ROLES.

## Sources

- `src/api/client.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/SearchPalette.tsx`
- `src/components/Shell.tsx`
