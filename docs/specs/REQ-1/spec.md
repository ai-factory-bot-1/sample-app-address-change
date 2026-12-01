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
      - CAP-ROLES-B05
    source: ai
    text: The system makes Tax Operations available as an acting role and shows the
      acting person's name and initials when that role is selected.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as a known role in API write requests.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      after the Supervising Principal approves it, with the current address
      still effective.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves an out-of-state change that the Supervising Principal has already
      approved.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits only the Supervising Principal to give the first
      approval and only Tax Operations to give the second, enforcing the
      sequence in both the application and the API.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system rejects the Tax Operations approval if it is attempted by the
      person who gave the Supervising Principal approval.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records both approvals in the address change history with each
      approver's name, role and approval time.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows both approval stages and their progress on an
      out-of-state address change, including the stage currently awaiting
      approval.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports a client as having a pending address change while the
      change awaits either approval.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-CLIENTS-B02
    source: ai
    text: The system identifies Tax Operations as the next approver when a change is
      waiting for its second approval.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being requested for the
      client until both approvals of the pending change are complete.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state
      address change requires both Supervising Principal and Tax Operations
      approval.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms the Supervising Principal's approval without saying
      that the new address is effective, and indicates that Tax Operations
      approval is still required.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The system makes Tax Operations available as an acting role and shows the acting person's name and initials when that role is selected.

### S02 · modify · CAP-ROLES-B07

The system accepts Tax Operations as a known role in API write requests.

### S03 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations after the Supervising Principal approves it, with the current address still effective.

### S04 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations approves an out-of-state change that the Supervising Principal has already approved.

### S05 · modify · CAP-ADDRESS-B05

The system permits only the Supervising Principal to give the first approval and only Tax Operations to give the second, enforcing the sequence in both the application and the API.

### S06 · add · CAP-ADDRESS

The system rejects the Tax Operations approval if it is attempted by the person who gave the Supervising Principal approval.

### S07 · modify · CAP-ADDRESS-B03

The system records both approvals in the address change history with each approver's name, role and approval time.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and their progress on an out-of-state address change, including the stage currently awaiting approval.

### S09 · modify · CAP-CLIENTS-B01

The system reports a client as having a pending address change while the change awaits either approval.

### S10 · modify · CAP-ADDRESS-B05, CAP-CLIENTS-B02

The system identifies Tax Operations as the next approver when a change is waiting for its second approval.

### S11 · modify · CAP-ADDRESS-B09

The system prevents another address change from being requested for the client until both approvals of the pending change are complete.

### S12 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state address change requires both Supervising Principal and Tax Operations approval.

### S13 · modify · CAP-ADDRESS-B13

The system confirms the Supervising Principal's approval without saying that the new address is effective, and indicates that Tax Operations approval is still required.
