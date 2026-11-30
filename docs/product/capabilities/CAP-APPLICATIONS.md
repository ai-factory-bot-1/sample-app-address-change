---
id: CAP-APPLICATIONS
title: Application list
description: The Account opening page at /applications. It lists every account application, newest first, with summary counts, a search box, an "In review" filter and a link to each application. Advisors also get a button to start a new application.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/Avatar.tsx
  - src/components/Icon.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Summary.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/format.ts
  - src/pages/ApplicationsPage.tsx
behaviors:
  - id: CAP-APPLICATIONS-B01
    description: The system loads all account applications from the API when the page opens and lists them newest first.
    criteria:
      - given: Several applications exist
        when: A user opens /applications
        then: The page calls GET /api/applications and shows one table row per application, with the most recently stored application first.
      - given: The API returns an empty list or the data file does not exist yet
        when: The request is made
        then: The API still answers 200. The data file is created from the seed on first use.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-APPLICATIONS-B02
    description: The system shows placeholders while the list loads and an error notice if it cannot be loaded.
    criteria:
      - given: The list request has not finished
        when: The page is shown
        then: A loading placeholder labelled "Loading applications" is shown under the page header, and no summary or table is shown.
      - given: The list request fails
        when: The page receives the error
        then: An error notice shows the error message, and the loading placeholder, summary and table are not shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - Placeholder
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B03
    description: "The system shows a summary strip with three counts: all applications, applications in Operations review, and opened accounts."
    criteria:
      - given: The list has loaded with 3 applications, 1 of them with status SUBMITTED
        when: The page renders
        then: The strip shows Applications = 3, In Operations review = 1 and Opened = 2.
      - given: No application is waiting
        when: The page renders
        then: The In Operations review figure is 0 and its note reads "Nothing is waiting". It is not highlighted.
      - given: At least one application is waiting and the current role is Operations
        when: The page renders
        then: The In Operations review note reads "Waiting for you" and the figure is highlighted as needing a person.
      - given: At least one application is waiting and the current role is not Operations
        when: The page renders
        then: The In Operations review note reads "With Operations".
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/Summary.tsx
          symbols:
            - Summary
            - SummaryItem
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B04
    description: The system writes a subtitle that tells how many applications need Operations approval.
    criteria:
      - given: The list has not loaded yet
        when: The page renders
        then: The subtitle reads "Applications that advisors submit, and where each one stands."
      - given: Exactly 1 application is SUBMITTED
        when: The page renders
        then: The subtitle reads "1 application needs Operations approval. The account opens once it is approved."
      - given: 2 or more applications are SUBMITTED
        when: The page renders
        then: The subtitle uses the plural form "N applications need Operations approval…".
      - given: No application is SUBMITTED
        when: The page renders
        then: The subtitle reads "No applications are waiting for approval."
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B05
    description: The system shows each application as a table row with applicant, application ID, account type, submitted time and submitter, and status badge.
    criteria:
      - given: An application exists
        when: The list is shown
        then: Its row shows the applicant's initials avatar, the full name as a link, the email, the application ID, the account type label (e.g. "Roth IRA"), the submitted date and time with "by <submitter>", and a status badge.
      - given: An application has status SUBMITTED
        when: The row is shown
        then: The badge reads "Awaiting approval" in the flag tone and the row is marked as needing a person.
      - given: An application has status APPROVED
        when: The row is shown
        then: The badge reads "Account opened" in the ok tone and the row is not marked as needing a person.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/Icon.tsx
          symbols:
            - Icon
            - ICONS
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B06
    description: The system opens an application when the user clicks its name or anywhere on its row.
    criteria:
      - given: The list is shown
        when: The user clicks the applicant name link
        then: The app navigates to /applications/<id>.
      - given: The list is shown
        when: The user clicks an empty part of a row with a plain left click
        then: The app navigates to /applications/<id>.
      - given: The list is shown
        when: The user clicks with Cmd, Ctrl, Shift or Alt held, or with a non-left button, or clicks a link, button, input, select, textarea or label inside the row, or has text selected
        then: The row click does not navigate.
    evidence:
      code:
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B07
    description: The system filters the loaded rows as the user types in the search box. Every word typed must match somewhere in the applicant's first name, last name, application ID, email or account type label.
    criteria:
      - given: The list is loaded
        when: The user types "grace roth" in the box labelled "Filter applications"
        then: Only applications where both words, ignoring case, appear in the first name, last name, ID, email or account type label are shown.
      - given: A search is active
        when: The user clicks the "Clear search" button
        then: The search is emptied and the search box gets focus.
      - given: A search or filter is active
        when: The rows are narrowed
        then: The toolbar count reads "X of Y applications". With no narrowing it reads "Y applications", or "1 application" when there is one.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B08
    description: The system lets the user switch between all applications and only those in review. The "In review" button shows the number waiting.
    criteria:
      - given: At least one application is SUBMITTED
        when: The toolbar is shown
        then: The "In review" button shows a count of the SUBMITTED applications. The "All" button is pressed by default.
      - given: The list is loaded
        when: The user presses "In review"
        then: Only applications with status SUBMITTED are shown. The search still applies on top.
      - given: '"In review" is on'
        when: The user presses "All"
        then: All applications that match the search are shown again.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B09
    description: The system shows a "nothing matches" state with a reset button when the search or filter leaves no rows.
    criteria:
      - given: Applications exist and "In review" is on with no search text, and none are SUBMITTED
        when: No rows match
        then: The page shows "Nothing in review" and "No application is waiting for Operations."
      - given: Applications exist and the search text matches none
        when: No rows match
        then: The page shows "No applications match" and "Try an applicant name or an application ID." The table is hidden.
      - given: The no-match state is shown
        when: The user clicks "Show all applications"
        then: The search is cleared, the filter returns to All and the search box gets focus.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B10
    description: The system shows an empty state instead of the table when no applications exist.
    criteria:
      - given: The API returns no applications
        when: The list has loaded
        then: The summary shows zeros and the page shows "No applications yet" with "An application shows up here as soon as an advisor submits it." The toolbar and table are not shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-APPLICATIONS-B11
    description: The system shows a "Start new application" button only to users acting as an Advisor, in the page header and in the empty state.
    criteria:
      - given: The current role is Advisor
        when: The page renders
        then: A "Start new application" link to /applications/new is shown in the header. It also appears in the "No applications yet" state.
      - given: The current role is Supervising Principal or Operations
        when: The page renders
        then: No "Start new application" link is shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
