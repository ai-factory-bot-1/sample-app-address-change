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
      - CAP-ADDRESS-B02
    source: ai
    text: "The system holds a move to another state for two approvals in order:
      first a Supervising Principal, then Tax Operations. It flags two tax
      documents, and the client's current address stays in effect until both
      have approved."
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after both the
      Supervising Principal and Tax Operations have approved an out-of-state
      change. Each approval is appended to the change history with the
      approver's name, role and time. The page notice after the first approval
      says the change still waits for Tax Operations.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval of an out-of-state change
      that the Supervising Principal has not yet approved, and saves nothing.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval of an out-of-state change by the same
      person who gave an earlier approval of that change, and saves nothing.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only the Supervising Principal give the first approval of
      a pending out-of-state change and only Tax Operations give the second.
      Other roles are refused, and their change card shows a locked note that
      names the role whose approval is needed next.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The change card shows one approval step for each approver of an
      out-of-state change, Supervising Principal approval and then Tax
      Operations approval, each with its own current, done or upcoming state and
      the approver's name once given. A same-state change shows no approval
      step.
  - id: S07
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The acting-as picker in the top bar offers Tax Operations as a fourth
      role, next to Advisor, Supervising Principal and Operations.
  - id: S08
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system shows Tax Operations as the acting role with its own fixed demo
      user in the top bar, in the same way as the other three roles.
  - id: S09
    change: modify
    covers:
      - CAP-ROLES-B06
    source: ai
    text: The system refuses an approval by an acting role that is not the one the
      next approval step requires, with a FORBIDDEN error that names the
      required role, Supervising Principal or Tax Operations.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as the role of the actor in a write
      request, and rejects requests whose role is not one of the four roles.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The summary strip on the client list shows the 'Waiting for you' note to
      whichever role must approve the waiting address change next, the
      Supervising Principal or Tax Operations, and otherwise shows the note for
      the other roles.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state for two approvals in order: first a Supervising Principal, then Tax Operations. It flags two tax documents, and the client's current address stays in effect until both have approved.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after both the Supervising Principal and Tax Operations have approved an out-of-state change. Each approval is appended to the change history with the approver's name, role and time. The page notice after the first approval says the change still waits for Tax Operations.

### S03 · add · CAP-ADDRESS

The system refuses a Tax Operations approval of an out-of-state change that the Supervising Principal has not yet approved, and saves nothing.

### S04 · add · CAP-ADDRESS

The system refuses a second approval of an out-of-state change by the same person who gave an earlier approval of that change, and saves nothing.

### S05 · modify · CAP-ADDRESS-B05

The system lets only the Supervising Principal give the first approval of a pending out-of-state change and only Tax Operations give the second. Other roles are refused, and their change card shows a locked note that names the role whose approval is needed next.

### S06 · modify · CAP-ADDRESS-B12

The change card shows one approval step for each approver of an out-of-state change, Supervising Principal approval and then Tax Operations approval, each with its own current, done or upcoming state and the approver's name once given. A same-state change shows no approval step.

### S07 · modify · CAP-ROLES-B01

The acting-as picker in the top bar offers Tax Operations as a fourth role, next to Advisor, Supervising Principal and Operations.

### S08 · modify · CAP-ROLES-B05

The system shows Tax Operations as the acting role with its own fixed demo user in the top bar, in the same way as the other three roles.

### S09 · modify · CAP-ROLES-B06

The system refuses an approval by an acting role that is not the one the next approval step requires, with a FORBIDDEN error that names the required role, Supervising Principal or Tax Operations.

### S10 · modify · CAP-ROLES-B07

The system accepts Tax Operations as the role of the actor in a write request, and rejects requests whose role is not one of the four roles.

### S11 · modify · CAP-CLIENTS-B02

The summary strip on the client list shows the 'Waiting for you' note to whichever role must approve the waiting address change next, the Supervising Principal or Tax Operations, and otherwise shows the note for the other roles.
