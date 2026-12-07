---
requirement: REQ-25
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
      - CAP-ADDRESS-B03
    source: ai
    text: The system keeps an out-of-state address change waiting after the
      Supervising Principal approves it, and makes the proposed address the
      client's effective address only once Tax Operations has also approved it.
  - id: S02
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system appends an entry for the Supervising Principal approval and
      another for the Tax Operations approval to the change history, each
      recording the approver's name, role and time, and leaves the earlier
      entries unchanged.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B05
      - CAP-ROLES-B06
    source: ai
    text: The system accepts an approval of an out-of-state address change only from
      a Supervising Principal at the first stage and only from Tax Operations at
      the second stage, refuses an approval from any other role with an error
      that names the role awaited, and shows the approve control on the change
      card only to the role whose approval is due at that stage.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B15
    source: ai
    text: The system refuses a Tax Operations approval when the acting user has the
      same name as the Supervising Principal who approved the change, and leaves
      the change waiting for Tax Operations.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows an out-of-state change card with a Supervising Principal
      approval step and a Tax Operations approval step marked done, current or
      upcoming, a status badge that reads as awaiting approval at the first
      stage and as awaiting Tax Operations at the second, and the name of each
      approver once that approval has been recorded.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that a move to another
      state needs approval first by a Supervising Principal and then by Tax
      Operations before it takes effect.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B13
    source: ai
    text: The system confirms a Supervising Principal approval by saying that Tax
      Operations approval is still required before the new address is effective,
      and confirms the Tax Operations approval by saying that the new address is
      effective.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B01
    source: ai
    text: The system keeps same-state address changes taking effect immediately,
      with no approval step and no flagged documents.
  - id: S09
    change: modify
    covers:
      - CAP-CLIENTS-B01
    source: ai
    text: The system reports a client in the client list as having a pending change
      with the Tax Operations stage once the Supervising Principal has approved
      the client's out-of-state change.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B02
    source: ai
    text: The system counts a change awaiting Tax Operations in the client list
      summary and notes that the work is with Tax Operations, or that it is
      waiting for the acting user when the user acts as Tax Operations.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The system shows a client whose change awaits the second approval as
      needing a person and labels its address change column as awaiting Tax
      Operations.
  - id: S12
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B05
    source: ai
    text: The system offers Tax Operations in the acting-as picker, with its own
      fixed demo user shown in the top bar.
  - id: S13
    change: modify
    covers:
      - CAP-ROLES-B07
    source: ai
    text: The system accepts a request whose actor has the Tax Operations role as a
      valid actor.
---

# REQ-25: Tax Operations must also approve out-of-state address changes

Spec version 1.

### S01 · modify · CAP-ADDRESS-B03

The system keeps an out-of-state address change waiting after the Supervising Principal approves it, and makes the proposed address the client's effective address only once Tax Operations has also approved it.

### S02 · modify · CAP-ADDRESS-B03

The system appends an entry for the Supervising Principal approval and another for the Tax Operations approval to the change history, each recording the approver's name, role and time, and leaves the earlier entries unchanged.

### S03 · modify · CAP-ADDRESS-B05, CAP-ROLES-B06

The system accepts an approval of an out-of-state address change only from a Supervising Principal at the first stage and only from Tax Operations at the second stage, refuses an approval from any other role with an error that names the role awaited, and shows the approve control on the change card only to the role whose approval is due at that stage.

### S04 · modify · CAP-ADDRESS-B15

The system refuses a Tax Operations approval when the acting user has the same name as the Supervising Principal who approved the change, and leaves the change waiting for Tax Operations.

### S05 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows an out-of-state change card with a Supervising Principal approval step and a Tax Operations approval step marked done, current or upcoming, a status badge that reads as awaiting approval at the first stage and as awaiting Tax Operations at the second, and the name of each approver once that approval has been recorded.

### S06 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that a move to another state needs approval first by a Supervising Principal and then by Tax Operations before it takes effect.

### S07 · modify · CAP-ADDRESS-B13

The system confirms a Supervising Principal approval by saying that Tax Operations approval is still required before the new address is effective, and confirms the Tax Operations approval by saying that the new address is effective.

### S08 · modify · CAP-ADDRESS-B01

The system keeps same-state address changes taking effect immediately, with no approval step and no flagged documents.

### S09 · modify · CAP-CLIENTS-B01

The system reports a client in the client list as having a pending change with the Tax Operations stage once the Supervising Principal has approved the client's out-of-state change.

### S10 · modify · CAP-CLIENTS-B02

The system counts a change awaiting Tax Operations in the client list summary and notes that the work is with Tax Operations, or that it is waiting for the acting user when the user acts as Tax Operations.

### S11 · modify · CAP-CLIENTS-B03

The system shows a client whose change awaits the second approval as needing a person and labels its address change column as awaiting Tax Operations.

### S12 · modify · CAP-ROLES-B01, CAP-ROLES-B05

The system offers Tax Operations in the acting-as picker, with its own fixed demo user shown in the top bar.

### S13 · modify · CAP-ROLES-B07

The system accepts a request whose actor has the Tax Operations role as a valid actor.