---

# Application list

The Account opening page at /applications. It lists every account application, newest first, with summary counts, a search box, an "In review" filter and a link to each application. Advisors also get a button to start a new application.

## Purpose

Advisors, Operations and Supervising Principals use it to see where each account application stands. Operations uses it to find the applications waiting for approval. Advisors use it to open an application or start a new one.

## Behaviors

### CAP-APPLICATIONS-B01: The system loads all account applications from the API when the page opens and lists them newest first.

- **Given** Several applications exist, **when** A user opens /applications, **then** The page calls GET /api/applications and shows one table row per application, with the most recently stored application first..
- **Given** The API returns an empty list or the data file does not exist yet, **when** The request is made, **then** The API still answers 200. The data file is created from the seed on first use..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `request`), `src/api/contract.ts` (`ApplicationsResponse`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-APPLICATIONS-B02: The system shows placeholders while the list loads and an error notice if it cannot be loaded.

- **Given** The list request has not finished, **when** The page is shown, **then** A loading placeholder labelled "Loading applications" is shown under the page header, and no summary or table is shown..
- **Given** The list request fails, **when** The page receives the error, **then** An error notice shows the error message, and the loading placeholder, summary and table are not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/PageState.tsx` (`ListLoading`, `Placeholder`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`ApiError`, `request`)

Tests: none yet

### CAP-APPLICATIONS-B03: The system shows a summary strip with three counts: all applications, applications in Operations review, and opened accounts.

- **Given** The list has loaded with 3 applications, 1 of them with status SUBMITTED, **when** The page renders, **then** The strip shows Applications = 3, In Operations review = 1 and Opened = 2..
- **Given** No application is waiting, **when** The page renders, **then** The In Operations review figure is 0 and its note reads "Nothing is waiting". It is not highlighted..
- **Given** At least one application is waiting and the current role is Operations, **when** The page renders, **then** The In Operations review note reads "Waiting for you" and the figure is highlighted as needing a person..
- **Given** At least one application is waiting and the current role is not Operations, **when** The page renders, **then** The In Operations review note reads "With Operations"..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`)

