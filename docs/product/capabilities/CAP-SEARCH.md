---
id: CAP-SEARCH
title: Global search
description: A search palette opened from the top bar or with Cmd/Ctrl+K that jumps to a client, an application or a page. A shared word-matching helper and list toolbar also filter the Clients and Account opening lists.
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
    description: The system opens the search palette from the Search button in the top bar or with Cmd+K (macOS) or Ctrl+K, and the same shortcut closes it again.
    criteria:
      - given: The palette is closed
        when: The user clicks the Search button in the top bar
        then: The search palette opens as a dialog and the search box has focus
      - given: The palette is closed, on any page
        when: The user presses Cmd+K or Ctrl+K
        then: The browser's default action is prevented and the palette opens
      - given: The palette is open
        when: The user presses Cmd+K or Ctrl+K
        then: The palette closes as a dismissal
      - given: The user is on macOS, iPhone or iPad
        when: The top bar renders
        then: The Search button shows the hint ⌘K. Other platforms show Ctrl K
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
    description: The system offers three page shortcuts, Clients, Account opening and New account application, in the palette. They appear even while records are loading or have failed to load.
    criteria:
      - given: The palette has just opened and the records are still loading
        when: The search box is empty
        then: The three page shortcuts show under 'Go to' and the other rows are not yet listed
      - given: The palette is open
        when: The user opens 'New account application'
        then: The app navigates to /applications/new
      - given: The palette is open with a typed query
        when: The query does not match a page's title, subtitle or search words
        then: That page shortcut is hidden like any other result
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
      - given: The palette opens
        when: It mounts
        then: It requests the client list and the application list at the same time
      - given: A client or application was added or changed since the palette last opened
        when: The user opens the palette again
        then: The new data is searchable, because nothing is cached between openings
      - given: The records have not arrived and no query matches a page
        when: The palette shows its empty area
        then: It shows 'Loading…'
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
        - path: src/api/contract.ts
          symbols:
            - ClientsResponse
            - ApplicationsResponse
            - ClientSummary
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B04
    description: The system filters results as the user types. Every word typed must appear, in any order and ignoring case, in the result's title, subtitle or search text.
    criteria:
      - given: The palette is open
        when: The user types words separated by spaces
        then: Only results that contain every word, in any order and any letter case, stay in the list
      - given: A client
        when: The user types the client's ID, account number, email or part of the address
        then: The client is listed, because those values are in the client's search text
      - given: An application
        when: The user types its ID, the applicant's email, the account type label or the account number
        then: The application is listed
      - given: The user has moved the highlight down the list
        when: The user changes the query
        then: The highlight returns to the first result
      - given: Records are loaded and nothing matches
        when: The user has typed a query
        then: The palette shows 'Nothing matches “<query>”.' and hides the list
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
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B05
    description: The system groups results under 'Go to', 'Clients' and 'Applications' headings, in that order. Pages show an icon, people show initials, and records show their ID as a code.
    criteria:
      - given: Pages, clients and applications all match
        when: The list renders
        then: Rows appear in the order Go to, Clients, Applications, each under its own group heading
      - given: A page result
        when: It renders
        then: It shows an icon tile, a title and a subtitle, with no ID code
      - given: A client or application result
        when: It renders
        then: It shows an initials avatar built from the title, the subtitle, and the record ID (such as C-1001 or APP-1) as a code. The subtitle is the address for a client and '<account type> application' for an application
      - given: A group has no matching rows
        when: The list renders
        then: That group heading is not shown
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
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B06
    description: The search palette marks records waiting for someone with an orange dot and explains the dot in its footer.
    criteria:
      - given: A client has an address change waiting for the principal or Tax Operations
        when: The client result renders
        then: It shows the dot.
      - given: A client has a refused change and no other pending change
        when: The client result renders
        then: It shows no waiting dot.
      - given: An application is SUBMITTED or APPROVED
        when: Its result renders
        then: It shows the dot only when SUBMITTED.
      - given: The palette is open
        when: The footer renders
        then: It shows a dot with the text 'Waiting for someone'.
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - loadRecords
            - Result
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/address.ts
          symbols:
            - isPending
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B07
    description: The system lets the user move through the results and open one with the keyboard, while focus stays in the search box.
    criteria:
      - given: The palette has results
        when: The user presses ArrowDown or ArrowUp
        then: The highlight moves one row and wraps from the last row to the first, and the other way round
      - given: A row is highlighted
        when: The user presses Enter
        then: The app navigates to that row's page and the palette closes
      - given: The palette is open
        when: The user presses Escape
        then: The palette closes as a dismissal
      - given: The palette is open
        when: The user presses Tab
        then: Focus stays in the search box
      - given: The highlight moves past the visible part of the list
        when: The active row changes
        then: The row is scrolled into view
      - given: There are no results
        when: The user presses an arrow key or Enter
        then: Nothing happens
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
            - onKeyDown
            - open
            - activeIndex
            - activeResult
        - path: src/router.tsx
          symbols:
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B08
    description: The system highlights a row when the mouse moves over it and opens it on click. Clicks inside the palette do not take focus from the search box, and a click on the backdrop closes the palette.
    criteria:
      - given: The palette has results
        when: The user moves the pointer over a row
        then: That row becomes the highlighted row
      - given: The list scrolls under a still pointer
        when: A mouse-move event repeats the same coordinates
        then: The highlight does not change
      - given: A row
        when: The user clicks it
        then: The app navigates to its page and the palette closes
      - given: The palette is open
        when: The user presses the mouse on a row or the footer
        then: Focus stays in the search box
      - given: The palette is open
        when: The user presses the mouse on the dark backdrop outside the palette
        then: The palette closes as a dismissal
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
        when: The user dismisses it (Escape, backdrop, or the shortcut)
        then: Focus returns to the Search button
      - given: The palette was opened with the keyboard shortcut while another control had focus
        when: The user dismisses it
        then: Focus returns to that control if it is still on the page, else to the Search button
      - given: The user opens a result
        when: The palette closes
        then: Focus moves to the main content area and is not sent back to the earlier control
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
    description: The system handles a failed load by keeping the page shortcuts usable and telling the user that clients and applications could not be loaded.
    criteria:
      - given: Loading the clients or applications fails
        when: The palette still has page results for the query
        then: An alert bar says 'Could not load clients and applications. Showing pages only.' and the pages stay selectable
      - given: The load fails
        when: No result matches the query
        then: The empty area shows 'Could not load clients and applications.' in an error style
      - given: The failure has an error message
        when: The palette shows the empty-state error
        then: The text is the generic 'Could not load clients and applications.'. The API error message is stored but only shown through this generic text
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
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B11
    description: The system exposes the palette to assistive technology as a modal dialog named 'Search' with a combobox input and a listbox of options.
    criteria:
      - given: The palette is open
        when: A screen reader reads it
        then: It is a modal dialog labelled 'Search'. The input is a combobox labelled 'Search clients and applications', and it points to the results listbox
      - given: A row is highlighted
        when: The highlight changes
        then: The input's active descendant is that option, the option is marked selected, and the group headings label their groups
      - given: Results change or the empty message changes
        when: The content updates
        then: The empty message is announced through a polite live region
    evidence:
      code:
        - path: src/components/SearchPalette.tsx
          symbols:
            - SearchPalette
      tests: []
    provenance: inferred
  - id: CAP-SEARCH-B12
    description: The system shows a toolbar above the Clients and Account opening lists with a text filter and clear button, an All / waiting switch with a count, and a result count.
    criteria:
      - given: The Clients or Account opening list has rows
        when: The page renders
        then: The toolbar shows a search box ('Filter clients' or 'Filter applications'), an 'All' button, a waiting button ('To approve' or 'In review') and a count
      - given: The user has typed in the filter
        when: The user clicks 'Clear search'
        then: The query is emptied and focus returns to the search box
      - given: Some items are waiting
        when: The waiting button renders
        then: It shows the number of waiting items. With zero waiting it shows no number
      - given: A filter hides some rows
        when: The count renders
        then: It reads '<shown> of <total> clients' or 'applications'. With no filter it reads '<n> client(s)' or '<n> application(s)'
      - given: A list has no rows
        when: The page renders
        then: The toolbar is not shown. An empty state is shown instead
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
  - id: CAP-SEARCH-B13
    description: The system filters the Clients and Account opening tables in the browser, on rows already loaded, and shows a no-match state with a 'Show all' button.
    criteria:
      - given: The Clients page is loaded
        when: The user types a word
        then: Rows stay only if every word is in the name, client ID, account number, email or formatted address
      - given: The Account opening page is loaded
        when: The user types a word
        then: Rows stay only if every word is in the first name, last name, application ID, email or account type label
      - given: The waiting switch is on
        when: The list renders
        then: Only clients with a pending address change, or applications with status SUBMITTED, are shown
      - given: No row matches
        when: The table would be empty
        then: An empty state says 'No clients match' or 'No applications match', or 'Nothing to approve' or 'Nothing in review' when only the switch is on. A 'Show all clients' or 'Show all applications' button clears the query and the switch and focuses the search box
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
            - shown
            - filtered
            - searchRef
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - shown
            - filtered
            - searchRef
        - path: src/components/ListToolbar.tsx
          symbols:
            - matchesQuery
            - ListToolbar
      tests: []
    provenance: inferred
