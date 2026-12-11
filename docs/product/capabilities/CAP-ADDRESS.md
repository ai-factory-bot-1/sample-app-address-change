---
id: CAP-ADDRESS
title: "CAP-ADDRESS: Address changes"
description: Advisors request client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval.
sources:
  - server/api.ts
  - server/store.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/Icon.tsx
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
      - given: An Advisor has a client with no pending address change.
        when: The Advisor submits a valid, different address in the client's current state.
        then: The new address becomes effective immediately, the change is marked Effective, and no documents or approval step are shown.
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
      - given: An Advisor has a client with no pending address change.
        when: The Advisor submits a valid address in another state.
        then: The current address remains effective, the change awaits Supervising Principal approval, and State tax residency certification and State withholding election form are flagged.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - STATE_CHANGE_DOCUMENTS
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
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system makes a pending proposed address effective when a Supervising Principal approves it and appends history events.
    criteria:
      - given: A state-change request is waiting for Supervising Principal approval.
        when: A Supervising Principal approves the request.
        then: The proposed address becomes the client's effective address, the change is marked Effective, and Approved and Address effective events are appended to its history.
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
    description: Only an Advisor can propose an address change, and the API checks the role before validating the address.
    criteria:
      - given: The selected role is not Advisor.
        when: The user opens the change form.
        then: The form is replaced by a locked note explaining that only an Advisor can change the address.
      - given: An API request has a valid non-Advisor actor and an invalid proposed address.
        when: The request is submitted.
        then: The API returns 403 rather than an address validation error.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: Only a Supervising Principal can approve a pending address change.
    criteria:
      - given: A state-change request is pending.
        when: A user acting as Supervising Principal views the request.
        then: The user can select Approve address change.
      - given: A state-change request is pending and the actor has another role.
        when: The user views the request or sends an approval request.
        then: The page shows a locked note, and the API refuses an approval with 403.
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
    description: The system refuses to approve an address change that is not waiting for approval.
    criteria:
      - given: An address change is already effective.
        when: An approval request is submitted for it.
        then: The API returns a conflict and does not approve it again.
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
    description: The system validates proposed addresses, shows field errors, and saves nothing for invalid input.
    criteria:
      - given: An Advisor enters a proposed mailing address.
        when: Street or city is empty or too long, the state is not a supported US state or DC, or the ZIP is not exactly five digits.
        then: The submission is rejected with field messages and no address change is saved.
      - given: A proposed address contains surrounding whitespace or a lowercase state code.
        when: The address is submitted.
        then: The fields are trimmed and a valid state code is stored in uppercase.
      - given: The server returns field errors for the address form.
        when: The page displays them.
        then: Each message appears by its field and focus moves to the first invalid field.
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
      - given: A proposed address matches the current address after trimming, collapsing whitespace and ignoring case.
        when: An Advisor submits it.
        then: The system rejects it with a message that it is already the client's mailing address.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one pending address change per client.
    criteria:
      - given: A client's address change is waiting for approval.
        when: An Advisor views the change form or submits another change through the API.
        then: The form is locked until approval, and the API rejects another request with 409.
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
    description: The system returns a client with address changes newest first and returns 404 for an unknown client.
    criteria:
      - given: A client has multiple address changes.
        when: The client record is loaded.
        then: The response and page show the changes in reverse stored order, newest first.
      - given: A client ID does not exist.
        when: The client is requested.
        then: The API returns 404 and the record page displays the error with a link back to clients.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - clientView
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/api/useResource.ts
          symbols:
            - useResource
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
    description: The system previews whether a proposed address takes effect immediately or waits for approval.
    criteria:
      - given: An Advisor is entering an address and has not selected a state.
        when: The form is displayed.
        then: It explains that a move to another state needs Supervising Principal approval.
      - given: An Advisor selects a state on the address form.
        when: The state matches or differs from the current state.
        then: The hint says respectively that the change takes effect on submission or waits for approval.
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
    description: The system shows each address change with its status, progress, addresses, flagged documents and history.
    criteria:
      - given: A client has an address change.
        when: The user opens the client record.
        then: The change card shows its ID, requester, status, progress, previous and proposed addresses, any flagged documents, and history events.
      - given: A change has history events.
        when: The user reviews the card.
        then: The events appear in stored order with action, detail, time and actor or System.
      - given: A client has no address changes.
        when: The user opens the client record.
        then: The page shows an empty address-changes state.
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
    description: The system confirms successful address actions and displays errors without clearing a failed proposal.
    criteria:
      - given: An Advisor successfully submits a change or a Supervising Principal approves one.
        when: The response arrives.
        then: A confirmation toast and a page notice describe the outcome, and the displayed client data updates.
      - given: A proposal or approval fails.
        when: The API returns an error.
        then: The relevant form or card shows an error notice; a failed proposal retains the entered address.
      - given: A confirmation toast is shown.
        when: The user dismisses it or 4.5 seconds pass.
        then: The toast disappears.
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
            - LIFETIME_MS
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The API maps domain errors to HTTP statuses and hides unexpected failure details.
    criteria:
      - given: An address request causes a validation, forbidden, not-found or conflict domain error.
        when: The API responds.
        then: It returns an error object with the corresponding status 400, 403, 404 or 409, including field messages when available.
      - given: An address request causes an unexpected error.
        when: The API responds.
        then: It returns status 500 with a generic message instead of exposing the error details.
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
---

