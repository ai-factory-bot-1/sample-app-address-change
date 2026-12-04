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
    text: The system requires an out-of-state address change to be approved twice,
      first by a Supervising Principal and then by Tax Operations, and the
      proposed address stays out of effect until both approvals have been given.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a pending out-of-state change, the
      system records that approval in the change's history with the approver's
      name, role and time and keeps the change waiting for Tax Operations,
      leaving the client's current mailing address in effect.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a change that is waiting for its approval,
      the system makes the proposed address the client's effective mailing
      address and appends the approval to the change's history with the
      approver's name, role and time.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses an approval given by the same person who gave the
      previous approval of that change.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only Tax Operations give the second approval, refuses a
      Tax Operations approval of a change that is not yet waiting for it,
      refuses other roles, and shows a user who cannot approve the note naming
      the role whose approval is still needed.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows each out-of-state change's progress as requested,
      Supervising Principal approval, Tax Operations approval and in effect,
      marking the approval still needed as the current step and showing which
      role gave each completed approval.
  - id: S07
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system keeps marking a client as having an address change awaiting
      approval, and shows its status on the client list, while either of the two
      approvals is still outstanding.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system's client list summary note names Tax Operations as the one
      holding a change once the Supervising Principal has approved it, reading
      as waiting for the current user when that user acts as the role whose
      approval is needed.
  - id: S09
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system's "Acting as" picker offers Tax Operations in addition to
      Advisor, Supervising Principal and Operations.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system treats Tax Operations as a role with its own fixed demo user,
      whose name and initials it shows in the top bar.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

The system requires an out-of-state address change to be approved twice, first by a Supervising Principal and then by Tax Operations, and the proposed address stays out of effect until both approvals have been given.

### S02 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a pending out-of-state change, the system records that approval in the change's history with the approver's name, role and time and keeps the change waiting for Tax Operations, leaving the client's current mailing address in effect.

### S03 · add · CAP-ADDRESS

When Tax Operations approves a change that is waiting for its approval, the system makes the proposed address the client's effective mailing address and appends the approval to the change's history with the approver's name, role and time.

### S04 · add · CAP-ADDRESS

The system refuses an approval given by the same person who gave the previous approval of that change.

### S05 · modify · CAP-ADDRESS-B05

The system lets only Tax Operations give the second approval, refuses a Tax Operations approval of a change that is not yet waiting for it, refuses other roles, and shows a user who cannot approve the note naming the role whose approval is still needed.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows each out-of-state change's progress as requested, Supervising Principal approval, Tax Operations approval and in effect, marking the approval still needed as the current step and showing which role gave each completed approval.

### S07 · modify · CAP-CLIENTS-B01

The system keeps marking a client as having an address change awaiting approval, and shows its status on the client list, while either of the two approvals is still outstanding.

### S08 · modify · CAP-CLIENTS-B02

The system's client list summary note names Tax Operations as the one holding a change once the Supervising Principal has approved it, reading as waiting for the current user when that user acts as the role whose approval is needed.

### S09 · modify · CAP-ROLES-B01

The system's "Acting as" picker offers Tax Operations in addition to Advisor, Supervising Principal and Operations.

### S10 · modify · CAP-ROLES-B05

The system treats Tax Operations as a role with its own fixed demo user, whose name and initials it shows in the top bar.
