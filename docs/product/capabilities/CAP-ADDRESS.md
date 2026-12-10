---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors propose client mailing address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/App.tsx
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/Icon.tsx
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
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system makes a same-state address change effective immediately, without an approval step or flagged documents.
    criteria:
      - given: An Advisor is viewing a client with no pending address change
        when: The Advisor submits a valid, different address in the client's current state
        then: The new mailing address is effective immediately, the change is marked Effective, and no tax documents or approval step are shown.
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
      - given: An Advisor is viewing a client with no pending address change
        when: The Advisor submits a valid address in a different state
        then: The current mailing address remains effective, the change awaits Supervising Principal approval, and the card flags State tax residency certification and State withholding election form.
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
    description: The system makes a pending address effective when a Supervising Principal approves it and records the approval.
    criteria:
      - given: A client's move to another state is awaiting Supervising Principal approval
        when: A Supervising Principal approves the change
        then: The proposed address becomes the effective mailing address, the change is marked Effective, and Approved and Address effective events are appended to its history.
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
    description: The system lets only an Advisor propose an address change and checks the role before validating the address.
    criteria:
      - given: The selected role is not Advisor
        when: The user opens the address change form
        then: The form is replaced by a note saying only an Advisor can change the address.
      - given: A request contains a valid non-Advisor actor and an invalid proposed address
        when: The request is submitted to the address-change endpoint
        then: The system returns 403 rather than address field errors.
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
    description: The system lets only a Supervising Principal approve a pending address change.
    criteria:
      - given: An address change is awaiting approval and the selected role is not Supervising Principal
        when: The user views the change
        then: The card shows a locked note identifying the required role instead of an approval button.
      - given: An address change is awaiting approval
        when: An actor without the Supervising Principal role requests approval
        then: The system refuses the request with HTTP 403.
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
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses to approve an address change that is not waiting for approval.
    criteria:
      - given: An address change is already effective
        when: An actor requests its approval
        then: The system returns a conflict and does not apply another approval.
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
    description: The system validates proposed addresses, shows field errors, and saves nothing for an invalid address.
    criteria:
      - given: An Advisor submits an address with missing or invalid fields
        when: The server validates the request
        then: It returns HTTP 400 with at most one message per field, saves no change, and the form shows the messages beside the fields and focuses the first invalid field.
      - given: An address has street and city values
        when: The state is a valid state code with surrounding spaces or lowercase letters and the ZIP is five digits
        then: The system trims the fields and normalizes the state to uppercase.
      - given: An address has an unknown state or a ZIP that is not exactly five digits
        when: The Advisor submits it
        then: The system reports the invalid state or ZIP field.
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
        - path: server/store.ts
          symbols:
            - JsonStore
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
    description: The system rejects an address that matches the current mailing address, ignoring case and extra spaces.
    criteria:
      - given: An Advisor proposes the client's current address with only case or spacing differences
        when: The change is submitted
        then: The system rejects it with a validation message and leaves the address unchanged.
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
      - given: A client has an address change waiting for approval
        when: An Advisor views the change form
        then: The form is replaced by a note that another change can be requested after approval.
      - given: A client has an address change waiting for approval
        when: Another address change is submitted through the API
        then: The system returns HTTP 409 and does not save the second change.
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
    description: The system returns a client with their address changes newest first and reports an unknown client.
    criteria:
      - given: A client has multiple recorded address changes
        when: The client is retrieved
        then: The response includes the client and address changes in reverse insertion order, with the newest recorded change first.
      - given: A client ID does not exist
        when: The client is requested
        then: The API returns HTTP 404 and the client page displays an error with a link back to Clients.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
            - errorResponse
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/api/client.ts
          symbols:
            - api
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
    description: The system previews whether a proposed state change takes effect immediately or waits for approval.
    criteria:
      - given: An Advisor can use the address change form
        when: No proposed state is selected
        then: The form says a move to another state needs Supervising Principal approval.
      - given: An Advisor selects the current state or a different state
        when: The form updates before submission
        then: It says respectively that the change takes effect on submission or waits for approval.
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
    description: The system displays each address change with its status, progress, addresses, flagged documents and history.
    criteria:
      - given: A client has recorded address changes
        when: The user opens the client page
        then: Each change has a card showing its ID, requester, time, status, progress, old and proposed addresses, any flagged documents, and history.
      - given: A client has no recorded address changes
        when: The user opens the client page
        then: The address changes section shows an empty-state message.
      - given: A change has audit events
        when: The user reads its history
        then: Events appear in stored order with action, detail, time and actor or System.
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
        - path: src/components/Steps.tsx
          symbols:
            - Steps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms successful submissions and approvals, and shows action errors without clearing entered address values.
    criteria:
      - given: An address change is submitted or approved successfully
        when: The response arrives
        then: The page updates the client view, shows a confirmation notice and toast, and scrolls to the top; a successful submission clears the address form.
      - given: An address submission fails
        when: The server returns an error
        then: The form keeps its entered values and displays an error notice and any returned field messages.
      - given: An approval request fails
        when: The server returns an error
        then: The change card displays an error notice.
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
            - LIFETIME_MS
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
    description: The API maps domain errors to HTTP statuses and hides unexpected error details.
    criteria:
      - given: An address request causes a validation, forbidden, not-found or conflict domain error
        when: The API responds
        then: It returns respectively HTTP 400, 403, 404 or 409 with an error code, message and any field errors.
      - given: An unexpected failure occurs while handling an address request
        when: The API responds
        then: It returns HTTP 500 with a generic message instead of the failure details.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - STATUS
            - errorResponse
            - createApi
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
    description: The system persists successful address changes and serializes mutations to the data file.
    criteria:
      - given: A valid address change or approval succeeds
        when: The client is fetched again
        then: The saved address and change record reflect the successful action.
      - given: A mutation fails a business rule
        when: The system processes it
        then: The mutation is not saved; mutations through the same store are processed one at a time.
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
          name: returns field errors for an invalid address and saves nothing
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ADDRESS-B16
    description: The HTTP API requires JSON for address-change requests and limits request body size.
    criteria:
      - given: An address-change POST does not have an application/json content type
        when: The HTTP middleware receives it
        then: It returns HTTP 415 with a request to send JSON.
      - given: An address-change POST contains malformed JSON or exceeds 100,000 bytes
        when: The HTTP middleware reads it
        then: It returns HTTP 400 for malformed JSON or HTTP 413 for a body that is too large.
    evidence:
      code:
        - path: server/apiPlugin.ts
          symbols:
            - apiPlugin
            - readJson
            - MAX_BODY_BYTES
            - METHODS_WITH_BODY
            - BodyTooLargeError
            - send
      tests: []
    provenance: inferred
