---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors propose client mailing address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.
sources:
  - server/api.ts
  - server/apiPlugin.ts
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
  - src/format.ts
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system makes a same-state address change effective immediately, without approval or flagged documents.
    criteria:
      - given: An Advisor has a client with no pending address change
        when: The Advisor submits a valid, different address in the client's current state
        then: The new address becomes effective immediately, the change has Effective status, and no tax documents or approval step are shown.
      - given: A same-state address change is submitted
        when: The change history is viewed
        then: It records the request and a system event stating that the address is effective.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - changeSteps
            - AddressChangeCard
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system holds an address change to another state for Supervising Principal approval and flags two tax documents.
    criteria:
      - given: An Advisor has a client with no pending address change
        when: The Advisor submits a valid address in another state
        then: The existing address remains effective, the change awaits Supervising Principal approval, and the state tax residency certification and state withholding election form are flagged.
      - given: A move to another state is submitted
        when: The change history is viewed
        then: It records the request and a system event sending it for approval.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
            - STATE_CHANGE_DOCUMENTS
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system makes a pending proposed address effective when the Supervising Principal approves it and appends history events.
    criteria:
      - given: A state-changing address request is awaiting approval
        when: A Supervising Principal approves it
        then: The proposed address becomes the client's effective address, the change becomes Effective, and approval and address-effective events are appended to its history.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
        - path: src/components/History.tsx
          symbols:
            - History
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: Only an Advisor can propose an address change, and the API checks the role before validating the proposed address.
    criteria:
      - given: The current actor is not an Advisor
        when: The actor opens the address-change form
        then: The form is replaced by a locked note explaining that only an Advisor can change the address.
      - given: A request has a valid non-Advisor actor and an invalid proposed address
        when: The request is submitted to the address-change API
        then: The API returns 403 rather than address field errors.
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
            - ROLE_LABELS
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: Only a Supervising Principal can approve a pending state-changing address request.
    criteria:
      - given: An address change is waiting for approval and the current actor is not a Supervising Principal
        when: The actor views the change
        then: The approval button is replaced by a locked note naming the required role.
      - given: An address change is waiting for approval
        when: A valid actor with another role submits an approval request
        then: The API returns 403 and does not approve the change.
      - given: An address change is waiting for approval
        when: The current actor is a Supervising Principal
        then: The change card offers the Approve address change button.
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
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses to approve an address change that is not waiting for approval.
    criteria:
      - given: An address change is already effective
        when: An approval is requested for it
        then: The API returns a conflict and does not apply another approval.
      - given: An address change is effective
        when: A user views its card
        then: The card does not show an approval action.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system validates proposed addresses, displays field errors, and saves nothing for invalid input.
    criteria:
      - given: An Advisor submits an address change
        when: Street or city is empty or exceeds its length limit, the state is not a supported US state or DC, or the ZIP is not exactly five digits
        then: The API returns 400 with field messages and saves no change.
      - given: A submitted address has multiple invalid fields
        when: The form receives the validation response
        then: It displays the first message for each affected field and moves focus to the first invalid control.
      - given: An otherwise valid address contains surrounding spaces or a lowercase state
        when: It is submitted
        then: The system trims the address fields and stores the state in uppercase.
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
            - proposeBodySchema
            - parse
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
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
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
    description: The system rejects a proposed address that matches the current address after normalizing case and spacing.
    criteria:
      - given: A client has a current mailing address and no pending change
        when: An Advisor submits the same street, city, state and ZIP with only case or whitespace differences
        then: The system returns a validation error saying that this is already the client's mailing address and saves no change.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one address change awaiting approval per client.
    criteria:
      - given: A client already has an address change awaiting approval
        when: An Advisor views the change form
        then: The form is replaced by a locked note until the pending request is approved.
      - given: A client already has an address change awaiting approval
        when: An Advisor submits another valid address change through the API
        then: The API returns 409 and saves no second change.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/address.ts
          symbols:
            - isPending
            - proposeAddressChange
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
    description: The system returns a client's address changes newest first and reports an unknown client.
    criteria:
      - given: A client has address change records
        when: A user opens the client or requests the client through the API
        then: The response contains the client and their address changes in reverse stored order, and the page displays the changes in that order.
      - given: A client ID does not exist
        when: The client is requested
        then: The API returns 404 and the page displays the error with a link back to clients.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The address form previews whether a change takes effect immediately or needs approval.
    criteria:
      - given: An Advisor can enter a change and has not selected a state
        when: The form is displayed
        then: It explains that a move to another state needs Supervising Principal approval.
      - given: An Advisor can enter a change
        when: The Advisor selects the current state
        then: The form says the change takes effect on submission.
      - given: An Advisor can enter a change
        when: The Advisor selects a different state
        then: The form identifies the state change and says approval is required before it takes effect.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - changesState
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: The system shows each address change with its status, progress, addresses, flagged documents and audit history.
    criteria:
      - given: A client has an address change
        when: A user views its card
        then: The card shows the change ID, requester and time, status, previous and proposed addresses, progress steps, any flagged documents, and history events in their stored order.
      - given: A client has no address changes
        when: A user views the address changes section
        then: The page shows an empty state instead of change cards.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms successful submissions and approvals and displays action errors without clearing entered address values.
    criteria:
      - given: An address change is submitted successfully
        when: The page updates
        then: It clears the address form, shows a toast and a page notice describing whether the change is effective or awaiting approval.
      - given: A pending change is approved successfully
        when: The page updates
        then: It shows a toast and a page notice confirming that the new address is effective.
      - given: An address submission fails
        when: The API returns an error
        then: The form retains its entered values and shows an error notice and any returned field messages.
      - given: An approval fails
        when: The API returns an error
        then: The change card shows an error notice.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
            - LIFETIME_MS
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The API maps domain errors to HTTP statuses and hides unexpected error details from callers.
    criteria:
      - given: An address request fails a domain rule
        when: The API returns the error
        then: It returns an error object with code and message, optional field messages, and status 400 for validation, 403 for forbidden, 404 for not found, or 409 for conflict.
      - given: An unexpected error occurs while handling an address request
        when: The API returns the error
        then: It logs the error and returns status 500 with a generic message.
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
    description: The HTTP server rejects unsupported, malformed or oversized request bodies before handling an address action.
    criteria:
      - given: A POST request targets an address action
        when: Its content type does not include application/json
        then: The server returns 415.
      - given: A POST request targets an address action with JSON content type
        when: Its body is malformed JSON or exceeds 100000 bytes
        then: The server returns 400 for malformed JSON or 413 for an oversized body.
    evidence:
      code:
        - path: server/apiPlugin.ts
          symbols:
            - apiPlugin
            - readJson
            - MAX_BODY_BYTES
            - METHODS_WITH_BODY
            - BodyTooLargeError
      tests: []
    provenance: inferred
