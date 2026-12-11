---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors request mailing address changes. Same-state changes take effect immediately; moves to another state require Supervising Principal approval.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/components/Toast.tsx
  - src/domain/accountOpening.ts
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
      - given: An Advisor has a valid new address in the client's current state and no change is pending
        when: The Advisor submits the change
        then: The new address becomes effective immediately, the change is marked Effective, and no tax documents or approval step are shown.
      - given: A same-state change is submitted
        when: The user views its history
        then: The history records the request and the system making the address effective.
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
            - AddressChangeCard
            - changeSteps
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system holds a move to another state for Supervising Principal approval and flags two tax documents.
    criteria:
      - given: An Advisor has a valid address in a different state and no change is pending
        when: The Advisor submits the change
        then: The existing address remains effective and the change waits for Supervising Principal approval.
      - given: A state-to-state change is submitted
        when: The user views the change
        then: The system flags State tax residency certification and State withholding election form as potentially affected documents.
      - given: A state-to-state change is pending
        when: The client list is requested
        then: The client's summary includes the pending change status.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - STATE_CHANGE_DOCUMENTS
            - isPending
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
    description: The system makes a pending proposed address effective when a Supervising Principal approves it and adds approval events to its history.
    criteria:
      - given: A state-to-state address change is waiting for approval
        when: A Supervising Principal approves it
        then: The proposed address becomes the client's effective address and the change is marked Effective.
      - given: A pending change is approved
        when: The user views its history
        then: The existing history remains and Approved and Address effective events are appended.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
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
    description: The system permits only an Advisor to propose an address change and checks the role before validating the proposed address.
    criteria:
      - given: The user is acting as a role other than Advisor
        when: The user opens the address-change form
        then: A locked note says only an Advisor can change the address.
      - given: A valid non-Advisor actor submits a proposal with an invalid address
        when: The API processes the request
        then: It returns 403 rather than address validation errors.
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
    description: The system permits only a Supervising Principal to approve a pending address change.
    criteria:
      - given: A state-to-state change is pending
        when: A Supervising Principal views the change
        then: The approval button is available.
      - given: A state-to-state change is pending and the user acts as another role
        when: The user views the change or submits an approval through the API
        then: The page shows a locked note, and the API refuses the approval with 403.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approverRole
            - canApproveAddressChange
            - approveAddressChange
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
    description: The system refuses to approve an address change that is no longer waiting for approval.
    criteria:
      - given: An address change is already effective
        when: An approval is requested for it
        then: The system returns a conflict and does not approve it again.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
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
    description: The system validates the proposed address, displays field errors, and saves nothing for invalid input.
    criteria:
      - given: An Advisor submits an address
        when: The street or city is blank or exceeds its limit, the state is not a supported US state or DC, or the ZIP is not exactly five digits
        then: The system rejects the address and returns field-level messages; it saves no change.
      - given: An Advisor submits invalid address fields in the form
        when: The API returns field errors
        then: The form shows the first message for each affected field and focuses the first invalid field.
      - given: An address has a supported state code in lowercase or with surrounding spaces
        when: The system validates it
        then: The state is trimmed and stored in uppercase.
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
            - createApi
            - parse
            - proposeBodySchema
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
    description: The system rejects a proposed address that matches the current address after case and whitespace normalization.
    criteria:
      - given: The proposed street, city, state and ZIP match the current address when case and extra whitespace are ignored
        when: An Advisor submits the proposal
        then: The system rejects it as already being the client's mailing address.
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
    description: The system allows at most one pending address change per client.
    criteria:
      - given: A client has an address change waiting for approval
        when: An Advisor opens the change form
        then: The form is replaced with a note that another change can be requested after approval.
      - given: A client has an address change waiting for approval
        when: Another address change is submitted through the API
        then: The API returns 409 and does not save the second change.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - isPending
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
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
    description: The system returns a client with address changes in newest-first order and returns 404 for an unknown client.
    criteria:
      - given: A client exists with address changes
        when: The client detail is requested
        then: The response includes the client and their changes in reverse insertion order.
      - given: A client ID does not exist
        when: The client detail is requested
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
        - path: src/components/PageState.tsx
          symbols:
            - PageError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The system tells the Advisor before submission whether a proposed state change requires approval.
    criteria:
      - given: An Advisor is entering a new mailing address
        when: No state is selected
        then: The form explains that a move to another state requires Supervising Principal approval.
      - given: An Advisor selects a state for the new address
        when: The selected state matches or differs from the current state
        then: The form says respectively that the change takes effect on submission or waits for approval.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - changesState
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
      tests:
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: The system shows each address change with its status, progress, addresses, flagged documents and history.
    criteria:
      - given: A client has address changes
        when: The user opens the client page
        then: Each change has a card showing its ID, requester, request time, status, old and proposed addresses, progress and history; flagged documents appear when present.
      - given: A change is waiting for approval
        when: The user views its progress
        then: Principal approval is the current step and the address becoming effective is an upcoming step.
      - given: A client has no address changes
        when: The user opens the client page
        then: The page shows an empty address-change history.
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
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms successful address actions and displays errors without clearing an unsuccessful proposal.
    criteria:
      - given: An address change submission or approval succeeds
        when: The client page updates
        then: The page displays an outcome notice and a confirmation toast.
      - given: An Advisor submits an address change and the API returns an error
        when: The response is shown
        then: The page shows an error notice and retains the entered address; field messages appear when supplied.
      - given: An approval request fails
        when: The response is shown
        then: The change card displays an error notice.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
            - request
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The system maps domain errors to HTTP statuses and returns a generic message for unexpected failures.
    criteria:
      - given: An address API request causes a validation, forbidden, not-found or conflict domain error
        when: The API returns the error
        then: It responds with status 400, 403, 404 or 409 respectively and includes the error code, message and any field errors.
      - given: An unexpected error occurs while handling an address API request
        when: The API returns the error
        then: It responds with status 500 and a generic message rather than the underlying error.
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
      - given: An address change ID does not exist
        when: An approval is requested for that ID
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

