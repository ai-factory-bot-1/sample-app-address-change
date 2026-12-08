---
requirement: REQ-60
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
    text: The system holds a move to another state until a Supervising Principal and
      then Tax Operations have each approved it. It flags the two tax documents,
      and the current address stays in effect until both approvals are given.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after both the
      Supervising Principal and Tax Operations have approved a move to another
      state. The Supervising Principal's approval alone does not change the
      client's effective address. Each approval is added to the change history
      in order, with the approver's name, role and time, and earlier entries are
      not changed.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only the role whose approval is due next approve a pending
      move to another state. The Supervising Principal gives the first approval
      and Tax Operations gives the second. Any other role is refused with a
      FORBIDDEN error that names the role needed, and the change card shows a
      locked note that names the role it is waiting for.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval of a move to another state
      until the Supervising Principal has approved it, and refuses to let the
      same person give both approvals.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses to approve a change that is not waiting for the
      approver's stage, including a second approval by the person who already
      approved the same change, and the change stays as it was.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system still makes a same-state address change effective immediately,
      with no Supervising Principal or Tax Operations approval.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: Before the advisor submits, the system tells them that a move to another
      state needs approval from both a Supervising Principal and Tax Operations.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows the approval steps of a move to another state as two
      steps, Supervising Principal approval and Tax Operations approval, in that
      order, with the step waiting for a person marked as current and the
      in-effect step last. A same-state change still shows no approval step.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system's confirmation after a move to another state says that both a
      Supervising Principal and Tax Operations must approve it. After the first
      approval, the notice says the change still waits for the second approval
      and the current address stays in effect.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system's approval summary on the client list names whoever must
      approve the next stage of a pending address change, so Tax Operations sees
      'Waiting for you' when it is their turn.
  - id: S11
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The system offers Tax Operations in the 'Acting as' picker alongside
      Advisor, Supervising Principal and Operations, and the top bar shows the
      demo user for that role when it is selected.
  - id: S12
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as the role on a write request's actor,
      and rejects a request whose role is none of the four roles.
---

# REQ-60: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state until a Supervising Principal and then Tax Operations have each approved it. It flags the two tax documents, and the current address stays in effect until both approvals are given.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after both the Supervising Principal and Tax Operations have approved a move to another state. The Supervising Principal's approval alone does not change the client's effective address. Each approval is added to the change history in order, with the approver's name, role and time, and earlier entries are not changed.

### S03 · modify · CAP-ADDRESS-B05

The system lets only the role whose approval is due next approve a pending move to another state. The Supervising Principal gives the first approval and Tax Operations gives the second. Any other role is refused with a FORBIDDEN error that names the role needed, and the change card shows a locked note that names the role it is waiting for.

### S04 · add · CAP-ADDRESS

The system refuses a Tax Operations approval of a move to another state until the Supervising Principal has approved it, and refuses to let the same person give both approvals.

### S05 · modify · CAP-ADDRESS-B06

The system refuses to approve a change that is not waiting for the approver's stage, including a second approval by the person who already approved the same change, and the change stays as it was.

### S06 · modify · CAP-ADDRESS-B01

The system still makes a same-state address change effective immediately, with no Supervising Principal or Tax Operations approval.

### S07 · modify · CAP-ADDRESS-B11

Before the advisor submits, the system tells them that a move to another state needs approval from both a Supervising Principal and Tax Operations.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows the approval steps of a move to another state as two steps, Supervising Principal approval and Tax Operations approval, in that order, with the step waiting for a person marked as current and the in-effect step last. A same-state change still shows no approval step.

### S09 · modify · CAP-ADDRESS-B13

The system's confirmation after a move to another state says that both a Supervising Principal and Tax Operations must approve it. After the first approval, the notice says the change still waits for the second approval and the current address stays in effect.

### S10 · modify · CAP-CLIENTS-B02

The system's approval summary on the client list names whoever must approve the next stage of a pending address change, so Tax Operations sees 'Waiting for you' when it is their turn.

### S11 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The system offers Tax Operations in the 'Acting as' picker alongside Advisor, Supervising Principal and Operations, and the top bar shows the demo user for that role when it is selected.

### S12 · modify · CAP-ROLES-B07

The system accepts Tax Operations as the role on a write request's actor, and rejects a request whose role is none of the four roles.
