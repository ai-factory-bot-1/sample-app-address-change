---
requirement: REQ-25
title: Tax approval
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
    text: The system lets users select Tax Operations as an acting role.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows before submission that a move to another state requires
      approval by both the Supervising Principal and Tax Operations.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records the Supervising Principal's approval of an out-of-state
      address change and leaves the change waiting for Tax Operations, with the
      current address still effective.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B05
    source: ai
    text: The system allows Tax Operations to approve an out-of-state address change
      only after the Supervising Principal has approved it, and makes the
      proposed address effective after that approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system refuses approval by a role other than the role whose approval
      is currently required and offers the approval action on the client page
      only to that role.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval in the address change's history without
      changing earlier entries.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page which approvers have approved each
      out-of-state address change so far and which approval is outstanding.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B13
    source: ai
    text: The system communicates the remaining approval and that the current
      address stays effective after the Supervising Principal approves an
      out-of-state change.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being proposed for a
      client while an out-of-state change is waiting for Tax Operations
      approval.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
    source: ai
    text: The system includes changes waiting for Tax Operations approval among the
      pending address changes in the client list and its approval filter and
      counts.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system avoids indicating in the client list summary that a change
      waiting for Tax Operations is waiting for the Supervising Principal.
---

# REQ-25: Tax approval

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system lets users select Tax Operations as an acting role.

### S02 · modify · CAP-ADDRESS-B11

The system shows before submission that a move to another state requires approval by both the Supervising Principal and Tax Operations.

### S03 · modify · CAP-ADDRESS-B03

The system records the Supervising Principal's approval of an out-of-state address change and leaves the change waiting for Tax Operations, with the current address still effective.

### S04 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B05

The system allows Tax Operations to approve an out-of-state address change only after the Supervising Principal has approved it, and makes the proposed address effective after that approval.

### S05 · modify · CAP-ADDRESS-B05

The system refuses approval by a role other than the role whose approval is currently required and offers the approval action on the client page only to that role.

### S06 · modify · CAP-ADDRESS-B03

The system records each approval in the address change's history without changing earlier entries.

### S07 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page which approvers have approved each out-of-state address change so far and which approval is outstanding.

### S08 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B13

The system communicates the remaining approval and that the current address stays effective after the Supervising Principal approves an out-of-state change.

### S09 · modify · CAP-ADDRESS-B09

The system prevents another address change from being proposed for a client while an out-of-state change is waiting for Tax Operations approval.

### S10 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04

The system includes changes waiting for Tax Operations approval among the pending address changes in the client list and its approval filter and counts.

### S11 · modify · CAP-CLIENTS-B02

The system avoids indicating in the client list summary that a change waiting for Tax Operations is waiting for the Supervising Principal.