---

# CAP-ADDRESS: Address changes

Advisors propose client mailing address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.

## Purpose

Advisors use this capability to update client mailing addresses. Supervising Principals review moves to another state before those addresses become effective.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without approval or flagged documents.

- **Given** An Advisor has a client with no pending address change, **when** The Advisor submits a valid, different address in the client's current state, **then** The new address becomes effective immediately, the change has Effective status, and no tax documents or approval step are shown..
- **Given** A same-state address change is submitted, **when** The change history is viewed, **then** It records the request and a system event stating that the address is effective..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `changeSteps`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B02: The system holds an address change to another state for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor has a client with no pending address change, **when** The Advisor submits a valid address in another state, **then** The existing address remains effective, the change awaits Supervising Principal approval, and the state tax residency certification and state withholding election form are flagged..
- **Given** A move to another state is submitted, **when** The change history is viewed, **then** It records the request and a system event sending it for approval..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes a pending proposed address effective when the Supervising Principal approves it and appends history events.

- **Given** A state-changing address request is awaiting approval, **when** A Supervising Principal approves it, **then** The proposed address becomes the client's effective address, the change becomes Effective, and approval and address-effective events are appended to its history..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: Only an Advisor can propose an address change, and the API checks the role before validating the proposed address.

- **Given** The current actor is not an Advisor, **when** The actor opens the address-change form, **then** The form is replaced by a locked note explaining that only an Advisor can change the address..
- **Given** A request has a valid non-Advisor actor and an invalid proposed address, **when** The request is submitted to the address-change API, **then** The API returns 403 rather than address field errors..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`, `readActor`, `proposeBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: Only a Supervising Principal can approve a pending state-changing address request.