---

# CAP-ADDRESS: Address changes

Advisors propose client mailing address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval and flag tax documents.

## Purpose

Advisors use this capability to update client mailing addresses. Supervising Principals review moves between states before the new address takes effect.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without an approval step or flagged documents.

- **Given** An Advisor is viewing a client with no pending address change, **when** The Advisor submits a valid, different address in the client's current state, **then** The new mailing address is effective immediately, the change is marked Effective, and no tax documents or approval step are shown..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`, `changeSteps`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor is viewing a client with no pending address change, **when** The Advisor submits a valid address in a different state, **then** The current mailing address remains effective, the change awaits Supervising Principal approval, and the card flags State tax residency certification and State withholding election form..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes a pending address effective when a Supervising Principal approves it and records the approval.

- **Given** A client's move to another state is awaiting Supervising Principal approval, **when** A Supervising Principal approves the change, **then** The proposed address becomes the effective mailing address, the change is marked Effective, and Approved and Address effective events are appended to its history..

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change and checks the role before validating the address.

- **Given** The selected role is not Advisor, **when** The user opens the address change form, **then** The form is replaced by a note saying only an Advisor can change the address..
- **Given** A request contains a valid non-Advisor actor and an invalid proposed address, **when** The request is submitted to the address-change endpoint, **then** The system returns 403 rather than address field errors..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`, `readActor`, `proposeBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system lets only a Supervising Principal approve a pending address change.

