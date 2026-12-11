---
requirement: REQ-1
title: Two approvals for an out-of-state move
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
    text: "The 'Acting as' picker in the top bar offers four roles: Advisor,
      Supervising Principal, Operations and Tax Operations. Tax Operations is
      listed beside the other three."
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: When Tax Operations is chosen, the top bar shows that role's own named
      person with their initials. Each of the four roles maps to one fixed
      person.
  - id: S03
    change: modify
    covers:
      - CAP-ROLES-B03
      - CAP-ROLES-B04
    source: ai
    text: Choosing Tax Operations is remembered in the browser the same way as the
      other roles. Switching to Tax Operations takes effect at once, without a
      reload, and every page reads the new role.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B06
    source: ai
    text: The actions open to Advisor, Supervising Principal and Operations stay
      exactly as they are today.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a move to another state, the change
      does not take effect. It moves to a second stage waiting for Tax
      Operations approval, and the client's mailing address stays the same.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The history of a move to another state records the Supervising Principal's
      approval with that person's name, role and time. It does not record the
      new address as effective until Tax Operations approves.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: After a Supervising Principal approves a move to another state, the
      confirmation says the change now waits for Tax Operations approval,
      instead of saying the new address is effective.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: A change waiting for either approval still counts as waiting for approval.
      Another change for that client is refused while it is waiting.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: "The steps of a move to another state show two approvals after the
      request: Principal approval, then Tax Operations approval. The approval
      still needed is the current step, captioned for the person who has to act
      or for who is waiting."
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: A client with a change waiting at either approval stage carries that
      change's waiting status in the client list.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: "The client list's Address change column shows which approval is still
      needed for the change: the Supervising Principal's or Tax Operations'."
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The 'Address changes to approve' figure counts changes waiting at either
      approval stage. Its note reads 'Waiting for you' when the acting role is
      the one whose approval is still needed, and otherwise names the role that
      holds it.
  - id: S13
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: Only Tax Operations can give the second approval. Any other role is
      refused every time with a message naming the Tax Operations role, whether
      or not the approve control is shown. Other roles see a locked note naming
      Tax Operations, and Tax Operations sees the approve control.
  - id: S14
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system refuses a Tax Operations approval given by the same person who
      gave the Supervising Principal approval, with a message saying a different
      person has to approve this stage. Nothing changes.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When Tax Operations approves the second stage, the proposed address
      becomes the client's mailing address and the change is complete. The
      history records the Tax Operations approval with that person's name, role
      and time, followed by the address taking effect, and the previous address
      stays in the history.
  - id: S16
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: Once a move to another state is complete, each approval step shows its
      approver's name and the time of approval.
  - id: S17
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: Approving a change that is not waiting for approval, including one that is
      waiting for Tax Operations and is approved by another role, or a change
      that does not exist, is refused with a clear message and changes nothing.
  - id: S18
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When a move to another state takes effect, the firm's usual
      change-of-address notice is sent to the client's previous address within
      30 days, by the notice process outside this app.
---

# REQ-1: Two approvals for an out-of-state move

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The 'Acting as' picker in the top bar offers four roles: Advisor, Supervising Principal, Operations and Tax Operations. Tax Operations is listed beside the other three.

### S02 · modify · CAP-ROLES-B05

When Tax Operations is chosen, the top bar shows that role's own named person with their initials. Each of the four roles maps to one fixed person.

### S03 · modify · CAP-ROLES-B03, CAP-ROLES-B04

Choosing Tax Operations is remembered in the browser the same way as the other roles. Switching to Tax Operations takes effect at once, without a reload, and every page reads the new role.

### S04 · modify · CAP-ROLES-B06

The actions open to Advisor, Supervising Principal and Operations stay exactly as they are today.

### S05 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a move to another state, the change does not take effect. It moves to a second stage waiting for Tax Operations approval, and the client's mailing address stays the same.

### S06 · modify · CAP-ADDRESS-B03

The history of a move to another state records the Supervising Principal's approval with that person's name, role and time. It does not record the new address as effective until Tax Operations approves.

### S07 · modify · CAP-ADDRESS-B03

After a Supervising Principal approves a move to another state, the confirmation says the change now waits for Tax Operations approval, instead of saying the new address is effective.

### S08 · modify · CAP-ADDRESS-B09

A change waiting for either approval still counts as waiting for approval. Another change for that client is refused while it is waiting.

### S09 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The steps of a move to another state show two approvals after the request: Principal approval, then Tax Operations approval. The approval still needed is the current step, captioned for the person who has to act or for who is waiting.

### S10 · modify · CAP-CLIENTS-B01

A client with a change waiting at either approval stage carries that change's waiting status in the client list.

### S11 · modify · CAP-CLIENTS-B03

The client list's Address change column shows which approval is still needed for the change: the Supervising Principal's or Tax Operations'.

### S12 · modify · CAP-CLIENTS-B02

The 'Address changes to approve' figure counts changes waiting at either approval stage. Its note reads 'Waiting for you' when the acting role is the one whose approval is still needed, and otherwise names the role that holds it.

### S13 · modify · CAP-ADDRESS-B05

Only Tax Operations can give the second approval. Any other role is refused every time with a message naming the Tax Operations role, whether or not the approve control is shown. Other roles see a locked note naming Tax Operations, and Tax Operations sees the approve control.

### S14 · add · CAP-ADDRESS

The system refuses a Tax Operations approval given by the same person who gave the Supervising Principal approval, with a message saying a different person has to approve this stage. Nothing changes.

### S15 · modify · CAP-ADDRESS-B03

When Tax Operations approves the second stage, the proposed address becomes the client's mailing address and the change is complete. The history records the Tax Operations approval with that person's name, role and time, followed by the address taking effect, and the previous address stays in the history.

### S16 · modify · CAP-ADDRESS-B12

Once a move to another state is complete, each approval step shows its approver's name and the time of approval.

### S17 · modify · CAP-ADDRESS-B06

Approving a change that is not waiting for approval, including one that is waiting for Tax Operations and is approved by another role, or a change that does not exist, is refused with a clear message and changes nothing.

### S18 · add · CAP-ADDRESS

When a move to another state takes effect, the firm's usual change-of-address notice is sent to the client's previous address within 30 days, by the notice process outside this app.
