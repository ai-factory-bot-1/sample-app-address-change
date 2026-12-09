---
requirement: REQ-1
title: Two approvals before a state move takes effect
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
    source: ai
    text: The system offers Tax Operations as a fourth role in the "Acting as"
      picker in the top bar, next to Advisor, Supervising Principal and
      Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system shows Tax Operations as one fixed demo person, by name and
      initials in the top bar, in the same way as the other roles.
  - id: S03
    change: modify
    covers:
      - CAP-ROLES-B03
    source: ai
    text: The system saves Tax Operations as the chosen role in the browser and
      restores it on the next visit, in the same way as the other roles.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts an actor with the Tax Operations role on write
      requests, and rejects a role that is not one of the four roles with 400
      VALIDATION.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system does not make a move to another state effective when a
      Supervising Principal approves it. The change stays waiting for Tax
      Operations, and the client's current address stays the address in effect
      until Tax Operations approves.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records the Supervising Principal's approval of a move to
      another state in the change history with the approver's name, role and
      time. That entry cannot be changed or removed afterwards, and no 'Address
      effective' entry is added at this stage.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: "The system only allows the role whose approval the change is waiting for
      to approve it: the Supervising Principal for the first approval and Tax
      Operations for the second. Any other role is refused with a 403 error that
      names the required role."
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The change card for a move to another state shows the Supervising
      Principal approval as done and a Tax Operations approval step after it,
      and states that a second approval is still needed before the address takes
      effect.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The client list keeps showing a move to another state that has had only
      the Supervising Principal approval as an address change waiting for
      approval, with the client marked as needing a person.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: "The client list summary names the role the waiting change is with:
      'Waiting for you' when the acting role is the one whose approval is next,
      and 'With the Supervising Principal' or 'With Tax Operations' for other
      roles, depending on the approval still needed."
  - id: S11
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system makes a move to another state effective when Tax Operations
      approves it after the Supervising Principal has approved. It then appends
      'Approved' with the approver's name, role and time and 'Address effective'
      to the change history. Earlier entries are not changed.
  - id: S12
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval with a clear message and
      saves nothing when the Supervising Principal has not approved the change
      yet, when the change is not waiting for Tax Operations, or when the acting
      name is the same as the name of the first approver or the advisor who
      requested the change.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: When a move to another state is waiting for Tax Operations, the card shows
      an approval section to a user acting as Tax Operations. It asks 'Approve
      this change?', says what will happen when they approve, and offers an
      approve button. The step caption reads 'Needs you'.
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: When a move to another state is waiting for Tax Operations, users acting
      as any other role see no approve button, and the card shows a locked note
      that names Tax Operations as the role that must approve.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses to approve an address change that is not waiting for
      approval, including a Tax Operations approval given before the Supervising
      Principal has approved.
---

# REQ-1: Two approvals before a state move takes effect

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as a fourth role in the "Acting as" picker in the top bar, next to Advisor, Supervising Principal and Operations.

### S02 · modify · CAP-ROLES-B05

The system shows Tax Operations as one fixed demo person, by name and initials in the top bar, in the same way as the other roles.

### S03 · modify · CAP-ROLES-B03

The system saves Tax Operations as the chosen role in the browser and restores it on the next visit, in the same way as the other roles.

### S04 · modify · CAP-ROLES-B07

The system accepts an actor with the Tax Operations role on write requests, and rejects a role that is not one of the four roles with 400 VALIDATION.

### S05 · modify · CAP-ADDRESS-B03

The system does not make a move to another state effective when a Supervising Principal approves it. The change stays waiting for Tax Operations, and the client's current address stays the address in effect until Tax Operations approves.

### S06 · modify · CAP-ADDRESS-B03

The system records the Supervising Principal's approval of a move to another state in the change history with the approver's name, role and time. That entry cannot be changed or removed afterwards, and no 'Address effective' entry is added at this stage.

### S07 · modify · CAP-ADDRESS-B05

The system only allows the role whose approval the change is waiting for to approve it: the Supervising Principal for the first approval and Tax Operations for the second. Any other role is refused with a 403 error that names the required role.

### S08 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The change card for a move to another state shows the Supervising Principal approval as done and a Tax Operations approval step after it, and states that a second approval is still needed before the address takes effect.

### S09 · modify · CAP-CLIENTS-B01

The client list keeps showing a move to another state that has had only the Supervising Principal approval as an address change waiting for approval, with the client marked as needing a person.

### S10 · modify · CAP-CLIENTS-B02

The client list summary names the role the waiting change is with: 'Waiting for you' when the acting role is the one whose approval is next, and 'With the Supervising Principal' or 'With Tax Operations' for other roles, depending on the approval still needed.

### S11 · add · CAP-ADDRESS

The system makes a move to another state effective when Tax Operations approves it after the Supervising Principal has approved. It then appends 'Approved' with the approver's name, role and time and 'Address effective' to the change history. Earlier entries are not changed.

### S12 · add · CAP-ADDRESS

The system refuses a Tax Operations approval with a clear message and saves nothing when the Supervising Principal has not approved the change yet, when the change is not waiting for Tax Operations, or when the acting name is the same as the name of the first approver or the advisor who requested the change.

### S13 · modify · CAP-ADDRESS-B05

When a move to another state is waiting for Tax Operations, the card shows an approval section to a user acting as Tax Operations. It asks 'Approve this change?', says what will happen when they approve, and offers an approve button. The step caption reads 'Needs you'.

### S14 · modify · CAP-ADDRESS-B05

When a move to another state is waiting for Tax Operations, users acting as any other role see no approve button, and the card shows a locked note that names Tax Operations as the role that must approve.

### S15 · modify · CAP-ADDRESS-B06

The system refuses to approve an address change that is not waiting for approval, including a Tax Operations approval given before the Supervising Principal has approved.