- **Given** An address change is awaiting approval and the selected role is not Supervising Principal, **when** The user views the change, **then** The card shows a locked note identifying the required role instead of an approval button..
- **Given** An address change is awaiting approval, **when** An actor without the Supervising Principal role requests approval, **then** The system refuses the request with HTTP 403..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`, `errorResponse`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** An address change is already effective, **when** An actor requests its approval, **then** The system returns a conflict and does not apply another approval..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates proposed addresses, shows field errors, and saves nothing for an invalid address.

- **Given** An Advisor submits an address with missing or invalid fields, **when** The server validates the request, **then** It returns HTTP 400 with at most one message per field, saves no change, and the form shows the messages beside the fields and focuses the first invalid field..
- **Given** An address has street and city values, **when** The state is a valid state code with surrounding spaces or lowercase letters and the ZIP is five digits, **then** The system trims the fields and normalizes the state to uppercase..
- **Given** An address has an unknown state or a ZIP that is not exactly five digits, **when** The Advisor submits it, **then** The system reports the invalid state or ZIP field..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`parse`, `proposeBodySchema`, `createApi`), `server/store.ts` (`JsonStore`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects an address that matches the current mailing address, ignoring case and extra spaces.

- **Given** An Advisor proposes the client's current address with only case or spacing differences, **when** The change is submitted, **then** The system rejects it with a validation message and leaves the address unchanged..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one address change awaiting approval per client.

- **Given** A client has an address change waiting for approval, **when** An Advisor views the change form, **then** The form is replaced by a note that another change can be requested after approval..
- **Given** A client has an address change waiting for approval, **when** Another address change is submitted through the API, **then** The system returns HTTP 409 and does not save the second change..

Code: `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client with their address changes newest first and reports an unknown client.

- **Given** A client has multiple recorded address changes, **when** The client is retrieved, **then** The response includes the client and address changes in reverse insertion order, with the newest recorded change first..
- **Given** A client ID does not exist, **when** The client is requested, **then** The API returns HTTP 404 and the client page displays an error with a link back to Clients..

