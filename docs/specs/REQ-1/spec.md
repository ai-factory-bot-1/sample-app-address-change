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
    text: The system offers Tax Operations as an acting role and accepts it for
      write requests.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B13
    source: ai
    text: The system moves an out-of-state address change to Tax Operations approval
      after the Supervising Principal approves it, keeping the current address
      effective.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only after Tax Operations
      approves the change following Supervising Principal approval.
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
    text: The system rejects the Tax Operations approval if it is submitted by the
      person who gave the Supervising Principal approval.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
    source: ai
    text: The system records both approvals in the address change history, including
      each approver's name, role and approval time.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows an advisor before submission that an out-of-state address
      change requires Supervising Principal approval followed by Tax Operations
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
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
    source: ai
    text: The system identifies an address change awaiting Tax Operations as pending
      in the client list and its approval summary.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts it for write requests.

### S02 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B13

The system moves an out-of-state address change to Tax Operations approval after the Supervising Principal approves it, keeping the current address effective.

### S03 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only after Tax Operations approves the change following Supervising Principal approval.

### S04 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system permits only the Supervising Principal to approve the first stage and only Tax Operations to approve the second stage of an out-of-state address change.

### S05 · add · CAP-ADDRESS

The system rejects the Tax Operations approval if it is submitted by the person who gave the Supervising Principal approval.

### S06 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12

The system records both approvals in the address change history, including each approver's name, role and approval time.

### S07 · modify · CAP-ADDRESS-B11

The system shows an advisor before submission that an out-of-state address change requires Supervising Principal approval followed by Tax Operations approval.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows both approval stages and the current stage on an out-of-state address change.

### S09 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02

The system identifies an address change awaiting Tax Operations as pending in the client list and its approval summary.
