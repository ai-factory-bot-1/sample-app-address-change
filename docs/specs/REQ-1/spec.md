---
requirement: REQ-1
title: Tax Operations must also approve out-of-state address changes
version: 1
items:
  - id: S01
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system lets users choose to act as Tax Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B04
    source: ai
    text: The system sends an out-of-state address change to Tax Operations for
      approval after the Supervising Principal approves it, while keeping the
      current address effective.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves an out-of-state change already approved by the Supervising
      Principal.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits only the Supervising Principal to give the first
      approval and only Tax Operations to give the second approval for an
      out-of-state address change.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system requires the two approvals for an out-of-state address change
      to come from different people.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B07
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system shows which role must approve an out-of-state address change
      next.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system lets users choose to act as Tax Operations.

### S02 · modify · CAP-ADDRESS-B04

The system sends an out-of-state address change to Tax Operations for approval after the Supervising Principal approves it, while keeping the current address effective.

### S03 · add · CAP-ADDRESS

The system makes the proposed address effective when Tax Operations approves an out-of-state change already approved by the Supervising Principal.

### S04 · modify · CAP-ADDRESS-B05

The system permits only the Supervising Principal to give the first approval and only Tax Operations to give the second approval for an out-of-state address change.

### S05 · add · CAP-ADDRESS

The system requires the two approvals for an out-of-state address change to come from different people.

### S06 · modify · CAP-ADDRESS-B07

The system records both approvals in the address change history with each approver's name, role and time.

### S07 · add · CAP-ADDRESS

The system shows which role must approve an out-of-state address change next.