---

# Global search

A search palette opened from the top bar or with Cmd/Ctrl+K that jumps to a client, an application or a page. A shared word-matching helper and list toolbar also filter the Clients and Account opening lists.

## Purpose

Advisors, Supervising Principals and Operations use it to reach a client, an application or a main page quickly without browsing the lists. It also marks records that are waiting for a person. The list toolbar narrows the Clients and Account opening tables in the same way.

## Behaviors

### CAP-SEARCH-B01: The system opens the search palette from the Search button in the top bar or with Cmd+K (macOS) or Ctrl+K, and the same shortcut closes it again.

- **Given** The palette is closed, **when** The user clicks the Search button in the top bar, **then** The search palette opens as a dialog and the search box has focus.
- **Given** The palette is closed, on any page, **when** The user presses Cmd+K or Ctrl+K, **then** The browser's default action is prevented and the palette opens.
- **Given** The palette is open, **when** The user presses Cmd+K or Ctrl+K, **then** The palette closes as a dismissal.
- **Given** The user is on macOS, iPhone or iPad, **when** The top bar renders, **then** The Search button shows the hint ⌘K. Other platforms show Ctrl K.

Code: `src/components/Shell.tsx` (`Shell`, `SHORTCUT`, `openSearch`, `closeSearch`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B02: The system offers three page shortcuts, Clients, Account opening and New account application, in the palette. They appear even while records are loading or have failed to load.

- **Given** The palette has just opened and the records are still loading, **when** The search box is empty, **then** The three page shortcuts show under 'Go to' and the other rows are not yet listed.
- **Given** The palette is open, **when** The user opens 'New account application', **then** The app navigates to /applications/new.
- **Given** The palette is open with a typed query, **when** The query does not match a page's title, subtitle or search words, **then** That page shortcut is hidden like any other result.

Code: `src/components/SearchPalette.tsx` (`PAGES`, `SearchPalette`, `Result`)

Tests: none yet

### CAP-SEARCH-B03: The system loads every client and every application each time the palette opens, so the results are current.

- **Given** The palette opens, **when** It mounts, **then** It requests the client list and the application list at the same time.
- **Given** A client or application was added or changed since the palette last opened, **when** The user opens the palette again, **then** The new data is searchable, because nothing is cached between openings.
- **Given** The records have not arrived and no query matches a page, **when** The palette shows its empty area, **then** It shows 'Loading…'.

Code: `src/components/SearchPalette.tsx` (`loadRecords`, `SearchPalette`), `src/api/client.ts` (`api`, `request`), `src/api/contract.ts` (`ClientsResponse`, `ApplicationsResponse`, `ClientSummary`)

Tests: none yet

### CAP-SEARCH-B04: The system filters results as the user types. Every word typed must appear, in any order and ignoring case, in the result's title, subtitle or search text.

- **Given** The palette is open, **when** The user types words separated by spaces, **then** Only results that contain every word, in any order and any letter case, stay in the list.
- **Given** A client, **when** The user types the client's ID, account number, email or part of the address, **then** The client is listed, because those values are in the client's search text.
- **Given** An application, **when** The user types its ID, the applicant's email, the account type label or the account number, **then** The application is listed.
- **Given** The user has moved the highlight down the list, **when** The user changes the query, **then** The highlight returns to the first result.
- **Given** Records are loaded and nothing matches, **when** The user has typed a query, **then** The palette shows 'Nothing matches “<query>”.' and hides the list.

Code: `src/components/ListToolbar.tsx` (`matchesQuery`), `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-SEARCH-B05: The system groups results under 'Go to', 'Clients' and 'Applications' headings, in that order. Pages show an icon, people show initials, and records show their ID as a code.

- **Given** Pages, clients and applications all match, **when** The list renders, **then** Rows appear in the order Go to, Clients, Applications, each under its own group heading.
- **Given** A page result, **when** It renders, **then** It shows an icon tile, a title and a subtitle, with no ID code.
- **Given** A client or application result, **when** It renders, **then** It shows an initials avatar built from the title, the subtitle, and the record ID (such as C-1001 or APP-1) as a code. The subtitle is the address for a client and '<account type> application' for an application.
- **Given** A group has no matching rows, **when** The list renders, **then** That group heading is not shown.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `Result`, `PAGES`, `loadRecords`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/domain/address.ts` (`formatAddress`)

Tests: none yet

### CAP-SEARCH-B06: The search palette marks records waiting for someone with an orange dot and explains the dot in its footer.

- **Given** A client has an address change waiting for the principal or Tax Operations, **when** The client result renders, **then** It shows the dot..
- **Given** A client has a refused change and no other pending change, **when** The client result renders, **then** It shows no waiting dot..
- **Given** An application is SUBMITTED or APPROVED, **when** Its result renders, **then** It shows the dot only when SUBMITTED..
- **Given** The palette is open, **when** The footer renders, **then** It shows a dot with the text 'Waiting for someone'..

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`, `Result`), `src/api/contract.ts` (`ClientSummary`), `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`)

Tests: none yet

### CAP-SEARCH-B07: The system lets the user move through the results and open one with the keyboard, while focus stays in the search box.

- **Given** The palette has results, **when** The user presses ArrowDown or ArrowUp, **then** The highlight moves one row and wraps from the last row to the first, and the other way round.
- **Given** A row is highlighted, **when** The user presses Enter, **then** The app navigates to that row's page and the palette closes.
- **Given** The palette is open, **when** The user presses Escape, **then** The palette closes as a dismissal.
- **Given** The palette is open, **when** The user presses Tab, **then** Focus stays in the search box.
- **Given** The highlight moves past the visible part of the list, **when** The active row changes, **then** The row is scrolled into view.
- **Given** There are no results, **when** The user presses an arrow key or Enter, **then** Nothing happens.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onKeyDown`, `open`, `activeIndex`, `activeResult`), `src/router.tsx` (`navigate`)

