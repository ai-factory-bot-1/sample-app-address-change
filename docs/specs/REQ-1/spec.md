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
      - CAP-ADDRESS-B03
    source: ai
    text: The system sends an out-of-state address change to Tax Operations for
      approval after the Supervising Principal approves it, while keeping the
      current address in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective after Tax Operations
      approves the out-of-state change.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits approval of a pending out-of-state change only by the
      role responsible for its current approval stage.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects a Tax Operations approval from the person who gave the
      Supervising Principal approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S06
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role for the second approval.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state change
      requires Supervising Principal approval followed by Tax Operations
      approval before it takes effect.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and their progress on an
      out-of-state address change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms that an out-of-state change awaits Tax Operations
      after the Supervising Principal approves it, rather than saying the new
      address is effective.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects the current approval stage when indicating whether an
      address change is waiting for the acting role on the client list.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03

The system sends an out-of-state address change to Tax Operations for approval after the Supervising Principal approves it, while keeping the current address in effect.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective after Tax Operations approves the out-of-state change.

### S03 · modify · CAP-ADDRESS-B05

The system permits approval of a pending out-of-state change only by the role responsible for its current approval stage.

### S04 · add · CAP-ADDRESS

The system rejects a Tax Operations approval from the person who gave the Supervising Principal approval.

### S05 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12

The system records both approvals in the address change history with each approver's name, role and time.

### S06 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role for the second approval.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval before it takes effect.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and their progress on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B13

The system confirms that an out-of-state change awaits Tax Operations after the Supervising Principal approves it, rather than saying the new address is effective.

### S10 · modify · CAP-CLIENTS-B02

The system reflects the current approval stage when indicating whether an address change is waiting for the acting role on the client list.
