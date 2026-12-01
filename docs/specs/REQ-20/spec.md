---
requirement: REQ-20
title: Tax approval
version: 1
basedOn:
  - CAP-ADDRESS
  - CAP-CLIENTS
  - CAP-ROLES
items:
  - id: S01
    change: modify
    covers:
      - CAP-ADDRESS-B07
    source: ai
    text: The system accepts an advisor's proposed address in another province.
  - id: S02
    change: modify
    covers:
      - CAP-ROLES-B01
      - CAP-ROLES-B07
    source: ai
    text: The system makes Tax Operations available as an acting role and accepts
      that role in API requests.
  - id: S03
    change: modify
    covers:
      - CAP-ADDRESS-B02
      - CAP-ADDRESS-B03
      - CAP-CLIENTS-B09
    source: ai
    text: The system keeps an inter-province address change pending after
      Supervising Principal approval, with the current address remaining
      effective while Tax Operations approval is outstanding.
  - id: S04
    change: modify
    covers:
      - CAP-ADDRESS-B03
      - CAP-ADDRESS-B05
    source: ai
    text: The system allows Tax Operations to approve an inter-province address
      change only after the Supervising Principal has approved it, and makes the
      proposed address effective after that approval.
  - id: S05
    change: modify
    covers:
      - CAP-ADDRESS-B05
    source: ai
    text: The system refuses an approval by a role other than the role whose
      approval is currently required.
  - id: S06
    change: modify
    covers:
      - CAP-ADDRESS-B03
    source: ai
    text: The system records each approval with the approver's identity and role in
      the address change history.
  - id: S07
    change: modify
    covers:
      - CAP-ADDRESS-B12
      - CAP-CLIENTS-B10
    source: ai
    text: The system shows on the client page who has approved an inter-province
      address change so far and which approval is still outstanding.
  - id: S08
    change: modify
    covers:
      - CAP-ADDRESS-B11
    source: ai
    text: The system tells the advisor before submission that an inter-province
      address change requires both Supervising Principal and Tax Operations
      approval.
  - id: S09
    change: modify
    covers:
      - CAP-ADDRESS-B09
    source: ai
    text: The system continues to treat an address change awaiting Tax Operations
      approval as pending when preventing another address change for the same
      client.
  - id: S10
    change: modify
    covers:
      - CAP-CLIENTS-B01
      - CAP-CLIENTS-B02
      - CAP-CLIENTS-B03
    source: ai
    text: The system shows an address change awaiting Tax Operations approval as
      pending in the client list and its approval summary.
---

# REQ-20: Tax approval

Spec version 1.

### S01 · modify · CAP-ADDRESS-B07

The system accepts an advisor's proposed address in another province.

### S02 · modify · CAP-ROLES-B01, CAP-ROLES-B07

The system makes Tax Operations available as an acting role and accepts that role in API requests.

### S03 · modify · CAP-ADDRESS-B02, CAP-ADDRESS-B03, CAP-CLIENTS-B09

The system keeps an inter-province address change pending after Supervising Principal approval, with the current address remaining effective while Tax Operations approval is outstanding.

### S04 · modify · CAP-ADDRESS-B03, CAP-ADDRESS-B05

The system allows Tax Operations to approve an inter-province address change only after the Supervising Principal has approved it, and makes the proposed address effective after that approval.

### S05 · modify · CAP-ADDRESS-B05

The system refuses an approval by a role other than the role whose approval is currently required.

### S06 · modify · CAP-ADDRESS-B03

The system records each approval with the approver's identity and role in the address change history.

### S07 · modify · CAP-ADDRESS-B12, CAP-CLIENTS-B10

The system shows on the client page who has approved an inter-province address change so far and which approval is still outstanding.

### S08 · modify · CAP-ADDRESS-B11

The system tells the advisor before submission that an inter-province address change requires both Supervising Principal and Tax Operations approval.

### S09 · modify · CAP-ADDRESS-B09

The system continues to treat an address change awaiting Tax Operations approval as pending when preventing another address change for the same client.

### S10 · modify · CAP-CLIENTS-B01, CAP-CLIENTS-B02, CAP-CLIENTS-B03

The system shows an address change awaiting Tax Operations approval as pending in the client list and its approval summary.
