---
requirement: REQ-29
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
      - CAP-ADDRESS-B02
    source: ai
    text: When an Advisor proposes a mailing address in a different state, the
      system records the change as waiting for Supervising Principal approval,
      flags the two affected tax documents and keeps the current mailing address
      in effect.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a change that is waiting for the
      first approval, the system moves it to waiting for Tax Operations
      approval, keeps the current mailing address in effect, and adds an
      approval entry to the change history with the approver's name, role and
      time.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When Tax Operations approves a change that is waiting for the second
      approval, the system makes the change effective, makes the proposed
      address the client's mailing address, and adds the approval and effective
      entries to the change history.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B12
    source: ai
    text: The system records both approvals in the change history in order, each
      with the approver's name, role and time, and leaves earlier entries
      unchanged.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval when the actor's name matches
      the name on the Supervising Principal approval of the same change, keeps
      the change waiting for Tax Operations and returns a forbidden error.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system requires the Supervising Principal role for the first approval
      and the Tax Operations role for the second, and refuses an approval posted
      by any other role at that stage.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: On a change waiting for approval, the system shows the approval control
      only to the role required at the current stage and shows a locked note
      naming the awaited role to every other role.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: "The system shows an out-of-state change card with its current approval
      stage: the principal step current while awaiting the Supervising
      Principal, the principal step done and the Tax Operations step current
      while awaiting Tax Operations, and both approval steps done with their
      approvers' names once effective."
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After a Supervising Principal approves an out-of-state change, the system
      confirms the approval and states that Tax Operations approval is still
      required before the new address is effective; after the Tax Operations
      approval it confirms that the new address is effective.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: Before submission, the system tells the advisor that a move to another
      state needs approval first by a Supervising Principal and then by Tax
      Operations before it takes effect, while a same-state change takes effect
      on submission.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: A same-state address change stays effective immediately, with no approval
      steps and no flagged documents.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The client list marks a client as waiting for Tax Operations approval once
      the Supervising Principal has approved their out-of-state change, and
      reports no pending change once both approvals are complete.
  - id: S13
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The client list row shows a client whose out-of-state change has been
      approved by the Supervising Principal as awaiting Tax Operations approval
      and marks the row as needing a person.
  - id: S14
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list approval summary reports the role that must act next,
      naming Tax Operations when only Tax Operations approvals are waiting and
      the acting user's own role when that role has work waiting.
  - id: S15
    change: modify
    covers:
      - CAP-SEARCH-B06
    source: ai
    text: The search palette marks a client as waiting for someone while their
      address change needs either the Supervising Principal or Tax Operations
      approval, and stops marking it once the change is effective.
---

# REQ-29: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

When an Advisor proposes a mailing address in a different state, the system records the change as waiting for Supervising Principal approval, flags the two affected tax documents and keeps the current mailing address in effect.

### S02 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a change that is waiting for the first approval, the system moves it to waiting for Tax Operations approval, keeps the current mailing address in effect, and adds an approval entry to the change history with the approver's name, role and time.

### S03 · modify · CAP-ADDRESS-B03

When Tax Operations approves a change that is waiting for the second approval, the system makes the change effective, makes the proposed address the client's mailing address, and adds the approval and effective entries to the change history.

### S04 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B12

The system records both approvals in the change history in order, each with the approver's name, role and time, and leaves earlier entries unchanged.

### S05 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval when the actor's name matches the name on the Supervising Principal approval of the same change, keeps the change waiting for Tax Operations and returns a forbidden error.

### S06 · modify · CAP-ADDRESS-B05

The system requires the Supervising Principal role for the first approval and the Tax Operations role for the second, and refuses an approval posted by any other role at that stage.

### S07 · modify · CAP-ADDRESS-B05

On a change waiting for approval, the system shows the approval control only to the role required at the current stage and shows a locked note naming the awaited role to every other role.

### S08 · modify · CAP-ADDRESS-B12

The system shows an out-of-state change card with its current approval stage: the principal step current while awaiting the Supervising Principal, the principal step done and the Tax Operations step current while awaiting Tax Operations, and both approval steps done with their approvers' names once effective.

### S09 · modify · CAP-ADDRESS-B13

After a Supervising Principal approves an out-of-state change, the system confirms the approval and states that Tax Operations approval is still required before the new address is effective; after the Tax Operations approval it confirms that the new address is effective.

### S10 · modify · CAP-ADDRESS-B11

Before submission, the system tells the advisor that a move to another state needs approval first by a Supervising Principal and then by Tax Operations before it takes effect, while a same-state change takes effect on submission.

### S11 · modify · CAP-ADDRESS-B01

A same-state address change stays effective immediately, with no approval steps and no flagged documents.

### S12 · modify · CAP-CLIENTS-B01

The client list marks a client as waiting for Tax Operations approval once the Supervising Principal has approved their out-of-state change, and reports no pending change once both approvals are complete.

### S13 · modify · CAP-CLIENTS-B03

The client list row shows a client whose out-of-state change has been approved by the Supervising Principal as awaiting Tax Operations approval and marks the row as needing a person.

### S14 · modify · CAP-CLIENTS-B02

The client list approval summary reports the role that must act next, naming Tax Operations when only Tax Operations approvals are waiting and the acting user's own role when that role has work waiting.

### S15 · modify · CAP-SEARCH-B06

The search palette marks a client as waiting for someone while their address change needs either the Supervising Principal or Tax Operations approval, and stops marking it once the change is effective.