- **Given** An address change is waiting for approval and the current actor is not a Supervising Principal, **when** The actor views the change, **then** The approval button is replaced by a locked note naming the required role..
- **Given** An address change is waiting for approval, **when** A valid actor with another role submits an approval request, **then** The API returns 403 and does not approve the change..
- **Given** An address change is waiting for approval, **when** The current actor is a Supervising Principal, **then** The change card offers the Approve address change button..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** An address change is already effective, **when** An approval is requested for it, **then** The API returns a conflict and does not apply another approval..
- **Given** An address change is effective, **when** A user views its card, **then** The card does not show an approval action..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `isPending`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/pages/ClientPage.tsx` (`AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates proposed addresses, displays field errors, and saves nothing for invalid input.

- **Given** An Advisor submits an address change, **when** Street or city is empty or exceeds its length limit, the state is not a supported US state or DC, or the ZIP is not exactly five digits, **then** The API returns 400 with field messages and saves no change..
- **Given** A submitted address has multiple invalid fields, **when** The form receives the validation response, **then** It displays the first message for each affected field and moves focus to the first invalid control..
- **Given** An otherwise valid address contains surrounding spaces or a lowercase state, **when** It is submitted, **then** The system trims the address fields and stores the state in uppercase..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`proposeBodySchema`, `parse`, `createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the current address after normalizing case and spacing.

- **Given** A client has a current mailing address and no pending change, **when** An Advisor submits the same street, city, state and ZIP with only case or whitespace differences, **then** The system returns a validation error saying that this is already the client's mailing address and saves no change..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one address change awaiting approval per client.

- **Given** A client already has an address change awaiting approval, **when** An Advisor views the change form, **then** The form is replaced by a locked note until the pending request is approved..
- **Given** A client already has an address change awaiting approval, **when** An Advisor submits another valid address change through the API, **then** The API returns 409 and saves no second change..

Code: `server/api.ts` (`createApi`), `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client's address changes newest first and reports an unknown client.

- **Given** A client has address change records, **when** A user opens the client or requests the client through the API, **then** The response contains the client and their address changes in reverse stored order, and the page displays the changes in that order..
- **Given** A client ID does not exist, **when** The client is requested, **then** The API returns 404 and the page displays the error with a link back to clients..

