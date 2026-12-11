---
requirement: REQ-1
title: Two approvals for out-of-state address changes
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
      - CAP-ROLES-B01
    source: ai
    text: The system offers Tax Operations in the "Acting as" picker in the top bar,
      next to Advisor, Supervising Principal and Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system shows the acting user as Jordan Blake with the initials "JB"
      when Tax Operations is the acting role.
  - id: S03
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as the role of the actor on every write
      request, and rejects a request whose role is not one of the four roles
      with a validation error, saving nothing.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B06
    source: ai
    text: The server refuses every action that Tax Operations may not take, not only
      hiding the control in the UI, and returns a forbidden error that names the
      role the action needs.
  - id: S05
    change: modify
    covers:
      - CAP-ROLES-B06
    source: ai
    text: Advisor, Supervising Principal and Operations keep exactly the actions
      they can take today, and the server refuses them the same actions it
      refuses them now.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a pending move to another state, the
      change does not take effect. It waits for Tax Operations, the client's
      mailing address stays as it was, and the API returns 200 with the change
      still waiting.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: Approval rights follow the stage of an out-of-state change. The
      Supervising Principal approves at the first stage and Tax Operations
      approves at the second. At each stage only the role that must approve sees
      the approve prompt and button; other roles see a locked note naming the
      role whose approval is needed, and a post of an approval by any other role
      is refused with a forbidden error that names the role needed.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: "When Tax Operations approves a move that the Supervising Principal has
      already approved, the change takes effect: the client's mailing address
      becomes the proposed address, the change shows as effective, and the API
      returns 200. The user sees a toast and a notice saying the new address is
      effective."
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Each Tax Operations approval adds an entry to the change history with the
      approver's name, role and time, placed after the Supervising Principal's
      entry, and earlier history entries are never altered.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: Approving a change that is not waiting for the acting role's approval is
      refused with a conflict error and changes nothing. This includes Tax
      Operations approving a move the Supervising Principal has not yet
      approved, and any approval of a change that is already effective or
      refused.
  - id: S11
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Tax Operations can refuse a move that is waiting for Tax Operations
      approval. Refusing requires a short reason; when the reason is missing the
      system returns a validation error on the reason field and nothing changes.
  - id: S12
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations refuses a move, the change ends without the address
      changing, and the client keeps the current mailing address.
  - id: S13
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Each refusal adds an entry to the change history with the reason, the
      refuser's name, role and time, and the history keeps the request and the
      Supervising Principal's approval unchanged.
  - id: S14
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Only Tax Operations can refuse a change. Any other role, including the
      Supervising Principal and Advisor, is refused with a forbidden error that
      names the Tax Operations role, and nothing changes.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The change card shows the Supervising Principal's approval as done once it
      is given, names Tax Operations as the next approver with a note that the
      change waits for them, and marks the Tax Operations approval step as the
      one waiting for a person when it is Tax Operations' turn. Each approval
      appears on the card.
  - id: S16
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: A refused change card shows that the change was refused, the reason, the
      refuser's name, role and time, and its history. The advisor can read this
      on the client page.
  - id: S17
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: A refused change is no longer waiting for approval, so the advisor can
      propose a new address change for that client straight away, and the form
      is not locked by it.
  - id: S18
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The hint for a move to another state also says that Tax Operations must
      approve after the Supervising Principal.
  - id: S19
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The approval figure's note on the client list says "Waiting for you" when
      the acting role is the one whose approval the waiting change needs, and
      otherwise names the role that holds it, either the Supervising Principal
      or Tax Operations.
  - id: S20
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B03
      - CAP-CLIENTS-B04
      - CAP-SEARCH-B06
    source: ai
    text: 'A client whose address change was refused is not treated as having a
      change waiting for approval: the client list carries no pending status for
      it, its row shows no waiting mark or "Awaiting approval" badge, the "To
      approve" filter leaves it out, and the search palette does not flag it.'
---

