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
    text: The system offers Tax Operations as an acting role and accepts it as a
      role in write requests.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system moves an out-of-state address change to Tax Operations approval
      when the Supervising Principal approves it, keeping the current address
      effective.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the out-of-state change following Supervising Principal approval.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system permits only the role responsible for the current approval
      stage to approve an out-of-state address change, both on the client page
      and through the API.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects Tax Operations approval by the same person who gave the
      Supervising Principal approval.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages in order and identifies the current
      stage on an out-of-state address change.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state change
      requires Supervising Principal approval followed by Tax Operations
      approval before it takes effect.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms a Supervising Principal approval by indicating that
      the change now awaits Tax Operations approval.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system includes an address change awaiting Tax Operations approval in
      the client list as a pending change with its current approval status.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects address changes awaiting Tax Operations approval in
      the client list's approval summary.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts it as a role in write requests.

### S02 · modify · CAP-ADDRESS-B03

The system moves an out-of-state address change to Tax Operations approval when the Supervising Principal approves it, keeping the current address effective.

### S03 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system permits only the role responsible for the current approval stage to approve an out-of-state address change, both on the client page and through the API.

### S05 · add · CAP-ADDRESS

The system rejects Tax Operations approval by the same person who gave the Supervising Principal approval.

### S06 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the address change history with each approver's name, role and time.

### S07 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages in order and identifies the current stage on an out-of-state address change.

### S08 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval before it takes effect.

### S09 · modify · CAP-ADDRESS-B13

The system confirms a Supervising Principal approval by indicating that the change now awaits Tax Operations approval.

### S10 · modify · CAP-CLIENTS-B01

The system includes an address change awaiting Tax Operations approval in the client list as a pending change with its current approval status.

### S11 · modify · CAP-CLIENTS-B02

The system reflects address changes awaiting Tax Operations approval in the client list's approval summary.
