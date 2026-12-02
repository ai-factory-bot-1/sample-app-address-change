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
    text: The system offers Tax Operations as an acting role and accepts that role
      for API actions.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change waiting for Tax Operations
      after the Supervising Principal approves it, with the existing address
      still in effect.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system allows only a Supervising Principal to give the first approval
      and only Tax Operations to give the second approval, enforcing the order
      in both the application and API.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects the second approval if it is given by the same person
      who gave the first approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations gives
      the second approval.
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
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and the current stage for an
      out-of-state address change.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires both approvals before it takes effect.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
      - CAP-CLIENTS-B02
    source: ai
    text: The system identifies which approval is awaited in the confirmation and
      status information for an out-of-state address change.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts that role for API actions.

### S02 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state address change waiting for Tax Operations after the Supervising Principal approves it, with the existing address still in effect.

### S03 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system allows only a Supervising Principal to give the first approval and only Tax Operations to give the second approval, enforcing the order in both the application and API.

### S04 · add · CAP-ADDRESS

The system rejects the second approval if it is given by the same person who gave the first approval.

### S05 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations gives the second approval.

### S06 · modify · CAP-ADDRESS-B03

The system records both approvals in the address change history with each approver's name, role and approval time.

### S07 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and the current stage for an out-of-state address change.

### S08 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state address change requires both approvals before it takes effect.

### S09 · modify · CAP-ADDRESS-B13, CAP-CLIENTS-B02

The system identifies which approval is awaited in the confirmation and status information for an out-of-state address change.