Advisors request mailing address changes. Same-state changes take effect immediately; moves to another state require Supervising Principal approval.

## Purpose

Advisors use this capability to update a client's mailing address. Supervising Principals review state-to-state moves before the new address takes effect.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without approval or flagged documents.

- **Given** An Advisor has a valid new address in the client's current state and no change is pending, **when** The Advisor submits the change, **then** The new address becomes effective immediately, the change is marked Effective, and no tax documents or approval step are shown..
- **Given** A same-state change is submitted, **when** The user views its history, **then** The history records the request and the system making the address effective..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`, `changeSteps`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor has a valid address in a different state and no change is pending, **when** The Advisor submits the change, **then** The existing address remains effective and the change waits for Supervising Principal approval..
- **Given** A state-to-state change is submitted, **when** The user views the change, **then** The system flags State tax residency certification and State withholding election form as potentially affected documents..
- **Given** A state-to-state change is pending, **when** The client list is requested, **then** The client's summary includes the pending change status..

Code: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes a pending proposed address effective when a Supervising Principal approves it and adds approval events to its history.

- **Given** A state-to-state address change is waiting for approval, **when** A Supervising Principal approves it, **then** The proposed address becomes the client's effective address and the change is marked Effective..
- **Given** A pending change is approved, **when** The user views its history, **then** The existing history remains and Approved and Address effective events are appended..

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system permits only an Advisor to propose an address change and checks the role before validating the proposed address.

- **Given** The user is acting as a role other than Advisor, **when** The user opens the address-change form, **then** A locked note says only an Advisor can change the address..
- **Given** A valid non-Advisor actor submits a proposal with an invalid address, **when** The API processes the request, **then** It returns 403 rather than address validation errors..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`, `readActor`, `proposeBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system permits only a Supervising Principal to approve a pending address change.

- **Given** A state-to-state change is pending, **when** A Supervising Principal views the change, **then** The approval button is available..
- **Given** A state-to-state change is pending and the user acts as another role, **when** The user views the change or submits an approval through the API, **then** The page shows a locked note, and the API refuses the approval with 403..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is no longer waiting for approval.

- **Given** An address change is already effective, **when** An approval is requested for it, **then** The system returns a conflict and does not approve it again..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates the proposed address, displays field errors, and saves nothing for invalid input.

- **Given** An Advisor submits an address, **when** The street or city is blank or exceeds its limit, the state is not a supported US state or DC, or the ZIP is not exactly five digits, **then** The system rejects the address and returns field-level messages; it saves no change..
- **Given** An Advisor submits invalid address fields in the form, **when** The API returns field errors, **then** The form shows the first message for each affected field and focuses the first invalid field..
- **Given** An address has a supported state code in lowercase or with surrounding spaces, **when** The system validates it, **then** The state is trimmed and stored in uppercase..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the current address after case and whitespace normalization.

- **Given** The proposed street, city, state and ZIP match the current address when case and extra whitespace are ignored, **when** An Advisor submits the proposal, **then** The system rejects it as already being the client's mailing address..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows at most one pending address change per client.

- **Given** A client has an address change waiting for approval, **when** An Advisor opens the change form, **then** The form is replaced with a note that another change can be requested after approval..
- **Given** A client has an address change waiting for approval, **when** Another address change is submitted through the API, **then** The API returns 409 and does not save the second change..

Code: `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client with address changes in newest-first order and returns 404 for an unknown client.

