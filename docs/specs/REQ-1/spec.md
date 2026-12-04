---
requirement: REQ-1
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
      - CAP-ADDRESS-B03
    source: ai
    text: After a Supervising Principal approves an out-of-state address change, the
      system keeps the change waiting for Tax Operations and leaves the client's
      current mailing address in effect.
  - id: S02
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves an out-of-state address change that a
      Supervising Principal has already approved, the system makes the proposed
      address the client's mailing address and the change is no longer waiting
      for anyone.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system accepts the first approval of an out-of-state address change
      only from a Supervising Principal, and the second approval only from Tax
      Operations, refusing an approval from any other role or at the wrong
      stage; on the client page, a role that cannot approve at the current stage
      sees no approve button, only a note naming the role whose approval is
      awaited.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses to complete the two approvals of an out-of-state
      address change when both are given by the same person.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The history of an out-of-state address change records both approvals, each
      with the name of the person who gave it, that person's role and the time.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: "The progress of an out-of-state address change shows the two approvals as
      separate steps: once the Supervising Principal has approved, the Tax
      Operations step is the one waiting for a person and the in-effect step is
      still to come; the in-effect step is reached only after both approvals."
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After the first approval the page tells the user that the change now waits
      for Tax Operations and that the new address is not yet effective; only
      after the second approval does it report the new address as effective.
  - id: S08
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The acting-as picker offers Tax Operations as a role alongside the
      existing three roles, and the top bar shows that role's own demo user.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

After a Supervising Principal approves an out-of-state address change, the system keeps the change waiting for Tax Operations and leaves the client's current mailing address in effect.

### S02 · add · CAP-ADDRESS

When Tax Operations approves an out-of-state address change that a Supervising Principal has already approved, the system makes the proposed address the client's mailing address and the change is no longer waiting for anyone.

### S03 · modify · CAP-ADDRESS-B05

The system accepts the first approval of an out-of-state address change only from a Supervising Principal, and the second approval only from Tax Operations, refusing an approval from any other role or at the wrong stage; on the client page, a role that cannot approve at the current stage sees no approve button, only a note naming the role whose approval is awaited.

### S04 · add · CAP-ADDRESS

The system refuses to complete the two approvals of an out-of-state address change when both are given by the same person.

### S05 · modify · CAP-ADDRESS-B03

The history of an out-of-state address change records both approvals, each with the name of the person who gave it, that person's role and the time.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The progress of an out-of-state address change shows the two approvals as separate steps: once the Supervising Principal has approved, the Tax Operations step is the one waiting for a person and the in-effect step is still to come; the in-effect step is reached only after both approvals.

### S07 · modify · CAP-ADDRESS-B13

After the first approval the page tells the user that the change now waits for Tax Operations and that the new address is not yet effective; only after the second approval does it report the new address as effective.

### S08 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The acting-as picker offers Tax Operations as a role alongside the existing three roles, and the top bar shows that role's own demo user.
