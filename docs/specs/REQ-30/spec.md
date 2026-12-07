---
requirement: REQ-30
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-ROLES
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system holds an out-of-state address change until a Supervising
      Principal approves it, then until Tax Operations approves it. The new
      address becomes the client's effective address only after both approvals,
      and each approval is recorded in the change history with the approver's
      name, role and time.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses Tax Operations approval of an out-of-state address
      change when the approver is the same person who gave the Supervising
      Principal approval, so the two approvals always come from different
      people.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system makes a same-state address change effective immediately on
      submission, with no Supervising Principal or Tax Operations approval step,
      as it does today.
---

# REQ-30: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

The system holds an out-of-state address change until a Supervising Principal approves it, then until Tax Operations approves it. The new address becomes the client's effective address only after both approvals, and each approval is recorded in the change history with the approver's name, role and time.

### S02 · modify · CAP-ADDRESS-B15

The system refuses Tax Operations approval of an out-of-state address change when the approver is the same person who gave the Supervising Principal approval, so the two approvals always come from different people.

### S03 · modify · CAP-ADDRESS-B01

The system makes a same-state address change effective immediately on submission, with no Supervising Principal or Tax Operations approval step, as it does today.
