---
requirement: REQ-1
title: Red Submit address change button
version: 1
basedOn:
  - CAP-ADDRESS
items:
  - id: S01
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system shows the Submit address change button in red on a client page
      for an Advisor who is filling in a new mailing address. The red colour
      stays while the button is disabled and busy during a submit.
  - id: S02
    change: add
    covers:
      - CAP-ADDRESS
    source: ai
    text: The system keeps the Submit address change button's wording, size and
      position, the submit behaviour, the hint, toast, notice and field errors,
      and the locked note shown to other roles unchanged. No other button on the
      client page changes colour.
---

# REQ-1: Red Submit address change button

Spec version 1.

### S01 · add · CAP-ADDRESS

The system shows the Submit address change button in red on a client page for an Advisor who is filling in a new mailing address. The red colour stays while the button is disabled and busy during a submit.

### S02 · add · CAP-ADDRESS

The system keeps the Submit address change button's wording, size and position, the submit behaviour, the hint, toast, notice and field errors, and the locked note shown to other roles unchanged. No other button on the client page changes colour.
