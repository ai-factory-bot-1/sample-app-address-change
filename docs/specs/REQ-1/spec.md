---
requirement: REQ-1
title: Tax Operations approves out-of-state address changes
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
    text: The system offers Tax Operations as a fourth option in the "Acting as"
      picker in the top bar, next to Advisor, Supervising Principal and
      Operations.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B03
    source: ai
    text: The system saves Tax Operations as the chosen role in the browser when it
      is picked, and restores it on the next visit, the same way as the other
      roles.
  - id: S03
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: The system shows the name and initials of one fixed demo user in the top
      bar when Tax Operations is the acting role.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts Tax Operations as a known role in a request's actor,
      and rejects an actor whose role is not one of the four roles.
  - id: S05
    change: add
    covers:
      - CAP-ACCOUNT
    source: ai
    text: The system refuses, with a forbidden error, every attempt by Tax
      Operations to propose an address change or to approve a new account
      application, and the server enforces this even when the matching button is
      not shown.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system no longer makes a move to another state effective when a
      Supervising Principal approves it. The Supervising Principal's approval
      passes the change on to Tax Operations, and the current address stays in
      effect and the two tax documents stay flagged until Tax Operations
      approves.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval of an address change in the change
      history with the approver's name, role and the time of approval, in the
      order the approvals happen.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system lets only a Supervising Principal approve a move to another
      state at the first stage, and only Tax Operations approve it at the second
      stage. The approve button appears only to the role that must approve the
      current stage, and other roles see a locked note naming the role that must
      approve.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system refuses either approval stage of an address change when the
      person approving is the one who requested the change, whatever their role.
  - id: S10
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses an approval or rejection of an address change that is
      not waiting for approval, with a conflict error.
  - id: S11
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: The change card for a move to another state shows the steps Requested,
      Principal approval, Tax Operations approval and In effect, in that order.
      While the change waits for Tax Operations, the Tax Operations approval
      step is the one waiting for a person and the status says it is waiting for
      Tax Operations.
  - id: S12
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: When Tax Operations approves a move to another state, the system makes the
      proposed address effective, and shows that person a confirmation toast and
      a page notice that the new address is effective.
  - id: S13
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When a move to another state becomes effective, the system sends the
      client a notice of the change within 30 days to their previous address, or
      by another channel the client has agreed to, and records on the change
      that the notice was sent, with its date and where it was sent.
  - id: S14
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system lets only Tax Operations reject a move to another state that is
      waiting for Tax Operations, and refuses a rejection from any other role
      every time, with a forbidden error, even when the reject button is not
      shown.
  - id: S15
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system requires a reason to reject a move to another state. A
      rejection without a reason is refused, and the reason field shows a
      message next to it.
  - id: S16
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations rejects a change, the client's current address stays
      as it was, the two tax documents are no longer flagged, and the change
      shows as denied with the reason given.
  - id: S17
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system records each rejection in the change history with the name of
      the person who rejected it, their role, the time, the change and the
      reason.
  - id: S18
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: After a change is rejected, the system treats it as no longer waiting, so
      the advisor can request another address change for that client.
  - id: S19
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B09
      - CAP-SEARCH-B06
    source: ai
    text: A move to another state that is waiting for Tax Operations, or for a
      Supervising Principal, still counts as waiting in the client list, the
      client page note, the approval counts and the search, until both approvals
      are given or it is rejected. A rejected change no longer counts as waiting
      in any of these places.
  - id: S20
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The client list approval note reads 'Waiting for you' for whichever role
      must approve the change that is waiting, including Tax Operations, and
      otherwise reads that it is with the approver.
---

# REQ-1: Tax Operations approves out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ROLES-B01

The system offers Tax Operations as a fourth option in the "Acting as" picker in the top bar, next to Advisor, Supervising Principal and Operations.

### S02 · modify · CAP-ROLES-B03

The system saves Tax Operations as the chosen role in the browser when it is picked, and restores it on the next visit, the same way as the other roles.

### S03 · modify · CAP-ROLES-B05

The system shows the name and initials of one fixed demo user in the top bar when Tax Operations is the acting role.

### S04 · modify · CAP-ROLES-B07

The system accepts Tax Operations as a known role in a request's actor, and rejects an actor whose role is not one of the four roles.

### S05 · add · CAP-ACCOUNT

The system refuses, with a forbidden error, every attempt by Tax Operations to propose an address change or to approve a new account application, and the server enforces this even when the matching button is not shown.

### S06 · modify · CAP-ADDRESS-B03

The system no longer makes a move to another state effective when a Supervising Principal approves it. The Supervising Principal's approval passes the change on to Tax Operations, and the current address stays in effect and the two tax documents stay flagged until Tax Operations approves.

### S07 · modify · CAP-ADDRESS-B03

The system records each approval of an address change in the change history with the approver's name, role and the time of approval, in the order the approvals happen.

### S08 · modify · CAP-ADDRESS-B05

The system lets only a Supervising Principal approve a move to another state at the first stage, and only Tax Operations approve it at the second stage. The approve button appears only to the role that must approve the current stage, and other roles see a locked note naming the role that must approve.

### S09 · modify · CAP-ADDRESS-B05

The system refuses either approval stage of an address change when the person approving is the one who requested the change, whatever their role.

### S10 · modify · CAP-ADDRESS-B06

The system refuses an approval or rejection of an address change that is not waiting for approval, with a conflict error.

### S11 · modify · CAP-ADDRESS-B12

The change card for a move to another state shows the steps Requested, Principal approval, Tax Operations approval and In effect, in that order. While the change waits for Tax Operations, the Tax Operations approval step is the one waiting for a person and the status says it is waiting for Tax Operations.

### S12 · modify · CAP-ADDRESS-B13

When Tax Operations approves a move to another state, the system makes the proposed address effective, and shows that person a confirmation toast and a page notice that the new address is effective.

### S13 · add · CAP-ADDRESS

When a move to another state becomes effective, the system sends the client a notice of the change within 30 days to their previous address, or by another channel the client has agreed to, and records on the change that the notice was sent, with its date and where it was sent.

### S14 · add · CAP-ADDRESS

The system lets only Tax Operations reject a move to another state that is waiting for Tax Operations, and refuses a rejection from any other role every time, with a forbidden error, even when the reject button is not shown.

### S15 · add · CAP-ADDRESS

The system requires a reason to reject a move to another state. A rejection without a reason is refused, and the reason field shows a message next to it.

### S16 · add · CAP-ADDRESS

When Tax Operations rejects a change, the client's current address stays as it was, the two tax documents are no longer flagged, and the change shows as denied with the reason given.

### S17 · add · CAP-ADDRESS

The system records each rejection in the change history with the name of the person who rejected it, their role, the time, the change and the reason.

### S18 · modify · CAP-ADDRESS-B09

After a change is rejected, the system treats it as no longer waiting, so the advisor can request another address change for that client.

### S19 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B09, CAP-SEARCH-B06

A move to another state that is waiting for Tax Operations, or for a Supervising Principal, still counts as waiting in the client list, the client page note, the approval counts and the search, until both approvals are given or it is rejected. A rejected change no longer counts as waiting in any of these places.

### S20 · modify · CAP-CLIENTS-B02

The client list approval note reads 'Waiting for you' for whichever role must approve the change that is waiting, including Tax Operations, and otherwise reads that it is with the approver.
