---
requirement: REQ-2
title: Client contact details
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
items:
  - id: S01
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets an Advisor add a phone number to a client who has none, or
      correct the number on record, from the client page.
  - id: S02
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system accepts a phone number only when it has ten digits including an
      area code. A number equal to the one already on record is refused with the
      message 'already the client's phone number' beside the field, and the
      typed number stays in the field.
  - id: S03
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: Before a phone number change is saved, the system asks the advisor to
      confirm. The confirmation shows the number the change takes from and to,
      and says the old number cannot be recovered afterwards.
  - id: S04
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: When a role other than Advisor opens a client page, the phone number form
      is locked with a note to switch to Advisor in the top bar, as the address
      form is.
  - id: S05
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The API refuses a phone number change, a preferred contact change, or a
      note from any role other than Advisor with 403, and checks the role before
      it validates the input.
  - id: S06
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: A saved phone number change takes effect at once with no approval. The
      full number shows on the client page and in the client list.
  - id: S07
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: Each phone number change is recorded with who made it, when, the old value
      and the new value. The record cannot be edited or removed afterwards.
  - id: S08
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets an Advisor remove a client's phone number. Before removal
      is saved, the system asks for confirmation naming the number, and says the
      client will have no phone number afterwards and that this cannot be
      undone.
  - id: S09
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: A removed phone number takes effect at once with no approval. The client
      page then shows no phone number, and the client list no longer finds the
      client by that number.
  - id: S10
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: When a client's phone number is removed and their preferred way to be
      reached is phone, the preferred way is cleared to not set, and the client
      page says so.
  - id: S11
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets an Advisor choose how a client prefers to be reached
      (email, phone or post) and change that choice later. Phone is offered only
      when the client has a phone number on record, and email means the email
      already on the client record, so no address is typed.
  - id: S12
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: Everyone who can see a client reads the client's preferred way to be
      reached on the client page. Roles other than Advisor cannot change it.
  - id: S13
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: A preferred way to be reached change takes effect at once with no
      approval, and nothing is sent to the client. Each change is recorded with
      who made it, when, the old value and the new value, and the record cannot
      be edited or removed afterwards.
  - id: S14
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets an Advisor add a short note to a client. An empty note is
      refused with the message beside the field.
  - id: S15
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: Before a note is saved, the system asks the advisor to confirm. The
      confirmation says the note cannot be edited or removed once added.
  - id: S16
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The client page shows the client's notes newest first, each with who added
      it and when. Everyone who can see the client can read them.
  - id: S17
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: A note takes effect at once with no approval and nothing is sent to the
      client. Each note is recorded with who added it, when, and its text, and
      the record cannot be edited or removed afterwards.
  - id: S18
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The client page shows the client's phone number in full and their
      preferred way to be reached, readable by every role.
  - id: S19
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The client page shows a contact details history of every change to the
      phone number, the preferred way to be reached and notes, newest first.
      Each entry shows who made it and their role, when it happened, and what
      changed from and to, or the text of an added note. A removal shows the old
      number and that no number is on record now.
  - id: S20
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: Entries in the contact details history cannot be edited or removed by
      anyone. Every role can read it without needing a role. When nothing has
      changed, the section says so.
  - id: S21
    change: modify
    covers:
      - CAP-CLIENTS-B10
    source: ai
    text: The contact details history is a separate section from the address change
      history. The address change history on the client page keeps its current
      behavior.
  - id: S22
    change: modify
    covers:
      - CAP-CLIENTS-B04
    source: ai
    text: The client list filter also matches the phone number. Typed digits are
      compared with the number ignoring spaces and brackets, so '201555' and
      '(201) 555 0123' find the same client. The other filter fields keep
      working as they do today.
  - id: S23
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: Each client row in the client list shows the client's phone number in
      full. A client with no phone number shows nothing in that spot and is
      still found by name.
---

# REQ-2: Client contact details

Spec version 1.

### S01 · add · CAP-CLIENTS

