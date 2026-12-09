---
requirement: REQ-1
title: Changing a client's email address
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
    text: The system lets an Advisor set a client's email address on the client
      page, either for the first time or in place of the address on file.
  - id: S02
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system accepts only an email address in the usual form. For any other
      value it shows 'Enter a valid email address' next to the email field and
      saves nothing.
  - id: S03
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system asks the Advisor to confirm an email change before it is saved.
      The confirmation states which address will become the client's email.
  - id: S04
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system makes a confirmed email change take effect at once, with no
      approval step, and sends no message to the client.
  - id: S05
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system records each email change with the person who made it, the
      time, the old value and the new value. Records of email changes cannot be
      edited or removed afterwards.
  - id: S06
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The client page shows the history of the client's email changes, newest
      first.
  - id: S07
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets only an Advisor change or remove a client's email address.
      For any other role the client page shows a note that only an Advisor can
      change a client's email, and to switch role in the top bar.
  - id: S08
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system lets an Advisor remove the email address on file for a client.
      Before the removal is carried out, the system asks the Advisor to confirm,
      and the confirmation states that the client will be left with no email
      address.
  - id: S09
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: The system carries out an email removal at once, with no approval step,
      and sends no message to the client. It records the removal with the person
      who made it, the time and the removed value. Records of removals cannot be
      edited or removed afterwards, and they appear in the client's email
      history, newest first.
  - id: S10
    change: add
    covers:
      - CAP-CLIENTS
    source: ai
    text: After an email address is removed, the client page shows that the client
      has no email address, and the client list shows the same. A blank or the
      old address is not shown. An Advisor can add a new email address later.
  - id: S11
    change: modify
    covers:
      - CAP-CLIENTS-B08
    source: ai
    text: The client profile header shows the client's current email address, or
      that the client has no email address when none is on file.
  - id: S12
    change: modify
    covers:
      - CAP-CLIENTS-B03
    source: ai
    text: The client list row shows the client's current email address, or that the
      client has no email address when none is on file.
---

# REQ-1: Changing a client's email address

Spec version 1.

### S01 · add · CAP-CLIENTS

The system lets an Advisor set a client's email address on the client page, either for the first time or in place of the address on file.

### S02 · add · CAP-CLIENTS

The system accepts only an email address in the usual form. For any other value it shows 'Enter a valid email address' next to the email field and saves nothing.

### S03 · add · CAP-CLIENTS

The system asks the Advisor to confirm an email change before it is saved. The confirmation states which address will become the client's email.

### S04 · add · CAP-CLIENTS

The system makes a confirmed email change take effect at once, with no approval step, and sends no message to the client.

### S05 · add · CAP-CLIENTS

The system records each email change with the person who made it, the time, the old value and the new value. Records of email changes cannot be edited or removed afterwards.

### S06 · add · CAP-CLIENTS

The client page shows the history of the client's email changes, newest first.

### S07 · add · CAP-CLIENTS

The system lets only an Advisor change or remove a client's email address. For any other role the client page shows a note that only an Advisor can change a client's email, and to switch role in the top bar.

### S08 · add · CAP-CLIENTS

The system lets an Advisor remove the email address on file for a client. Before the removal is carried out, the system asks the Advisor to confirm, and the confirmation states that the client will be left with no email address.

### S09 · add · CAP-CLIENTS

The system carries out an email removal at once, with no approval step, and sends no message to the client. It records the removal with the person who made it, the time and the removed value. Records of removals cannot be edited or removed afterwards, and they appear in the client's email history, newest first.

### S10 · add · CAP-CLIENTS

After an email address is removed, the client page shows that the client has no email address, and the client list shows the same. A blank or the old address is not shown. An Advisor can add a new email address later.

### S11 · modify · CAP-CLIENTS-B08

The client profile header shows the client's current email address, or that the client has no email address when none is on file.

### S12 · modify · CAP-CLIENTS-B03

The client list row shows the client's current email address, or that the client has no email address when none is on file.
