---
id: CAP-ADDRESS
title: Address changes
description: An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Every step is recorded in the change's history.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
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
behaviors:
  - id: CAP-ADDRESS-B01
    description: "The system validates a proposed address: street (1–100 characters), city (1–60 characters), a US state code and a 5-digit ZIP code. It upper-cases the state and returns one message per field."
    criteria:
      - given: An advisor submits an address with a lower-case state such as 'ny'
        when: The address is validated
        then: The state is accepted and stored as 'NY'
      - given: An advisor submits an unknown state code and a ZIP code that is not 5 digits
        when: The address is validated
        then: The system reports one message for 'state' and one for 'postalCode', and nothing is saved
      - given: An advisor submits the address form with the ZIP code 'ABCDE'
        when: The API handles the request
        then: It answers 400 VALIDATION with the field message 'Enter a 5-digit ZIP code' under 'proposedAddress.postalCode', and the client has no new address change
      - given: An advisor submits the empty address form
        when: The server returns field errors
        then: The form shows 'Enter the street address' and 'Enter a 5-digit ZIP code' next to their fields and moves focus to the first field with an error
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
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
            - useFocusFirstError
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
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
    description: The system makes a same-state address change effective immediately. It leaves no flagged documents and nothing pending.
    criteria:
      - given: A client in NJ and an advisor proposing another NJ address
        when: The advisor submits the change
        then: The API answers 201, the change status is EFFECTIVE, flaggedDocuments is empty and the client's effective address is the new address
      - given: A same-state change was just submitted
        when: The client list is loaded
        then: The client has no pendingChangeStatus
      - given: A same-state change was submitted in the UI
        when: The page updates
        then: A toast says 'Address updated' and a notice says 'The new address is effective.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - ClientPage
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect until approval.
    criteria:
      - given: A client in NJ and an advisor proposing a NY address
        when: The advisor submits the change
        then: The API answers 201, the change status is PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address
      - given: A state-change request was just made
        when: The change is created
        then: flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'
      - given: A pending change exists
        when: The client list is loaded
        then: That client has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL'
      - given: An advisor submits a move to another state in the UI
        when: The page updates
        then: A notice says a Supervising Principal must approve, the address on screen is unchanged, and the change card shows 'Awaiting approval' and the flagged documents
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - STATE_CHANGE_DOCUMENTS
            - changesState
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AddressChangeStatus
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ClientSummary
            - ClientsResponse
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system lets only an Advisor propose an address change. It checks the role before it validates the address.
    criteria:
      - given: The actor is a Supervising Principal
        when: They post an address change, even with an invalid address
        then: The API answers 403 FORBIDDEN, not 400
      - given: The domain function is called by a non-Advisor
        when: proposeAddressChange runs
        then: It throws 'You need the Advisor role to propose an address change.'
      - given: The user is acting as Supervising Principal or Operations
        when: They open a client page
        then: The 'Change mailing address' card shows a locked note 'Only an Advisor can change a client's address...' and no form
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system rejects a proposed address that equals the client's current address once case and extra spaces are ignored.
    criteria:
      - given: A client whose address is '41 Nassau Street, Princeton, NJ 08542'
        when: An advisor proposes the same address with the city written ' princeton '
        then: The system rejects it with a VALIDATION error 'This is already the client’s mailing address.' and saves nothing
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system allows only one pending address change per client. The form is locked while a change is waiting.
    criteria:
      - given: A client has a change waiting for approval
        when: An advisor posts another address change
        then: The API answers 409 CONFLICT
      - given: A client has a pending change and the user is an Advisor
        when: They open the client page
        then: The form is replaced by a locked note naming the pending change ID and saying a new change can be requested once it is approved
      - given: A pending change exists
        when: The client page shows the mailing address card
        then: A note says the change is waiting for approval and the current address stays in effect
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - ClientPage
      tests:
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system lets a Supervising Principal approve a pending move. The proposed address then becomes the client's effective address.
    criteria:
      - given: A pending NJ to NY change
        when: A Supervising Principal approves it
        then: The API answers 200, the change is EFFECTIVE and the client's effective address is the proposed address
      - given: A pending change
        when: An actor who is not a Supervising Principal calls approve
        then: The API answers 403 and the domain error reads 'You need the Supervising Principal role to approve an address change.'
      - given: A pending change and the user acts as Supervising Principal
        when: They click 'Approve address change' on the change card
        then: A toast says 'Change AC-n approved', a notice says 'Approved. The new address is effective.' and the displayed address updates
      - given: A pending change and the user is not the approver
        when: They view the change card
        then: No approve button shows; a locked note says it is waiting for a Supervising Principal and to switch role in the top bar
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - canApproveAddressChange
            - APPROVER_FOR_STATUS
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - approverLabel
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B08
    description: The system refuses to approve a change that is not waiting for approval.
    criteria:
      - given: A change that is already EFFECTIVE
        when: Someone approves it again
        then: The system throws a CONFLICT error 'This address change is not waiting for approval.' and the API answers 409
      - given: An address-change ID that does not exist
        when: Someone posts an approval
        then: The API answers 404 'Address change not found.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
        - path: src/domain/errors.ts
          symbols:
            - DomainError
        - path: server/api.ts
          symbols:
            - STATUS
            - errorResponse
            - createApi
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system records every step of an address change in an append-only history. The change card shows the history oldest first, with the actor and role, or 'System' for automatic steps.
    criteria:
      - given: A move to another state is requested and then approved
        when: The change history is read
        then: "The actions are, in order: 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'"
      - given: A same-state change
        when: It is created
        then: The history has 'Address change requested' and 'Address effective' with the detail 'Same-state change. The new address is effective immediately.'
      - given: A change card is shown
        when: The History section renders
        then: Each entry shows the action, the date and time, the detail and either 'Name · Role' or 'System'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
        - path: src/domain/types.ts
          symbols:
            - AuditEvent
            - AddressChange
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/format.ts
          symbols:
            - formatDateTime
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The change form tells the advisor what will happen before they submit.
    criteria:
      - given: No state is chosen in the form
        when: The advisor looks at the hint under the fields
        then: It says 'A move to another state needs Supervising Principal approval.'
      - given: The advisor chooses a state different from the current one
        when: The hint updates
        then: It says 'Moves from X to Y. This change waits for approval before it takes effect.'
      - given: The advisor chooses the client's current state
        when: The hint updates
        then: It says 'Stays in X. This change takes effect as soon as you submit.'
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - changesState
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: Each address change shows as a card with its ID, type, who requested it and when, a progress tracker, the old and new address, and the flagged documents. A same-state change has no approval step.
    criteria:
      - given: A move to another state
        when: The card renders
        then: It is an article named 'Address change AC-n' titled 'Move to another state', with steps Requested, Principal approval and In effect, a 'Was' and 'New' address, and the flagged tax documents
      - given: A same-state change
        when: The card renders
        then: It is titled 'Same-state change', has only Requested and In effect steps, and 'In effect' says 'No approval needed'
      - given: A change is waiting
        when: The card renders
        then: The status badge says 'Awaiting approval' and the Principal approval step shows 'Needs you' to the approver or 'Waiting for approval' to others
      - given: A client with several changes
        when: The page shows the 'Address changes' section
        then: It shows a count and one card per change, or 'No address changes yet' when there are none
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - changeSteps
            - ClientPage
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: The system returns a client with their address changes, newest first. It answers 404 for an unknown client or an unknown address change. The page shows a loading placeholder, then either the client or an error with a link back to Clients.
    criteria:
      - given: A client with several address changes
        when: A caller requests GET /api/clients/:id
        then: The response holds the client and their addressChanges, newest first
      - given: A client ID that does not exist
        when: A caller requests GET /api/clients/C-9999
        then: The API answers 404 NOT_FOUND
      - given: The client page is loading
        when: The data has not arrived
        then: A 'Loading client…' placeholder shows
      - given: The client cannot be loaded
        when: The request fails
        then: The page shows the error message and a 'Back to clients' link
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
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system returns a failed address-change request as a structured error, and the client page shows its message and field errors.
    criteria:
      - given: A request breaks a rule
        when: The API answers
        then: "The body is { error: { code, message, fields? } } with status 400 VALIDATION, 403 FORBIDDEN, 404 NOT_FOUND or 409 CONFLICT"
      - given: An unexpected error occurs
        when: The API answers
        then: It answers 500 INTERNAL with 'Something went wrong. Try again.'
      - given: The submit fails
        when: The form handles the error
        then: It shows the error message in a notice and keeps what the advisor typed
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - errorResponse
            - STATUS
            - createApi
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Every step is recorded in the change's history.

