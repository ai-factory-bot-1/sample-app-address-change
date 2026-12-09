---
requirement: REQ-1
title: A second Tax Operations approval for moves to another state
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
    text: The system no longer makes a move to another state effective when a
      Supervising Principal approves it. The principal's approval passes the
      change on to Tax Operations, the client's current address stays in effect,
      and the approval is added to the change history with who approved and
      when.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B12
    source: ai
    text: On the change card for a move to another state, the progress reads
      Requested, Principal approval, Tax Operations approval and In effect.
      While the change waits for Tax Operations, the Tax Operations approval
      step is the current one, the Principal approval step shows the principal's
      name and time, and a note says the current address stays in effect until
      Tax Operations approves.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: Only a Supervising Principal can give the first approval of a pending move
      to another state, and only while it awaits principal approval. Other roles
      are refused with a message naming the Supervising Principal role, and the
      card shows them the locked note for principal approval.
  - id: S04
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The system shows Tax Operations as a fourth role in the 'Acting as' picker
      in the top bar, with its own fixed demo user whose name and initials
      appear in the top bar when that role is chosen.
  - id: S05
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When a move to another state is waiting for Tax Operations, the card
      offers an approve action only to Tax Operations. Acting as Advisor,
      Supervising Principal or Operations shows no approve button, only a note
      that the change waits for Tax Operations and to switch role in the top
      bar. An approval attempt from any other role is refused with a message
      naming the Tax Operations role.
  - id: S06
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Before a Tax Operations user approves a waiting move to another state, the
      system asks them to confirm. The confirmation states that the approval
      cannot be undone and what will happen once it is approved.
  - id: S07
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a waiting move to another state, the new
      address becomes the client's effective mailing address and the change
      becomes effective. A confirming toast and notice are shown, and every step
      on the change card is shown as done with the Supervising Principal and the
      Tax Operations approver both named.
  - id: S08
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations approves a change, the approval and the effective step
      are added to the change history with who acted and when. Earlier history
      entries are never changed.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B06
    source: ai
    text: The system refuses an approval on a change that is not waiting for Tax
      Operations, with a clear message, and changes nothing.
  - id: S10
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When a move to another state is waiting for Tax Operations, Tax Operations
      can refuse it instead of approving it. Before the refusal is saved, the
      system asks them to confirm, stating that the refusal cannot be undone and
      what will happen.
  - id: S11
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When Tax Operations refuses a waiting change, the change is cancelled. The
      client's current address stays in effect and is not replaced, the card
      shows the change as cancelled with who refused it and when, and the change
      can no longer be approved or refused.
  - id: S12
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: Only Tax Operations can refuse a waiting change. Other roles see no
      refusal action, and a refusal attempt on a change that is not waiting for
      Tax Operations is refused with a clear message and changes nothing.
  - id: S13
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: When a change is refused, the refusal and the cancellation are added to
      the change history with who acted and when. Earlier history entries are
      never changed.
  - id: S14
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: After a waiting change is cancelled, the client is no longer treated as
      having a change waiting for approval, and an advisor can submit a new
      address change for that client. While a change is waiting for approval,
      the client still cannot have another change submitted.
  - id: S15
    change: modify
    covers:
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
    source: ai
    text: On the client list, a client whose move to another state is waiting for
      Tax Operations is still marked as having a change waiting for approval,
      worded so that it says a Tax Operations approval is still needed. The
      approval figure's note and the row's address change status both reflect
      this.
---

# REQ-1: A second Tax Operations approval for moves to another state

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

The system no longer makes a move to another state effective when a Supervising Principal approves it. The principal's approval passes the change on to Tax Operations, the client's current address stays in effect, and the approval is added to the change history with who approved and when.

### S02 · modify · CAP-ADDRESS-B12

On the change card for a move to another state, the progress reads Requested, Principal approval, Tax Operations approval and In effect. While the change waits for Tax Operations, the Tax Operations approval step is the current one, the Principal approval step shows the principal's name and time, and a note says the current address stays in effect until Tax Operations approves.

### S03 · modify · CAP-ADDRESS-B05

Only a Supervising Principal can give the first approval of a pending move to another state, and only while it awaits principal approval. Other roles are refused with a message naming the Supervising Principal role, and the card shows them the locked note for principal approval.

### S04 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The system shows Tax Operations as a fourth role in the 'Acting as' picker in the top bar, with its own fixed demo user whose name and initials appear in the top bar when that role is chosen.

### S05 · add · CAP-ADDRESS

When a move to another state is waiting for Tax Operations, the card offers an approve action only to Tax Operations. Acting as Advisor, Supervising Principal or Operations shows no approve button, only a note that the change waits for Tax Operations and to switch role in the top bar. An approval attempt from any other role is refused with a message naming the Tax Operations role.

### S06 · add · CAP-ADDRESS

Before a Tax Operations user approves a waiting move to another state, the system asks them to confirm. The confirmation states that the approval cannot be undone and what will happen once it is approved.

### S07 · add · CAP-ADDRESS

When Tax Operations approves a waiting move to another state, the new address becomes the client's effective mailing address and the change becomes effective. A confirming toast and notice are shown, and every step on the change card is shown as done with the Supervising Principal and the Tax Operations approver both named.

### S08 · add · CAP-ADDRESS

When Tax Operations approves a change, the approval and the effective step are added to the change history with who acted and when. Earlier history entries are never changed.

### S09 · modify · CAP-ADDRESS-B06

The system refuses an approval on a change that is not waiting for Tax Operations, with a clear message, and changes nothing.

### S10 · add · CAP-ADDRESS

When a move to another state is waiting for Tax Operations, Tax Operations can refuse it instead of approving it. Before the refusal is saved, the system asks them to confirm, stating that the refusal cannot be undone and what will happen.

### S11 · add · CAP-ADDRESS

When Tax Operations refuses a waiting change, the change is cancelled. The client's current address stays in effect and is not replaced, the card shows the change as cancelled with who refused it and when, and the change can no longer be approved or refused.

### S12 · add · CAP-ADDRESS

Only Tax Operations can refuse a waiting change. Other roles see no refusal action, and a refusal attempt on a change that is not waiting for Tax Operations is refused with a clear message and changes nothing.

### S13 · add · CAP-ADDRESS

When a change is refused, the refusal and the cancellation are added to the change history with who acted and when. Earlier history entries are never changed.

### S14 · modify · CAP-ADDRESS-B09

After a waiting change is cancelled, the client is no longer treated as having a change waiting for approval, and an advisor can submit a new address change for that client. While a change is waiting for approval, the client still cannot have another change submitted.

### S15 · modify · CAP-CLIENTS-B02, CAP-CLIENTS-B03

On the client list, a client whose move to another state is waiting for Tax Operations is still marked as having a change waiting for approval, worded so that it says a Tax Operations approval is still needed. The approval figure's note and the row's address change status both reflect this.
