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
    text: The system offers Tax Operations as an acting role for address-change
      approval.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      after the Supervising Principal approves it, with the existing mailing
      address still in effect.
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
    text: The system permits only the Supervising Principal to approve the first
      stage and only Tax Operations to approve the second stage of an
      out-of-state address change.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects Tax Operations approval when it is submitted by the
      same person who approved the change as Supervising Principal.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system records both approvals in the address-change history with each
      approver's name, role and time.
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
    text: The system shows both approval stages and the current stage on an
      out-of-state address change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system indicates after the first approval that the change is waiting
      for Tax Operations and that the new address is not yet effective.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports a client whose change is awaiting Tax Operations
      approval as having a pending address change in the client list API.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects Tax Operations' pending address-change approvals in
      the client list's role-aware approval summary.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role for address-change approval.

### S02 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations after the Supervising Principal approves it, with the existing mailing address still in effect.

### S03 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system permits only the Supervising Principal to approve the first stage and only Tax Operations to approve the second stage of an out-of-state address change.

### S05 · add · CAP-ADDRESS

The system rejects Tax Operations approval when it is submitted by the same person who approved the change as Supervising Principal.

### S06 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the address-change history with each approver's name, role and time.

### S07 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and the current stage on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B13

The system indicates after the first approval that the change is waiting for Tax Operations and that the new address is not yet effective.

### S10 · modify · CAP-CLIENTS-B01

The system reports a client whose change is awaiting Tax Operations approval as having a pending address change in the client list API.

### S11 · modify · CAP-CLIENTS-B02

The system reflects Tax Operations' pending address-change approvals in the client list's role-aware approval summary.