- **Given** A client exists with address changes, **when** The client detail is requested, **then** The response includes the client and their changes in reverse insertion order..
- **Given** A client ID does not exist, **when** The client detail is requested, **then** The API returns 404 and the page displays the error with a link back to clients..

Code: `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system tells the Advisor before submission whether a proposed state change requires approval.

- **Given** An Advisor is entering a new mailing address, **when** No state is selected, **then** The form explains that a move to another state requires Supervising Principal approval..
- **Given** An Advisor selects a state for the new address, **when** The selected state matches or differs from the current state, **then** The form says respectively that the change takes effect on submission or waits for approval..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`), `src/components/AddressFields.tsx` (`AddressFields`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B12: The system shows each address change with its status, progress, addresses, flagged documents and history.

- **Given** A client has address changes, **when** The user opens the client page, **then** Each change has a card showing its ID, requester, request time, status, old and proposed addresses, progress and history; flagged documents appear when present..
- **Given** A change is waiting for approval, **when** The user views its progress, **then** Principal approval is the current step and the address becoming effective is an upcoming step..
- **Given** A client has no address changes, **when** The user opens the client page, **then** The page shows an empty address-change history..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/components/History.tsx` (`History`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms successful address actions and displays errors without clearing an unsuccessful proposal.

- **Given** An address change submission or approval succeeds, **when** The client page updates, **then** The page displays an outcome notice and a confirmation toast..
- **Given** An Advisor submits an address change and the API returns an error, **when** The response is shown, **then** The page shows an error notice and retains the entered address; field messages appear when supplied..
- **Given** An approval request fails, **when** The response is shown, **then** The change card displays an error notice..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/api/client.ts` (`api`, `ApiError`, `request`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The system maps domain errors to HTTP statuses and returns a generic message for unexpected failures.

- **Given** An address API request causes a validation, forbidden, not-found or conflict domain error, **when** The API returns the error, **then** It responds with status 400, 403, 404 or 409 respectively and includes the error code, message and any field errors..
- **Given** An unexpected error occurs while handling an address API request, **when** The API returns the error, **then** It responds with status 500 and a generic message rather than the underlying error..

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B15: The system returns 404 when an address change to approve does not exist.

- **Given** An address change ID does not exist, **when** An approval is requested for that ID, **then** The API returns 404 with an address-change-not-found message..

Code: `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

## Business rules

- Only an Advisor may propose an address change.
- Street address is required and limited to 100 characters; city is required and limited to 60 characters. The state must be a supported US state code or DC, and the ZIP must contain exactly five digits.
- Address fields are trimmed during validation, and state codes are uppercased. State comparisons ignore case and surrounding spaces.
- A proposed address matching the current address after case and whitespace normalization is rejected.
- A client may have only one address change waiting for approval.
- A same-state change takes effect immediately and has no flagged documents.
- A move to another state keeps the old address effective until a Supervising Principal approves. It flags State tax residency certification and State withholding election form.
- An effective change cannot be approved again. Address change history records the request and subsequent system and approval events.

## Workflows

### Request a mailing address change

1. Open a client's page while acting as an Advisor.
2. Enter the street address, city, state and ZIP code and review the routing hint.
3. Submit the address change and correct any reported errors.
4. For a same-state change, review the effective address and confirmation. For a state-to-state move, review the pending change and flagged documents.

### Approve a state-to-state move

1. Open the client page containing the pending change.
2. Act as a Supervising Principal and review the old and proposed addresses, flagged documents and history.
3. Approve the change. The proposed address becomes effective and the page shows the outcome.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists clients, adding pendingChangeStatus to a client with an address change awaiting approval. |
| GET | `/api/clients/:id` | Returns the client and their address changes, newest first; returns 404 for an unknown client. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress for an Advisor's request; returns the updated client view with status 201. |
| POST | `/api/address-changes/:id/approve` | Accepts actor for approval of a pending change; returns the updated client view with status 200. |

## Security

- The API validates the actor's name and role and requires the Advisor role for proposals.
- The API requires the Supervising Principal role to approve a pending state-to-state change.
- The application has no login; the API accepts the actor and role supplied in the request body.

## Known issues

- The actor and role are client-supplied, so the role checks do not authenticate the person making an API request.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/components/Toast.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
