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
      known role for API write requests.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires approval first by a Supervising Principal and then
      by Tax Operations.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      after the Supervising Principal approves it, and leaves the current
      address effective.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the out-of-state change following Supervising Principal approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system allows only a Supervising Principal to give the first approval
      and only Tax Operations to give the second approval, both through the
      application and its API.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects a Tax Operations approval when it is attempted by the
      person who gave the Supervising Principal approval.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval in the address change history with the
      approver's name, role and time.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and identifies the stage currently
      awaiting approval on an out-of-state address change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms the Supervising Principal's approval without saying
      the new address is effective and indicates that Tax Operations approval is
      still required.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system indicates in the client list API which approval stage an
      out-of-state address change is awaiting.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects Tax Operations as the next approver in the client list
      summary when an address change is awaiting that approval.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts it as a known role for API write requests.

### S02 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state address change requires approval first by a Supervising Principal and then by Tax Operations.

### S03 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations after the Supervising Principal approves it, and leaves the current address effective.

### S04 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the out-of-state change following Supervising Principal approval.

### S05 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system allows only a Supervising Principal to give the first approval and only Tax Operations to give the second approval, both through the application and its API.

### S06 · add · CAP-ADDRESS

The system rejects a Tax Operations approval when it is attempted by the person who gave the Supervising Principal approval.

### S07 · modify · CAP-ADDRESS-B03

The system records each approval in the address change history with the approver's name, role and time.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and identifies the stage currently awaiting approval on an out-of-state address change.

### S09 · modify · CAP-ADDRESS-B13

The system confirms the Supervising Principal's approval without saying the new address is effective and indicates that Tax Operations approval is still required.

### S10 · modify · CAP-CLIENTS-B01

The system indicates in the client list API which approval stage an out-of-state address change is awaiting.

### S11 · modify · CAP-CLIENTS-B02

The system reflects Tax Operations as the next approver in the client list summary when an address change is awaiting that approval.
