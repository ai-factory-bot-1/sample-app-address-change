---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors propose client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.
sources:
  - server/api.ts
  - server/store.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/components/AddressFields.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/Notice.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/components/Toast.tsx
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system makes a same-state address change effective immediately, without approval or flagged documents.
    criteria:
      - given: An Advisor has a client with no pending address change
        when: The Advisor submits a valid, different address in the client's current state
        then: The new address becomes effective immediately, the change is marked Effective, no documents are flagged, and its progress has no approval step.
      - given: A same-state change is submitted
        when: The user views its history
        then: The history records the request and the system action making the address effective.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - changesState
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - changeSteps
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system holds an out-of-state move for Supervising Principal approval and flags two tax documents.
    criteria:
      - given: An Advisor has a client with no pending address change
        when: The Advisor submits a valid address in a different state
        then: The existing address remains effective and the change waits for Supervising Principal approval.
      - given: An out-of-state change has been submitted
        when: The user views the change
        then: The system flags State tax residency certification and State withholding election form and records that the change was sent for approval.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - changesState
            - proposeAddressChange
            - STATE_CHANGE_DOCUMENTS
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system makes a pending proposed address effective when the Supervising Principal approves it and appends history entries.
    criteria:
      - given: An out-of-state address change is waiting for approval
        when: A Supervising Principal approves it
        then: The proposed address becomes the client's effective address, the change is marked Effective, and Approved and Address effective entries are appended to its history.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - ClientPage
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: Only an Advisor can propose an address change; the API checks the role before validating the address.
    criteria:
      - given: The selected actor is not an Advisor
        when: The actor views the change form
        then: The system shows a locked note instead of the form.
      - given: A valid non-Advisor actor and an invalid proposed address
        when: The actor submits an address-change request through the API
        then: The system returns 403 rather than address validation errors.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - proposeBodySchema
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: Only a Supervising Principal can approve a pending address change.
    criteria:
      - given: An address change is waiting for approval
        when: A user acting as Supervising Principal views it
        then: The system offers the Approve address change button.
      - given: An address change is waiting for approval
        when: A user acting in another role views it or attempts approval through the API
        then: The page shows a locked note, and the API rejects the approval with 403.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approverRole
            - canApproveAddressChange
            - approveAddressChange
            - APPROVER_FOR_STATUS
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - approverLabel
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses to approve an address change that is not waiting for approval.
    criteria:
      - given: An address change is already effective
        when: A user attempts to approve it through the API
        then: The system returns a conflict and does not approve it again.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approverRole
            - approveAddressChange
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system validates proposed addresses, displays field errors, and saves nothing when validation fails.
    criteria:
      - given: An Advisor submits an address change
        when: The street or city is blank or too long, the state is not an accepted US state or DC code, or the ZIP is not exactly five digits
        then: The system rejects the submission and returns the first validation message for each invalid field.
      - given: An Advisor submits an invalid address in the form
        when: The API returns field errors
        then: The form displays the errors beside their fields, focuses the first invalid field, and no change is saved.
      - given: A valid address has surrounding spaces or a lowercase state code
        when: The address is submitted
        then: The system trims its fields and stores the state code in uppercase.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - addressSchema
            - US_STATES
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: server/api.ts
          symbols:
            - parse
            - proposeBodySchema
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
        - path: src/components/Field.tsx
          symbols:
            - Field
            - describedBy
            - useFocusFirstError
        - path: server/store.ts
          symbols:
            - JsonStore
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
  - id: CAP-ADDRESS-B08
    description: The system rejects a proposed address that matches the current address, ignoring case and extra spaces.
    criteria:
      - given: A client has an effective mailing address and no pending change
        when: An Advisor proposes the same address with only case or whitespace differences
        then: The system rejects the request as already being the client's mailing address.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one address change waiting for approval per client.
    criteria:
      - given: A client has a change waiting for approval
        when: An Advisor views the address-change form
        then: The system shows a locked note explaining that another change can be requested after approval.
      - given: A client has a change waiting for approval
        when: An Advisor submits another address change through the API
        then: The system returns 409 and does not save the second change.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - isPending
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
      tests:
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The system returns a client's address changes newest first and returns 404 for an unknown client.
    criteria:
      - given: A client has address changes
        when: The client is retrieved
        then: The response includes the client and their address changes in reverse insertion order, newest first.
      - given: A client ID does not exist
        when: The client is retrieved or an address change is submitted for it
        then: The system returns 404.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/api/client.ts
          symbols:
            - api
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The system previews whether a proposed address change takes effect immediately or waits for approval.
    criteria:
      - given: An Advisor can submit an address change
        when: No proposed state is selected
        then: The form explains that a move to another state needs Supervising Principal approval.
      - given: An Advisor selects a proposed state
        when: The state matches or differs from the current state
        then: The form states respectively that the change takes effect on submission or waits for approval.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - changesState
      tests:
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: The system displays each address change with its status, progress, addresses, flagged documents and audit history.
    criteria:
      - given: A client has address changes
        when: The user views the client page
        then: Each change appears in a named card with its requester, request time, status, progress, previous and proposed addresses, flagged documents when present, and history.
      - given: A change has audit events
        when: The user views its history
        then: Events appear oldest first with action, time, detail and actor or system attribution.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Steps.tsx
          symbols:
            - Steps
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AuditEvent
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms successful submissions and approvals and shows action errors without clearing the form.
    criteria:
      - given: An address change submission or approval succeeds
        when: The client page updates
        then: The system shows a confirmation toast and a page notice describing the outcome.
      - given: An address-change submission fails
        when: The API returns an error
        then: The system shows an error notice and retains the entered address for correction.
      - given: An address-change approval fails
        when: The API returns an error
        then: The system shows an error notice on the change card.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The API maps domain errors to HTTP statuses and returns a generic message for unexpected failures.
    criteria:
      - given: An address request encounters a validation, forbidden, not-found or conflict domain error
        when: The API responds
        then: It returns respectively 400, 403, 404 or 409 with an error code and message, including field messages when present.
      - given: An address request encounters an unexpected error
        when: The API responds
        then: It returns 500 with an INTERNAL code and a generic retry message.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/api/contract.ts
          symbols:
            - ApiErrorBody
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
    provenance: inferred
  - id: CAP-ADDRESS-B15
    description: The system returns 404 when an address change to approve does not exist.
    criteria:
      - given: An address-change ID does not exist
        when: A user submits an approval request for it
        then: The API returns 404 with an address-change-not-found message.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
      tests: []
    provenance: inferred
