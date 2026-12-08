---
requirement: REQ-36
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
      - CAP-ADDRESS-B01
    source: ai
    text: The system makes a same-state address change effective immediately, with
      no approval step and no flagged documents.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds an out-of-state address change for Supervising Principal
      approval first, flags the two tax documents, and keeps the current address
      in effect.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system does not make an out-of-state address effective on Supervising
      Principal approval alone and instead holds it for Tax Operations approval
      with the current address still in effect.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system makes the proposed out-of-state address effective when Tax
      Operations approves it after the Supervising Principal approval.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a second approval from the same person who gave the
      first approval, even when that person acts as Tax Operations.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records both approvals in the address change history with the
      approver's name, role and time, without changing earlier history entries.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system allows only the Supervising Principal to give the first
      approval and only Tax Operations to give the second approval, refusing
      other roles and showing the approval action only to the role required for
      the current stage.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses Tax Operations approval before the Supervising
      Principal approval.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses approval of an out-of-state change that is not waiting
      for the approval being attempted, including after it has become effective.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system keeps an out-of-state change waiting through both approval
      stages, so the client still has only one change waiting and a new change
      is refused until both approvals complete.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system shows the advisor before submission that an out-of-state change
      waits for both Supervising Principal and Tax Operations approvals.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows an out-of-state change with two approval steps in order,
      marking the step for the current stage as current and the effective step
      as upcoming until both approvals complete.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms each approval without stating that the new address is
      effective until the Tax Operations approval completes, and then confirms
      that the new address is effective.
  - id: S14
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system offers Tax Operations as an acting role and accepts it as a
      known role on write requests.
  - id: S15
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system continues to report a client with an out-of-state change as
      having a change waiting for approval after the first approval and until
      the second approval completes.
  - id: S16
    change: modify
    covers:
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
      - CAP-SEARCH-B06
    source: ai
    text: The system counts and lists an out-of-state change as waiting for approval
      in the client list summary, table and waiting filter, and marks it as
      waiting for someone in global search, through both approval stages.
  - id: S17
    change: modify
    covers:
      - CAP-CLIENTS-B09
    source: ai
    text: The system keeps the waiting note on the client page and the current
      mailing address unchanged through both approval stages.
---

# REQ-36: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B01

The system makes a same-state address change effective immediately, with no approval step and no flagged documents.

### S02 · modify · CAP-ADDRESS-B02

The system holds an out-of-state address change for Supervising Principal approval first, flags the two tax documents, and keeps the current address in effect.

### S03 · modify · CAP-ADDRESS-B03

The system does not make an out-of-state address effective on Supervising Principal approval alone and instead holds it for Tax Operations approval with the current address still in effect.

### S04 · modify · CAP-ADDRESS-B03

The system makes the proposed out-of-state address effective when Tax Operations approves it after the Supervising Principal approval.

### S05 · add · CAP-ADDRESS

The system refuses a second approval from the same person who gave the first approval, even when that person acts as Tax Operations.

### S06 · add · CAP-ADDRESS

The system records both approvals in the address change history with the approver's name, role and time, without changing earlier history entries.

### S07 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system allows only the Supervising Principal to give the first approval and only Tax Operations to give the second approval, refusing other roles and showing the approval action only to the role required for the current stage.

### S08 · add · CAP-ADDRESS

The system refuses Tax Operations approval before the Supervising Principal approval.

### S09 · modify · CAP-ADDRESS-B06

The system refuses approval of an out-of-state change that is not waiting for the approval being attempted, including after it has become effective.

### S10 · modify · CAP-ADDRESS-B09

The system keeps an out-of-state change waiting through both approval stages, so the client still has only one change waiting and a new change is refused until both approvals complete.

### S11 · modify · CAP-ADDRESS-B11

The system shows the advisor before submission that an out-of-state change waits for both Supervising Principal and Tax Operations approvals.

### S12 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows an out-of-state change with two approval steps in order, marking the step for the current stage as current and the effective step as upcoming until both approvals complete.

### S13 · modify · CAP-ADDRESS-B13

The system confirms each approval without stating that the new address is effective until the Tax Operations approval completes, and then confirms that the new address is effective.

### S14 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system offers Tax Operations as an acting role and accepts it as a known role on write requests.

### S15 · modify · CAP-CLIENTS-B01

The system continues to report a client with an out-of-state change as having a change waiting for approval after the first approval and until the second approval completes.

### S16 · modify · CAP-CLIENTS-B02, CAP-CLIENTS-B03, CAP-CLIENTS-B04, CAP-SEARCH-B06

The system counts and lists an out-of-state change as waiting for approval in the client list summary, table and waiting filter, and marks it as waiting for someone in global search, through both approval stages.

### S17 · modify · CAP-CLIENTS-B09

The system keeps the waiting note on the client page and the current mailing address unchanged through both approval stages.
