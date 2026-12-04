---
requirement: REQ-4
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
      - CAP-ADDRESS-B03
    source: ai
    text: The system records a Supervising Principal's approval of a move to another
      state in the change's history and leaves the change waiting, now for Tax
      Operations, so the current mailing address stays in effect.
  - id: S02
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes the proposed mailing address effective once Tax
      Operations approves a move to another state that a Supervising Principal
      has already approved, and records that approval in the change's history.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses an approval of a move to another state that comes from
      the same person who gave the other approval, so the two approvals always
      come from different people.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The system records both approvals of a move to another state in the
      change's history, each with the approver's name, role and time, in the
      order they were given.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets an address change be approved only by the role whose
      approval it is waiting for, and other roles are refused and see a locked
      note naming that role; this is the Supervising Principal until the first
      approval and Tax Operations afterwards.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows a move to another state with a Supervising Principal
      approval step and a Tax Operations approval step, marks the approval it is
      waiting for as current and the other as done or upcoming, and shows the
      change in effect only after both are approved.
  - id: S07
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The system offers Tax Operations as a role in the acting-as picker, and
      choosing it makes a Tax Operations user the acting user shown by name and
      initials in the top bar.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system shows in the client list the role that the waiting address
      changes still need, including Tax Operations once the Supervising
      Principal has approved.
---

# REQ-4: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

The system records a Supervising Principal's approval of a move to another state in the change's history and leaves the change waiting, now for Tax Operations, so the current mailing address stays in effect.

### S02 · add · CAP-ADDRESS

The system makes the proposed mailing address effective once Tax Operations approves a move to another state that a Supervising Principal has already approved, and records that approval in the change's history.

### S03 · add · CAP-ADDRESS

The system refuses an approval of a move to another state that comes from the same person who gave the other approval, so the two approvals always come from different people.

### S04 · modify · CAP-ADDRESS-B12

The system records both approvals of a move to another state in the change's history, each with the approver's name, role and time, in the order they were given.

### S05 · modify · CAP-ADDRESS-B05

The system lets an address change be approved only by the role whose approval it is waiting for, and other roles are refused and see a locked note naming that role; this is the Supervising Principal until the first approval and Tax Operations afterwards.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows a move to another state with a Supervising Principal approval step and a Tax Operations approval step, marks the approval it is waiting for as current and the other as done or upcoming, and shows the change in effect only after both are approved.

### S07 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The system offers Tax Operations as a role in the acting-as picker, and choosing it makes a Tax Operations user the acting user shown by name and initials in the top bar.

### S08 · modify · CAP-CLIENTS-B02

The system shows in the client list the role that the waiting address changes still need, including Tax Operations once the Supervising Principal has approved.
