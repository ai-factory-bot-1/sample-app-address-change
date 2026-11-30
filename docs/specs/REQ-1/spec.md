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
    source: ai
    text: The system offers Tax Operations as an acting role.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as an actor role in API write requests.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B07
    source: ai
    text: The system moves an out-of-state address change to Tax Operations approval
      after the Supervising Principal approves it, keeping the current address
      effective.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system lets only Tax Operations approve an out-of-state address change
      after Supervising Principal approval, and makes the proposed address
      effective upon that approval.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects the second approval if it is made by the same person
      who gave the first approval.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B10
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires Supervising Principal approval followed by Tax
      Operations approval.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows both approval stages and the current stage on an
      out-of-state address change.
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system offers the Tax Operations approval action on a change awaiting
      that approval and identifies Tax Operations as the next approver to other
      roles.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system identifies Tax Operations as the approver in the client-list
      summary when all pending address changes are awaiting Tax Operations
      approval.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as an acting role.

### S02 · modify · CAP-ROLES-B07

The system accepts Tax Operations as an actor role in API write requests.

### S03 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B07

The system moves an out-of-state address change to Tax Operations approval after the Supervising Principal approves it, keeping the current address effective.

### S04 · add · CAP-ADDRESS

The system lets only Tax Operations approve an out-of-state address change after Supervising Principal approval, and makes the proposed address effective upon that approval.

### S05 · add · CAP-ADDRESS

The system rejects the second approval if it is made by the same person who gave the first approval.

### S06 · modify · CAP-ADDRESS-B09

The system records both approvals in the address change history with each approver's name, role and time.

### S07 · modify · CAP-ADDRESS-B10

The system tells the advisor before submission that an out-of-state address change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B11

The system shows both approval stages and the current stage on an out-of-state address change.

### S09 · add · CAP-ADDRESS

The system offers the Tax Operations approval action on a change awaiting that approval and identifies Tax Operations as the next approver to other roles.

### S10 · modify · CAP-CLIENTS-B02

The system identifies Tax Operations as the approver in the client-list summary when all pending address changes are awaiting Tax Operations approval.
