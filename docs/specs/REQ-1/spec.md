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
    text: The system keeps an out-of-state address change pending for Tax Operations
      approval after the Supervising Principal approves it, with the current
      address still in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the out-of-state change following Supervising Principal approval.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system permits only the role responsible for the current approval
      stage to approve an out-of-state address change, and shows the approval
      action only to that role.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects Tax Operations approval by the same person who gave the
      Supervising Principal approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages in the progress of an out-of-state
      address change, including which stage is currently waiting.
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
      - CAP-ADDRESS-B13
    source: ai
    text: The system identifies the next required approver when confirming
      submission or the first approval of an out-of-state change.
  - id: S09
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system includes Tax Operations in the acting-as role selection.
  - id: S10
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as a known actor role for write requests.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects whether pending address changes are waiting for the
      acting role in the client list summary, including changes awaiting Tax
      Operations.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations approval after the Supervising Principal approves it, with the current address still in effect.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S03 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system permits only the role responsible for the current approval stage to approve an out-of-state address change, and shows the approval action only to that role.

### S04 · add · CAP-ADDRESS

The system rejects Tax Operations approval by the same person who gave the Supervising Principal approval.

### S05 · modify · CAP-ADDRESS-B03

The system records both approvals in the address change history with each approver's name, role and time.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages in the progress of an out-of-state address change, including which stage is currently waiting.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B13

The system identifies the next required approver when confirming submission or the first approval of an out-of-state change.

### S09 · modify · CAP-ROLES-B01

The system includes Tax Operations in the acting-as role selection.

### S10 · modify · CAP-ROLES-B07

The system accepts Tax Operations as a known actor role for write requests.

### S11 · modify · CAP-CLIENTS-B02

The system reflects whether pending address changes are waiting for the acting role in the client list summary, including changes awaiting Tax Operations.
