---
id: CAP-ADDRESS
title: Address changes
description: An advisor changes a client's mailing address. A same-state change is effective immediately; a move to another state flags two tax documents and waits for Supervising Principal approval.
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system accepts only a complete US address with a known state and a 5-digit ZIP code, and shows an error next to each invalid field.
    criteria:
      - given: an advisor on a client's page
        when: they submit the address change form with every field empty
        then: the form shows "Enter the street address" and "Enter a 5-digit ZIP code" next to the matching fields, and nothing is saved
      - given: an address with the state "nj"
        when: it is validated
        then: it is accepted and the state is stored as "NJ"
      - given: an address with an unknown state or a ZIP code that is not 5 digits
        when: it is validated
        then: it is rejected with "Choose a US state" or "Enter a 5-digit ZIP code"
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [addressSchema, US_STATES]
        - path: server/api.ts
          symbols: [parse]
        - path: src/components/AddressFields.tsx
          symbols: [AddressFields]
      tests:
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system makes a same-state address change effective immediately.
    criteria:
      - given: a client whose mailing address is in New Jersey
        when: an advisor submits a new address that is also in New Jersey
        then: the new address is effective at once, the change has status EFFECTIVE, and nothing is waiting for approval
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [proposeAddressChange, changesState]
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system holds a move to another state for Supervising Principal approval and flags two state tax documents for the reviewer.
    criteria:
      - given: a client whose mailing address is in New Jersey
        when: an advisor submits a new address in New York
        then: the change has status PENDING_PRINCIPAL_APPROVAL, the current address stays in effect, and "State tax residency certification" and "State withholding election form" are flagged
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [proposeAddressChange, STATE_CHANGE_DOCUMENTS, approverRole]
        - path: src/pages/ClientPage.tsx
          symbols: [AddressChangeCard, changeSteps]
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system makes a pending state change effective when the Supervising Principal approves it.
    criteria:
      - given: an address change waiting for Supervising Principal approval
        when: the Supervising Principal selects "Approve address change"
        then: the proposed address becomes the client's effective address and the change has status EFFECTIVE
      - given: an address change that is already effective
        when: anyone tries to approve it
        then: the request is refused with CONFLICT
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [approveAddressChange, canApproveAddressChange, isPending]
        - path: server/api.ts
          symbols: [createApi]
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system lets only an Advisor propose an address change and only a Supervising Principal approve one.
    criteria:
      - given: a user acting as Operations
        when: they submit an address change
        then: the API responds with 403 FORBIDDEN, checked before the address is validated
      - given: a user acting as an Advisor
        when: they try to approve a pending address change
        then: the API responds with 403 FORBIDDEN
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols: [requireRole]
        - path: src/domain/address.ts
          symbols: [proposeAddressChange, approveAddressChange]
        - path: server/api.ts
          symbols: [createApi, readActor]
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses a second address change while one is waiting for approval, and refuses a change to the address the client already has.
    criteria:
      - given: a client with an address change waiting for approval
        when: an advisor submits another address change
        then: the API responds with 409 CONFLICT
      - given: a client's current mailing address
        when: an advisor submits the same address, ignoring case and spacing
        then: it is rejected with "This is already the client's mailing address."
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [proposeAddressChange, sameAddress]
      tests:
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system records every step of an address change in the change's history with who, role and time.
    criteria:
      - given: an advisor requests a move to another state
        when: the Supervising Principal approves it
        then: the history shows "Address change requested", "Sent for approval", "Approved" and "Address effective", each with name, role and time, and no past entry is changed
    evidence:
      code:
        - path: src/domain/address.ts
          symbols: [proposeAddressChange, approveAddressChange]
        - path: src/domain/types.ts
          symbols: [AuditEvent, AddressChange]
        - path: src/components/History.tsx
          symbols: [History]
      tests: []
    provenance: inferred
---

# Address changes

An advisor changes a client's mailing address. A same-state change is effective immediately; a move to another state flags two tax documents and waits for Supervising Principal approval.

