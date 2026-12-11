---
requirement: REQ-2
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
    text: The system holds a move to another state for two approvals, first from the
      Supervising Principal and then from Tax Operations, and it still flags the
      two tax documents. The current address stays in effect until both
      approvals are given.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address of a move to another state effective
      only after Tax Operations gives the second approval. A Supervising
      Principal approval alone leaves the current address in effect and the
      change still waiting.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only a Supervising Principal give the first approval of a
      move to another state, and only Tax Operations give the second. Any other
      role is refused, and the change card shows that role a locked note instead
      of the approve button.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval of a move to another state by the
      same person who gave the first approval, so the two approvals always come
      from different people.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records each approval of a move to another state in the change
      history with the approver's name, role and time, in the order the
      approvals were given.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system keeps a same-state change effective at once with no approval
      step, as before.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The advisor-facing hints for a move to another state say that the change
      needs approval from the Supervising Principal and then Tax Operations
      before it takes effect.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The change card for a move to another state shows a Tax Operations
      approval step after the Supervising Principal approval step. The address
      in effect step is done only after both approvals.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system tells the advisor after submitting a move to another state that
      two approvals are needed, and tells the user after the Supervising
      Principal approves that the change now waits for Tax Operations.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The 'Acting as' picker in the top bar also offers Tax Operations,
      alongside Advisor, Supervising Principal and Operations.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list summary's approval note reads 'Waiting for you' for
      whichever approver is next on an address change, the Supervising Principal
      or Tax Operations, and reads 'With the Supervising Principal' or 'With Tax
      Operations' for other roles.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B10
    source: ai
    text: The client page's address change cards show the approval steps for a move
      to another state as two steps, Supervising Principal approval and then Tax
      Operations approval, each with its approver's caption.
---

# REQ-2: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state for two approvals, first from the Supervising Principal and then from Tax Operations, and it still flags the two tax documents. The current address stays in effect until both approvals are given.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address of a move to another state effective only after Tax Operations gives the second approval. A Supervising Principal approval alone leaves the current address in effect and the change still waiting.

### S03 · modify · CAP-ADDRESS-B05

The system lets only a Supervising Principal give the first approval of a move to another state, and only Tax Operations give the second. Any other role is refused, and the change card shows that role a locked note instead of the approve button.

### S04 · add · CAP-ADDRESS

The system refuses a second approval of a move to another state by the same person who gave the first approval, so the two approvals always come from different people.

### S05 · add · CAP-ADDRESS

The system records each approval of a move to another state in the change history with the approver's name, role and time, in the order the approvals were given.

### S06 · modify · CAP-ADDRESS-B01

The system keeps a same-state change effective at once with no approval step, as before.

### S07 · modify · CAP-ADDRESS-B11

The advisor-facing hints for a move to another state say that the change needs approval from the Supervising Principal and then Tax Operations before it takes effect.

### S08 · modify · CAP-ADDRESS-B12

The change card for a move to another state shows a Tax Operations approval step after the Supervising Principal approval step. The address in effect step is done only after both approvals.

### S09 · modify · CAP-ADDRESS-B13

The system tells the advisor after submitting a move to another state that two approvals are needed, and tells the user after the Supervising Principal approves that the change now waits for Tax Operations.

### S10 · modify · CAP-ROLES-B01

The 'Acting as' picker in the top bar also offers Tax Operations, alongside Advisor, Supervising Principal and Operations.

### S11 · modify · CAP-CLIENTS-B02

The client list summary's approval note reads 'Waiting for you' for whichever approver is next on an address change, the Supervising Principal or Tax Operations, and reads 'With the Supervising Principal' or 'With Tax Operations' for other roles.

### S12 · modify · CAP-CLIENTS-B10

The client page's address change cards show the approval steps for a move to another state as two steps, Supervising Principal approval and then Tax Operations approval, each with its approver's caption.
