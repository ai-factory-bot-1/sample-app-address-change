---
requirement: REQ-15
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
    text: The system offers Tax Operations as an acting role.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-CLIENTS-B09
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      approval after the Supervising Principal approves it, with the current
      address still effective.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves the out-of-state change after the Supervising Principal.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits only the role whose approval is currently required to
      approve an out-of-state change, and refuses approvals out of order.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval of an out-of-state change in its history
      with the approver's identity and role.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page which approvers have approved each
      out-of-state change and which approval is outstanding.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being proposed while the
      client's out-of-state change is awaiting Tax Operations approval.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
    source: ai
    text: The system identifies an out-of-state change awaiting Tax Operations as
      pending in the client list and its API.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system informs the advisor before submission that an out-of-state
      change requires both Supervising Principal and Tax Operations approval.
---

# REQ-15: Tax Operations approval for out-of-state moves

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as an acting role.

### S02 · modify · CAP-ADDRESS-B03, CAP-CLIENTS-B09

The system keeps an out-of-state address change pending for Tax Operations approval after the Supervising Principal approves it, with the current address still effective.

### S03 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations approves the out-of-state change after the Supervising Principal.

### S04 · modify · CAP-ADDRESS-B05

The system permits only the role whose approval is currently required to approve an out-of-state change, and refuses approvals out of order.

### S05 · modify · CAP-ADDRESS-B03

The system records each approval of an out-of-state change in its history with the approver's identity and role.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page which approvers have approved each out-of-state change and which approval is outstanding.

### S07 · modify · CAP-ADDRESS-B09

The system prevents another address change from being proposed while the client's out-of-state change is awaiting Tax Operations approval.

### S08 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03

The system identifies an out-of-state change awaiting Tax Operations as pending in the client list and its API.

### S09 · modify · CAP-ADDRESS-B11

The system informs the advisor before submission that an out-of-state change requires both Supervising Principal and Tax Operations approval.