## CAP-ADDRESS-B01: The system accepts only a complete US address with a known state and a 5-digit ZIP code, and shows an error next to each invalid field

- **Given** an advisor on a client's page **When** they submit the address change form with every field empty **Then** the form shows "Enter the street address" and "Enter a 5-digit ZIP code" next to the matching fields, and nothing is saved
- **Given** an address with the state "nj" **When** it is validated **Then** it is accepted and the state is stored as "NJ"
- **Given** an address with an unknown state or a ZIP code that is not 5 digits **When** it is validated **Then** it is rejected with "Choose a US state" or "Enter a 5-digit ZIP code"

Evidence: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `server/api.ts` (`parse`), `src/components/AddressFields.tsx` (`AddressFields`). Tests: `src/domain/address.test.ts`, `server/api.test.ts`, `src/App.test.tsx`. Provenance: inferred.

## CAP-ADDRESS-B02: The system makes a same-state address change effective immediately

- **Given** a client whose mailing address is in New Jersey **When** an advisor submits a new address that is also in New Jersey **Then** the new address is effective at once, the change has status EFFECTIVE, and nothing is waiting for approval

Evidence: `src/domain/address.ts` (`proposeAddressChange`, `changesState`). Tests: `src/domain/address.test.ts`, `server/api.test.ts`. Provenance: inferred.

## CAP-ADDRESS-B03: The system holds a move to another state for Supervising Principal approval and flags two state tax documents for the reviewer

- **Given** a client whose mailing address is in New Jersey **When** an advisor submits a new address in New York **Then** the change has status PENDING_PRINCIPAL_APPROVAL, the current address stays in effect, and "State tax residency certification" and "State withholding election form" are flagged

Evidence: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `approverRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`). Tests: `src/domain/address.test.ts`, `server/api.test.ts`, `src/App.test.tsx`. Provenance: inferred.

## CAP-ADDRESS-B04: The system makes a pending state change effective when the Supervising Principal approves it

- **Given** an address change waiting for Supervising Principal approval **When** the Supervising Principal selects "Approve address change" **Then** the proposed address becomes the client's effective address and the change has status EFFECTIVE
- **Given** an address change that is already effective **When** anyone tries to approve it **Then** the request is refused with CONFLICT

Evidence: `src/domain/address.ts` (`approveAddressChange`, `canApproveAddressChange`, `isPending`), `server/api.ts` (`createApi`). Tests: `src/domain/address.test.ts`, `src/App.test.tsx`. Provenance: inferred.

## CAP-ADDRESS-B05: The system lets only an Advisor propose an address change and only a Supervising Principal approve one

- **Given** a user acting as Operations **When** they submit an address change **Then** the API responds with 403 FORBIDDEN, checked before the address is validated
- **Given** a user acting as an Advisor **When** they try to approve a pending address change **Then** the API responds with 403 FORBIDDEN

Evidence: `src/domain/roles.ts` (`requireRole`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `server/api.ts` (`createApi`, `readActor`). Tests: `src/domain/address.test.ts`, `server/api.test.ts`. Provenance: inferred.

## CAP-ADDRESS-B06: The system refuses a second address change while one is waiting for approval, and refuses a change to the address the client already has

- **Given** a client with an address change waiting for approval **When** an advisor submits another address change **Then** the API responds with 409 CONFLICT
- **Given** a client's current mailing address **When** an advisor submits the same address, ignoring case and spacing **Then** it is rejected with "This is already the client's mailing address."

Evidence: `src/domain/address.ts` (`proposeAddressChange`, `sameAddress`). Tests: `src/domain/address.test.ts`, `server/api.test.ts`. Provenance: inferred.

## CAP-ADDRESS-B07: The system records every step of an address change in the change's history with who, role and time

- **Given** an advisor requests a move to another state **When** the Supervising Principal approves it **Then** the history shows "Address change requested", "Sent for approval", "Approved" and "Address effective", each with name, role and time, and no past entry is changed

Evidence: `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/types.ts` (`AuditEvent`, `AddressChange`), `src/components/History.tsx` (`History`). Tests: none. Provenance: inferred.
