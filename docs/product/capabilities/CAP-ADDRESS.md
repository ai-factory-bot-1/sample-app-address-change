---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors propose client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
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
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system makes a same-state address change effective immediately, without approval or flagged documents.
    criteria:
      - given: An Advisor is viewing a client with no pending address change
        when: They submit a valid, different mailing address in the client's current state
        then: The new address becomes effective immediately, the change is marked Effective, and no tax documents or approval step are shown.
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
      - given: An Advisor is viewing a client with no pending address change
        when: They submit a valid mailing address in a different state
        then: The change awaits approval and the previous address remains effective. The change lists State tax residency certification and State withholding election form as potentially affected documents.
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
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system makes the proposed address effective when a Supervising Principal approves a pending change and appends history events.
    criteria:
      - given: An address change is waiting for Supervising Principal approval
        when: A Supervising Principal approves it
        then: The proposed address becomes effective, the change is marked Effective, and Approved and Address effective events are appended to its history.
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
            - AddressChangeCard
            - ClientPage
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
    description: The system allows only an Advisor to propose an address change and checks the role before validating the proposed address.
    criteria:
      - given: A user is acting as a role other than Advisor
        when: They view the address-change form
        then: They see a locked note instead of the form.
      - given: An API request contains a valid actor who is not an Advisor and an invalid proposed address
        when: The request is submitted
        then: The API returns 403 rather than address validation errors.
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
    description: The system allows only a Supervising Principal to approve a pending address change.
    criteria:
      - given: An address change is pending
        when: A user acting as Supervising Principal views its card
        then: The card offers Approve address change.
      - given: An address change is pending
        when: A user acting as another role views its card or attempts approval through the API
        then: The card shows a locked note, and the API rejects an approval attempt with 403.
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
            - errorResponse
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
        when: An approval is submitted for it
        then: The API returns a 409 conflict and does not approve it again.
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
        - path: server/store.ts
          symbols:
            - JsonStore
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system validates proposed addresses, shows field errors, and saves nothing when validation fails.
    criteria:
      - given: An Advisor submits a proposed address
        when: The street or city is blank or too long, the state is not a listed US state or DC, or the ZIP is not exactly five digits
        then: The API returns 400 with the first validation message for each invalid field, and the change is not saved.
      - given: The Advisor submits an invalid address in the form
        when: Field errors are returned
        then: The form shows the messages next to the matching fields and moves focus to the first invalid field.
      - given: A proposed address has surrounding whitespace and a lowercase state code
        when: It is validated
        then: The address fields are trimmed and the state code is converted to uppercase.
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
    description: The system rejects a proposed address that matches the current address, ignoring case and extra whitespace.
    criteria:
      - given: A client has a current mailing address and no pending change
        when: An Advisor proposes the same address with only case or whitespace differences
        then: The request is rejected as a validation error and no change is saved.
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
        - path: server/store.ts
          symbols:
            - JsonStore
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one pending address change per client.
    criteria:
      - given: A client has an address change waiting for approval
        when: An Advisor views the change form or submits another change through the API
        then: The form is locked and the API rejects the second request with 409.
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
    description: The system returns a client's address changes newest first and returns 404 for an unknown client.
    criteria:
      - given: A client has recorded address changes
        when: Their client record is requested
        then: The response includes the client and their address changes in reverse storage order, with the most recently added change first.
      - given: A client ID does not exist
        when: Its client record is requested
        then: The API returns 404 and the client page shows the load error with a link back to clients.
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
    description: The system previews whether a proposed state makes the address effective immediately or sends it for approval.
    criteria:
      - given: An Advisor can use the address-change form
        when: They select the client's current state or a different state
        then: The form explains respectively that the change takes effect on submission or waits for approval.
      - given: No proposed state is selected
        when: The Advisor views the form
        then: The form explains that a move to another state needs Supervising Principal approval.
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
      - given: A client has an address change
        when: The user views the client page
        then: The change card shows its ID, requester, request time, status, progress, previous and proposed addresses, any flagged documents, and history.
      - given: A client has no address changes
        when: The user views the address-change section
        then: The page shows an empty-state message.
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
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms successful address actions and displays errors without clearing the proposed address.
    criteria:
      - given: An address change submission or approval succeeds
        when: The response is received
        then: The page updates the client view, shows a confirmation notice and toast, and scrolls to the outcome.
      - given: An Advisor has entered a proposed address
        when: Submission fails
        then: The page shows an error notice, displays any returned field errors, and retains the entered address.
      - given: An approval fails
        when: The response is received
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
    description: The system maps domain errors to HTTP statuses and hides unexpected error details from API responses.
    criteria:
      - given: An address API operation raises a domain error
        when: The API returns the error
        then: It returns an error object with code and message, optional field errors, and status 400, 403, 404 or 409 according to the error code.
      - given: An address API operation raises an unexpected error
        when: The API returns the error
        then: It responds with status 500 and a generic message rather than the underlying error details.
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
    description: The system rejects approval of an unknown address change.
    criteria:
      - given: An address-change ID does not exist
        when: A valid actor submits an approval for that ID
        then: The API returns 404 with an address-change-not-found message.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B16
    description: The system requires JSON request bodies within the API body-size limit.
    criteria:
      - given: An address POST request is sent through the HTTP middleware
        when: Its content type does not include application/json
        then: The server returns 415.
      - given: An address POST request declares JSON
        when: Its body is invalid JSON or exceeds 100000 bytes
        then: The server returns 400 for invalid JSON or 413 for an oversized body.
    evidence:
      code:
        - path: server/apiPlugin.ts
          symbols:
            - apiPlugin
            - readJson
            - send
            - MAX_BODY_BYTES
            - METHODS_WITH_BODY
            - BodyTooLargeError
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B17
    description: The system persists successful address actions and does not save mutations that fail.
    criteria:
      - given: A valid address proposal or approval succeeds
        when: The client record is requested again
        then: The saved client address and change history reflect the successful action.
      - given: A proposed address action fails during the stored mutation
        when: The client record is requested again
        then: The failed mutation has not been saved.
    evidence:
      code:
        - path: server/store.ts
          symbols:
            - JsonStore
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
  - id: CAP-ADDRESS-B18
    description: The system validates the actor supplied with an address action.
    criteria:
      - given: An address proposal or approval request has a missing actor, an empty or overlong actor name, or an unrecognized role
        when: The API processes the request
        then: It returns a validation error rather than performing the action.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
            - createApi
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
---