Code: `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`), `src/pages/ClientPage.tsx` (`ClientPage`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The address form previews whether a change takes effect immediately or needs approval.

- **Given** An Advisor can enter a change and has not selected a state, **when** The form is displayed, **then** It explains that a move to another state needs Supervising Principal approval..
- **Given** An Advisor can enter a change, **when** The Advisor selects the current state, **then** The form says the change takes effect on submission..
- **Given** An Advisor can enter a change, **when** The Advisor selects a different state, **then** The form identifies the state change and says approval is required before it takes effect..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: none yet

### CAP-ADDRESS-B12: The system shows each address change with its status, progress, addresses, flagged documents and audit history.

- **Given** A client has an address change, **when** A user views its card, **then** The card shows the change ID, requester and time, status, previous and proposed addresses, progress steps, any flagged documents, and history events in their stored order..
- **Given** A client has no address changes, **when** A user views the address changes section, **then** The page shows an empty state instead of change cards..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms successful submissions and approvals and displays action errors without clearing entered address values.

- **Given** An address change is submitted successfully, **when** The page updates, **then** It clears the address form, shows a toast and a page notice describing whether the change is effective or awaiting approval..
- **Given** A pending change is approved successfully, **when** The page updates, **then** It shows a toast and a page notice confirming that the new address is effective..
- **Given** An address submission fails, **when** The API returns an error, **then** The form retains its entered values and shows an error notice and any returned field messages..
- **Given** An approval fails, **when** The API returns an error, **then** The change card shows an error notice..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/api/client.ts` (`ApiError`, `request`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The API maps domain errors to HTTP statuses and hides unexpected error details from callers.

- **Given** An address request fails a domain rule, **when** The API returns the error, **then** It returns an error object with code and message, optional field messages, and status 400 for validation, 403 for forbidden, 404 for not found, or 409 for conflict..
- **Given** An unexpected error occurs while handling an address request, **when** The API returns the error, **then** It logs the error and returns status 500 with a generic message..

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B15: The HTTP server rejects unsupported, malformed or oversized request bodies before handling an address action.

- **Given** A POST request targets an address action, **when** Its content type does not include application/json, **then** The server returns 415..
- **Given** A POST request targets an address action with JSON content type, **when** Its body is malformed JSON or exceeds 100000 bytes, **then** The server returns 400 for malformed JSON or 413 for an oversized body..

Code: `server/apiPlugin.ts` (`apiPlugin`, `readJson`, `MAX_BODY_BYTES`, `METHODS_WITH_BODY`, `BodyTooLargeError`)

Tests: none yet

## Business rules

- Only an Advisor may propose an address change. Only a Supervising Principal may approve a pending state-changing address change.
- Street address and city are required and are limited to 100 and 60 characters respectively. The state must be a listed US state or DC; the ZIP must contain exactly five digits.
- Address fields are trimmed and the state is uppercased. State comparisons ignore case and surrounding spaces.
- An address matching the effective address after case and whitespace normalization is rejected.
- A client cannot have more than one change awaiting approval.
- A same-state change is effective immediately and has no flagged documents.
- A move to another state preserves the current effective address until approval and flags the state tax residency certification and state withholding election form.
- Approval makes the proposed address effective and appends approval and effective-address events to the change history.
- An address change that is not waiting for approval cannot be approved.

## Workflows

### Propose a mailing address change

1. As an Advisor, open a client with no address change awaiting approval.
2. Enter the street address, city, state and ZIP code; the form previews the approval route.
3. Submit the change and correct any errors shown.
4. For a same-state change, the new address becomes effective immediately.
5. For a state change, review the pending change and flagged documents while the current address remains effective.

### Approve a state-changing address request

1. As a Supervising Principal, open the client and review the pending change, its addresses, documents and history.
2. Select Approve address change.
3. The proposed address becomes effective and the change card and history update.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pendingChangeStatus when an address change awaits approval. |
| GET | `/api/clients/:id` | Returns a client and their address changes in reverse stored order; returns 404 for an unknown client. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress; an Advisor submits a change and receives the updated client view with status 201. |
| POST | `/api/address-changes/:id/approve` | Accepts actor; a Supervising Principal approves a pending change and receives the updated client view. |

## Security

- The API validates the submitted actor's name and role and enforces the required role for address actions.
- There is no login or authentication: the API trusts the actor name and role supplied in the request body, so the role checks are not an authentication boundary.

## Known issues

- The HTTP actor is caller-supplied, so a caller can claim the Advisor or Supervising Principal role and any valid nonempty actor name.
- The repository has no direct tests for the address-route preview, complete change-card rendering, approval of a non-pending change through HTTP, or HTTP body handling.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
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
- `src/format.ts`
- `src/pages/ClientPage.tsx`
