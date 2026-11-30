---
requirement: REQ-1
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system offers Tax Operations as an acting role, distinct from
      Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as an actor role in write requests.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system moves an out-of-state address change to Tax Operations approval
      after the Supervising Principal approves it, while keeping the current
      address effective.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system allows only Tax Operations to approve an out-of-state address
      change after the Supervising Principal has approved it.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects Tax Operations approval by the person who gave the
      Supervising Principal approval.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves an out-of-state change that has already been approved by the
      Supervising Principal.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records both approvals in the address change history, each with
      the approver's name, role and time.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows the currently required approver and the progress of both
      approval steps on an out-of-state address change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires Supervising Principal approval followed by Tax
      Operations approval before it takes effect.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system continues to identify a client as having a pending address
      change while the change awaits Tax Operations approval.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects Tax Operations approval as a possible pending stage in
      the client list's address-change summary.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as an acting role, distinct from Operations.

### S02 · modify · CAP-ROLES-B07

The system accepts Tax Operations as an actor role in write requests.

### S03 · modify · CAP-ADDRESS-B03

The system moves an out-of-state address change to Tax Operations approval after the Supervising Principal approves it, while keeping the current address effective.

### S04 · modify · CAP-ADDRESS-B05

The system allows only Tax Operations to approve an out-of-state address change after the Supervising Principal has approved it.

### S05 · add · CAP-ADDRESS

The system rejects Tax Operations approval by the person who gave the Supervising Principal approval.

### S06 · add · CAP-ADDRESS

The system makes the proposed address effective when Tax Operations approves an out-of-state change that has already been approved by the Supervising Principal.

### S07 · add · CAP-ADDRESS

The system records both approvals in the address change history, each with the approver's name, role and time.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows the currently required approver and the progress of both approval steps on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state address change requires Supervising Principal approval followed by Tax Operations approval before it takes effect.

### S10 · modify · CAP-CLIENTS-B01

The system continues to identify a client as having a pending address change while the change awaits Tax Operations approval.

### S11 · modify · CAP-CLIENTS-B02

The system reflects Tax Operations approval as a possible pending stage in the client list's address-change summary.