---

# CAP-ADDRESS: Address changes

Advisors propose client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.

## Purpose

Advisors use this capability to update clients' mailing addresses. Supervising Principals review moves between states before the new address takes effect.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without approval or flagged documents.

- **Given** An Advisor has a client with no pending address change, **when** The Advisor submits a valid, different address in the client's current state, **then** The new address becomes effective immediately, the change is marked Effective, no documents are flagged, and its progress has no approval step..
- **Given** A same-state change is submitted, **when** The user views its history, **then** The history records the request and the system action making the address effective..

Code: `src/domain/address.ts` (`changesState`, `proposeAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `changeSteps`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds an out-of-state move for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor has a client with no pending address change, **when** The Advisor submits a valid address in a different state, **then** The existing address remains effective and the change waits for Supervising Principal approval..
- **Given** An out-of-state change has been submitted, **when** The user views the change, **then** The system flags State tax residency certification and State withholding election form and records that the change was sent for approval..

Code: `src/domain/address.ts` (`changesState`, `proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes a pending proposed address effective when the Supervising Principal approves it and appends history entries.

- **Given** An out-of-state address change is waiting for approval, **when** A Supervising Principal approves it, **then** The proposed address becomes the client's effective address, the change is marked Effective, and Approved and Address effective entries are appended to its history..

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `ClientPage`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: Only an Advisor can propose an address change; the API checks the role before validating the address.

- **Given** The selected actor is not an Advisor, **when** The actor views the change form, **then** The system shows a locked note instead of the form..
- **Given** A valid non-Advisor actor and an invalid proposed address, **when** The actor submits an address-change request through the API, **then** The system returns 403 rather than address validation errors..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`, `readActor`, `proposeBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: Only a Supervising Principal can approve a pending address change.

- **Given** An address change is waiting for approval, **when** A user acting as Supervising Principal views it, **then** The system offers the Approve address change button..
- **Given** An address change is waiting for approval, **when** A user acting in another role views it or attempts approval through the API, **then** The page shows a locked note, and the API rejects the approval with 403..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** An address change is already effective, **when** A user attempts to approve it through the API, **then** The system returns a conflict and does not approve it again..

Code: `src/domain/address.ts` (`approverRole`, `approveAddressChange`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates proposed addresses, displays field errors, and saves nothing when validation fails.

- **Given** An Advisor submits an address change, **when** The street or city is blank or too long, the state is not an accepted US state or DC code, or the ZIP is not exactly five digits, **then** The system rejects the submission and returns the first validation message for each invalid field..
- **Given** An Advisor submits an invalid address in the form, **when** The API returns field errors, **then** The form displays the errors beside their fields, focuses the first invalid field, and no change is saved..
- **Given** A valid address has surrounding spaces or a lowercase state code, **when** The address is submitted, **then** The system trims its fields and stores the state code in uppercase..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`parse`, `proposeBodySchema`, `createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the current address, ignoring case and extra spaces.

- **Given** A client has an effective mailing address and no pending change, **when** An Advisor proposes the same address with only case or whitespace differences, **then** The system rejects the request as already being the client's mailing address..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one address change waiting for approval per client.

- **Given** A client has a change waiting for approval, **when** An Advisor views the address-change form, **then** The system shows a locked note explaining that another change can be requested after approval..
- **Given** A client has a change waiting for approval, **when** An Advisor submits another address change through the API, **then** The system returns 409 and does not save the second change..

Code: `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client's address changes newest first and returns 404 for an unknown client.

- **Given** A client has address changes, **when** The client is retrieved, **then** The response includes the client and their address changes in reverse insertion order, newest first..
- **Given** A client ID does not exist, **when** The client is retrieved or an address change is submitted for it, **then** The system returns 404..

Code: `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system previews whether a proposed address change takes effect immediately or waits for approval.

- **Given** An Advisor can submit an address change, **when** No proposed state is selected, **then** The form explains that a move to another state needs Supervising Principal approval..
- **Given** An Advisor selects a proposed state, **when** The state matches or differs from the current state, **then** The form states respectively that the change takes effect on submission or waits for approval..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B12: The system displays each address change with its status, progress, addresses, flagged documents and audit history.

- **Given** A client has address changes, **when** The user views the client page, **then** Each change appears in a named card with its requester, request time, status, progress, previous and proposed addresses, flagged documents when present, and history..
- **Given** A change has audit events, **when** The user views its history, **then** Events appear oldest first with action, time, detail and actor or system attribution..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/domain/types.ts` (`AddressChange`, `AuditEvent`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms successful submissions and approvals and shows action errors without clearing the form.

- **Given** An address change submission or approval succeeds, **when** The client page updates, **then** The system shows a confirmation toast and a page notice describing the outcome..
- **Given** An address-change submission fails, **when** The API returns an error, **then** The system shows an error notice and retains the entered address for correction..
- **Given** An address-change approval fails, **when** The API returns an error, **then** The system shows an error notice on the change card..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The API maps domain errors to HTTP statuses and returns a generic message for unexpected failures.

- **Given** An address request encounters a validation, forbidden, not-found or conflict domain error, **when** The API responds, **then** It returns respectively 400, 403, 404 or 409 with an error code and message, including field messages when present..
- **Given** An address request encounters an unexpected error, **when** The API responds, **then** It returns 500 with an INTERNAL code and a generic retry message..

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B15: The system returns 404 when an address change to approve does not exist.

- **Given** An address-change ID does not exist, **when** A user submits an approval request for it, **then** The API returns 404 with an address-change-not-found message..

Code: `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

## Business rules

- Only Advisors propose address changes. Only Supervising Principals approve pending state changes.
- Street is required and limited to 100 characters; city is required and limited to 60 characters. State must be an accepted two-letter US state or DC code, and ZIP must contain exactly five digits.
- State comparisons ignore surrounding spaces and case. Complete-address comparisons also collapse repeated whitespace.
- A different address in the same state becomes effective immediately, with no flagged documents or approval step.
- A move to another state leaves the existing address effective until approval and flags State tax residency certification and State withholding election form.
- A client cannot have a second address change while another is waiting for approval.
- A change already effective cannot be approved again. A proposed address matching the effective address is rejected.
- Address-change requests and subsequent system and approval actions are recorded in the change history.

## Workflows

### Propose an address change

1. Act as an Advisor and open a client with no change awaiting approval.
2. Enter the new street, city, state and ZIP; review the form's immediate-effect or approval hint.
3. Submit the change and correct any displayed errors.
4. For a same-state change, see the new effective address. For a state change, see the pending change and flagged documents while the existing address remains effective.

### Approve a state change

1. Open the client with a pending state change and act as Supervising Principal.
2. Review the old and proposed addresses, flagged documents, progress and history.
3. Approve the change and see the new effective address and appended history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns the client and their address changes, newest first; returns 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress; an Advisor proposes a change and receives the updated client view. |
| POST | `/api/address-changes/:id/approve` | Accepts actor; a Supervising Principal approves a pending change and receives the updated client view. |

## Security

- The API validates the supplied actor's name and role and enforces role checks for address proposals and approvals.
- There is no login in this sample app. The API accepts the actor supplied in the request body rather than authenticating that actor.

## Known issues

- Tax documents are represented as flagged document names; the address-change code does not create or update the documents.
- Role enforcement relies on the caller-supplied actor, so it is not an authentication boundary.

## Sources

- `server/api.ts`
- `server/store.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/components/AddressFields.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Notice.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/components/Toast.tsx`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/pages/ClientPage.tsx`
