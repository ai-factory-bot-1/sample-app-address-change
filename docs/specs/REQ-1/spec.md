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
      - CAP-ADDRESS-B02
    source: ai
    text: "When an advisor proposes a mailing address in a different state, the
      system holds the change for two approvals in order: first the Supervising
      Principal, then Tax Operations. The client's current address stays in
      effect until both have approved."
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: "When the Supervising Principal approves a pending out-of-state change,
      the new address does not become effective yet: the system records the
      approval and moves the change on to the Tax Operations approval, which is
      now shown as the outstanding step."
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves an out-of-state change that the Supervising
      Principal has already approved, the client's effective mailing address
      becomes the proposed address and the change is shown as complete.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records each of the two approvals in the change history, in the
      order they were given, with the approver's name, their role and the time,
      and leaves the earlier entries unchanged.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: "The system lets only the role that must approve the change's current
      stage approve it: the Supervising Principal first, then Tax Operations.
      Any other role is refused by the API, and the change is not advanced."
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: On a change waiting for one approval, the system shows no approve action
      to a role that is not the next approver, and names the role that has to
      approve next. A change waiting for Tax Operations offers the approve
      action only to Tax Operations.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses the second approval of an out-of-state change when it
      would come from the same person who gave the first approval, and the
      change stays at the stage it was waiting at.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After the Supervising Principal approves, the system confirms the approval
      and states that the change still needs Tax Operations approval and that
      the current address stays in effect. After the Tax Operations approval it
      states that the new address is effective.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The card for an out-of-state change shows both approval steps, which of
      them is the current one, and the name of whoever gave each approval once
      it is given.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The client list treats a change as waiting both while it waits for the
      Supervising Principal and while it waits for Tax Operations, so the client
      carries the status of that waiting change until both approvals have been
      given.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list indicates whether the waiting address changes need the
      acting user, including when the acting user is Tax Operations and a change
      is waiting for its second approval.
  - id: S12
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The Acting as picker in the top bar offers Tax Operations alongside
      Advisor, Supervising Principal and Operations, and the acting user becomes
      a Tax Operations user when it is picked.
---

# REQ-1: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B02

When an advisor proposes a mailing address in a different state, the system holds the change for two approvals in order: first the Supervising Principal, then Tax Operations. The client's current address stays in effect until both have approved.

### S02 · modify · CAP-ADDRESS-B03

When the Supervising Principal approves a pending out-of-state change, the new address does not become effective yet: the system records the approval and moves the change on to the Tax Operations approval, which is now shown as the outstanding step.

### S03 · add · CAP-ADDRESS

When Tax Operations approves an out-of-state change that the Supervising Principal has already approved, the client's effective mailing address becomes the proposed address and the change is shown as complete.

### S04 · add · CAP-ADDRESS

The system records each of the two approvals in the change history, in the order they were given, with the approver's name, their role and the time, and leaves the earlier entries unchanged.

### S05 · modify · CAP-ADDRESS-B05

The system lets only the role that must approve the change's current stage approve it: the Supervising Principal first, then Tax Operations. Any other role is refused by the API, and the change is not advanced.

### S06 · modify · CAP-ADDRESS-B05

On a change waiting for one approval, the system shows no approve action to a role that is not the next approver, and names the role that has to approve next. A change waiting for Tax Operations offers the approve action only to Tax Operations.

### S07 · add · CAP-ADDRESS

The system refuses the second approval of an out-of-state change when it would come from the same person who gave the first approval, and the change stays at the stage it was waiting at.

### S08 · modify · CAP-ADDRESS-B13

After the Supervising Principal approves, the system confirms the approval and states that the change still needs Tax Operations approval and that the current address stays in effect. After the Tax Operations approval it states that the new address is effective.

### S09 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The card for an out-of-state change shows both approval steps, which of them is the current one, and the name of whoever gave each approval once it is given.

### S10 · modify · CAP-CLIENTS-B01

The client list treats a change as waiting both while it waits for the Supervising Principal and while it waits for Tax Operations, so the client carries the status of that waiting change until both approvals have been given.

### S11 · modify · CAP-CLIENTS-B02

The client list indicates whether the waiting address changes need the acting user, including when the acting user is Tax Operations and a change is waiting for its second approval.

### S12 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The Acting as picker in the top bar offers Tax Operations alongside Advisor, Supervising Principal and Operations, and the acting user becomes a Tax Operations user when it is picked.
