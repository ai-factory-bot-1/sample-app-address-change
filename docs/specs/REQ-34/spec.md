---
requirement: REQ-34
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
    source: ai
    text: The system offers Tax Operations as a fourth acting role alongside
      Advisor, Supervising Principal and Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system shows the acting Tax Operations user's name and initials in the
      top bar when that role is selected.
  - id: S03
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as a known role when validating the
      actor on a write request.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B06
      - CAP-ADDRESS-B05
    source: ai
    text: The system refuses an approval from the wrong role for the current stage
      and names the role required for that stage.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds an out-of-state address change as pending and leaves the
      client's effective address unchanged until both approvals are complete.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records a Supervising Principal approval as the first approval
      and keeps the change pending for Tax Operations approval without making
      the new address effective.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed address effective only when Tax Operations
      approves after the Supervising Principal approval.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval before the Supervising
      Principal approval and does not make the address effective.
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system requires the two approvals to come from different people and
      refuses a second approval from the same person who approved first.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system records both approvals in the change history with the
      approver's name, role and time.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system shows the approval action only to the role required for the
      current stage and shows other roles a locked note naming that role.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses approval of a change that is not waiting for that
      stage's approval, including after both approvals are complete.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows steps for the Supervising Principal approval followed by
      the Tax Operations approval for an out-of-state change.
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submitting that an out-of-state change
      waits for Supervising Principal approval and then Tax Operations approval.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms the first approval as pending Tax Operations approval
      and confirms the second approval as making the new address effective.
  - id: S16
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-SEARCH-B06
    source: ai
    text: The system keeps a client with an out-of-state change pending after the
      first approval in the client list pending status and the search waiting
      indicator until the second approval.
  - id: S17
    change: modify
    covers:
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
    source: ai
    text: The system counts an out-of-state change after the first approval as still
      to approve and shows the current approver as Tax Operations in the client
      list summary.
  - id: S18
    change: modify
    covers:
      - CAP-CLIENTS-B09
    source: ai
    text: The system keeps the waiting note on the client page until both approvals
      are complete.
  - id: S19
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system continues to make a same-state address change effective
      immediately with no approval.
---

# REQ-34: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as a fourth acting role alongside Advisor, Supervising Principal and Operations.

### S02 · modify · CAP-ROLES-B05

The system shows the acting Tax Operations user's name and initials in the top bar when that role is selected.

### S03 · modify · CAP-ROLES-B07

The system accepts Tax Operations as a known role when validating the actor on a write request.

### S04 · modify · CAP-ROLES-B06, CAP-ADDRESS-B05

The system refuses an approval from the wrong role for the current stage and names the role required for that stage.

### S05 · modify · CAP-ADDRESS-B02

The system holds an out-of-state address change as pending and leaves the client's effective address unchanged until both approvals are complete.

### S06 · add · CAP-ADDRESS

The system records a Supervising Principal approval as the first approval and keeps the change pending for Tax Operations approval without making the new address effective.

### S07 · modify · CAP-ADDRESS-B03

The system makes the proposed address effective only when Tax Operations approves after the Supervising Principal approval.

### S08 · add · CAP-ADDRESS

The system refuses a Tax Operations approval before the Supervising Principal approval and does not make the address effective.

### S09 · add · CAP-ADDRESS

The system requires the two approvals to come from different people and refuses a second approval from the same person who approved first.

### S10 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system records both approvals in the change history with the approver's name, role and time.

### S11 · modify · CAP-ADDRESS-B05

The system shows the approval action only to the role required for the current stage and shows other roles a locked note naming that role.

### S12 · modify · CAP-ADDRESS-B06

The system refuses approval of a change that is not waiting for that stage's approval, including after both approvals are complete.

### S13 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows steps for the Supervising Principal approval followed by the Tax Operations approval for an out-of-state change.

### S14 · modify · CAP-ADDRESS-B11

The system tells the advisor before submitting that an out-of-state change waits for Supervising Principal approval and then Tax Operations approval.

### S15 · modify · CAP-ADDRESS-B13

The system confirms the first approval as pending Tax Operations approval and confirms the second approval as making the new address effective.

### S16 · modify · CAP-CLIENTS-B01, CAP-SEARCH-B06

The system keeps a client with an out-of-state change pending after the first approval in the client list pending status and the search waiting indicator until the second approval.

### S17 · modify · CAP-CLIENTS-B02, CAP-CLIENTS-B03

The system counts an out-of-state change after the first approval as still to approve and shows the current approver as Tax Operations in the client list summary.

### S18 · modify · CAP-CLIENTS-B09

The system keeps the waiting note on the client page until both approvals are complete.

### S19 · modify · CAP-ADDRESS-B01

The system continues to make a same-state address change effective immediately with no approval.
