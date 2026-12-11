---
requirement: REQ-3
title: Dark theme across the app
version: 1
basedOn:
  - CAP-ACCOUNT
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: add
    covers:
      - CAP-ROLES
    source: ai
    text: "The app's outer frame is shown on a dark background: the page background,
      the top bar, the sidebar, and the cards and content panels inside the
      page."
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The top bar's brand, search button, 'Acting as' role select and user chip
      stay in the same places with the same names, and each is clearly readable
      on the dark background. The chosen role still decides which actions are
      allowed.
  - id: S03
    change: add
    covers:
      - CAP-ROLES
    source: ai
    text: The sidebar keeps the same items, marks the current page, and becomes a
      narrow icon rail on a smaller screen, all on the dark background.
  - id: S04
    change: add
    covers:
      - CAP-ROLES
    source: ai
    text: Text, lines and controls on every screen keep enough contrast to read
      comfortably on the dark background, and keyboard focus is clearly visible
      on every control.
  - id: S05
    change: modify
    covers:
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
    source: ai
    text: The client list page is shown on the dark background with the same summary
      figures, notes, search and 'To approve' controls, filter counts, rows and
      table columns as before.
  - id: S06
    change: modify
    covers:
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B06
    source: ai
    text: A client row can be seen as selected, hovered or keyboard-focused on the
      dark background, and a row that needs a person stays visibly marked.
  - id: S07
    change: modify
    covers:
      - CAP-CLIENTS-B03
      - CAP-ADDRESS-B02
      - CAP-ACCOUNT-B09
      - CAP-SEARCH-B06
    source: ai
    text: The awaiting-approval status badges, the orange flag that marks a waiting
      change or application, and the waiting-for-someone dot stay easy to read
      and stand out on the dark background, and a waiting or refused state is
      never shown by colour alone.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B08
      - CAP-CLIENTS-B09
      - CAP-CLIENTS-B10
    source: ai
    text: The client profile page is shown on the dark background with the same
      profile header, mailing address card, waiting note, address change form
      and address change cards, including their steps, addresses, flagged tax
      documents and history.
  - id: S09
    change: modify
    covers:
      - CAP-ACCOUNT-B09
      - CAP-ACCOUNT-B10
    source: ai
    text: The Account opening list is shown on the dark background with the same
      summary, toolbar, rows and status badges as before.
  - id: S10
    change: modify
    covers:
      - CAP-ACCOUNT-B01
      - CAP-ACCOUNT-B02
    source: ai
    text: The new account application form is shown on the dark background with the
      same fields, labels, hints and selects. Each error message is readable
      next to its field, and a field with an error is clearly distinct on the
      dark background.
  - id: S11
    change: modify
    covers:
      - CAP-ACCOUNT-B06
      - CAP-ACCOUNT-B07
      - CAP-ACCOUNT-B08
    source: ai
    text: The application detail screen is shown on the dark background with the
      same applicant and account details, steps, history and approval card. The
      steps for submitted, waiting for review and opened stay distinct from each
      other.
  - id: S12
    change: modify
    covers:
      - CAP-SEARCH-B05
      - CAP-SEARCH-B07
      - CAP-SEARCH-B08
    source: ai
    text: The search palette and the dimmed area behind it are shown dark and
      readable, with the same groups, rows, icons, codes and footer. The
      highlighted row, whether moved by keyboard or pointer, stands out on the
      dark background.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B13
      - CAP-ACCOUNT-B06
    source: ai
    text: Confirmation toasts and notice banners are shown dark and readable. A
      notice that needs a person to act stays orange, an error notice stays
      distinct from a success notice, and each keeps its meaning on the dark
      background.
  - id: S14
    change: modify
    covers:
      - CAP-CLIENTS-B05
      - CAP-CLIENTS-B11
      - CAP-ACCOUNT-B08
      - CAP-SEARCH-B03
      - CAP-SEARCH-B10
    source: ai
    text: Loading, empty and not-found states on the client, account opening and
      search screens are shown dark and keep their current wording.
---

# REQ-3: Dark theme across the app

Spec version 1.

### S01 · add · CAP-ROLES

The app's outer frame is shown on a dark background: the page background, the top bar, the sidebar, and the cards and content panels inside the page.

### S02 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The top bar's brand, search button, 'Acting as' role select and user chip stay in the same places with the same names, and each is clearly readable on the dark background. The chosen role still decides which actions are allowed.

### S03 · add · CAP-ROLES

The sidebar keeps the same items, marks the current page, and becomes a narrow icon rail on a smaller screen, all on the dark background.

### S04 · add · CAP-ROLES

Text, lines and controls on every screen keep enough contrast to read comfortably on the dark background, and keyboard focus is clearly visible on every control.

### S05 · modify · CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04

The client list page is shown on the dark background with the same summary figures, notes, search and 'To approve' controls, filter counts, rows and table columns as before.

### S06 · modify · CAP-CLIENTS-B03, CAP-CLIENTS-B06

A client row can be seen as selected, hovered or keyboard-focused on the dark background, and a row that needs a person stays visibly marked.

### S07 · modify · CAP-CLIENTS-B03, CAP-ADDRESS-B02, CAP-ACCOUNT-B09, CAP-SEARCH-B06

The awaiting-approval status badges, the orange flag that marks a waiting change or application, and the waiting-for-someone dot stay easy to read and stand out on the dark background, and a waiting or refused state is never shown by colour alone.

### S08 · modify · CAP-CLIENTS-B08, CAP-CLIENTS-B09, CAP-CLIENTS-B10

The client profile page is shown on the dark background with the same profile header, mailing address card, waiting note, address change form and address change cards, including their steps, addresses, flagged tax documents and history.

### S09 · modify · CAP-ACCOUNT-B09, CAP-ACCOUNT-B10

The Account opening list is shown on the dark background with the same summary, toolbar, rows and status badges as before.

### S10 · modify · CAP-ACCOUNT-B01, CAP-ACCOUNT-B02

The new account application form is shown on the dark background with the same fields, labels, hints and selects. Each error message is readable next to its field, and a field with an error is clearly distinct on the dark background.

### S11 · modify · CAP-ACCOUNT-B06, CAP-ACCOUNT-B07, CAP-ACCOUNT-B08

The application detail screen is shown on the dark background with the same applicant and account details, steps, history and approval card. The steps for submitted, waiting for review and opened stay distinct from each other.

### S12 · modify · CAP-SEARCH-B05, CAP-SEARCH-B07, CAP-SEARCH-B08

The search palette and the dimmed area behind it are shown dark and readable, with the same groups, rows, icons, codes and footer. The highlighted row, whether moved by keyboard or pointer, stands out on the dark background.

### S13 · modify · CAP-ADDRESS-B13, CAP-ACCOUNT-B06

Confirmation toasts and notice banners are shown dark and readable. A notice that needs a person to act stays orange, an error notice stays distinct from a success notice, and each keeps its meaning on the dark background.

### S14 · modify · CAP-CLIENTS-B05, CAP-CLIENTS-B11, CAP-ACCOUNT-B08, CAP-SEARCH-B03, CAP-SEARCH-B10

Loading, empty and not-found states on the client, account opening and search screens are shown dark and keep their current wording.
