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
    text: The system holds a move to another state for two approvals, first from a
      Supervising Principal and then from Tax Operations, and flags two tax
      documents. The current address stays in effect until both have approved.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address of an out-of-state change effective
      only when the second approval, from Tax Operations, is given. The address
      does not change after the first approval alone.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval of an out-of-state change in the change
      history with the approver's name, role and time, in the order the
      approvals were given. The history reads 'Address change requested', 'Sent
      for approval', 'Approved' for the Supervising Principal, 'Approved' for
      Tax Operations, then 'Address effective'. Earlier entries are not changed.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system keeps an out-of-state change waiting for Tax Operations after a
      Supervising Principal approves it. The change status does not become
      effective and the current address stays in effect.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval of an out-of-state change
      that the Supervising Principal has not yet approved.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval of an out-of-state change by the same
      person who gave the earlier approval, so the two approvals always come
      from different people.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: "The system lets only the role needed at the current stage approve an
      out-of-state change: a Supervising Principal at the first stage and Tax
      Operations at the second. Other roles are refused, and the change card
      shows a locked note naming the role that must approve next."
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows the approval steps of an out-of-state change as
      Requested, Principal approval, Tax Operations approval and In effect, and
      marks the step waiting for a person as current.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the advisor, before submitting a move to another state,
      that the change needs approval from a Supervising Principal and then from
      Tax Operations.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system tells the advisor after submitting a move to another state that
      a Supervising Principal and then Tax Operations must approve it, and that
      the current address stays effective until both have approved.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system makes a same-state address change effective at once, with no
      approval step from a Supervising Principal or Tax Operations, as before.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The Clients summary note for changes waiting for approval says 'Waiting
      for you' when the acting role is the one that must approve next, and
      otherwise names the role that holds the change, such as the Supervising
      Principal or Tax Operations.
  - id: S13
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: "The acting-as picker offers four roles: Advisor, Supervising Principal,
      Operations and Tax Operations."
  - id: S14
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The Tax Operations role has one fixed demo user, shown in the top bar when
      that role is acting.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system holds a move to another state for two approvals, first from a Supervising Principal and then from Tax Operations, and flags two tax documents. The current address stays in effect until both have approved.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address of an out-of-state change effective only when the second approval, from Tax Operations, is given. The address does not change after the first approval alone.

### S03 · modify · CAP-ADDRESS-B03

The system records each approval of an out-of-state change in the change history with the approver's name, role and time, in the order the approvals were given. The history reads 'Address change requested', 'Sent for approval', 'Approved' for the Supervising Principal, 'Approved' for Tax Operations, then 'Address effective'. Earlier entries are not changed.

### S04 · add · CAP-ADDRESS

The system keeps an out-of-state change waiting for Tax Operations after a Supervising Principal approves it. The change status does not become effective and the current address stays in effect.

### S05 · add · CAP-ADDRESS

The system refuses a Tax Operations approval of an out-of-state change that the Supervising Principal has not yet approved.

### S06 · add · CAP-ADDRESS

The system refuses a second approval of an out-of-state change by the same person who gave the earlier approval, so the two approvals always come from different people.

### S07 · modify · CAP-ADDRESS-B05

The system lets only the role needed at the current stage approve an out-of-state change: a Supervising Principal at the first stage and Tax Operations at the second. Other roles are refused, and the change card shows a locked note naming the role that must approve next.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows the approval steps of an out-of-state change as Requested, Principal approval, Tax Operations approval and In effect, and marks the step waiting for a person as current.

### S09 · modify · CAP-ADDRESS-B11

The system shows the advisor, before submitting a move to another state, that the change needs approval from a Supervising Principal and then from Tax Operations.

### S10 · modify · CAP-ADDRESS-B13

The system tells the advisor after submitting a move to another state that a Supervising Principal and then Tax Operations must approve it, and that the current address stays effective until both have approved.

### S11 · modify · CAP-ADDRESS-B01

The system makes a same-state address change effective at once, with no approval step from a Supervising Principal or Tax Operations, as before.

### S12 · modify · CAP-CLIENTS-B02

The Clients summary note for changes waiting for approval says 'Waiting for you' when the acting role is the one that must approve next, and otherwise names the role that holds the change, such as the Supervising Principal or Tax Operations.

### S13 · modify · CAP-ROLES-B01

The acting-as picker offers four roles: Advisor, Supervising Principal, Operations and Tax Operations.

### S14 · modify · CAP-ROLES-B05

The Tax Operations role has one fixed demo user, shown in the top bar when that role is acting.