Tests: none yet

### CAP-SEARCH-B08: The system highlights a row when the mouse moves over it and opens it on click. Clicks inside the palette do not take focus from the search box, and a click on the backdrop closes the palette.

- **Given** The palette has results, **when** The user moves the pointer over a row, **then** That row becomes the highlighted row.
- **Given** The list scrolls under a still pointer, **when** A mouse-move event repeats the same coordinates, **then** The highlight does not change.
- **Given** A row, **when** The user clicks it, **then** The app navigates to its page and the palette closes.
- **Given** The palette is open, **when** The user presses the mouse on a row or the footer, **then** Focus stays in the search box.
- **Given** The palette is open, **when** The user presses the mouse on the dark backdrop outside the palette, **then** The palette closes as a dismissal.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `onOptionMouseMove`, `lastPointer`, `open`)

Tests: none yet

### CAP-SEARCH-B09: The system manages focus when the palette closes. After opening a result, focus moves to the main content. After dismissing, focus returns to where it was.

- **Given** The palette was opened from the Search button, **when** The user dismisses it (Escape, backdrop, or the shortcut), **then** Focus returns to the Search button.
- **Given** The palette was opened with the keyboard shortcut while another control had focus, **when** The user dismisses it, **then** Focus returns to that control if it is still on the page, else to the Search button.
- **Given** The user opens a result, **when** The palette closes, **then** Focus moves to the main content area and is not sent back to the earlier control.

