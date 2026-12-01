---
requirement: REQ-22
title: Tax approval approved
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system holds an address change that moves a client to another city,
      including a move within the same state, for Supervising Principal approval
      instead of making it effective immediately.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps a city-changing address change pending for Tax Operations
      approval after the Supervising Principal approves it, with the current
      address still effective.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes a city-changing address change effective when Tax
      Operations approves it after the Supervising Principal.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system permits only the Supervising Principal to approve a
      city-changing address change at the first approval stage and only Tax
      Operations to approve it at the second stage.
  - id: S05
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system offers Tax Operations as an acting role so that users can
      approve eligible address changes through the application.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the advisor before submission whether the proposed
      address change waits for approval, taking a change of city into account.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The system shows on the client page who has approved each city-changing
      address change so far, including their approval roles.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-ADDRESS-B05
    source: ai
    text: The system shows the approval progress and the next required approver for
      a city-changing address change on the client page.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system continues to show a city-changing address change as pending in
      the client list while it waits for Tax Operations approval.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being proposed for a
      client while a city-changing address change waits for Tax Operations
      approval.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system reflects that address changes may be waiting for Tax
      Operations, rather than only the Supervising Principal, in the client list
      summary.
---

# REQ-22: Tax approval approved

Spec version 1.

### S01 · modify · CAP-ADDRESS-B01

The system holds an address change that moves a client to another city, including a move within the same state, for Supervising Principal approval instead of making it effective immediately.

### S02 · modify · CAP-ADDRESS-B03

The system keeps a city-changing address change pending for Tax Operations approval after the Supervising Principal approves it, with the current address still effective.

### S03 · modify · CAP-ADDRESS-B03

The system makes a city-changing address change effective when Tax Operations approves it after the Supervising Principal.

### S04 · modify · CAP-ADDRESS-B05

The system permits only the Supervising Principal to approve a city-changing address change at the first approval stage and only Tax Operations to approve it at the second stage.

### S05 · modify · CAP-ROLES-B01

The system offers Tax Operations as an acting role so that users can approve eligible address changes through the application.

### S06 · modify · CAP-ADDRESS-B11

The system shows the advisor before submission whether the proposed address change waits for approval, taking a change of city into account.

### S07 · modify · CAP-ADDRESS-B12

The system shows on the client page who has approved each city-changing address change so far, including their approval roles.

### S08 · modify · CAP-ADDRESS-B12, CAP-ADDRESS-B05

The system shows the approval progress and the next required approver for a city-changing address change on the client page.

### S09 · modify · CAP-CLIENTS-B01

The system continues to show a city-changing address change as pending in the client list while it waits for Tax Operations approval.

### S10 · modify · CAP-ADDRESS-B09

The system prevents another address change from being proposed for a client while a city-changing address change waits for Tax Operations approval.

### S11 · modify · CAP-CLIENTS-B02

The system reflects that address changes may be waiting for Tax Operations, rather than only the Supervising Principal, in the client list summary.
