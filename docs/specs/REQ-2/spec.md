---
requirement: REQ-2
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
      - CAP-ADDRESS-B02
    source: ai
    text: When an advisor proposes a mailing address in a different state, the
      system accepts the change as waiting for two approvals in order — the
      Supervising Principal first, then Tax Operations — and leaves the client's
      current mailing address in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When the Supervising Principal approves a change that is waiting for them,
      the system records that approval in the change history with the approver's
      name, role and time, keeps the proposed address out of effect, and shows
      the change as now waiting for Tax Operations.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a change that the Supervising Principal has
      already approved, the system makes the proposed address the client's
      effective mailing address and records the Tax Operations approval in the
      change history with the approver's name, role and time.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: "The system offers the approval action only to the role the change is
      waiting for: the Supervising Principal while the first approval is
      outstanding, and Tax Operations once the Supervising Principal has
      approved; other roles are refused and see that the change is waiting on
      someone else."
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses an approval from a person who has already approved the
      same address change, so the two approvals on a change always come from
      different people.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The system shows an out-of-state change's progress with a separate Tax
      Operations approval step, which becomes the step waiting for a person once
      the Supervising Principal has approved.
  - id: S07
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The system lets a user act as Tax Operations in the top bar, alongside
      Advisor, Supervising Principal and Operations.
---

# REQ-2: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

When an advisor proposes a mailing address in a different state, the system accepts the change as waiting for two approvals in order — the Supervising Principal first, then Tax Operations — and leaves the client's current mailing address in effect.

### S02 · modify · CAP-ADDRESS-B03

When the Supervising Principal approves a change that is waiting for them, the system records that approval in the change history with the approver's name, role and time, keeps the proposed address out of effect, and shows the change as now waiting for Tax Operations.

### S03 · add · CAP-ADDRESS

When Tax Operations approves a change that the Supervising Principal has already approved, the system makes the proposed address the client's effective mailing address and records the Tax Operations approval in the change history with the approver's name, role and time.

### S04 · modify · CAP-ADDRESS-B05

The system offers the approval action only to the role the change is waiting for: the Supervising Principal while the first approval is outstanding, and Tax Operations once the Supervising Principal has approved; other roles are refused and see that the change is waiting on someone else.

### S05 · add · CAP-ADDRESS

The system refuses an approval from a person who has already approved the same address change, so the two approvals on a change always come from different people.

### S06 · modify · CAP-ADDRESS-B12

The system shows an out-of-state change's progress with a separate Tax Operations approval step, which becomes the step waiting for a person once the Supervising Principal has approved.

### S07 · modify · CAP-ROLES-B01

The system lets a user act as Tax Operations in the top bar, alongside Advisor, Supervising Principal and Operations.