Tests: none yet

### CAP-APPLICATIONS-B04: The system writes a subtitle that tells how many applications need Operations approval.

- **Given** The list has not loaded yet, **when** The page renders, **then** The subtitle reads "Applications that advisors submit, and where each one stands.".
- **Given** Exactly 1 application is SUBMITTED, **when** The page renders, **then** The subtitle reads "1 application needs Operations approval. The account opens once it is approved.".
- **Given** 2 or more applications are SUBMITTED, **when** The page renders, **then** The subtitle uses the plural form "N applications need Operations approval…"..
- **Given** No application is SUBMITTED, **when** The page renders, **then** The subtitle reads "No applications are waiting for approval.".

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-APPLICATIONS-B05: The system shows each application as a table row with applicant, application ID, account type, submitted time and submitter, and status badge.

- **Given** An application exists, **when** The list is shown, **then** Its row shows the applicant's initials avatar, the full name as a link, the email, the application ID, the account type label (e.g. "Roth IRA"), the submitted date and time with "by <submitter>", and a status badge..
- **Given** An application has status SUBMITTED, **when** The row is shown, **then** The badge reads "Awaiting approval" in the flag tone and the row is marked as needing a person..
- **Given** An application has status APPROVED, **when** The row is shown, **then** The badge reads "Account opened" in the ok tone and the row is not marked as needing a person..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Icon.tsx` (`Icon`, `ICONS`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`), `src/format.ts` (`formatDateTime`)

Tests: none yet

### CAP-APPLICATIONS-B06: The system opens an application when the user clicks its name or anywhere on its row.

- **Given** The list is shown, **when** The user clicks the applicant name link, **then** The app navigates to /applications/<id>..
- **Given** The list is shown, **when** The user clicks an empty part of a row with a plain left click, **then** The app navigates to /applications/<id>..
- **Given** The list is shown, **when** The user clicks with Cmd, Ctrl, Shift or Alt held, or with a non-left button, or clicks a link, button, input, select, textarea or label inside the row, or has text selected, **then** The row click does not navigate..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-APPLICATIONS-B07: The system filters the loaded rows as the user types in the search box. Every word typed must match somewhere in the applicant's first name, last name, application ID, email or account type label.

- **Given** The list is loaded, **when** The user types "grace roth" in the box labelled "Filter applications", **then** Only applications where both words, ignoring case, appear in the first name, last name, ID, email or account type label are shown..
- **Given** A search is active, **when** The user clicks the "Clear search" button, **then** The search is emptied and the search box gets focus..
- **Given** A search or filter is active, **when** The rows are narrowed, **then** The toolbar count reads "X of Y applications". With no narrowing it reads "Y applications", or "1 application" when there is one..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`)

Tests: none yet

### CAP-APPLICATIONS-B08: The system lets the user switch between all applications and only those in review. The "In review" button shows the number waiting.

- **Given** At least one application is SUBMITTED, **when** The toolbar is shown, **then** The "In review" button shows a count of the SUBMITTED applications. The "All" button is pressed by default..
- **Given** The list is loaded, **when** The user presses "In review", **then** Only applications with status SUBMITTED are shown. The search still applies on top..
- **Given** "In review" is on, **when** The user presses "All", **then** All applications that match the search are shown again..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`)

