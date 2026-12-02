---
requirement: REQ-23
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
      - CAP-ROLES-B01
    source: ai
    text: The system allows users to select Tax Operations as an acting role.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B11
      - CAP-ADDRESS-B13
    source: ai
    text: The system informs advisors that an out-of-state address change requires
      approval from both the Supervising Principal and Tax Operations, in that
      order.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      approval after the Supervising Principal approves it, with the current
      address remaining effective.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits Tax Operations to approve an out-of-state address
      change only after the Supervising Principal has approved it, and refuses
      approval by other roles at that stage.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves the out-of-state change after the Supervising Principal.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval of an out-of-state change in its history,
      identifying the approver and role.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page who has approved an out-of-state
      address change so far and which approval is pending.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being proposed for the
      client while the out-of-state change is awaiting Tax Operations approval.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
    source: ai
    text: The system identifies a client whose change is awaiting Tax Operations
      approval as having a pending address change in the client list and its
      API.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects the Tax Operations approval stage in the client list
      approval summary rather than indicating that all pending changes are
      waiting for the Supervising Principal.
---

# REQ-23: Tax Operations approval for out-of-state moves

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system allows users to select Tax Operations as an acting role.

### S02 · modify · CAP-ADDRESS-B11, CAP-ADDRESS-B13

The system informs advisors that an out-of-state address change requires approval from both the Supervising Principal and Tax Operations, in that order.

### S03 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations approval after the Supervising Principal approves it, with the current address remaining effective.

### S04 · modify · CAP-ADDRESS-B05

The system permits Tax Operations to approve an out-of-state address change only after the Supervising Principal has approved it, and refuses approval by other roles at that stage.

### S05 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations approves the out-of-state change after the Supervising Principal.

### S06 · modify · CAP-ADDRESS-B03

The system records each approval of an out-of-state change in its history, identifying the approver and role.

### S07 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page who has approved an out-of-state address change so far and which approval is pending.

### S08 · modify · CAP-ADDRESS-B09

The system prevents another address change from being proposed for the client while the out-of-state change is awaiting Tax Operations approval.

### S09 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B03, CAP-CLIENTS-B04

The system identifies a client whose change is awaiting Tax Operations approval as having a pending address change in the client list and its API.

### S10 · modify · CAP-CLIENTS-B02

The system reflects the Tax Operations approval stage in the client list approval summary rather than indicating that all pending changes are waiting for the Supervising Principal.
