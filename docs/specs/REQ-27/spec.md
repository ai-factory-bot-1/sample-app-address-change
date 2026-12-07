---
requirement: REQ-27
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
      - CAP-ADDRESS-B02
    source: ai
    text: When an advisor proposes a mailing address in a different state, the
      system records the change as waiting for Supervising Principal approval,
      flags the state tax residency certification and the state withholding
      election form, and leaves the client's current address in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When the Supervising Principal approves an out-of-state change, the system
      keeps the change waiting, now for Tax Operations, and the client's current
      address stays in effect.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a person acting as Tax Operations approves an out-of-state change
      that the Supervising Principal has already approved, the system marks the
      change effective and makes the proposed address the client's mailing
      address.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records both approvals in the change's history with the
      approver's name, role and time, in the order they happened, and leaves the
      earlier entries unchanged.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system requires the Supervising Principal for the first approval and
      Tax Operations for the second, refuses an approval from any other role
      with an error naming the role it needs, and shows the approve control only
      to the role required at the current stage.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval that comes from the same
      person who gave the Supervising Principal approval, and the change stays
      waiting for Tax Operations.
  - id: S07
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The client list reports each client's waiting approval stage, as awaiting
      Supervising Principal approval until the first approval and as awaiting
      Tax Operations after it, and reports no waiting change once both approvals
      are done.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list summary counts out-of-state changes waiting for approval
      and states whether the next approval is waiting for the acting user, the
      Supervising Principal or Tax Operations.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: "A client row shows the approval stage of the waiting change: awaiting
      approval while the Supervising Principal must act, and awaiting Tax
      Operations once the principal has approved."
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The change card shows both approval steps, with the principal step done
      and naming its approver after the first approval, the Tax Operations step
      current while it waits, and both steps done once the change is effective,
      and it lists the flagged tax documents.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After the Supervising Principal approves, the page confirms the approval
      and says Tax Operations approval is still required before the new address
      is effective; after Tax Operations approves, it confirms that the new
      address is effective.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: A same-state address change continues to take effect immediately, needs no
      approval and flags no documents.
---

# REQ-27: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

When an advisor proposes a mailing address in a different state, the system records the change as waiting for Supervising Principal approval, flags the state tax residency certification and the state withholding election form, and leaves the client's current address in effect.

### S02 · modify · CAP-ADDRESS-B03

When the Supervising Principal approves an out-of-state change, the system keeps the change waiting, now for Tax Operations, and the client's current address stays in effect.

### S03 · modify · CAP-ADDRESS-B03

When a person acting as Tax Operations approves an out-of-state change that the Supervising Principal has already approved, the system marks the change effective and makes the proposed address the client's mailing address.

### S04 · modify · CAP-ADDRESS-B03

The system records both approvals in the change's history with the approver's name, role and time, in the order they happened, and leaves the earlier entries unchanged.

### S05 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system requires the Supervising Principal for the first approval and Tax Operations for the second, refuses an approval from any other role with an error naming the role it needs, and shows the approve control only to the role required at the current stage.

### S06 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval that comes from the same person who gave the Supervising Principal approval, and the change stays waiting for Tax Operations.

### S07 · modify · CAP-CLIENTS-B01

The client list reports each client's waiting approval stage, as awaiting Supervising Principal approval until the first approval and as awaiting Tax Operations after it, and reports no waiting change once both approvals are done.

### S08 · modify · CAP-CLIENTS-B02

The client list summary counts out-of-state changes waiting for approval and states whether the next approval is waiting for the acting user, the Supervising Principal or Tax Operations.

### S09 · modify · CAP-CLIENTS-B03

A client row shows the approval stage of the waiting change: awaiting approval while the Supervising Principal must act, and awaiting Tax Operations once the principal has approved.

### S10 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The change card shows both approval steps, with the principal step done and naming its approver after the first approval, the Tax Operations step current while it waits, and both steps done once the change is effective, and it lists the flagged tax documents.

### S11 · modify · CAP-ADDRESS-B13

After the Supervising Principal approves, the page confirms the approval and says Tax Operations approval is still required before the new address is effective; after Tax Operations approves, it confirms that the new address is effective.

### S12 · modify · CAP-ADDRESS-B01

A same-state address change continues to take effect immediately, needs no approval and flags no documents.
