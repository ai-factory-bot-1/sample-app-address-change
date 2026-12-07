---
requirement: REQ-33
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system makes a same-state address change effective immediately, with
      no approval step and no flagged documents, as it does today.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds a move to another state until two approvals are given,
      first by the Supervising Principal and then by Tax Operations. It flags
      the two tax documents, and the client's current address stays in effect
      until both approvals are given.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When the Supervising Principal approves a pending move to another state,
      the change stays pending and waits for Tax Operations. The client's
      effective address does not change at this step, and the approval is
      appended to the change history.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a move to another state that the Supervising
      Principal has already approved, the system makes the proposed address
      effective and sets the client's effective address to it. Both approvals
      appear in the change history, each with the approver's name, role and
      time, and earlier entries are not changed.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval of a move to another state when it
      comes from the same person who gave the first approval. The change stays
      pending and the client's effective address does not change.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: Only the Supervising Principal can give the first approval of a pending
      move to another state, and only Tax Operations can give the second. Any
      other role is refused with a 403 error that names the role needed, and the
      change card shows a locked note to users of other roles.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The steps shown for a move to another state are Requested, Principal
      approval, Tax Operations approval and In effect. The step waiting for a
      person is the current one, and the Tax Operations approval step is shown
      as waiting until the Supervising Principal has approved.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The hint in the change form for a move to another state tells the advisor
      that the change needs Supervising Principal approval and then Tax
      Operations approval before it takes effect.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After an advisor submits a move to another state, the page notice says
      that the Supervising Principal and then Tax Operations must approve the
      change, and that the current address stays effective until both have
      approved.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The Clients summary note for address changes to approve reads 'Waiting for
      you' when the acting role is Supervising Principal or Tax Operations. For
      other roles it does not show 'Waiting for you'.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B10
    source: ai
    text: The client page shows the steps of a move to another state as Requested,
      Principal approval, Tax Operations approval and In effect, with the step
      waiting for a person marked as current.
  - id: S12
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: "The 'Acting as' picker in the top bar offers four roles: Advisor,
      Supervising Principal, Tax Operations and Operations."
  - id: S13
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: Each role, including Tax Operations, maps to one fixed demo user, and the
      top bar shows that user's name and initials when the role is selected.
---

# REQ-33: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B01

The system makes a same-state address change effective immediately, with no approval step and no flagged documents, as it does today.

### S02 · modify · CAP-ADDRESS-B02

The system holds a move to another state until two approvals are given, first by the Supervising Principal and then by Tax Operations. It flags the two tax documents, and the client's current address stays in effect until both approvals are given.

### S03 · modify · CAP-ADDRESS-B03

When the Supervising Principal approves a pending move to another state, the change stays pending and waits for Tax Operations. The client's effective address does not change at this step, and the approval is appended to the change history.

### S04 · add · CAP-ADDRESS

When Tax Operations approves a move to another state that the Supervising Principal has already approved, the system makes the proposed address effective and sets the client's effective address to it. Both approvals appear in the change history, each with the approver's name, role and time, and earlier entries are not changed.

### S05 · add · CAP-ADDRESS

The system refuses a second approval of a move to another state when it comes from the same person who gave the first approval. The change stays pending and the client's effective address does not change.

### S06 · modify · CAP-ADDRESS-B05

Only the Supervising Principal can give the first approval of a pending move to another state, and only Tax Operations can give the second. Any other role is refused with a 403 error that names the role needed, and the change card shows a locked note to users of other roles.

### S07 · modify · CAP-ADDRESS-B12

The steps shown for a move to another state are Requested, Principal approval, Tax Operations approval and In effect. The step waiting for a person is the current one, and the Tax Operations approval step is shown as waiting until the Supervising Principal has approved.

### S08 · modify · CAP-ADDRESS-B11

The hint in the change form for a move to another state tells the advisor that the change needs Supervising Principal approval and then Tax Operations approval before it takes effect.

### S09 · modify · CAP-ADDRESS-B13

After an advisor submits a move to another state, the page notice says that the Supervising Principal and then Tax Operations must approve the change, and that the current address stays effective until both have approved.

### S10 · modify · CAP-CLIENTS-B02

The Clients summary note for address changes to approve reads 'Waiting for you' when the acting role is Supervising Principal or Tax Operations. For other roles it does not show 'Waiting for you'.

### S11 · modify · CAP-CLIENTS-B10

The client page shows the steps of a move to another state as Requested, Principal approval, Tax Operations approval and In effect, with the step waiting for a person marked as current.

### S12 · modify · CAP-ROLES-B01

The 'Acting as' picker in the top bar offers four roles: Advisor, Supervising Principal, Tax Operations and Operations.

### S13 · modify · CAP-ROLES-B05

Each role, including Tax Operations, maps to one fixed demo user, and the top bar shows that user's name and initials when the role is selected.