The system lets an Advisor add a phone number to a client who has none, or correct the number on record, from the client page.

### S02 · add · CAP-CLIENTS

The system accepts a phone number only when it has ten digits including an area code. A number equal to the one already on record is refused with the message 'already the client's phone number' beside the field, and the typed number stays in the field.

### S03 · add · CAP-CLIENTS

Before a phone number change is saved, the system asks the advisor to confirm. The confirmation shows the number the change takes from and to, and says the old number cannot be recovered afterwards.

### S04 · add · CAP-CLIENTS

When a role other than Advisor opens a client page, the phone number form is locked with a note to switch to Advisor in the top bar, as the address form is.

### S05 · add · CAP-CLIENTS

The API refuses a phone number change, a preferred contact change, or a note from any role other than Advisor with 403, and checks the role before it validates the input.

### S06 · add · CAP-CLIENTS

A saved phone number change takes effect at once with no approval. The full number shows on the client page and in the client list.

### S07 · add · CAP-CLIENTS

Each phone number change is recorded with who made it, when, the old value and the new value. The record cannot be edited or removed afterwards.

### S08 · add · CAP-CLIENTS

The system lets an Advisor remove a client's phone number. Before removal is saved, the system asks for confirmation naming the number, and says the client will have no phone number afterwards and that this cannot be undone.

### S09 · add · CAP-CLIENTS

A removed phone number takes effect at once with no approval. The client page then shows no phone number, and the client list no longer finds the client by that number.

### S10 · add · CAP-CLIENTS

When a client's phone number is removed and their preferred way to be reached is phone, the preferred way is cleared to not set, and the client page says so.

### S11 · add · CAP-CLIENTS

The system lets an Advisor choose how a client prefers to be reached (email, phone or post) and change that choice later. Phone is offered only when the client has a phone number on record, and email means the email already on the client record, so no address is typed.

### S12 · add · CAP-CLIENTS

Everyone who can see a client reads the client's preferred way to be reached on the client page. Roles other than Advisor cannot change it.

### S13 · add · CAP-CLIENTS

A preferred way to be reached change takes effect at once with no approval, and nothing is sent to the client. Each change is recorded with who made it, when, the old value and the new value, and the record cannot be edited or removed afterwards.

### S14 · add · CAP-CLIENTS

The system lets an Advisor add a short note to a client. An empty note is refused with the message beside the field.

### S15 · add · CAP-CLIENTS

Before a note is saved, the system asks the advisor to confirm. The confirmation says the note cannot be edited or removed once added.

### S16 · add · CAP-CLIENTS

The client page shows the client's notes newest first, each with who added it and when. Everyone who can see the client can read them.

### S17 · add · CAP-CLIENTS

A note takes effect at once with no approval and nothing is sent to the client. Each note is recorded with who added it, when, and its text, and the record cannot be edited or removed afterwards.

### S18 · add · CAP-CLIENTS

The client page shows the client's phone number in full and their preferred way to be reached, readable by every role.

### S19 · add · CAP-CLIENTS

The client page shows a contact details history of every change to the phone number, the preferred way to be reached and notes, newest first. Each entry shows who made it and their role, when it happened, and what changed from and to, or the text of an added note. A removal shows the old number and that no number is on record now.

### S20 · add · CAP-CLIENTS

Entries in the contact details history cannot be edited or removed by anyone. Every role can read it without needing a role. When nothing has changed, the section says so.

### S21 · modify · CAP-CLIENTS-B10

The contact details history is a separate section from the address change history. The address change history on the client page keeps its current behavior.

### S22 · modify · CAP-CLIENTS-B04

The client list filter also matches the phone number. Typed digits are compared with the number ignoring spaces and brackets, so '201555' and '(201) 555 0123' find the same client. The other filter fields keep working as they do today.

### S23 · modify · CAP-CLIENTS-B03

Each client row in the client list shows the client's phone number in full. A client with no phone number shows nothing in that spot and is still found by name.