# CAP-ADDRESS: Address changes

Advisors request client mailing-address changes. Same-state changes take effect immediately; moves to another state wait for Supervising Principal approval.

## Purpose

Advisors use this capability to update client mailing addresses. Supervising Principals review state changes before the new address takes effect.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, without approval or flagged documents.

- **Given** An Advisor has a client with no pending address change., **when** The Advisor submits a valid, different address in the client's current state., **then** The new address becomes effective immediately, the change is marked Effective, and no documents or approval step are shown..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`, `changeSteps`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal approval and flags two tax documents.

- **Given** An Advisor has a client with no pending address change., **when** The Advisor submits a valid address in another state., **then** The current address remains effective, the change awaits Supervising Principal approval, and State tax residency certification and State withholding election form are flagged..

Code: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `changesState`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system makes a pending proposed address effective when a Supervising Principal approves it and appends history events.

- **Given** A state-change request is waiting for Supervising Principal approval., **when** A Supervising Principal approves the request., **then** The proposed address becomes the client's effective address, the change is marked Effective, and Approved and Address effective events are appended to its history..

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: Only an Advisor can propose an address change, and the API checks the role before validating the address.

- **Given** The selected role is not Advisor., **when** The user opens the change form., **then** The form is replaced by a locked note explaining that only an Advisor can change the address..
- **Given** An API request has a valid non-Advisor actor and an invalid proposed address., **when** The request is submitted., **then** The API returns 403 rather than an address validation error..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `readActor`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: Only a Supervising Principal can approve a pending address change.

- **Given** A state-change request is pending., **when** A user acting as Supervising Principal views the request., **then** The user can select Approve address change..
- **Given** A state-change request is pending and the actor has another role., **when** The user views the request or sends an approval request., **then** The page shows a locked note, and the API refuses an approval with 403..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** An address change is already effective., **when** An approval request is submitted for it., **then** The API returns a conflict and does not approve it again..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates proposed addresses, shows field errors, and saves nothing for invalid input.

