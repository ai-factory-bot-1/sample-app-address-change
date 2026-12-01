---
requirement: REQ-17
title: Tax approval for out of planet moves
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
items:
  - id: S01
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system lets an Advisor specify the destination planet when proposing a
      mailing address change and determines whether it differs from the client's
      current planet.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B07
    source: ai
    text: The system accepts valid proposed mailing addresses on another planet.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B08
    source: ai
    text: The system considers the planet when deciding whether a proposed address
      matches the client's current address.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B01
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds a move to another planet for Supervising Principal
      approval, even if the state is unchanged, and keeps the current address
      effective.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an interplanetary move pending for Tax Operations
      approval after the Supervising Principal approves it.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets Tax Operations approve an interplanetary move only after
      the Supervising Principal has approved it, and makes the proposed address
      effective upon that approval.
  - id: S07
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records the Tax Operations approval in the address change
      history.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page which people have approved an
      interplanetary address change so far.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the Advisor before submission that a move to another
      planet waits for both approvals before taking effect.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system indicates on the client list that an interplanetary change
      awaiting Tax Operations approval is awaiting Tax Operations rather than
      the Supervising Principal.
---

# REQ-17: Tax approval for out of planet moves

Spec version 1.

### S01 · add · CAP-ADDRESS

The system lets an Advisor specify the destination planet when proposing a mailing address change and determines whether it differs from the client's current planet.

### S02 · modify · CAP-ADDRESS-B07

The system accepts valid proposed mailing addresses on another planet.

### S03 · modify · CAP-ADDRESS-B08

The system considers the planet when deciding whether a proposed address matches the client's current address.

### S04 · modify · CAP-ADDRESS-B01, CAP-ADDRESS-B02

The system holds a move to another planet for Supervising Principal approval, even if the state is unchanged, and keeps the current address effective.

### S05 · modify · CAP-ADDRESS-B03

The system keeps an interplanetary move pending for Tax Operations approval after the Supervising Principal approves it.

### S06 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B05

The system lets Tax Operations approve an interplanetary move only after the Supervising Principal has approved it, and makes the proposed address effective upon that approval.

### S07 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role.

### S08 · add · CAP-ADDRESS

The system records the Tax Operations approval in the address change history.

### S09 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page which people have approved an interplanetary address change so far.

### S10 · modify · CAP-ADDRESS-B11

The system shows the Advisor before submission that a move to another planet waits for both approvals before taking effect.

### S11 · modify · CAP-CLIENTS-B02

The system indicates on the client list that an interplanetary change awaiting Tax Operations approval is awaiting Tax Operations rather than the Supervising Principal.
