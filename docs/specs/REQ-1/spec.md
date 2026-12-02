---
requirement: REQ-1
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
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
    text: The system allows Tax Operations to be selected as an acting role and
      accepts that role in approval requests.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B05
    source: ai
    text: The system requires an out-of-state address change to be approved first by
      a Supervising Principal and then by Tax Operations.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps the current mailing address effective after Supervising
      Principal approval while the change waits for Tax Operations approval.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the change.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects a Tax Operations approval by the person who gave the
      Supervising Principal approval.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and time.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the advisor before submission that an out-of-state change
      requires both Supervising Principal and Tax Operations approval.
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
    text: The system indicates after Supervising Principal approval that the change
      is waiting for Tax Operations and the current address remains effective.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system continues to report a client's address change as pending in the
      client list after Supervising Principal approval and until Tax Operations
      approves it.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects the Tax Operations approval stage in the client list's
      approval summary when changes are waiting at that stage.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system allows Tax Operations to be selected as an acting role and accepts that role in approval requests.

### S02 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B05

The system requires an out-of-state address change to be approved first by a Supervising Principal and then by Tax Operations.

### S03 · modify · CAP-ADDRESS-B03

The system keeps the current mailing address effective after Supervising Principal approval while the change waits for Tax Operations approval.

### S04 · add · CAP-ADDRESS

The system makes the proposed address effective only after Tax Operations approves the change.

### S05 · add · CAP-ADDRESS

The system rejects a Tax Operations approval by the person who gave the Supervising Principal approval.

### S06 · modify · CAP-ADDRESS-B03

The system records both approvals in the address change history with each approver's name, role and time.

### S07 · modify · CAP-ADDRESS-B11

The system shows the advisor before submission that an out-of-state change requires both Supervising Principal and Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and the current stage on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B13

The system indicates after Supervising Principal approval that the change is waiting for Tax Operations and the current address remains effective.

### S10 · modify · CAP-CLIENTS-B01

The system continues to report a client's address change as pending in the client list after Supervising Principal approval and until Tax Operations approves it.

### S11 · modify · CAP-CLIENTS-B02

The system reflects the Tax Operations approval stage in the client list's approval summary when changes are waiting at that stage.
