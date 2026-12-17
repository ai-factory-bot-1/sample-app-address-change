---
requirement: REQ-1
title: Tax Operations approval for out-of-state address changes
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B03
      - CAP-ROLES-B05
    source: ai
    text: The system offers Tax Operations in the Acting as picker, remembers the
      choice like the other roles, and shows the one fixed person for Tax
      Operations by name and role in the top bar.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B04
      - CAP-ADDRESS-B05
    source: ai
    text: The system refuses a Tax Operations actor who tries to propose an address
      change or give the Supervising Principal approval, including when the
      request is made through the API rather than the address change form.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system keeps a same-state address change effective at once with no
      approval step, so it does not wait for the Supervising Principal or Tax
      Operations.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B03
    source: ai
    text: The system requires Supervising Principal approval before a state change
      can reach the Tax Operations step, and Tax Operations cannot approve or
      refuse a state change that is still waiting for that approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system does not make a state change effective when the Supervising
      Principal approves it; the change then waits for Tax Operations, the
      client keeps the current address, and the change history adds that
      approval while keeping every earlier entry.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
      - CAP-CLIENTS-B09
      - CAP-CLIENTS-B10
      - CAP-SEARCH-B06
    source: ai
    text: The system shows a change waiting for Tax Operations as still waiting
      wherever a waiting change is shown, including the client page
      mailing-address note, the change card steps, the client list status and
      counts and filter, and global search; the Tax Operations step is captioned
      Needs you for Tax Operations and Waiting for Tax Operations for other
      roles.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system blocks a new address change for a client while a change is
      waiting for Tax Operations, in the same way as while it is waiting for the
      Supervising Principal.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system offers Tax Operations the approval action on a change waiting
      for Tax Operations, makes the proposed address the client's effective
      address only on that approval, records the approval in the history with
      the person's name, role and time while keeping earlier entries, and
      confirms on the page that the new address is effective.
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses tax approval from any role other than Tax Operations,
      refuses tax approval of a change that is not waiting for Tax Operations,
      and refuses tax approval when the same person already gave the Supervising
      Principal approval, each time without changing the change or the client's
      address.
  - id: S10
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system lets Tax Operations refuse a change waiting for Tax Operations
      only with a reason of up to 200 characters, and refuses an empty or
      over-length reason with a message shown next to the reason field.
  - id: S11
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system ends a refused request for good without changing the client's
      address, records the refusal in the history with the person's name, role,
      time and reason while keeping every earlier entry, and shows the refusal
      together with the state change and its flagged tax documents so the reason
      is tied to what it concerns.
  - id: S12
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a tax refusal from any role other than Tax Operations
      and refuses refusal of a change that is not waiting for Tax Operations,
      without changing the change or the client's address.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows an advisor, on the refused change card and in its
      history, that Tax Operations refused the change and the reason given, with
      the refused change and its reason kept in the history and never edited.
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B09
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
      - CAP-CLIENTS-B09
      - CAP-SEARCH-B06
    source: ai
    text: The system no longer shows a refused change as waiting in the client list,
      its counts and filter, the client page, or global search, and a refused
      change does not block the advisor from sending a fresh address change for
      that client straight away.
---

# REQ-1: Tax Operations approval for out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B03, CAP-ROLES-B05

The system offers Tax Operations in the Acting as picker, remembers the choice like the other roles, and shows the one fixed person for Tax Operations by name and role in the top bar.

### S02 · modify · CAP-ADDRESS-B04, CAP-ADDRESS-B05

The system refuses a Tax Operations actor who tries to propose an address change or give the Supervising Principal approval, including when the request is made through the API rather than the address change form.

### S03 · modify · CAP-ADDRESS-B01

The system keeps a same-state address change effective at once with no approval step, so it does not wait for the Supervising Principal or Tax Operations.

### S04 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03

The system requires Supervising Principal approval before a state change can reach the Tax Operations step, and Tax Operations cannot approve or refuse a state change that is still waiting for that approval.

### S05 · modify · CAP-ADDRESS-B03

The system does not make a state change effective when the Supervising Principal approves it; the change then waits for Tax Operations, the client keeps the current address, and the change history adds that approval while keeping every earlier entry.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04, CAP-CLIENTS-B09, CAP-CLIENTS-B10, CAP-SEARCH-B06

The system shows a change waiting for Tax Operations as still waiting wherever a waiting change is shown, including the client page mailing-address note, the change card steps, the client list status and counts and filter, and global search; the Tax Operations step is captioned Needs you for Tax Operations and Waiting for Tax Operations for other roles.

### S07 · modify · CAP-ADDRESS-B09

The system blocks a new address change for a client while a change is waiting for Tax Operations, in the same way as while it is waiting for the Supervising Principal.

### S08 · add · CAP-ADDRESS

The system offers Tax Operations the approval action on a change waiting for Tax Operations, makes the proposed address the client's effective address only on that approval, records the approval in the history with the person's name, role and time while keeping earlier entries, and confirms on the page that the new address is effective.

### S09 · add · CAP-ADDRESS

The system refuses tax approval from any role other than Tax Operations, refuses tax approval of a change that is not waiting for Tax Operations, and refuses tax approval when the same person already gave the Supervising Principal approval, each time without changing the change or the client's address.

### S10 · add · CAP-ADDRESS

The system lets Tax Operations refuse a change waiting for Tax Operations only with a reason of up to 200 characters, and refuses an empty or over-length reason with a message shown next to the reason field.

### S11 · add · CAP-ADDRESS

The system ends a refused request for good without changing the client's address, records the refusal in the history with the person's name, role, time and reason while keeping every earlier entry, and shows the refusal together with the state change and its flagged tax documents so the reason is tied to what it concerns.

### S12 · add · CAP-ADDRESS

The system refuses a tax refusal from any role other than Tax Operations and refuses refusal of a change that is not waiting for Tax Operations, without changing the change or the client's address.

### S13 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows an advisor, on the refused change card and in its history, that Tax Operations refused the change and the reason given, with the refused change and its reason kept in the history and never edited.

### S14 · modify · CAP-ADDRESS-B09, CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04, CAP-CLIENTS-B09, CAP-SEARCH-B06

The system no longer shows a refused change as waiting in the client list, its counts and filter, the client page, or global search, and a refused change does not block the advisor from sending a fresh address change for that client straight away.
