---
requirement: REQ-58
title: Tax Operations must also approve out-of-state address changes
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
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds a move to another state for approval by the Supervising
      Principal and then by Tax Operations, flags the two tax documents, and
      keeps the current address in effect until both approvals are given.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after both the
      Supervising Principal and Tax Operations have approved the pending change.
      Each approval is appended to the change history with the approver's name,
      role and time, and earlier entries are not changed.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system accepts the Tax Operations approval of a pending move to
      another state only after the Supervising Principal has approved it. Before
      that, a Tax Operations approval is refused and the change stays waiting.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval of a pending move to another state
      when it comes from the same person who gave the first approval, and the
      change stays waiting for a different approver.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only a Supervising Principal give the first approval and
      only Tax Operations give the second. Any other role is refused, and the
      change card for that role shows a locked note naming the role whose
      approval is needed next.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The steps of a move to another state show the Supervising Principal
      approval and then the Tax Operations approval, in that order. The step
      waiting for a person is marked current, and each approval step shows the
      approver's name once it is given.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The hints shown to the advisor before submitting an address change say
      that a move to another state needs approval from both the Supervising
      Principal and Tax Operations.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After an advisor submits a move to another state, the confirmation says
      that both the Supervising Principal and Tax Operations must approve it.
      After the Supervising Principal approves, the page says the change now
      waits for Tax Operations, and after Tax Operations approves, it says the
      new address is effective.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The approval note in the client list summary says 'Waiting for you' for
      whichever role must approve the waiting change next, so a change waiting
      for Tax Operations is shown as waiting for that role.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The acting-as role picker offers Tax Operations as a role alongside
      Advisor, Supervising Principal and Operations.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: "Same-state address changes stay as they are: they take effect immediately
      on submission, with no approval step from the Supervising Principal or Tax
      Operations."
---

# REQ-58: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state for approval by the Supervising Principal and then by Tax Operations, flags the two tax documents, and keeps the current address in effect until both approvals are given.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after both the Supervising Principal and Tax Operations have approved the pending change. Each approval is appended to the change history with the approver's name, role and time, and earlier entries are not changed.

### S03 · add · CAP-ADDRESS

The system accepts the Tax Operations approval of a pending move to another state only after the Supervising Principal has approved it. Before that, a Tax Operations approval is refused and the change stays waiting.

### S04 · add · CAP-ADDRESS

The system refuses a second approval of a pending move to another state when it comes from the same person who gave the first approval, and the change stays waiting for a different approver.

### S05 · modify · CAP-ADDRESS-B05

The system lets only a Supervising Principal give the first approval and only Tax Operations give the second. Any other role is refused, and the change card for that role shows a locked note naming the role whose approval is needed next.

### S06 · modify · CAP-ADDRESS-B12

The steps of a move to another state show the Supervising Principal approval and then the Tax Operations approval, in that order. The step waiting for a person is marked current, and each approval step shows the approver's name once it is given.

### S07 · modify · CAP-ADDRESS-B11

The hints shown to the advisor before submitting an address change say that a move to another state needs approval from both the Supervising Principal and Tax Operations.

### S08 · modify · CAP-ADDRESS-B13

After an advisor submits a move to another state, the confirmation says that both the Supervising Principal and Tax Operations must approve it. After the Supervising Principal approves, the page says the change now waits for Tax Operations, and after Tax Operations approves, it says the new address is effective.

### S09 · modify · CAP-CLIENTS-B02

The approval note in the client list summary says 'Waiting for you' for whichever role must approve the waiting change next, so a change waiting for Tax Operations is shown as waiting for that role.

### S10 · modify · CAP-ROLES-B01

The acting-as role picker offers Tax Operations as a role alongside Advisor, Supervising Principal and Operations.

### S11 · modify · CAP-ADDRESS-B01

Same-state address changes stay as they are: they take effect immediately on submission, with no approval step from the Supervising Principal or Tax Operations.
