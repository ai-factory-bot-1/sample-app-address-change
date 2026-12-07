---
requirement: REQ-26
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
      - CAP-ADDRESS-B01
    source: ai
    text: The system makes an address change within the same state effective
      immediately, with no approval step and no flagged documents.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B02
    source: ai
    text: The system holds a change to a different state for approval, keeps the
      client's current mailing address in effect, and flags the two affected
      state tax documents.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state change pending after the Supervising
      Principal approves it and makes the new address effective, updating the
      client's mailing address, only after Tax Operations approves it as the
      second approver; both approvals are recorded in the change's history with
      the approver's name, role and time, in order, and earlier entries stay
      unchanged.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system requires a Supervising Principal for the first approval and Tax
      Operations for the second, refuses an approval from any other role, and
      shows the approval control only to the role needed at the stage the change
      is in.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval that comes from the same
      person who gave the Supervising Principal approval, and the change stays
      pending.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The system shows an out-of-state change awaiting its second approval as
      awaiting Tax Operations, with both approval steps and the name of each
      approver once given, alongside the audit history.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: "The system confirms each approval separately: after the Supervising
      Principal approves, it confirms the approval and says Tax Operations
      approval is still required, and after Tax Operations approves it confirms
      that the new address is effective."
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports the current approval stage for each client whose
      address change is waiting, so a change awaiting Tax Operations is
      distinguishable from one awaiting the Supervising Principal.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system counts changes awaiting either approval stage in the client
      list summary and names the party still to act, including Tax Operations
      when only the second approval is outstanding.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The system shows a client whose change awaits Tax Operations as awaiting
      Tax Operations in the client list and marks that row as needing a person
      until the change takes effect.
---

# REQ-26: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B01

The system makes an address change within the same state effective immediately, with no approval step and no flagged documents.

### S02 · modify · CAP-ADDRESS-B02

The system holds a change to a different state for approval, keeps the client's current mailing address in effect, and flags the two affected state tax documents.

### S03 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state change pending after the Supervising Principal approves it and makes the new address effective, updating the client's mailing address, only after Tax Operations approves it as the second approver; both approvals are recorded in the change's history with the approver's name, role and time, in order, and earlier entries stay unchanged.

### S04 · modify · CAP-ADDRESS-B05

The system requires a Supervising Principal for the first approval and Tax Operations for the second, refuses an approval from any other role, and shows the approval control only to the role needed at the stage the change is in.

### S05 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval that comes from the same person who gave the Supervising Principal approval, and the change stays pending.

### S06 · modify · CAP-ADDRESS-B12

The system shows an out-of-state change awaiting its second approval as awaiting Tax Operations, with both approval steps and the name of each approver once given, alongside the audit history.

### S07 · modify · CAP-ADDRESS-B13

The system confirms each approval separately: after the Supervising Principal approves, it confirms the approval and says Tax Operations approval is still required, and after Tax Operations approves it confirms that the new address is effective.

### S08 · modify · CAP-CLIENTS-B01

The system reports the current approval stage for each client whose address change is waiting, so a change awaiting Tax Operations is distinguishable from one awaiting the Supervising Principal.

### S09 · modify · CAP-CLIENTS-B02

The system counts changes awaiting either approval stage in the client list summary and names the party still to act, including Tax Operations when only the second approval is outstanding.

### S10 · modify · CAP-CLIENTS-B03

The system shows a client whose change awaits Tax Operations as awaiting Tax Operations in the client list and marks that row as needing a person until the change takes effect.
