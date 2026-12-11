---
requirement: REQ-1
title: Tax Operations decides on out-of-state moves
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
      change does not take effect. It waits for a Tax Operations decision, and
      the client's mailing address stays exactly as it was.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: After a Supervising Principal approves a pending move to another state,
      the change history keeps the principal's approval entry, adds no
      address-effective entry, and does not remove or replace any earlier entry.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: When a Supervising Principal approves a move to another state, the
      confirmation toast and the page notice say the change now waits for Tax
      Operations, and do not say the new address is effective.
  - id: S04
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: "A pending move to another state that has been approved by the Supervising
      Principal shows a Tax Operations review card: the current and proposed
      addresses and the two flagged tax documents are shown, with an 'Approve'
      and a 'Deny' control for Tax Operations."
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: A move to another state waiting for Tax Operations shows every other role
      a locked note naming Tax Operations as the role needed to decide, and no
      approve or deny controls.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Only the Tax Operations role can approve or deny a move to another state
      that is waiting for tax review. The system refuses every other role with a
      forbidden error naming Tax Operations, regardless of the change's state.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The person who requested an address change cannot approve or deny it,
      including after switching to another role; the system refuses the decision
      and tells the user why.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a move to another state, the proposed address
      becomes the client's effective mailing address at once and the change is
      marked effective.
  - id: S09
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Each Tax Operations approval or denial is recorded in the change history
      with who decided, their role, the time and the decision, and a denial also
      records the reason given.
  - id: S10
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: After Tax Operations approves a move to another state, the client page
      shows a confirmation toast and a notice that the new address is effective,
      and the mailing address shown on the page is the new address.
  - id: S11
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: After an approved move to another state takes effect, the client page
      flags that a change-of-address notice is outstanding for the client, sent
      to the client's previous address within 30 days, and shows that previous
      address with the flag. The system does not send the notice itself; it is
      shown as outstanding for staff to send.
  - id: S12
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Tax Operations cannot deny a move to another state until a reason is
      typed. While the reason is empty the deny control is unavailable, and a
      message next to the reason field asks for one.
  - id: S13
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations denies a move to another state with a reason, the
      change stops waiting, is never applied, and the client's mailing address
      stays exactly as it was.
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: A denied address change shows on the client page that it was denied, who
      denied it and the reason given.
  - id: S15
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The steps of a move to another state are Requested, Principal approval,
      Tax review and In effect. While the change waits for tax review, Tax
      review is the current step, captioned 'Needs you' for Tax Operations and
      'Waiting for approval' for other roles, and In effect is still to come.
      Principal approval shows the principal's name once done, and the two
      flagged tax documents are listed.
  - id: S16
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The client list shows a waiting move to another state as waiting for Tax
      Operations once the Supervising Principal has approved it, instead of
      waiting for the principal.
  - id: S17
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: A client whose change has been denied is no longer reported as having a
      change waiting for approval in the client list.
  - id: S18
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The client list's Address change column shows the status of the waiting
      review, so a change waiting for tax review is distinguishable from one
      waiting for the Supervising Principal.
  - id: S19
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The summary's approval figure note reads 'Waiting for you' for Tax
      Operations when a change waits for tax review, and reads 'With Tax
      Operations' for other roles in that case; a change waiting for the
      Supervising Principal keeps its current note.
  - id: S20
    change: modify
    covers:
      - CAP-ROLES-B01
    source: ai
    text: The acting-as picker offers Tax Operations as a fourth role alongside
      Advisor, Supervising Principal and Operations.
  - id: S21
    change: modify
    covers:
      - CAP-ROLES-B05
    source: ai
    text: Tax Operations is a fixed demo user with its own name and initials, shown
      in the top bar when that role is acting.
  - id: S22
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: "An actor sent with a write request is accepted when its role is one of
      the four roles: Advisor, Supervising Principal, Operations or Tax
      Operations."
  - id: S23
    change: modify
    covers:
      - CAP-ADDRESS-B02
    source: ai
    text: Once a move to another state has been denied, the advisor can request the
      same address change again for that client, and the new request goes to
      Supervising Principal approval and then to Tax Operations review.
  - id: S24
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: While a change is waiting, a new request for that client is refused as
      before, and the page names the change already waiting. A denied change no
      longer blocks a new request, and the locked note says another change can
      be requested once the waiting change is approved or denied.
  - id: S25
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: A denied change stays on the client page with its request, the principal's
      approval and its reason, and its history entries are never changed or
      removed.
  - id: S26
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The client's mailing address changes only when both the Supervising
      Principal and Tax Operations approve a move to another state; no denial or
      waiting state changes it.
  - id: S27
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: An approval or denial of an address change that is not waiting for a tax
      decision is refused with a conflict error saying the change is not waiting
      for approval, and nothing changes.
---

# REQ-1: Tax Operations decides on out-of-state moves

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a pending move to another state, the change does not take effect. It waits for a Tax Operations decision, and the client's mailing address stays exactly as it was.