Code: `server/api.ts` (`clientView`, `createApi`, `errorResponse`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system previews whether a proposed state change takes effect immediately or waits for approval.

- **Given** An Advisor can use the address change form, **when** No proposed state is selected, **then** The form says a move to another state needs Supervising Principal approval..
- **Given** An Advisor selects the current state or a different state, **when** The form updates before submission, **then** It says respectively that the change takes effect on submission or waits for approval..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`), `src/components/AddressFields.tsx` (`AddressFields`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B12: The system displays each address change with its status, progress, addresses, flagged documents and history.

- **Given** A client has recorded address changes, **when** The user opens the client page, **then** Each change has a card showing its ID, requester, time, status, progress, old and proposed addresses, any flagged documents, and history..
- **Given** A client has no recorded address changes, **when** The user opens the client page, **then** The address changes section shows an empty-state message..
- **Given** A change has audit events, **when** The user reads its history, **then** Events appear in stored order with action, detail, time and actor or System..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/Steps.tsx` (`Steps`), `src/components/History.tsx` (`History`), `src/components/PageState.tsx` (`EmptyState`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-ADDRESS-B13: The system confirms successful submissions and approvals, and shows action errors without clearing entered address values.

- **Given** An address change is submitted or approved successfully, **when** The response arrives, **then** The page updates the client view, shows a confirmation notice and toast, and scrolls to the top; a successful submission clears the address form..
- **Given** An address submission fails, **when** The server returns an error, **then** The form keeps its entered values and displays an error notice and any returned field messages..
- **Given** An approval request fails, **when** The server returns an error, **then** The change card displays an error notice..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The API maps domain errors to HTTP statuses and hides unexpected error details.

- **Given** An address request causes a validation, forbidden, not-found or conflict domain error, **when** The API responds, **then** It returns respectively HTTP 400, 403, 404 or 409 with an error code, message and any field errors..
- **Given** An unexpected failure occurs while handling an address request, **when** The API responds, **then** It returns HTTP 500 with a generic message instead of the failure details..

Code: `server/api.ts` (`STATUS`, `errorResponse`, `createApi`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B15: The system persists successful address changes and serializes mutations to the data file.

- **Given** A valid address change or approval succeeds, **when** The client is fetched again, **then** The saved address and change record reflect the successful action..
- **Given** A mutation fails a business rule, **when** The system processes it, **then** The mutation is not saved; mutations through the same store are processed one at a time..

Code: `server/store.ts` (`JsonStore`), `server/api.ts` (`createApi`, `clientView`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ADDRESS-B16: The HTTP API requires JSON for address-change requests and limits request body size.

- **Given** An address-change POST does not have an application/json content type, **when** The HTTP middleware receives it, **then** It returns HTTP 415 with a request to send JSON..
- **Given** An address-change POST contains malformed JSON or exceeds 100,000 bytes, **when** The HTTP middleware reads it, **then** It returns HTTP 400 for malformed JSON or HTTP 413 for a body that is too large..

Code: `server/apiPlugin.ts` (`apiPlugin`, `readJson`, `MAX_BODY_BYTES`, `METHODS_WITH_BODY`, `BodyTooLargeError`, `send`)

Tests: none yet

## Business rules

- Only an Advisor may propose an address change. A valid actor is read before the address is validated, and the Advisor role is checked before address validation.
- Street address and city are required and limited to 100 and 60 characters respectively. The state must be a supported US state or DC code, and the ZIP must contain exactly five digits.
- Address inputs are trimmed and state codes are uppercased. Address equality ignores case and repeated or surrounding whitespace.
- A client cannot have more than one address change awaiting approval, and a proposal matching the current address is rejected.
- A change within the current state takes effect immediately, requires no approval and flags no documents.
- A change to another state keeps the current address effective until Supervising Principal approval and flags State tax residency certification and State withholding election form.
- Approval makes the proposed address effective and appends approval and effective-address events to the change history. An already effective change cannot be approved again.
- Address change records retain the previous and proposed addresses, requester, time, status, flagged documents and audit events.

## Workflows

### Propose an address change

1. Open a client's page while acting as an Advisor.
2. Enter the street address, city, state and ZIP code; review the state-change hint.
3. Submit the change and correct any errors shown.
4. For a same-state change, see the new effective address immediately. For a different-state change, see the pending change and flagged tax documents while the existing address remains effective.

### Approve a move to another state

1. Open the client's pending address change while acting as a Supervising Principal.
2. Review the old and proposed addresses, flagged tax documents and history.
3. Approve the change.
4. See the new effective address, confirmation and updated change history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns the client and their address changes in reverse insertion order; returns 404 for an unknown client. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress; an Advisor creates an address change and receives the updated client view with HTTP 201. |
| POST | `/api/address-changes/:id/approve` | Accepts actor; the required approver approves a pending change and receives the updated client view. |

## Security

- The server checks the supplied actor's role for address proposals and approvals; UI restrictions are not the only checks.
- There is no login or server-side authentication of the supplied actor. A caller able to reach the API can supply an actor name and role.
- The HTTP middleware requires JSON for POST requests and rejects bodies larger than 100,000 bytes.

## Known issues

- The API trusts the actor supplied in the request body, so role checks do not establish the caller's identity.
- The supplied tests do not directly cover the HTTP middleware's content-type, malformed-JSON or body-size handling, or the generic HTTP 500 response.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/App.tsx`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Icon.tsx`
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
- `src/router.tsx`
- `src/session.tsx`