# CAP-ADDRESS: Address changes

Advisors propose client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.

## Purpose

Advisors use this capability to update client mailing addresses. Supervising Principals review moves to another state before those addresses become effective.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without approval or flagged documents.

- **Given** An Advisor is viewing a client with no pending address change, **when** They submit a valid, different mailing address in the client's current state, **then** The new address becomes effective immediately, the change is marked Effective, and no tax documents or approval step are shown..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`, `changeSteps`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor is viewing a client with no pending address change, **when** They submit a valid mailing address in a different state, **then** The change awaits approval and the previous address remains effective. The change lists State tax residency certification and State withholding election form as potentially affected documents..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes the proposed address effective when a Supervising Principal approves a pending change and appends history events.

- **Given** An address change is waiting for Supervising Principal approval, **when** A Supervising Principal approves it, **then** The proposed address becomes effective, the change is marked Effective, and Approved and Address effective events are appended to its history..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `ClientPage`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system allows only an Advisor to propose an address change and checks the role before validating the proposed address.

- **Given** A user is acting as a role other than Advisor, **when** They view the address-change form, **then** They see a locked note instead of the form..
- **Given** An API request contains a valid actor who is not an Advisor and an invalid proposed address, **when** The request is submitted, **then** The API returns 403 rather than address validation errors..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`, `readActor`, `proposeBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system allows only a Supervising Principal to approve a pending address change.

- **Given** An address change is pending, **when** A user acting as Supervising Principal views its card, **then** The card offers Approve address change..
- **Given** An address change is pending, **when** A user acting as another role views its card or attempts approval through the API, **then** The card shows a locked note, and the API rejects an approval attempt with 403..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`, `errorResponse`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** An address change is already effective, **when** An approval is submitted for it, **then** The API returns a 409 conflict and does not approve it again..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates proposed addresses, shows field errors, and saves nothing when validation fails.

- **Given** An Advisor submits a proposed address, **when** The street or city is blank or too long, the state is not a listed US state or DC, or the ZIP is not exactly five digits, **then** The API returns 400 with the first validation message for each invalid field, and the change is not saved..
- **Given** The Advisor submits an invalid address in the form, **when** Field errors are returned, **then** The form shows the messages next to the matching fields and moves focus to the first invalid field..
- **Given** A proposed address has surrounding whitespace and a lowercase state code, **when** It is validated, **then** The address fields are trimmed and the state code is converted to uppercase..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the current address, ignoring case and extra whitespace.

- **Given** A client has a current mailing address and no pending change, **when** An Advisor proposes the same address with only case or whitespace differences, **then** The request is rejected as a validation error and no change is saved..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`, `errorResponse`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one pending address change per client.

- **Given** A client has an address change waiting for approval, **when** An Advisor views the change form or submits another change through the API, **then** The form is locked and the API rejects the second request with 409..

Code: `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client's address changes newest first and returns 404 for an unknown client.

- **Given** A client has recorded address changes, **when** Their client record is requested, **then** The response includes the client and their address changes in reverse storage order, with the most recently added change first..
- **Given** A client ID does not exist, **when** Its client record is requested, **then** The API returns 404 and the client page shows the load error with a link back to clients..

Code: `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system previews whether a proposed state makes the address effective immediately or sends it for approval.

- **Given** An Advisor can use the address-change form, **when** They select the client's current state or a different state, **then** The form explains respectively that the change takes effect on submission or waits for approval..
- **Given** No proposed state is selected, **when** The Advisor views the form, **then** The form explains that a move to another state needs Supervising Principal approval..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B12: The system displays each address change with its status, progress, addresses, flagged documents and audit history.