Code: `src/components/Shell.tsx` (`Shell`, `openSearch`, `closeSearch`, `returnFocusTo`, `mainRef`), `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B10: The system handles a failed load by keeping the page shortcuts usable and telling the user that clients and applications could not be loaded.

- **Given** Loading the clients or applications fails, **when** The palette still has page results for the query, **then** An alert bar says 'Could not load clients and applications. Showing pages only.' and the pages stay selectable.
- **Given** The load fails, **when** No result matches the query, **then** The empty area shows 'Could not load clients and applications.' in an error style.
- **Given** The failure has an error message, **when** The palette shows the empty-state error, **then** The text is the generic 'Could not load clients and applications.'. The API error message is stored but only shown through this generic text.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`, `loadRecords`), `src/api/client.ts` (`ApiError`, `request`)

Tests: none yet

### CAP-SEARCH-B11: The system exposes the palette to assistive technology as a modal dialog named 'Search' with a combobox input and a listbox of options.

- **Given** The palette is open, **when** A screen reader reads it, **then** It is a modal dialog labelled 'Search'. The input is a combobox labelled 'Search clients and applications', and it points to the results listbox.
- **Given** A row is highlighted, **when** The highlight changes, **then** The input's active descendant is that option, the option is marked selected, and the group headings label their groups.
- **Given** Results change or the empty message changes, **when** The content updates, **then** The empty message is announced through a polite live region.

Code: `src/components/SearchPalette.tsx` (`SearchPalette`)

Tests: none yet

### CAP-SEARCH-B12: The system shows a toolbar above the Clients and Account opening lists with a text filter and clear button, an All / waiting switch with a count, and a result count.

