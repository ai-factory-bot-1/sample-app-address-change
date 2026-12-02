---
requirement: REQ-24
title: Tax approval for moves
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
    text: The system allows users to select Tax Operations as an acting role and
      accepts that role for API actions.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change pending for Tax Operations
      approval after the Supervising Principal approves it, with the existing
      mailing address still in effect.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system allows Tax Operations to approve an out-of-state address change
      only after the Supervising Principal has approved it, and refuses approval
      by other roles at that stage.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective when Tax Operations
      approves the change after the Supervising Principal.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records the Tax Operations approval in the address change
      history.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page which approvers have approved an
      out-of-state address change so far and who must approve next.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system presents the approval action on the client page to Tax
      Operations when their approval is next and indicates the required approver
      to other roles.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
    source: ai
    text: The system continues to treat a change awaiting Tax Operations approval as
      pending in the client list and its approval summary and filter.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system prevents another address change from being proposed for a
      client while the existing change awaits Tax Operations approval.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an out-of-state move
      requires both Supervising Principal and Tax Operations approval.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms the Supervising Principal's approval without saying
      the new address is effective and indicates that Tax Operations approval is
      still required.
---

# REQ-24: Tax approval for moves

Spec version 1.

### S01 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system allows users to select Tax Operations as an acting role and accepts that role for API actions.

### S02 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state address change pending for Tax Operations approval after the Supervising Principal approves it, with the existing mailing address still in effect.

### S03 · modify · CAP-ADDRESS-B05

The system allows Tax Operations to approve an out-of-state address change only after the Supervising Principal has approved it, and refuses approval by other roles at that stage.

### S04 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective when Tax Operations approves the change after the Supervising Principal.

### S05 · add · CAP-ADDRESS

The system records the Tax Operations approval in the address change history.

### S06 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page which approvers have approved an out-of-state address change so far and who must approve next.

### S07 · modify · CAP-ADDRESS-B05

The system presents the approval action on the client page to Tax Operations when their approval is next and indicates the required approver to other roles.

### S08 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04

The system continues to treat a change awaiting Tax Operations approval as pending in the client list and its approval summary and filter.

### S09 · modify · CAP-ADDRESS-B09

The system prevents another address change from being proposed for a client while the existing change awaits Tax Operations approval.

### S10 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an out-of-state move requires both Supervising Principal and Tax Operations approval.

### S11 · modify · CAP-ADDRESS-B13

The system confirms the Supervising Principal's approval without saying the new address is effective and indicates that Tax Operations approval is still required.
