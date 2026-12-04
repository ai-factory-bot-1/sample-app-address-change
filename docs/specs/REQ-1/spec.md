---
requirement: REQ-1
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ACCOUNT
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role and accepts it as a
      role on write requests.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system holds an out-of-state address change for Tax Operations
      approval after the Supervising Principal approves it, leaving the current
      address effective.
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
    text: "The system permits approval only by the role responsible for the current
      stage: Supervising Principal first, then Tax Operations."
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects a Tax Operations approval when the person approving is
      the same person who gave the Supervising Principal approval.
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
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B09
      - CAP-CLIENTS-B01
    source: ai
    text: The system treats an address change awaiting Tax Operations approval as
      pending, including in client summaries and the restriction on requesting
      another change.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and the current stage for an
      out-of-state address change on the client page.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires Supervising Principal approval followed by Tax
      Operations approval.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms a Supervising Principal approval without stating that
      the new address is effective, and indicates that Tax Operations approval
      is next.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts it as a role on write requests.

### S02 · modify · CAP-ADDRESS-B03

The system holds an out-of-state address change for Tax Operations approval after the Supervising Principal approves it, leaving the current address effective.

### S03 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system permits approval only by the role responsible for the current stage: Supervising Principal first, then Tax Operations.

### S05 · add · CAP-ADDRESS

The system rejects a Tax Operations approval when the person approving is the same person who gave the Supervising Principal approval.

### S06 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the address change history with each approver's name, role and time.

### S07 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B09, CAP-CLIENTS-B01

The system treats an address change awaiting Tax Operations approval as pending, including in client summaries and the restriction on requesting another change.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and the current stage for an out-of-state address change on the client page.

### S09 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state address change requires Supervising Principal approval followed by Tax Operations approval.

### S10 · modify · CAP-ADDRESS-B13

The system confirms a Supervising Principal approval without stating that the new address is effective, and indicates that Tax Operations approval is next.