## Purpose

Advisors use it to update a client's mailing address. Supervising Principals use it to approve moves to another state, because those moves affect state tax documents. The history gives an audit trail for each change.

## Behaviors

### CAP-ADDRESS-B01: The system validates a proposed address: street (1–100 characters), city (1–60 characters), a US state code and a 5-digit ZIP code. It upper-cases the state and returns one message per field.

- **Given** An advisor submits an address with a lower-case state such as 'ny', **when** The address is validated, **then** The state is accepted and stored as 'NY'.
- **Given** An advisor submits an unknown state code and a ZIP code that is not 5 digits, **when** The address is validated, **then** The system reports one message for 'state' and one for 'postalCode', and nothing is saved.
- **Given** An advisor submits the address form with the ZIP code 'ABCDE', **when** The API handles the request, **then** It answers 400 VALIDATION with the field message 'Enter a 5-digit ZIP code' under 'proposedAddress.postalCode', and the client has no new address change.
- **Given** An advisor submits the empty address form, **when** The server returns field errors, **then** The form shows 'Enter the street address' and 'Enter a 5-digit ZIP code' next to their fields and moves focus to the first field with an error.

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B02: The system makes a same-state address change effective immediately. It leaves no flagged documents and nothing pending.

- **Given** A client in NJ and an advisor proposing another NJ address, **when** The advisor submits the change, **then** The API answers 201, the change status is EFFECTIVE, flaggedDocuments is empty and the client's effective address is the new address.
- **Given** A same-state change was just submitted, **when** The client list is loaded, **then** The client has no pendingChangeStatus.
- **Given** A same-state change was submitted in the UI, **when** The page updates, **then** A toast says 'Address updated' and a notice says 'The new address is effective.'.

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B03: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect until approval.