- **Given** The Clients or Account opening list has rows, **when** The page renders, **then** The toolbar shows a search box ('Filter clients' or 'Filter applications'), an 'All' button, a waiting button ('To approve' or 'In review') and a count.
- **Given** The user has typed in the filter, **when** The user clicks 'Clear search', **then** The query is emptied and focus returns to the search box.
- **Given** Some items are waiting, **when** The waiting button renders, **then** It shows the number of waiting items. With zero waiting it shows no number.
- **Given** A filter hides some rows, **when** The count renders, **then** It reads '<shown> of <total> clients' or 'applications'. With no filter it reads '<n> client(s)' or '<n> application(s)'.
- **Given** A list has no rows, **when** The page renders, **then** The toolbar is not shown. An empty state is shown instead.

Code: `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-SEARCH-B13: The system filters the Clients and Account opening tables in the browser, on rows already loaded, and shows a no-match state with a 'Show all' button.

- **Given** The Clients page is loaded, **when** The user types a word, **then** Rows stay only if every word is in the name, client ID, account number, email or formatted address.
- **Given** The Account opening page is loaded, **when** The user types a word, **then** Rows stay only if every word is in the first name, last name, application ID, email or account type label.
- **Given** The waiting switch is on, **when** The list renders, **then** Only clients with a pending address change, or applications with status SUBMITTED, are shown.
- **Given** No row matches, **when** The table would be empty, **then** An empty state says 'No clients match' or 'No applications match', or 'Nothing to approve' or 'Nothing in review' when only the switch is on. A 'Show all clients' or 'Show all applications' button clears the query and the switch and focuses the search box.

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`, `shown`, `filtered`, `searchRef`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `shown`, `filtered`, `searchRef`), `src/components/ListToolbar.tsx` (`matchesQuery`, `ListToolbar`)

Tests: none yet

## Business rules

- Every typed word must be found (case-insensitive substring) in the joined title, subtitle and search text. Empty words are ignored, so an empty query matches everything.
- Page shortcuts are listed first, then clients, then applications, in the order the API returns them. The applications API returns newest first.
- A client needs a person when it has a pending address change. An application needs a person when its status is SUBMITTED.
- Client search text is ID, account number, email and formatted address. Application search text is ID, applicant email, account type label and account number (if any).
- The palette searches all roles' data the same way. The role selected in the top bar does not change the results.
- The Clients and Account opening list filters only narrow rows that are already loaded and do not call the server again.
- The palette loads fresh records on every open and holds them only while it is open.

## Workflows

### Find and open a record with the palette

1. The user clicks Search in the top bar or presses Cmd/Ctrl+K.
2. The palette opens with focus in the search box and starts loading clients and applications.
3. The page shortcuts show at once. Clients and applications appear when the load finishes.
4. The user types words to narrow the list.
5. The user moves with the arrow keys or the mouse, then presses Enter or clicks a row.
6. The app navigates to the page or record, the palette closes and focus moves to the main content.

### Dismiss the palette

1. The user presses Escape, clicks the backdrop, or presses Cmd/Ctrl+K again.
2. The palette closes.
3. Focus returns to the control that was focused before, or to the Search button.

### Filter a list with the toolbar

1. The user opens Clients or Account opening.
2. The user types in the filter box and/or selects the waiting switch.
3. The table shows only matching rows and the count updates.
4. The user clears the search or selects 'All' to see every row again.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Called by the palette on open to load all clients, with pendingChangeStatus when an address change is waiting. |
| GET | `/api/applications` | Called by the palette on open to load all applications, newest first. |

## Security

- Search has no login. The acting role is picked in the top bar and does not affect which records the palette lists.
- The palette uses only read-only GET endpoints, so it cannot change data.
- Search covers client and applicant emails and account numbers, and these are available to every role.
- The 'New account application' shortcut is shown to every role. Non-Advisor roles get a locked page there, and the server enforces the Advisor role on submit.

## Known issues

- No test covers the search palette, the Cmd/Ctrl+K shortcut, matchesQuery or the list toolbar. The existing tests in src/App.test.tsx and server/api.test.ts do not exercise search.
- The palette placeholder says 'Search by name, ID or city', but application search text has no address, so a city finds clients and not applications.
- Both lists load in one Promise.all, so if either call fails neither clients nor applications are searchable. Only the page shortcuts remain.
- The palette loads every client and application with no limit or paging.
- An approved application and its resulting client both appear in the palette as separate rows, so the same person can show twice.
- The palette's failure text is always the generic message. The specific error from the API is not shown.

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
