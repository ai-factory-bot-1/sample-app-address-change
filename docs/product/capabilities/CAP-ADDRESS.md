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
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: "The system validates a proposed address: street (1–100 characters), city (1–60 characters), a US state code and a 5-digit ZIP code. It upper-cases the state and returns one message per field."
    criteria:
      - given: an advisor submits an address with ZIP code 'ABCDE'
        when: the request reaches the API
        then: "the API returns 400 with the field error 'proposedAddress.postalCode': 'Enter a 5-digit ZIP code', and nothing is saved"
      - given: an address with state 'ny'
        when: it is validated
        then: the state is accepted and becomes 'NY'
      - given: an address with state 'XX' and ZIP '1016'
        when: it is validated
        then: both the state and the ZIP code are reported as errors
      - given: the advisor submits the empty form on the client page
        when: the server answers 400
        then: the messages 'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields
      - given: the form shows field errors after a failed submit
        when: the errors are rendered
        then: focus moves to the first invalid field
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
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system makes a same-state address change effective immediately. It leaves no flagged documents and nothing pending.
    criteria:
      - given: client C-1001 lives in NJ and an advisor proposes another NJ address
        when: the change is submitted
        then: the API returns 201, the client's effective address is the new address, and the change status is EFFECTIVE with no flagged documents
      - given: a same-state change was just made
        when: the client list is fetched
        then: that client has no pendingChangeStatus
      - given: the advisor submits a same-state change in the UI
        when: it succeeds
        then: a toast 'Address updated' and the notice 'The new address is effective.' appear
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
            - formatAddress
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
        - path: src/api/contract.ts
          symbols:
            - ClientView
            - ClientSummary
            - ClientsResponse
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect until approval.
    criteria:
      - given: client C-1001 lives in NJ and an advisor proposes a New York address
        when: the change is submitted
        then: the API returns 201, the new change has status PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address
      - given: a change moves the client to another state
        when: the change is created
        then: it lists 'State tax residency certification' and 'State withholding election form' as flagged documents
      - given: a change is pending
        when: the client list is fetched
        then: that client shows pendingChangeStatus PENDING_PRINCIPAL_APPROVAL
      - given: the advisor submits a move to another state in the UI
        when: it succeeds
        then: a notice says a Supervising Principal must approve, the card for the change shows 'Awaiting approval' and the flagged documents, and the effective address is unchanged
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
            - STATE_CHANGE_DOCUMENTS
            - sameAddress
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - AddressChangeCard
            - approverLabel
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests:
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system lets only an Advisor propose an address change. It checks the role before it validates the address.
    criteria:
      - given: the actor is a Supervising Principal
        when: they propose an address change
        then: the API returns 403 'You need the Advisor role to propose an address change.'
      - given: the actor is a Supervising Principal and the address is invalid
        when: they post the change
        then: the API returns 403, not 400
      - given: the current role is not Advisor
        when: the client page is open
        then: "the form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'"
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
      - given: a client's current address is 41 Nassau Street, Princeton, NJ 08542
        when: an advisor proposes the same address with city ' princeton '
        then: the system raises a VALIDATION error 'This is already the client’s mailing address.' and saves nothing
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
      - given: client C-1001 has a change waiting for approval
        when: an advisor proposes a second change
        then: the API returns 409 and the domain error says the client already has an address change waiting for approval
      - given: a client has a pending change and the current role is Advisor
        when: the client page is shown
        then: the form is replaced by 'Address change AC-n is waiting for approval. You can request another change once it is approved.'
      - given: a client has a pending change
        when: the mailing address card is shown
        then: it notes the change ID is waiting and that the address stays in effect until then
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system lets a Supervising Principal approve a pending move. The proposed address then becomes the client's effective address.
    criteria:
      - given: change AC-2 is pending for client C-1001
        when: a Supervising Principal approves it
        then: the API returns 200, the change status is EFFECTIVE and the client's effective address equals the proposed address
      - given: a change is pending and the role is Supervising Principal in the UI
        when: the user clicks 'Approve address change' on the change card
        then: the notice 'Approved. The new address is effective.' appears, a toast 'Change AC-n approved' is shown and the effective address updates
      - given: a pending change and the actor is not the approver role
        when: the actor tries to approve
        then: the API returns 403 'You need the Supervising Principal role to approve an address change.'
      - given: a pending change and the current role is not Supervising Principal
        when: the change card is shown
        then: there is no approve button, only a locked note 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - canApproveAddressChange
            - APPROVER_FOR_STATUS
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - approverLabel
        - path: src/api/client.ts
          symbols:
            - api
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
      - given: a change that is already EFFECTIVE
        when: someone approves it again
        then: the system raises a CONFLICT error 'This address change is not waiting for approval.' and the API returns 409
      - given: a change that belongs to a different client than the one loaded
        when: it is approved
        then: the system raises a CONFLICT error 'This address change belongs to another client.'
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
            - createApi
            - STATUS
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system records every step of an address change in an append-only history. The change card shows the history oldest first, with the actor and role, or 'System' for automatic steps.
    criteria:
      - given: a move to another state is proposed
        when: the change is created
        then: its history holds 'Address change requested' and 'Sent for approval'
      - given: a same-state change is proposed
        when: the change is created
        then: its history holds 'Address change requested' and 'Address effective'
      - given: a pending change is approved
        when: the history is read
        then: the entries are 'Address change requested', 'Sent for approval', 'Approved', 'Address effective', with earlier entries unchanged
      - given: a history entry written by the system
        when: it is displayed
        then: the byline reads 'System' instead of a name and role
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
            - AddressChangeStatus
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The change form tells the advisor what will happen before they submit.
    criteria:
      - given: no state is chosen in the form
        when: the form is shown
        then: the hint reads 'A move to another state needs Supervising Principal approval.'
      - given: the chosen state differs from the current state
        when: the hint updates
        then: it reads 'Moves from X to Y. This change waits for approval before it takes effect.'
      - given: the chosen state equals the current state
        when: the hint updates
        then: it reads 'Stays in X. This change takes effect as soon as you submit.'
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
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: Each address change shows as a card with its ID, type, who requested it and when, a progress tracker, the old and new address, and the flagged documents. A same-state change has no approval step.
    criteria:
      - given: a move to another state is pending
        when: the card is shown
        then: the tracker shows Requested (done), Principal approval (current, 'Needs you' for the approver or 'Waiting for approval' otherwise) and In effect (upcoming, 'After approval')
      - given: a same-state change
        when: the card is shown
        then: the tracker shows only Requested and In effect, with the caption 'No approval needed'
      - given: a change has flagged documents
        when: the card is shown
        then: the list 'Tax documents that may be affected' appears
      - given: a client has no address changes
        when: the page is shown
        then: the empty state 'No address changes yet' appears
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
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
            - Locked
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: The system returns a client with their address changes, newest first. It answers 404 for an unknown client or an unknown address change. The page shows a loading placeholder, then either the client or an error with a link back to Clients.
    criteria:
      - given: client C-1001 has several changes
        when: GET /api/clients/C-1001 is called
        then: addressChanges are listed newest first
      - given: no client C-9999 exists
        when: GET /api/clients/C-9999 is called
        then: the API returns 404
      - given: no address change with the given ID exists
        when: an approval is posted for it
        then: the API returns 404 'Address change not found.'
      - given: the client page cannot load
        when: the page renders
        then: an error notice and a 'Back to clients' button are shown
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
            - errorResponse
            - STATUS
        - path: src/api/contract.ts
          symbols:
            - ClientView
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Every step is recorded in the change's history.