- **Given** A client has an address change, **when** The user views the client page, **then** The change card shows its ID, requester, request time, status, progress, previous and proposed addresses, any flagged documents, and history..
- **Given** A client has no address changes, **when** The user views the address-change section, **then** The page shows an empty-state message..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/components/History.tsx` (`History`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-ADDRESS-B13: The system confirms successful address actions and displays errors without clearing the proposed address.

- **Given** An address change submission or approval succeeds, **when** The response is received, **then** The page updates the client view, shows a confirmation notice and toast, and scrolls to the outcome..
- **Given** An Advisor has entered a proposed address, **when** Submission fails, **then** The page shows an error notice, displays any returned field errors, and retains the entered address..
- **Given** An approval fails, **when** The response is received, **then** The change card shows an error notice..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/api/client.ts` (`api`, `ApiError`, `request`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The system maps domain errors to HTTP statuses and hides unexpected error details from API responses.

- **Given** An address API operation raises a domain error, **when** The API returns the error, **then** It returns an error object with code and message, optional field errors, and status 400, 403, 404 or 409 according to the error code..
- **Given** An address API operation raises an unexpected error, **when** The API returns the error, **then** It responds with status 500 and a generic message rather than the underlying error details..

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B15: The system rejects approval of an unknown address change.

- **Given** An address-change ID does not exist, **when** A valid actor submits an approval for that ID, **then** The API returns 404 with an address-change-not-found message..

Code: `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

### CAP-ADDRESS-B16: The system requires JSON request bodies within the API body-size limit.

- **Given** An address POST request is sent through the HTTP middleware, **when** Its content type does not include application/json, **then** The server returns 415..
- **Given** An address POST request declares JSON, **when** Its body is invalid JSON or exceeds 100000 bytes, **then** The server returns 400 for invalid JSON or 413 for an oversized body..

Code: `server/apiPlugin.ts` (`apiPlugin`, `readJson`, `send`, `MAX_BODY_BYTES`, `METHODS_WITH_BODY`, `BodyTooLargeError`)

Tests: none yet

### CAP-ADDRESS-B17: The system persists successful address actions and does not save mutations that fail.

- **Given** A valid address proposal or approval succeeds, **when** The client record is requested again, **then** The saved client address and change history reflect the successful action..
- **Given** A proposed address action fails during the stored mutation, **when** The client record is requested again, **then** The failed mutation has not been saved..

Code: `server/store.ts` (`JsonStore`), `server/api.ts` (`createApi`, `clientView`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-ADDRESS-B18: The system validates the actor supplied with an address action.

- **Given** An address proposal or approval request has a missing actor, an empty or overlong actor name, or an unrecognized role, **when** The API processes the request, **then** It returns a validation error rather than performing the action..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

## Business rules

- Only an Advisor may propose a mailing-address change.
- Street address is required and limited to 100 characters; city is required and limited to 60 characters.
- The state must be a listed US state or DC, and the ZIP code must contain exactly five digits. Address fields are trimmed and the state is uppercased.
- A proposed address matching the current address after case and whitespace normalization is rejected.
- A client may have only one address change awaiting approval.
- A same-state change is effective immediately and has no flagged documents or approval step.
- A move to another state keeps the old address effective until a Supervising Principal approves it.
- A state change flags State tax residency certification and State withholding election form.
- Only a pending change can be approved; approval makes the proposed address effective and appends approval and effective events to its history.

## Workflows

### Propose an address change

1. Open a client and act as an Advisor.
2. Enter the proposed street address, city, state and ZIP code. The form previews the route based on the selected state.
3. Submit the change. Correct any validation errors shown next to the fields.
4. For a same-state change, see the new effective address. For a state change, see the pending change, affected documents and unchanged effective address.

### Approve an interstate move

1. Open a client with a pending address change and act as a Supervising Principal.
2. Review the previous and proposed addresses, affected documents and change history.
3. Select Approve address change.
4. See the new effective address, the updated status and the appended history events.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns the client and their address changes, newest added first; returns 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress; an Advisor creates a change and receives the updated client view with status 201. |
| POST | `/api/address-changes/:id/approve` | Accepts actor; a Supervising Principal approves a pending change and receives the updated client view. |

## Security

- The API validates the supplied actor name and role and enforces Advisor for proposals and Supervising Principal for pending-change approvals.
- The role check for a proposal occurs before validation of the proposed address, after validation of the actor.
- The application has no login. The API trusts the actor name and role supplied in the request, so role checks are not authentication or protection against a caller claiming another role.

## Known issues

- Address API authorization relies on caller-supplied actor data rather than authenticated identity.
- The existing tests do not directly cover the locked notes, address-change display ordering, HTTP middleware body limits, unknown change IDs, or generic 500 responses.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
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
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
- `src/session.tsx`
