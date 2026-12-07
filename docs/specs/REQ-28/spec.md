---
requirement: REQ-28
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
    text: "The system keeps a proposed address in a different state pending: the
      change waits for the Supervising Principal, the two state tax documents
      are flagged, and the client's current address remains the effective
      mailing address."
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When the Supervising Principal approves an out-of-state change, the system
      records the approval and moves the change on to Tax Operations while the
      client's effective address stays unchanged.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When Tax Operations approves an out-of-state change that the Supervising
      Principal has already approved, the system marks the change effective and
      makes the proposed address the client's mailing address.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each of the two approvals in the change history, oldest
      first, with the approver's name, role and time, and leaves the earlier
      entries unchanged.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system accepts the second approval only from the Tax Operations role
      and refuses an approval in that stage from any other role.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval given by the same person who
      gave the Supervising Principal approval, and the change stays waiting for
      Tax Operations.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The change card shows the approve control to Tax Operations while the
      change waits for the second approval, and shows a locked note naming the
      awaited role to anyone else.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B10
    source: ai
    text: The change card of a change awaiting the second approval shows the
      awaiting-Tax-Operations status, the Supervising Principal approval as done
      with the approver's name, and the Tax Operations approval as the current
      step.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports the approval stage of a client's waiting change as
      awaiting Tax Operations once the Supervising Principal has approved it.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
    source: ai
    text: The client list marks a client whose change awaits Tax Operations as
      needing a person, shows the awaiting-Tax-Operations status in its
      address-change column, and counts it among the changes to approve and in
      the 'To approve' filter.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system keeps a same-state address change effective immediately on
      submission, with no approval step and no flagged documents.
---

# REQ-28: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system keeps a proposed address in a different state pending: the change waits for the Supervising Principal, the two state tax documents are flagged, and the client's current address remains the effective mailing address.

### S02 · modify · CAP-ADDRESS-B03

When the Supervising Principal approves an out-of-state change, the system records the approval and moves the change on to Tax Operations while the client's effective address stays unchanged.

### S03 · modify · CAP-ADDRESS-B03

When Tax Operations approves an out-of-state change that the Supervising Principal has already approved, the system marks the change effective and makes the proposed address the client's mailing address.

### S04 · modify · CAP-ADDRESS-B03

The system records each of the two approvals in the change history, oldest first, with the approver's name, role and time, and leaves the earlier entries unchanged.

### S05 · modify · CAP-ADDRESS-B05

The system accepts the second approval only from the Tax Operations role and refuses an approval in that stage from any other role.

### S06 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval given by the same person who gave the Supervising Principal approval, and the change stays waiting for Tax Operations.

### S07 · modify · CAP-ADDRESS-B05

The change card shows the approve control to Tax Operations while the change waits for the second approval, and shows a locked note naming the awaited role to anyone else.

### S08 · modify · CAP-CLIENTS-B10

The change card of a change awaiting the second approval shows the awaiting-Tax-Operations status, the Supervising Principal approval as done with the approver's name, and the Tax Operations approval as the current step.

### S09 · modify · CAP-CLIENTS-B01

The system reports the approval stage of a client's waiting change as awaiting Tax Operations once the Supervising Principal has approved it.

### S10 · modify · CAP-CLIENTS-B02, CAP-CLIENTS-B03

The client list marks a client whose change awaits Tax Operations as needing a person, shows the awaiting-Tax-Operations status in its address-change column, and counts it among the changes to approve and in the 'To approve' filter.

### S11 · modify · CAP-ADDRESS-B01

The system keeps a same-state address change effective immediately on submission, with no approval step and no flagged documents.
