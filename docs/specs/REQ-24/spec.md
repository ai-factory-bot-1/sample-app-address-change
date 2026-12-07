---
requirement: REQ-24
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
    text: The system records an out-of-state mailing-address change as waiting for
      Supervising Principal approval, flags the state tax documents affected by
      the move, and leaves the client's current address in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state change waiting for approval after the
      Supervising Principal approves it and makes the proposed address effective
      only once Tax Operations has also approved, and it records both approvals
      in the change history with each approver's name, role and time without
      changing earlier entries.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system accepts the first approval of an out-of-state change only from
      a Supervising Principal and the second only from Tax Operations, and shows
      the approval control only to the role required at the change's current
      stage.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval that comes from the same
      person who gave the Supervising Principal approval, leaving the change
      pending.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The system shows both approval steps on an out-of-state change, marking
      the step it is waiting on and naming the approver of each completed step.
  - id: S06
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports, for each client in the client list, the stage of the
      address change waiting for approval, including when the change waits for
      Tax Operations after the Supervising Principal approved it.
  - id: S07
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system counts address changes waiting for approval in the client list
      summary and states whether they are waiting for the acting user, the
      Supervising Principal or Tax Operations.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The system shows in a client's row whether the client's address change
      awaits the Supervising Principal or awaits Tax Operations, and marks that
      client as needing a person.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system continues to make a same-state address change effective as soon
      as it is submitted, with no approval step.
---

# REQ-24: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system records an out-of-state mailing-address change as waiting for Supervising Principal approval, flags the state tax documents affected by the move, and leaves the client's current address in effect.

### S02 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state change waiting for approval after the Supervising Principal approves it and makes the proposed address effective only once Tax Operations has also approved, and it records both approvals in the change history with each approver's name, role and time without changing earlier entries.

### S03 · modify · CAP-ADDRESS-B05

The system accepts the first approval of an out-of-state change only from a Supervising Principal and the second only from Tax Operations, and shows the approval control only to the role required at the change's current stage.

### S04 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval that comes from the same person who gave the Supervising Principal approval, leaving the change pending.

### S05 · modify · CAP-ADDRESS-B12

The system shows both approval steps on an out-of-state change, marking the step it is waiting on and naming the approver of each completed step.

### S06 · modify · CAP-CLIENTS-B01

The system reports, for each client in the client list, the stage of the address change waiting for approval, including when the change waits for Tax Operations after the Supervising Principal approved it.

### S07 · modify · CAP-CLIENTS-B02

The system counts address changes waiting for approval in the client list summary and states whether they are waiting for the acting user, the Supervising Principal or Tax Operations.

### S08 · modify · CAP-CLIENTS-B03

The system shows in a client's row whether the client's address change awaits the Supervising Principal or awaits Tax Operations, and marks that client as needing a person.

### S09 · modify · CAP-ADDRESS-B01

The system continues to make a same-state address change effective as soon as it is submitted, with no approval step.
