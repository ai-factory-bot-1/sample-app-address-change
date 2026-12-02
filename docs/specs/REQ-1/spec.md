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
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system moves an out-of-state address change to Tax Operations approval
      when the Supervising Principal approves it, leaving the current address in
      effect.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the new address effective when Tax Operations approves
      the out-of-state change after Supervising Principal approval.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system allows approval of an out-of-state address change only by the
      role responsible for its current approval stage.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects Tax Operations approval by the person who gave the
      Supervising Principal approval for the same change.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and approval time.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state change
      requires Supervising Principal approval followed by Tax Operations
      approval.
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
    text: The system indicates after Supervising Principal approval that the change
      is waiting for Tax Operations rather than being effective.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system indicates on the client list when an address change is waiting
      for the acting role at either approval stage.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role.

### S02 · modify · CAP-ADDRESS-B03

The system moves an out-of-state address change to Tax Operations approval when the Supervising Principal approves it, leaving the current address in effect.

### S03 · modify · CAP-ADDRESS-B03

The system makes the new address effective when Tax Operations approves the out-of-state change after Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system allows approval of an out-of-state address change only by the role responsible for its current approval stage.

### S05 · add · CAP-ADDRESS

The system rejects Tax Operations approval by the person who gave the Supervising Principal approval for the same change.

### S06 · modify · CAP-ADDRESS-B03

The system records both approvals in the address change history with each approver's name, role and approval time.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and their progress on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B13

The system indicates after Supervising Principal approval that the change is waiting for Tax Operations rather than being effective.

### S10 · modify · CAP-CLIENTS-B02

The system indicates on the client list when an address change is waiting for the acting role at either approval stage.
