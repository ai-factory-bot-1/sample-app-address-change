---
requirement: REQ-23
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ACCOUNT
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows each out-of-state address change with two approval
      stages, marking the Supervising Principal stage as the one awaiting
      approval while the change needs its first approval and the Tax Operations
      stage as the one awaiting approval while it needs its second approval.
  - id: S02
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The system labels an out-of-state change that has been approved by the
      Supervising Principal as awaiting Tax Operations approval, on the change
      card and in the address change column of the client list.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system accepts a Supervising Principal approval of an out-of-state
      change and keeps it pending for Tax Operations approval, so the client's
      current address stays in effect.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes an out-of-state change effective only when Tax Operations
      approves it at the second stage, and the proposed address then becomes the
      client's effective mailing address.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval from the same person who gave
      the Supervising Principal approval, and the change stays awaiting Tax
      Operations approval.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system adds both approvals to the change history in the order they
      happened, each recording the approver's name, role and time, and leaves
      earlier entries unchanged.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system accepts an approval of an out-of-state change only from the
      role whose approval it is waiting for, the Supervising Principal first and
      Tax Operations second, and refuses approvals from any other role.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system shows the approve control only to the role awaited at the
      current stage, and shows everyone else a locked note naming the role being
      awaited.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that a move to another
      state needs approval first by a Supervising Principal and then by Tax
      Operations before it takes effect.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms a Supervising Principal approval of an out-of-state
      change while stating that Tax Operations approval is still required and
      that the new address is not yet effective.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms that the new address is effective once Tax Operations
      has approved the change.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports the approval stage of each client's waiting change in
      the client list, including when a move to another state is awaiting Tax
      Operations approval.
  - id: S13
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system names the role whose approval a waiting change needs in the
      client list summary, including Tax Operations.
  - id: S14
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system offers Tax Operations as one of the acting roles in the top
      bar, so a user can act as the second approver of a move to another state.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: "The system keeps a same-state address change immediate: it takes effect
      as soon as the advisor submits it, with no approval and no flagged
      documents."
---

# REQ-23: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows each out-of-state address change with two approval stages, marking the Supervising Principal stage as the one awaiting approval while the change needs its first approval and the Tax Operations stage as the one awaiting approval while it needs its second approval.

### S02 · modify · CAP-CLIENTS-B03

The system labels an out-of-state change that has been approved by the Supervising Principal as awaiting Tax Operations approval, on the change card and in the address change column of the client list.

### S03 · modify · CAP-ADDRESS-B03

The system accepts a Supervising Principal approval of an out-of-state change and keeps it pending for Tax Operations approval, so the client's current address stays in effect.

### S04 · modify · CAP-ADDRESS-B03

The system makes an out-of-state change effective only when Tax Operations approves it at the second stage, and the proposed address then becomes the client's effective mailing address.

### S05 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval from the same person who gave the Supervising Principal approval, and the change stays awaiting Tax Operations approval.

### S06 · modify · CAP-ADDRESS-B03

The system adds both approvals to the change history in the order they happened, each recording the approver's name, role and time, and leaves earlier entries unchanged.

### S07 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system accepts an approval of an out-of-state change only from the role whose approval it is waiting for, the Supervising Principal first and Tax Operations second, and refuses approvals from any other role.

### S08 · modify · CAP-ADDRESS-B05

The system shows the approve control only to the role awaited at the current stage, and shows everyone else a locked note naming the role being awaited.

### S09 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that a move to another state needs approval first by a Supervising Principal and then by Tax Operations before it takes effect.

### S10 · modify · CAP-ADDRESS-B13

The system confirms a Supervising Principal approval of an out-of-state change while stating that Tax Operations approval is still required and that the new address is not yet effective.

### S11 · modify · CAP-ADDRESS-B13

The system confirms that the new address is effective once Tax Operations has approved the change.

### S12 · modify · CAP-CLIENTS-B01

The system reports the approval stage of each client's waiting change in the client list, including when a move to another state is awaiting Tax Operations approval.

### S13 · modify · CAP-CLIENTS-B02

The system names the role whose approval a waiting change needs in the client list summary, including Tax Operations.

### S14 · modify · CAP-ROLES-B01

The system offers Tax Operations as one of the acting roles in the top bar, so a user can act as the second approver of a move to another state.

### S15 · modify · CAP-ADDRESS-B01

The system keeps a same-state address change immediate: it takes effect as soon as the advisor submits it, with no approval and no flagged documents.
