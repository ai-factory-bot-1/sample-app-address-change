---
requirement: REQ-1
title: Tax Operations approve out-of-state address changes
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
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a pending move to another state, the
      system records that approval and the change waits for Tax Operations. The
      client's effective address stays the current address, and the two flagged
      tax documents stay listed on the change.
  - id: S02
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a move to another state that the Supervising
      Principal has already approved, the system makes the proposed address
      effective and updates the client's effective address.
  - id: S03
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval when the person acting as Tax
      Operations is the same person who gave the Supervising Principal approval,
      with a message saying a different person must approve the change.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: Each approval of a change is appended to its history with the approver's
      name, role and time, in the order given. The address-effective entry is
      added only after Tax Operations approves, and earlier entries are not
      changed.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: Only the Supervising Principal can give the first approval of a move to
      another state, and only Tax Operations can give the second. The server
      refuses any other role every time, and the approve action is shown only to
      the role whose approval is next. Other roles see a locked note that names
      the role that must approve.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Tax Operations can refuse a move to another state that is waiting for
      their approval, and the refusal must include a reason. A refusal sent with
      an empty reason is not accepted.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: A refusal reason can be at most 200 characters. Longer text is not
      accepted, the system shows a message, and the typed reason stays in the
      box.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations refuses a change, the new address never takes effect
      and the client's current address stays. The refusal is appended to the
      change history with the refuser's name, role, time and reason, and earlier
      entries are not changed.
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Only Tax Operations can refuse a change. The server refuses any other role
      every time, even if the button is not shown. A change that is not waiting
      for Tax Operations cannot be refused, and the server answers with a
      conflict.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: Approving a change that is already effective or refused gives the same
      conflict as a change that is not waiting for approval.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: A change refused by Tax Operations is no longer waiting. The advisor can
      send a fresh address change for that client straight away, and the refused
      change stays in the client's list of address changes.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B04
      - CAP-CLIENTS-B09
      - CAP-SEARCH-B06
      - CAP-SEARCH-B13
    source: ai
    text: A client whose move to another state was refused has no open change. It is
      not counted or marked as waiting in the client list, the summary counts,
      the To approve filter, the waiting note on the mailing address, the search
      results, or the search filter.
  - id: S13
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: "The client list summary's approval note names whoever must act next: it
      reads 'Waiting for you' for the role whose approval is next on the waiting
      change, and otherwise names the role that must approve."
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The change card for a move to another state shows the steps Requested,
      Supervising Principal approval, Tax Operations approval and In effect.
      Each approval step names its approver once given. A refused change shows
      the refusal reason, who refused it and when.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: "The advisor sees, before submitting, that a move to another state needs
      two approvals: a Supervising Principal and then Tax Operations."
  - id: S16
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B13
    source: ai
    text: After a move to another state is submitted, the notice says that a
      Supervising Principal and then Tax Operations must approve it, and that
      the current address stays effective until then. After the Supervising
      Principal approves, the confirmation says the change still waits for Tax
      Operations and does not say the new address is effective.
  - id: S17
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: A same-state change still takes effect at once, with no approval step and
      no flagged documents.
  - id: S18
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The role picker offers a Tax Operations role alongside Advisor,
      Supervising Principal and Operations.
  - id: S19
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The top bar shows Tax Operations as one fixed demo user, with that user's
      name and initials, when that role is selected.
---

# REQ-1: Tax Operations approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a pending move to another state, the system records that approval and the change waits for Tax Operations. The client's effective address stays the current address, and the two flagged tax documents stay listed on the change.

### S02 · add · CAP-ADDRESS

When Tax Operations approves a move to another state that the Supervising Principal has already approved, the system makes the proposed address effective and updates the client's effective address.

### S03 · add · CAP-ADDRESS

The system refuses a Tax Operations approval when the person acting as Tax Operations is the same person who gave the Supervising Principal approval, with a message saying a different person must approve the change.

### S04 · modify · CAP-ADDRESS-B03

Each approval of a change is appended to its history with the approver's name, role and time, in the order given. The address-effective entry is added only after Tax Operations approves, and earlier entries are not changed.

### S05 · modify · CAP-ADDRESS-B05

Only the Supervising Principal can give the first approval of a move to another state, and only Tax Operations can give the second. The server refuses any other role every time, and the approve action is shown only to the role whose approval is next. Other roles see a locked note that names the role that must approve.

### S06 · add · CAP-ADDRESS

Tax Operations can refuse a move to another state that is waiting for their approval, and the refusal must include a reason. A refusal sent with an empty reason is not accepted.

### S07 · add · CAP-ADDRESS

A refusal reason can be at most 200 characters. Longer text is not accepted, the system shows a message, and the typed reason stays in the box.

### S08 · add · CAP-ADDRESS

When Tax Operations refuses a change, the new address never takes effect and the client's current address stays. The refusal is appended to the change history with the refuser's name, role, time and reason, and earlier entries are not changed.

### S09 · add · CAP-ADDRESS

Only Tax Operations can refuse a change. The server refuses any other role every time, even if the button is not shown. A change that is not waiting for Tax Operations cannot be refused, and the server answers with a conflict.

### S10 · modify · CAP-ADDRESS-B06

Approving a change that is already effective or refused gives the same conflict as a change that is not waiting for approval.

### S11 · modify · CAP-ADDRESS-B09

A change refused by Tax Operations is no longer waiting. The advisor can send a fresh address change for that client straight away, and the refused change stays in the client's list of address changes.

### S12 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B04, CAP-CLIENTS-B09, CAP-SEARCH-B06, CAP-SEARCH-B13

A client whose move to another state was refused has no open change. It is not counted or marked as waiting in the client list, the summary counts, the To approve filter, the waiting note on the mailing address, the search results, or the search filter.

### S13 · modify · CAP-CLIENTS-B02

The client list summary's approval note names whoever must act next: it reads 'Waiting for you' for the role whose approval is next on the waiting change, and otherwise names the role that must approve.

### S14 · modify · CAP-ADDRESS-B12

The change card for a move to another state shows the steps Requested, Supervising Principal approval, Tax Operations approval and In effect. Each approval step names its approver once given. A refused change shows the refusal reason, who refused it and when.

### S15 · modify · CAP-ADDRESS-B11

The advisor sees, before submitting, that a move to another state needs two approvals: a Supervising Principal and then Tax Operations.

### S16 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B13

After a move to another state is submitted, the notice says that a Supervising Principal and then Tax Operations must approve it, and that the current address stays effective until then. After the Supervising Principal approves, the confirmation says the change still waits for Tax Operations and does not say the new address is effective.

### S17 · modify · CAP-ADDRESS-B01

A same-state change still takes effect at once, with no approval step and no flagged documents.

### S18 · modify · CAP-ROLES-B01

The role picker offers a Tax Operations role alongside Advisor, Supervising Principal and Operations.

### S19 · modify · CAP-ROLES-B05

The top bar shows Tax Operations as one fixed demo user, with that user's name and initials, when that role is selected.