## Purpose

Advisors use it to update a client's mailing address. Supervising Principals use it to approve moves to another state, so tax documents get reviewed before the new address takes effect.

## Behaviors

### CAP-ADDRESS-B01: The system validates a proposed address: street (1–100 characters), city (1–60 characters), a US state code and a 5-digit ZIP code. It upper-cases the state and returns one message per field.

- **Given** an advisor submits an address with ZIP code 'ABCDE', **when** the request reaches the API, **then** the API returns 400 with the field error 'proposedAddress.postalCode': 'Enter a 5-digit ZIP code', and nothing is saved.
- **Given** an address with state 'ny', **when** it is validated, **then** the state is accepted and becomes 'NY'.
- **Given** an address with state 'XX' and ZIP '1016', **when** it is validated, **then** both the state and the ZIP code are reported as errors.
- **Given** the advisor submits the empty form on the client page, **when** the server answers 400, **then** the messages 'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields.
- **Given** the form shows field errors after a failed submit, **when** the errors are rendered, **then** focus moves to the first invalid field.

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B02: The system makes a same-state address change effective immediately. It leaves no flagged documents and nothing pending.

- **Given** client C-1001 lives in NJ and an advisor proposes another NJ address, **when** the change is submitted, **then** the API returns 201, the client's effective address is the new address, and the change status is EFFECTIVE with no flagged documents.
- **Given** a same-state change was just made, **when** the client list is fetched, **then** that client has no pendingChangeStatus.
- **Given** the advisor submits a same-state change in the UI, **when** it succeeds, **then** a toast 'Address updated' and the notice 'The new address is effective.' appear.

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `formatAddress`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`), `src/api/contract.ts` (`ClientView`, `ClientSummary`, `ClientsResponse`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B03: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect until approval.

- **Given** client C-1001 lives in NJ and an advisor proposes a New York address, **when** the change is submitted, **then** the API returns 201, the new change has status PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address.
- **Given** a change moves the client to another state, **when** the change is created, **then** it lists 'State tax residency certification' and 'State withholding election form' as flagged documents.
- **Given** a change is pending, **when** the client list is fetched, **then** that client shows pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
- **Given** the advisor submits a move to another state in the UI, **when** it succeeds, **then** a notice says a Supervising Principal must approve, the card for the change shows 'Awaiting approval' and the flagged documents, and the effective address is unchanged.

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`, `sameAddress`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`, `approverLabel`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Notice.tsx` (`Notice`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change. It checks the role before it validates the address.

- **Given** the actor is a Supervising Principal, **when** they propose an address change, **then** the API returns 403 'You need the Advisor role to propose an address change.'.
- **Given** the actor is a Supervising Principal and the address is invalid, **when** they post the change, **then** the API returns 403, not 400.
- **Given** the current role is not Advisor, **when** the client page is open, **then** the form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/address.ts` (`proposeAddressChange`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system rejects a proposed address that equals the client's current address once case and extra spaces are ignored.

- **Given** a client's current address is 41 Nassau Street, Princeton, NJ 08542, **when** an advisor proposes the same address with city ' princeton ', **then** the system raises a VALIDATION error 'This is already the client’s mailing address.' and saves nothing.

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B06: The system allows only one pending address change per client. The form is locked while a change is waiting.

- **Given** client C-1001 has a change waiting for approval, **when** an advisor proposes a second change, **then** the API returns 409 and the domain error says the client already has an address change waiting for approval.
- **Given** a client has a pending change and the current role is Advisor, **when** the client page is shown, **then** the form is replaced by 'Address change AC-n is waiting for approval. You can request another change once it is approved.'.
- **Given** a client has a pending change, **when** the mailing address card is shown, **then** it notes the change ID is waiting and that the address stays in effect until then.

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/address.test.ts`: "refuses a second change while one is pending"; `server/api.test.ts`: "refuses a second change while one is pending (409)"

### CAP-ADDRESS-B07: The system lets a Supervising Principal approve a pending move. The proposed address then becomes the client's effective address.

- **Given** change AC-2 is pending for client C-1001, **when** a Supervising Principal approves it, **then** the API returns 200, the change status is EFFECTIVE and the client's effective address equals the proposed address.
- **Given** a change is pending and the role is Supervising Principal in the UI, **when** the user clicks 'Approve address change' on the change card, **then** the notice 'Approved. The new address is effective.' appears, a toast 'Change AC-n approved' is shown and the effective address updates.
- **Given** a pending change and the actor is not the approver role, **when** the actor tries to approve, **then** the API returns 403 'You need the Supervising Principal role to approve an address change.'.
- **Given** a pending change and the current role is not Supervising Principal, **when** the change card is shown, **then** there is no approve button, only a locked note 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/api/client.ts` (`api`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B08: The system refuses to approve a change that is not waiting for approval.

- **Given** a change that is already EFFECTIVE, **when** someone approves it again, **then** the system raises a CONFLICT error 'This address change is not waiting for approval.' and the API returns 409.
- **Given** a change that belongs to a different client than the one loaded, **when** it is approved, **then** the system raises a CONFLICT error 'This address change belongs to another client.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B09: The system records every step of an address change in an append-only history. The change card shows the history oldest first, with the actor and role, or 'System' for automatic steps.

- **Given** a move to another state is proposed, **when** the change is created, **then** its history holds 'Address change requested' and 'Sent for approval'.
- **Given** a same-state change is proposed, **when** the change is created, **then** its history holds 'Address change requested' and 'Address effective'.
- **Given** a pending change is approved, **when** the history is read, **then** the entries are 'Address change requested', 'Sent for approval', 'Approved', 'Address effective', with earlier entries unchanged.
- **Given** a history entry written by the system, **when** it is displayed, **then** the byline reads 'System' instead of a name and role.

Code: `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/types.ts` (`AuditEvent`, `AddressChange`, `AddressChangeStatus`), `src/components/History.tsx` (`History`), `src/pages/ClientPage.tsx` (`AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-ADDRESS-B10: The change form tells the advisor what will happen before they submit.

- **Given** no state is chosen in the form, **when** the form is shown, **then** the hint reads 'A move to another state needs Supervising Principal approval.'.
- **Given** the chosen state differs from the current state, **when** the hint updates, **then** it reads 'Moves from X to Y. This change waits for approval before it takes effect.'.
- **Given** the chosen state equals the current state, **when** the hint updates, **then** it reads 'Stays in X. This change takes effect as soon as you submit.'.

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`), `src/components/AddressFields.tsx` (`AddressFields`)

Tests: none yet

### CAP-ADDRESS-B11: Each address change shows as a card with its ID, type, who requested it and when, a progress tracker, the old and new address, and the flagged documents. A same-state change has no approval step.

- **Given** a move to another state is pending, **when** the card is shown, **then** the tracker shows Requested (done), Principal approval (current, 'Needs you' for the approver or 'Waiting for approval' otherwise) and In effect (upcoming, 'After approval').
- **Given** a same-state change, **when** the card is shown, **then** the tracker shows only Requested and In effect, with the caption 'No approval needed'.
- **Given** a change has flagged documents, **when** the card is shown, **then** the list 'Tax documents that may be affected' appears.
- **Given** a client has no address changes, **when** the page is shown, **then** the empty state 'No address changes yet' appears.

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`, `ClientPage`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`EmptyState`, `Locked`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B12: The system returns a client with their address changes, newest first. It answers 404 for an unknown client or an unknown address change. The page shows a loading placeholder, then either the client or an error with a link back to Clients.

- **Given** client C-1001 has several changes, **when** GET /api/clients/C-1001 is called, **then** addressChanges are listed newest first.
- **Given** no client C-9999 exists, **when** GET /api/clients/C-9999 is called, **then** the API returns 404.
- **Given** no address change with the given ID exists, **when** an approval is posted for it, **then** the API returns 404 'Address change not found.'.
- **Given** the client page cannot load, **when** the page renders, **then** an error notice and a 'Back to clients' button are shown.

Code: `server/api.ts` (`createApi`, `clientView`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ClientView`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/pages/ClientPage.tsx` (`ClientPage`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

## Business rules

- Only an Advisor can propose an address change. Only a Supervising Principal can approve a pending one.
- A change that keeps the same two-letter state code (compared ignoring case and spaces) is effective immediately.
- A change to another state gets status PENDING_PRINCIPAL_APPROVAL. It flags 'State tax residency certification' and 'State withholding election form'. The client's effective address does not change until approval.
- A client can have only one pending address change at a time.
- A proposed address equal to the current one (ignoring case and extra spaces) is rejected.
- Address fields: street 1–100 characters, city 1–60 characters, state a US state or DC (2-letter code, upper-cased), ZIP exactly 5 digits.
- Approval is allowed only while the change is pending. Approval does not check role first when the change is not pending (409 comes before 403).
- Every change keeps an append-only history. Automatic steps are logged with actor 'System'.
- IDs are sequential: AC-n for address changes, taken from a counter that is saved only if the whole operation succeeds.
- Error codes map to HTTP status: VALIDATION 400, FORBIDDEN 403, NOT_FOUND 404, CONFLICT 409.

## Workflows

### Same-state address change

1. The advisor opens the client page and fills in street, city, state and ZIP code.
2. The form hint says the change takes effect as soon as it is submitted.
3. The advisor clicks 'Submit address change'.
4. The system validates the address and creates a change with status EFFECTIVE.
5. The new address becomes the client's effective address, and the page shows a toast and a success notice.

### Move to another state with approval

1. The advisor submits an address in a different state.
2. The system creates a change in PENDING_PRINCIPAL_APPROVAL and flags two tax documents. The effective address is unchanged.
3. The page shows an info notice and a change card marked 'Awaiting approval'. The form is locked until the change is resolved.
4. A user switches the role to Supervising Principal and clicks 'Approve address change' on the card.
5. The system sets the change to EFFECTIVE and updates the client's effective address.
6. The history gains 'Approved' and 'Address effective' entries, and the page shows 'Approved. The new address is effective.'

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. 404 if the client does not exist. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the client view. Errors: 400 validation, 403 wrong role, 404 unknown client, 409 a change is already pending. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal only. Returns 200 with the client view. Errors: 403 wrong role, 404 unknown change or client, 409 the change is not waiting for approval. |

## Security

- There is no login. The actor (name and role) comes from the request body and is chosen in the UI, so the server cannot verify who is calling.
- The server checks the actor's role in the domain functions: ADVISOR to propose, SUPERVISING_PRINCIPAL to approve.
- The actor must have a name of 1–80 characters and a role that exists in ROLE_LABELS. Otherwise the API returns 400.
- Proposing checks the role before validating the address, so a wrong-role caller gets 403 and not field details.
- Unexpected errors return a generic 500 'Something went wrong. Try again.' without internal details.

## Known issues

- TODO-VERIFY: no authentication exists, so any client can send any actor and role. Roles are enforced only against what the request claims.
- The approval history detail is fixed text 'Supervising Principal approved the change.' and does not use the approver's name; the name is stored in the entry's actor field.
- The UI has a branch for a change that is still waiting after approval ('Approved. The change now waits for a …'). With the current single approval stage this cannot happen.
- Approval checks 'not waiting' before the role, so a wrong-role user approving an already effective change gets 409 and not 403.
- No test covers approving an unknown change ID (404) or the 'belongs to another client' conflict.
- Both the form and the API reject a same-address request with a general message and no field path, so no input is highlighted.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/components/AddressFields.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/pages/ClientPage.tsx`