### S02 · modify · CAP-ADDRESS-B03

After a Supervising Principal approves a pending move to another state, the change history keeps the principal's approval entry, adds no address-effective entry, and does not remove or replace any earlier entry.

### S03 · modify · CAP-ADDRESS-B03

When a Supervising Principal approves a move to another state, the confirmation toast and the page notice say the change now waits for Tax Operations, and do not say the new address is effective.

### S04 · add · CAP-ADDRESS

A pending move to another state that has been approved by the Supervising Principal shows a Tax Operations review card: the current and proposed addresses and the two flagged tax documents are shown, with an 'Approve' and a 'Deny' control for Tax Operations.

### S05 · add · CAP-ADDRESS

A move to another state waiting for Tax Operations shows every other role a locked note naming Tax Operations as the role needed to decide, and no approve or deny controls.

### S06 · add · CAP-ADDRESS

Only the Tax Operations role can approve or deny a move to another state that is waiting for tax review. The system refuses every other role with a forbidden error naming Tax Operations, regardless of the change's state.

### S07 · add · CAP-ADDRESS

The person who requested an address change cannot approve or deny it, including after switching to another role; the system refuses the decision and tells the user why.

### S08 · add · CAP-ADDRESS

When Tax Operations approves a move to another state, the proposed address becomes the client's effective mailing address at once and the change is marked effective.

### S09 · add · CAP-ADDRESS

Each Tax Operations approval or denial is recorded in the change history with who decided, their role, the time and the decision, and a denial also records the reason given.

### S10 · add · CAP-ADDRESS

After Tax Operations approves a move to another state, the client page shows a confirmation toast and a notice that the new address is effective, and the mailing address shown on the page is the new address.

### S11 · add · CAP-ADDRESS

After an approved move to another state takes effect, the client page flags that a change-of-address notice is outstanding for the client, sent to the client's previous address within 30 days, and shows that previous address with the flag. The system does not send the notice itself; it is shown as outstanding for staff to send.

### S12 · add · CAP-ADDRESS

Tax Operations cannot deny a move to another state until a reason is typed. While the reason is empty the deny control is unavailable, and a message next to the reason field asks for one.

### S13 · add · CAP-ADDRESS

When Tax Operations denies a move to another state with a reason, the change stops waiting, is never applied, and the client's mailing address stays exactly as it was.

### S14 · modify · CAP-ADDRESS-B12

A denied address change shows on the client page that it was denied, who denied it and the reason given.

### S15 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The steps of a move to another state are Requested, Principal approval, Tax review and In effect. While the change waits for tax review, Tax review is the current step, captioned 'Needs you' for Tax Operations and 'Waiting for approval' for other roles, and In effect is still to come. Principal approval shows the principal's name once done, and the two flagged tax documents are listed.

### S16 · modify · CAP-CLIENTS-B01

The client list shows a waiting move to another state as waiting for Tax Operations once the Supervising Principal has approved it, instead of waiting for the principal.

### S17 · modify · CAP-CLIENTS-B01

A client whose change has been denied is no longer reported as having a change waiting for approval in the client list.

### S18 · modify · CAP-CLIENTS-B03

The client list's Address change column shows the status of the waiting review, so a change waiting for tax review is distinguishable from one waiting for the Supervising Principal.

### S19 · modify · CAP-CLIENTS-B02

The summary's approval figure note reads 'Waiting for you' for Tax Operations when a change waits for tax review, and reads 'With Tax Operations' for other roles in that case; a change waiting for the Supervising Principal keeps its current note.

### S20 · modify · CAP-ROLES-B01

The acting-as picker offers Tax Operations as a fourth role alongside Advisor, Supervising Principal and Operations.

### S21 · modify · CAP-ROLES-B05

Tax Operations is a fixed demo user with its own name and initials, shown in the top bar when that role is acting.

### S22 · modify · CAP-ROLES-B07

An actor sent with a write request is accepted when its role is one of the four roles: Advisor, Supervising Principal, Operations or Tax Operations.

### S23 · modify · CAP-ADDRESS-B02

Once a move to another state has been denied, the advisor can request the same address change again for that client, and the new request goes to Supervising Principal approval and then to Tax Operations review.

### S24 · modify · CAP-ADDRESS-B09

While a change is waiting, a new request for that client is refused as before, and the page names the change already waiting. A denied change no longer blocks a new request, and the locked note says another change can be requested once the waiting change is approved or denied.

### S25 · add · CAP-ADDRESS

A denied change stays on the client page with its request, the principal's approval and its reason, and its history entries are never changed or removed.

### S26 · add · CAP-ADDRESS

The client's mailing address changes only when both the Supervising Principal and Tax Operations approve a move to another state; no denial or waiting state changes it.

### S27 · modify · CAP-ADDRESS-B06

An approval or denial of an address change that is not waiting for a tax decision is refused with a conflict error saying the change is not waiting for approval, and nothing changes.
