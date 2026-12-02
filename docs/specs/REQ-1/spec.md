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
      - CAP-ADDRESS-B03
    source: ai
    text: The system sends an out-of-state address change to Tax Operations for
      approval after the Supervising Principal approves it, while keeping the
      current address effective.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B05
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the out-of-state change following Supervising Principal approval.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses Tax Operations approval of an out-of-state change when
      the person approving it is the same person who gave the Supervising
      Principal approval.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system records both approvals in the address-change history with each
      approver's name, role and time.
  - id: S05
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system lets users select Tax Operations as their acting role.
  - id: S06
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as an acting role in API requests.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the advisor before submission that an out-of-state change
      requires Supervising Principal approval followed by Tax Operations
      approval.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows the two approval stages and their progress on an
      out-of-state address change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system offers approval of a pending out-of-state change only to the
      role responsible for its current approval stage and identifies the role
      being awaited to other users.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system indicates on the client list when a pending address change is
      awaiting approval from the acting role, including Tax Operations.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

The system sends an out-of-state address change to Tax Operations for approval after the Supervising Principal approves it, while keeping the current address effective.

### S02 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B05

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S03 · add · CAP-ADDRESS

The system refuses Tax Operations approval of an out-of-state change when the person approving it is the same person who gave the Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the address-change history with each approver's name, role and time.

### S05 · modify · CAP-ROLES-B01

The system lets users select Tax Operations as their acting role.

### S06 · modify · CAP-ROLES-B07

The system accepts Tax Operations as an acting role in API requests.

### S07 · modify · CAP-ADDRESS-B11

The system shows the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows the two approval stages and their progress on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B05

The system offers approval of a pending out-of-state change only to the role responsible for its current approval stage and identifies the role being awaited to other users.

### S10 · modify · CAP-CLIENTS-B02

The system indicates on the client list when a pending address change is awaiting approval from the acting role, including Tax Operations.