# REQ-1: Two approvals for out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations in the "Acting as" picker in the top bar, next to Advisor, Supervising Principal and Operations.

### S02 · modify · CAP-ROLES-B05

The system shows the acting user as Jordan Blake with the initials "JB" when Tax Operations is the acting role.

### S03 · modify · CAP-ROLES-B07

The system accepts Tax Operations as the role of the actor on every write request, and rejects a request whose role is not one of the four roles with a validation error, saving nothing.

### S04 · modify · CAP-ROLES-B06

The server refuses every action that Tax Operations may not take, not only hiding the control in the UI, and returns a forbidden error that names the role the action needs.

### S05 · modify · CAP-ROLES-B06

Advisor, Supervising Principal and Operations keep exactly the actions they can take today, and the server refuses them the same actions it refuses them now.

### S06 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a pending move to another state, the change does not take effect. It waits for Tax Operations, the client's mailing address stays as it was, and the API returns 200 with the change still waiting.

### S07 · modify · CAP-ADDRESS-B05

Approval rights follow the stage of an out-of-state change. The Supervising Principal approves at the first stage and Tax Operations approves at the second. At each stage only the role that must approve sees the approve prompt and button; other roles see a locked note naming the role whose approval is needed, and a post of an approval by any other role is refused with a forbidden error that names the role needed.

### S08 · add · CAP-ADDRESS

When Tax Operations approves a move that the Supervising Principal has already approved, the change takes effect: the client's mailing address becomes the proposed address, the change shows as effective, and the API returns 200. The user sees a toast and a notice saying the new address is effective.

### S09 · add · CAP-ADDRESS

Each Tax Operations approval adds an entry to the change history with the approver's name, role and time, placed after the Supervising Principal's entry, and earlier history entries are never altered.

### S10 · modify · CAP-ADDRESS-B06

Approving a change that is not waiting for the acting role's approval is refused with a conflict error and changes nothing. This includes Tax Operations approving a move the Supervising Principal has not yet approved, and any approval of a change that is already effective or refused.

### S11 · add · CAP-ADDRESS

Tax Operations can refuse a move that is waiting for Tax Operations approval. Refusing requires a short reason; when the reason is missing the system returns a validation error on the reason field and nothing changes.

### S12 · add · CAP-ADDRESS

When Tax Operations refuses a move, the change ends without the address changing, and the client keeps the current mailing address.

### S13 · add · CAP-ADDRESS

Each refusal adds an entry to the change history with the reason, the refuser's name, role and time, and the history keeps the request and the Supervising Principal's approval unchanged.

### S14 · add · CAP-ADDRESS

Only Tax Operations can refuse a change. Any other role, including the Supervising Principal and Advisor, is refused with a forbidden error that names the Tax Operations role, and nothing changes.

### S15 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The change card shows the Supervising Principal's approval as done once it is given, names Tax Operations as the next approver with a note that the change waits for them, and marks the Tax Operations approval step as the one waiting for a person when it is Tax Operations' turn. Each approval appears on the card.

### S16 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

A refused change card shows that the change was refused, the reason, the refuser's name, role and time, and its history. The advisor can read this on the client page.

### S17 · modify · CAP-ADDRESS-B09

A refused change is no longer waiting for approval, so the advisor can propose a new address change for that client straight away, and the form is not locked by it.

### S18 · modify · CAP-ADDRESS-B11

The hint for a move to another state also says that Tax Operations must approve after the Supervising Principal.

### S19 · modify · CAP-CLIENTS-B02

The approval figure's note on the client list says "Waiting for you" when the acting role is the one whose approval the waiting change needs, and otherwise names the role that holds it, either the Supervising Principal or Tax Operations.

### S20 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B03, CAP-CLIENTS-B04, CAP-SEARCH-B06

A client whose address change was refused is not treated as having a change waiting for approval: the client list carries no pending status for it, its row shows no waiting mark or "Awaiting approval" badge, the "To approve" filter leaves it out, and the search palette does not flag it.