Tests: none yet

### CAP-APPLICATIONS-B09: The system shows a "nothing matches" state with a reset button when the search or filter leaves no rows.

- **Given** Applications exist and "In review" is on with no search text, and none are SUBMITTED, **when** No rows match, **then** The page shows "Nothing in review" and "No application is waiting for Operations.".
- **Given** Applications exist and the search text matches none, **when** No rows match, **then** The page shows "No applications match" and "Try an applicant name or an application ID." The table is hidden..
- **Given** The no-match state is shown, **when** The user clicks "Show all applications", **then** The search is cleared, the filter returns to All and the search box gets focus..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-APPLICATIONS-B10: The system shows an empty state instead of the table when no applications exist.

- **Given** The API returns no applications, **when** The list has loaded, **then** The summary shows zeros and the page shows "No applications yet" with "An application shows up here as soon as an advisor submits it." The toolbar and table are not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-APPLICATIONS-B11: The system shows a "Start new application" button only to users acting as an Advisor, in the page header and in the empty state.

- **Given** The current role is Advisor, **when** The page renders, **then** A "Start new application" link to /applications/new is shown in the header. It also appears in the "No applications yet" state..
- **Given** The current role is Supervising Principal or Operations, **when** The page renders, **then** No "Start new application" link is shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

## Business rules

- Applications are listed newest first. The API reverses the stored order, which is the order they were added in. It does not sort by submittedAt.
- An application is "waiting" or "in review" when its status is SUBMITTED. The Opened count is the total minus the waiting count.
- The In Operations review figure is highlighted as needing a person only when it is above zero.
- Search and the In review filter only narrow the rows already loaded. They make no new API call.
- Search is case-insensitive. Every whitespace-separated word must appear in the combined searched text. The searched fields are first name, last name, application ID, email and account type label.
- Status badge labels: SUBMITTED shows "Awaiting approval" (flag tone) and APPROVED shows "Account opened" (ok tone).
- Only the Advisor role sees the "Start new application" button.

## Workflows

### Find and open an application

1. The user opens Account opening in the sidebar (/applications).
2. The page loads the applications and shows the summary and table.
3. The user types in the "Filter applications" box, or presses "In review", to narrow the rows.
4. The user clicks a row or the applicant name.
5. The app navigates to /applications/<id>.

### Start a new application

1. An Advisor opens /applications.
2. The Advisor clicks "Start new application" in the header, or in the empty state when there are no applications.
3. The app navigates to /applications/new.

### Find what is waiting for Operations

1. The user opens /applications and reads the subtitle and the In Operations review count.
2. The user presses "In review".
3. The table shows only the SUBMITTED applications, each marked as needing a person.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns { applications: AccountApplication[] }, newest first. It is called by the list page. |

## Security

- GET /api/applications has no role check. Any caller can read all applications, including each applicant's date of birth, email, phone and address.
- The role is picked in the top bar (demo, no login). Hiding the "Start new application" button for non-Advisors is a UI convenience. The server enforces the Advisor role on POST /api/applications, which is outside this capability.
- The list is sent with cache-control: no-store by the API plugin.

## Known issues

- No pagination or server-side search. The page loads every application and filters in the browser.
- "Newest first" relies on the stored order and not on submittedAt.
- Search does not look at the account number, so an opened account's number does not match in this list's search.
- TODO-VERIFY: No test renders the Applications list page. No test checks ordering, counts, search or the In review filter. Only a JsonStore test calls GET /api/applications, and it checks the 200 status only.
- The "In review" button count and the summary count are the same number. The empty-result copy refers to "Operations" even though the filter is a status filter.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/Avatar.tsx`
- `src/components/Icon.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Summary.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/format.ts`
- `src/pages/ApplicationsPage.tsx`
