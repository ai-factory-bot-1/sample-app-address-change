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
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B13
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      approval after the Supervising Principal approves it, leaving the current
      mailing address effective.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves an out-of-state change that the Supervising Principal has already
      approved.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system accepts each approval only from the role responsible for the
      current approval stage and refuses an approval from another role.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses Tax Operations approval when it is submitted by the
      same person who gave the Supervising Principal approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and their order on an out-of-state
      address change, identifying the current stage while the change is pending.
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
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role and accepts that role
      in API requests.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system shows the approval action to Tax Operations when an address
      change is awaiting its approval and identifies Tax Operations as the next
      approver to other roles.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B13

The system keeps an out-of-state address change pending for Tax Operations approval after the Supervising Principal approves it, leaving the current mailing address effective.

### S02 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations approves an out-of-state change that the Supervising Principal has already approved.

### S03 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system accepts each approval only from the role responsible for the current approval stage and refuses an approval from another role.

### S04 · add · CAP-ADDRESS

The system refuses Tax Operations approval when it is submitted by the same person who gave the Supervising Principal approval.

### S05 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the address change history with each approver's name, role and time.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and their order on an out-of-state address change, identifying the current stage while the change is pending.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval before it takes effect.

### S08 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts that role in API requests.

### S09 · modify · CAP-ADDRESS-B05

The system shows the approval action to Tax Operations when an address change is awaiting its approval and identifies Tax Operations as the next approver to other roles.
