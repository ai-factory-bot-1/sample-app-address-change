---
requirement: REQ-1
title: Tax Operations approval for out-of-state moves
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
    text: The system holds a move to another state for two approvals, first by a
      Supervising Principal and then by Tax Operations, and flags the two tax
      documents. The current address stays in effect until both approvals are
      given.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after both the
      Supervising Principal and Tax Operations have approved. Each approval is
      appended to the change history with the approver's name, role and time.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only a Supervising Principal give the first approval of a
      pending move to another state. Other roles are refused and see a locked
      note instead of the approve button.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system lets only a Tax Operations user give the second approval of a
      move to another state, and only after the Supervising Principal has
      approved. Other roles are refused.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses the Tax Operations approval when it comes from the same
      person who gave the Supervising Principal approval, and the address stays
      unchanged.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows a move to another state with a Tax Operations approval
      step after the Supervising Principal approval step. That step is the one
      waiting for a person until Tax Operations approves.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor, before they submit, that a move to another
      state needs approval from both the Supervising Principal and Tax
      Operations.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system tells the advisor after submitting a move to another state that
      both the Supervising Principal and Tax Operations must approve it before
      the new address takes effect.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: A same-state change stays effective at once when it is submitted, with no
      approval by either the Supervising Principal or Tax Operations.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The 'Acting as' picker in the top bar offers the Tax Operations role in
      addition to Advisor, Supervising Principal and Operations.
  - id: S11
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The top bar shows a fixed demo user with a name and initials for the Tax
      Operations role, as it does for the other roles.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The approval figure on the client list summary strip shows 'Waiting for
      you' to a Supervising Principal or Tax Operations user when a change is
      waiting for that role. Otherwise the note names the role that must approve
      next.
---

# REQ-1: Tax Operations approval for out-of-state moves

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state for two approvals, first by a Supervising Principal and then by Tax Operations, and flags the two tax documents. The current address stays in effect until both approvals are given.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after both the Supervising Principal and Tax Operations have approved. Each approval is appended to the change history with the approver's name, role and time.

### S03 · modify · CAP-ADDRESS-B05

The system lets only a Supervising Principal give the first approval of a pending move to another state. Other roles are refused and see a locked note instead of the approve button.

### S04 · add · CAP-ADDRESS

The system lets only a Tax Operations user give the second approval of a move to another state, and only after the Supervising Principal has approved. Other roles are refused.

### S05 · add · CAP-ADDRESS

The system refuses the Tax Operations approval when it comes from the same person who gave the Supervising Principal approval, and the address stays unchanged.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows a move to another state with a Tax Operations approval step after the Supervising Principal approval step. That step is the one waiting for a person until Tax Operations approves.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor, before they submit, that a move to another state needs approval from both the Supervising Principal and Tax Operations.

### S08 · modify · CAP-ADDRESS-B13

The system tells the advisor after submitting a move to another state that both the Supervising Principal and Tax Operations must approve it before the new address takes effect.

### S09 · modify · CAP-ADDRESS-B01

A same-state change stays effective at once when it is submitted, with no approval by either the Supervising Principal or Tax Operations.

### S10 · modify · CAP-ROLES-B01

The 'Acting as' picker in the top bar offers the Tax Operations role in addition to Advisor, Supervising Principal and Operations.

### S11 · modify · CAP-ROLES-B05

The top bar shows a fixed demo user with a name and initials for the Tax Operations role, as it does for the other roles.

### S12 · modify · CAP-CLIENTS-B02

The approval figure on the client list summary strip shows 'Waiting for you' to a Supervising Principal or Tax Operations user when a change is waiting for that role. Otherwise the note names the role that must approve next.
