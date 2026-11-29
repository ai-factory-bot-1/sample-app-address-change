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
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits only a Supervising Principal to give the first approval
      and only Tax Operations to give the second approval for an out-of-state
      address change.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B04
    source: ai
    text: The system keeps the current address effective and sends an out-of-state
      address change to Tax Operations after the Supervising Principal approves
      it.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves an out-of-state change already approved by the Supervising
      Principal.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses the Tax Operations approval if the same person gave the
      Supervising Principal approval.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system shows when an out-of-state address change is waiting for Tax
      Operations approval.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B07
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system lets users choose to act as Tax Operations.

### S02 · modify · CAP-ADDRESS-B05

The system permits only a Supervising Principal to give the first approval and only Tax Operations to give the second approval for an out-of-state address change.

### S03 · modify · CAP-ADDRESS-B04

The system keeps the current address effective and sends an out-of-state address change to Tax Operations after the Supervising Principal approves it.

### S04 · add · CAP-ADDRESS

The system makes the proposed address effective when Tax Operations approves an out-of-state change already approved by the Supervising Principal.

### S05 · add · CAP-ADDRESS

The system refuses the Tax Operations approval if the same person gave the Supervising Principal approval.

### S06 · add · CAP-ADDRESS

The system shows when an out-of-state address change is waiting for Tax Operations approval.

### S07 · modify · CAP-ADDRESS-B07

The system records both approvals in the address change history with each approver's name, role and time.