- **Given** An Advisor enters a proposed mailing address., **when** Street or city is empty or too long, the state is not a supported US state or DC, or the ZIP is not exactly five digits., **then** The submission is rejected with field messages and no address change is saved..
- **Given** A proposed address contains surrounding whitespace or a lowercase state code., **when** The address is submitted., **then** The fields are trimmed and a valid state code is stored in uppercase..
- **Given** The server returns field errors for the address form., **when** The page displays them., **then** Each message appears by its field and focus moves to the first invalid field..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `server/store.ts` (`JsonStore`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the current address, ignoring case and extra spaces.

- **Given** A proposed address matches the current address after trimming, collapsing whitespace and ignoring case., **when** An Advisor submits it., **then** The system rejects it with a message that it is already the client's mailing address..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one pending address change per client.

- **Given** A client's address change is waiting for approval., **when** An Advisor views the change form or submits another change through the API., **then** The form is locked until approval, and the API rejects another request with 409..

Code: `src/domain/address.ts` (`isPending`, `proposeAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B10: The system returns a client with address changes newest first and returns 404 for an unknown client.

- **Given** A client has multiple address changes., **when** The client record is loaded., **then** The response and page show the changes in reverse stored order, newest first..
- **Given** A client ID does not exist., **when** The client is requested., **then** The API returns 404 and the record page displays the error with a link back to clients..

Code: `server/api.ts` (`clientView`, `createApi`), `src/api/contract.ts` (`ClientView`), `src/api/useResource.ts` (`useResource`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system previews whether a proposed address takes effect immediately or waits for approval.

- **Given** An Advisor is entering an address and has not selected a state., **when** The form is displayed., **then** It explains that a move to another state needs Supervising Principal approval..
- **Given** An Advisor selects a state on the address form., **when** The state matches or differs from the current state., **then** The hint says respectively that the change takes effect on submission or waits for approval..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B12: The system shows each address change with its status, progress, addresses, flagged documents and history.

- **Given** A client has an address change., **when** The user opens the client record., **then** The change card shows its ID, requester, status, progress, previous and proposed addresses, any flagged documents, and history events..
- **Given** A change has history events., **when** The user reviews the card., **then** The events appear in stored order with action, detail, time and actor or System..
- **Given** A client has no address changes., **when** The user opens the client record., **then** The page shows an empty address-changes state..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/components/History.tsx` (`History`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms successful address actions and displays errors without clearing a failed proposal.

- **Given** An Advisor successfully submits a change or a Supervising Principal approves one., **when** The response arrives., **then** A confirmation toast and a page notice describe the outcome, and the displayed client data updates..
- **Given** A proposal or approval fails., **when** The API returns an error., **then** The relevant form or card shows an error notice; a failed proposal retains the entered address..
- **Given** A confirmation toast is shown., **when** The user dismisses it or 4.5 seconds pass., **then** The toast disappears..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`), `src/api/client.ts` (`api`, `ApiError`, `request`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The API maps domain errors to HTTP statuses and hides unexpected failure details.

- **Given** An address request causes a validation, forbidden, not-found or conflict domain error., **when** The API responds., **then** It returns an error object with the corresponding status 400, 403, 404 or 409, including field messages when available..
- **Given** An address request causes an unexpected error., **when** The API responds., **then** It returns status 500 with a generic message instead of exposing the error details..

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

## Business rules

- Only an Advisor can propose a change; only a Supervising Principal can approve a pending state change.
- Street and city are required, with maximum lengths of 100 and 60 characters. The state must be a supported US state or DC, and the ZIP must contain exactly five digits.
- A proposed address matching the effective address after case and whitespace normalization is rejected.
- Only one change can await approval for a client at a time.
- A same-state change takes effect immediately and has no flagged documents.
- A different-state change retains the current effective address until approval and flags State tax residency certification and State withholding election form.
- A change that is not awaiting approval cannot be approved.
- Address-change history records the request and subsequent system and approval events.

## Workflows

### Request an address change

1. Open the client's record while acting as Advisor.
2. Enter the street address, city, state and ZIP code; review the routing hint.
3. Submit the change and correct any reported errors.
4. For a same-state change, the new address takes effect immediately.
5. For a state change, review the pending change and flagged documents while the current address remains effective.

### Approve a state change

1. Open the client record containing the pending address change.
2. Act as Supervising Principal and review the old and proposed addresses, flagged documents and history.
3. Select Approve address change.
4. Confirm that the new address is effective and the approval appears in history.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Returns clients, including pendingChangeStatus for clients with a change awaiting approval. |
| GET | `/api/clients/:id` | Returns the client and address changes in reverse stored order, or 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Accepts actor and proposedAddress; creates an address change and returns the updated client view with status 201. |
| POST | `/api/address-changes/:id/approve` | Accepts actor; approves a pending change and returns the updated client view. |

## Security

- The API validates the supplied actor's name and role and enforces the Advisor role for proposals.
- The API enforces the role assigned to a pending change for approval; the current pending state requires Supervising Principal.
- There is no login. The browser selects a demo actor, and the API trusts the actor supplied in the request rather than authenticating the caller.

## Known issues

- Role checks rely on client-supplied actor data, so they do not provide authenticated authorization.

## Sources

- `server/api.ts`
- `server/store.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Icon.tsx`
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