- **Given** A client in NJ and an advisor proposing a NY address, **when** The advisor submits the change, **then** The API answers 201, the change status is PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address.
- **Given** A state-change request was just made, **when** The change is created, **then** flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'.
- **Given** A pending change exists, **when** The client list is loaded, **then** That client has pendingChangeStatus 'PENDING_PRINCIPAL_APPROVAL'.
- **Given** An advisor submits a move to another state in the UI, **when** The page updates, **then** A notice says a Supervising Principal must approve, the address on screen is unchanged, and the change card shows 'Awaiting approval' and the flagged documents.

Code: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `changesState`), `src/domain/types.ts` (`AddressChange`, `AddressChangeStatus`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`), `src/components/StatusBadge.tsx` (`StatusBadge`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `src/domain/address.test.ts`: "compares states without case or spaces"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change. It checks the role before it validates the address.

- **Given** The actor is a Supervising Principal, **when** They post an address change, even with an invalid address, **then** The API answers 403 FORBIDDEN, not 400.
- **Given** The domain function is called by a non-Advisor, **when** proposeAddressChange runs, **then** It throws 'You need the Advisor role to propose an address change.'.
- **Given** The user is acting as Supervising Principal or Operations, **when** They open a client page, **then** The 'Change mailing address' card shows a locked note 'Only an Advisor can change a client's address...' and no form.

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/address.ts` (`proposeAddressChange`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system rejects a proposed address that equals the client's current address once case and extra spaces are ignored.

- **Given** A client whose address is '41 Nassau Street, Princeton, NJ 08542', **when** An advisor proposes the same address with the city written ' princeton ', **then** The system rejects it with a VALIDATION error 'This is already the client’s mailing address.' and saves nothing.

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B06: The system allows only one pending address change per client. The form is locked while a change is waiting.

- **Given** A client has a change waiting for approval, **when** An advisor posts another address change, **then** The API answers 409 CONFLICT.
- **Given** A client has a pending change and the user is an Advisor, **when** They open the client page, **then** The form is replaced by a locked note naming the pending change ID and saying a new change can be requested once it is approved.
- **Given** A pending change exists, **when** The client page shows the mailing address card, **then** A note says the change is waiting for approval and the current address stays in effect.

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B07: The system lets a Supervising Principal approve a pending move. The proposed address then becomes the client's effective address.

- **Given** A pending NJ to NY change, **when** A Supervising Principal approves it, **then** The API answers 200, the change is EFFECTIVE and the client's effective address is the proposed address.
- **Given** A pending change, **when** An actor who is not a Supervising Principal calls approve, **then** The API answers 403 and the domain error reads 'You need the Supervising Principal role to approve an address change.'.
- **Given** A pending change and the user acts as Supervising Principal, **when** They click 'Approve address change' on the change card, **then** A toast says 'Change AC-n approved', a notice says 'Approved. The new address is effective.' and the displayed address updates.
- **Given** A pending change and the user is not the approver, **when** They view the change card, **then** No approve button shows; a locked note says it is waiting for a Supervising Principal and to switch role in the top bar.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `server/api.ts` (`createApi`, `clientView`), `src/api/client.ts` (`api`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/components/Notice.tsx` (`Notice`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B08: The system refuses to approve a change that is not waiting for approval.

- **Given** A change that is already EFFECTIVE, **when** Someone approves it again, **then** The system throws a CONFLICT error 'This address change is not waiting for approval.' and the API answers 409.
- **Given** An address-change ID that does not exist, **when** Someone posts an approval, **then** The API answers 404 'Address change not found.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`STATUS`, `errorResponse`, `createApi`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B09: The system records every step of an address change in an append-only history. The change card shows the history oldest first, with the actor and role, or 'System' for automatic steps.

- **Given** A move to another state is requested and then approved, **when** The change history is read, **then** The actions are, in order: 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'.
- **Given** A same-state change, **when** It is created, **then** The history has 'Address change requested' and 'Address effective' with the detail 'Same-state change. The new address is effective immediately.'.
- **Given** A change card is shown, **when** The History section renders, **then** Each entry shows the action, the date and time, the detail and either 'Name · Role' or 'System'.

Code: `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/types.ts` (`AuditEvent`, `AddressChange`), `src/components/History.tsx` (`History`), `src/format.ts` (`formatDateTime`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-ADDRESS-B10: The change form tells the advisor what will happen before they submit.

- **Given** No state is chosen in the form, **when** The advisor looks at the hint under the fields, **then** It says 'A move to another state needs Supervising Principal approval.'.
- **Given** The advisor chooses a state different from the current one, **when** The hint updates, **then** It says 'Moves from X to Y. This change waits for approval before it takes effect.'.
- **Given** The advisor chooses the client's current state, **when** The hint updates, **then** It says 'Stays in X. This change takes effect as soon as you submit.'.

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-ADDRESS-B11: Each address change shows as a card with its ID, type, who requested it and when, a progress tracker, the old and new address, and the flagged documents. A same-state change has no approval step.

- **Given** A move to another state, **when** The card renders, **then** It is an article named 'Address change AC-n' titled 'Move to another state', with steps Requested, Principal approval and In effect, a 'Was' and 'New' address, and the flagged tax documents.
- **Given** A same-state change, **when** The card renders, **then** It is titled 'Same-state change', has only Requested and In effect steps, and 'In effect' says 'No approval needed'.
- **Given** A change is waiting, **when** The card renders, **then** The status badge says 'Awaiting approval' and the Principal approval step shows 'Needs you' to the approver or 'Waiting for approval' to others.
- **Given** A client with several changes, **when** The page shows the 'Address changes' section, **then** It shows a count and one card per change, or 'No address changes yet' when there are none.

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`, `ClientPage`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/PageState.tsx` (`EmptyState`), `src/domain/address.ts` (`formatAddress`), `src/format.ts` (`formatDateTime`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B12: The system returns a client with their address changes, newest first. It answers 404 for an unknown client or an unknown address change. The page shows a loading placeholder, then either the client or an error with a link back to Clients.

- **Given** A client with several address changes, **when** A caller requests GET /api/clients/:id, **then** The response holds the client and their addressChanges, newest first.
- **Given** A client ID that does not exist, **when** A caller requests GET /api/clients/C-9999, **then** The API answers 404 NOT_FOUND.
- **Given** The client page is loading, **when** The data has not arrived, **then** A 'Loading client…' placeholder shows.
- **Given** The client cannot be loaded, **when** The request fails, **then** The page shows the error message and a 'Back to clients' link.

Code: `server/api.ts` (`clientView`, `createApi`, `errorResponse`), `src/api/contract.ts` (`ClientView`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageLoading`, `PageError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B13: The system returns a failed address-change request as a structured error, and the client page shows its message and field errors.

- **Given** A request breaks a rule, **when** The API answers, **then** The body is { error: { code, message, fields? } } with status 400 VALIDATION, 403 FORBIDDEN, 404 NOT_FOUND or 409 CONFLICT.
- **Given** An unexpected error occurs, **when** The API answers, **then** It answers 500 INTERNAL with 'Something went wrong. Try again.'.
- **Given** The submit fails, **when** The form handles the error, **then** It shows the error message in a notice and keeps what the advisor typed.

Code: `server/api.ts` (`errorResponse`, `STATUS`, `createApi`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/client.ts` (`ApiError`, `api`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

## Business rules

- Only an Advisor can propose an address change. The role is checked before the address is validated.
- A change that keeps the same two-letter state (compared ignoring case and spaces) is effective immediately and has no flagged documents.
- A change of state has status PENDING_PRINCIPAL_APPROVAL. It flags 'State tax residency certification' and 'State withholding election form'. The client's address does not change until approval.
- Only a Supervising Principal can approve a pending change. Approval makes the proposed address the client's effective address.
- A client can have only one pending change at a time. A second proposal is a 409 CONFLICT.
- A proposal that equals the current address (ignoring case and extra spaces) is rejected as VALIDATION.
- The pending-change check runs before the same-address check.
- Address rules: street 1–100 characters, city 1–60 characters, state a US state code or DC (upper-cased), ZIP exactly 5 digits. Only the first error per field is returned.
- History entries are only appended, never edited or removed. Automatic steps are logged as actor 'System' with role SYSTEM.
- Address change IDs are sequential (AC-n) from a counter in the data file. A rejected request does not save the counter.
- The approver role for each waiting status comes from the domain (approverRole, canApproveAddressChange, isPending). Pages do not compare roles or statuses themselves.
- Orange (needs-person) styling is used for a change that is waiting for someone to act.

## Workflows

### Same-state address change

1. An advisor opens a client page and fills in street, city, state and ZIP.
2. The hint says the change takes effect as soon as it is submitted.
3. The advisor clicks 'Submit address change'.
4. The API validates the address and creates an EFFECTIVE change with two history entries.
5. The page shows a toast 'Address updated', the notice 'The new address is effective.' and the new mailing address.

### Move to another state with Supervising Principal approval

1. An advisor submits an address in a different state.
2. The API creates a PENDING_PRINCIPAL_APPROVAL change that flags two tax documents, and the current address stays effective.
3. The page shows a toast 'Change AC-n submitted', an info notice and a change card marked 'Awaiting approval'. The form is locked.
4. The user switches to Supervising Principal and clicks 'Approve address change'.
5. The API sets the change to EFFECTIVE, sets the client's address to the new one and appends 'Approved' and 'Address effective' to the history.
6. The page shows a toast 'Change AC-n approved' and the notice 'Approved. The new address is effective.'

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. 404 if the client does not exist. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the client view. Errors: 400 invalid input, 403 wrong role, 404 unknown client, 409 a change is already pending. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal only. Returns 200 with the client view. Errors: 403 wrong role, 404 unknown change or client, 409 not waiting for approval. |
| GET | `/api/clients` | Lists clients, adding pendingChangeStatus when an address change is waiting. Used to show pending changes. The list itself belongs to the client list capability. |

## Security

- Role checks run on the server (requireRole in the domain and in the route), not only in the UI.
- The actor in the request body is checked only for shape (name 1–80 characters, known role). There is no login, so the server cannot confirm who the caller is. This is by design for the demo.
- The server validates every POST body with Zod before use. Field errors use dotted paths such as 'proposedAddress.postalCode'.
- Error messages from DomainError are written to be safe to show. Unexpected errors return a generic 500 message and are logged on the server.

## Known issues

- The approve route checks the role inside the domain function after it finds the change. An unknown change ID gives 404 for any role, and a change that is not pending gives 409 before 403.
- The 'Approved' history entry has the fixed detail 'Supervising Principal approved the change.'. The code does not generate it from the approver role.
- The 'same as current address' rejection is a VALIDATION error with no field. The form shows it as a general notice, not next to a field.
- ClientPage has a message branch for 'Approved. The change now waits for a ...'. The code has only one approval stage, so this branch looks unreachable. TODO-VERIFY: whether more approval stages are planned.
- No test covers the form hint, the locked form for non-Advisors, or the 404 on approving an unknown change.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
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
