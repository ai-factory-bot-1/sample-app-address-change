---
requirement: REQ-21
title: Tax Operations must also approve out-of-state address changes
version: 1
basedOn:
  - CAP-ACCOUNT
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
  - CAP-SEARCH
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: Once the Supervising Principal approves an out-of-state address change,
      the system keeps the change waiting for Tax Operations and leaves the
      client's current address in effect; the proposed address becomes the
      client's mailing address only after Tax Operations also approves.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system adds both approvals of an out-of-state address change to the
      change's history, each with the approver's name, role and time, in the
      order they were given, and leaves earlier history entries unchanged.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system requires the Supervising Principal for the first approval of an
      out-of-state change and Tax Operations for the second, and shows the
      approve control on a change only to the role whose turn it is, telling the
      other roles which role is awaited and telling the Supervising Principal
      that Tax Operations must also approve before the new address takes effect.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B06
    source: ai
    text: The system refuses an approval posted by a role other than the one
      required at the change's current stage, with an error that names the role
      needed, including Tax Operations once the Supervising Principal has
      approved.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval when the acting user is the
      same person who gave the Supervising Principal approval, and the change
      stays waiting for approval.
  - id: S06
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports an out-of-state change that the Supervising Principal
      has approved as still waiting for approval at the Tax Operations stage
      when the client list is loaded.
  - id: S07
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list counts changes waiting for Tax Operations among the
      address changes to approve, names Tax Operations as the waiting role for
      them, and shows that note as waiting for the acting user when the user
      acts as Tax Operations.
  - id: S08
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: In the client list, a client whose change awaits Tax Operations shows that
      stage in the Address change column and is marked as needing a person.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: On a client page, an out-of-state change shows a status that it is
      awaiting Tax Operations, the principal approval step done with the
      approver's name, the Tax Operations approval step current, and 'In effect'
      still upcoming; once effective, both approval steps are done and show
      their approvers' names.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: After the Supervising Principal approves an out-of-state change, the
      system confirms the approval and says the new address is not effective
      until Tax Operations approves; after Tax Operations approves, it confirms
      that the new address is effective.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: Before submission, the system tells the advisor that a move to another
      state needs approval first by the Supervising Principal and then by Tax
      Operations before it takes effect.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: "Same-state address changes stay as they are: the new address takes effect
      as soon as the advisor submits it, with no approval step and no flagged
      documents."
---

# REQ-21: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

Once the Supervising Principal approves an out-of-state address change, the system keeps the change waiting for Tax Operations and leaves the client's current address in effect; the proposed address becomes the client's mailing address only after Tax Operations also approves.

### S02 · modify · CAP-ADDRESS-B03

The system adds both approvals of an out-of-state address change to the change's history, each with the approver's name, role and time, in the order they were given, and leaves earlier history entries unchanged.

### S03 · modify · CAP-ADDRESS-B05

The system requires the Supervising Principal for the first approval of an out-of-state change and Tax Operations for the second, and shows the approve control on a change only to the role whose turn it is, telling the other roles which role is awaited and telling the Supervising Principal that Tax Operations must also approve before the new address takes effect.

### S04 · modify · CAP-ROLES-B06

The system refuses an approval posted by a role other than the one required at the change's current stage, with an error that names the role needed, including Tax Operations once the Supervising Principal has approved.

### S05 · add · CAP-ADDRESS

The system refuses a Tax Operations approval when the acting user is the same person who gave the Supervising Principal approval, and the change stays waiting for approval.

### S06 · modify · CAP-CLIENTS-B01

The system reports an out-of-state change that the Supervising Principal has approved as still waiting for approval at the Tax Operations stage when the client list is loaded.

### S07 · modify · CAP-CLIENTS-B02

The client list counts changes waiting for Tax Operations among the address changes to approve, names Tax Operations as the waiting role for them, and shows that note as waiting for the acting user when the user acts as Tax Operations.

### S08 · modify · CAP-CLIENTS-B03

In the client list, a client whose change awaits Tax Operations shows that stage in the Address change column and is marked as needing a person.

### S09 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

On a client page, an out-of-state change shows a status that it is awaiting Tax Operations, the principal approval step done with the approver's name, the Tax Operations approval step current, and 'In effect' still upcoming; once effective, both approval steps are done and show their approvers' names.

### S10 · modify · CAP-ADDRESS-B13

After the Supervising Principal approves an out-of-state change, the system confirms the approval and says the new address is not effective until Tax Operations approves; after Tax Operations approves, it confirms that the new address is effective.

### S11 · modify · CAP-ADDRESS-B11

Before submission, the system tells the advisor that a move to another state needs approval first by the Supervising Principal and then by Tax Operations before it takes effect.

### S12 · modify · CAP-ADDRESS-B01

Same-state address changes stay as they are: the new address takes effect as soon as the advisor submits it, with no approval step and no flagged documents.
