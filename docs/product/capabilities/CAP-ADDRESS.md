---
id: CAP-ADDRESS
title: Address changes
description: An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval followed by Tax Operations approval.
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
    description: The system makes a same-state address change effective immediately, with no approval step and no flagged documents.
    criteria:
      - given: A client lives in NJ and the actor is an Advisor
        when: The advisor submits a valid address that is also in NJ
        then: The API returns 201, the client's effective address is the new address, and the change has status EFFECTIVE with no flagged documents.
      - given: A same-state change was submitted
        when: The client list is loaded
        then: The client has no pendingChangeStatus.
      - given: A same-state change has been recorded
        when: The change card is shown
        then: The Steps list has no 'Principal approval' step, and 'In effect' shows 'No approval needed'.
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
            - AddressChangeForm
            - changeSteps
            - AddressChangeCard
      tests:
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system holds a move to another state for approval and flags two tax documents. The current address stays in effect.
    criteria:
      - given: A client lives in NJ and the actor is an Advisor
        when: The advisor submits a valid address in NY
        then: The API returns 201, the change has status PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address.
      - given: A state change was submitted
        when: The change is read
        then: flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'.
      - given: A change is awaiting its first approval
        when: The client list is loaded
        then: The client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A change is awaiting its first approval
        when: The client page is shown
        then: The change card shows 'Awaiting approval', the flagged documents under 'Tax documents that may be affected', and a note that the current address stays in effect.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
            - STATE_CHANGE_DOCUMENTS
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - changeSteps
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
    description: The system keeps an out-of-state change pending after Supervising Principal approval and makes it effective after Tax Operations approval. It records both approvals in the change history.
    criteria:
      - given: A change is awaiting Supervising Principal approval
        when: A Supervising Principal approves it
        then: The API returns 200, the status becomes PENDING_TAX_OPERATIONS_APPROVAL, and the client's effective address remains unchanged.
      - given: A change is awaiting Tax Operations approval after the principal approved it
        when: A different person acting as Tax Operations approves it
        then: The API returns 200, the change becomes EFFECTIVE, and the proposed address becomes the client's effective address.
      - given: Both approvals have been recorded
        when: The history is read
        then: Its actions are 'Address change requested', 'Sent for approval', 'Approved', 'Approved', and 'Address effective', in that order. Each approval records the approver's name, role and time, and earlier entries remain unchanged.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - APPROVER_FOR_STATUS
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AddressChangeStatus
            - AuditEvent
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/components/History.tsx
          symbols:
            - History
      tests:
        - path: src/domain/address.test.ts
          name: keeps the change pending for Tax Operations after the principal approves
        - path: src/domain/address.test.ts
          name: makes the new address effective when Tax Operations approves
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system lets only an Advisor propose an address change, and checks the role before it validates the address.
    criteria:
      - given: The actor is a Supervising Principal
        when: They post an address change, even with an invalid address
        then: The API returns 403 FORBIDDEN, not 400, and nothing is saved.
      - given: The actor is an Advisor
        when: They post a valid address change
        then: The change is accepted.
      - given: The acting role is not Advisor
        when: The client page is shown
        then: "The form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'"
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
            - actorBodySchema
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system requires a Supervising Principal for the first approval and Tax Operations for the second, and shows the approval control to the role needed at the current stage.
    criteria:
      - given: A change is awaiting Supervising Principal approval
        when: An Advisor posts an approval
        then: The API returns 403 with 'You need the Supervising Principal role to approve an address change.'
      - given: A change is awaiting Tax Operations approval
        when: A Supervising Principal posts an approval
        then: The approval is refused because the Tax Operations role is required.
      - given: A change is pending and the acting role is not the role required at that stage
        when: The change card is shown
        then: There is no approve button and a locked note identifies the role being awaited.
      - given: A change is pending and the acting role is the role required at that stage
        when: The change card is shown
        then: The card shows 'Approve this change?' and 'Approve address change', and the current step caption reads 'Needs you'.
      - given: A Supervising Principal can approve the first stage
        when: The approval control is shown
        then: It says Tax Operations must also approve before the new address takes effect.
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
            - changeSteps
        - path: src/components/PageState.tsx
          symbols:
            - Locked
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: keeps the change pending for Tax Operations after the principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses to approve an address change that is not waiting for approval.
    criteria:
      - given: A change is already EFFECTIVE
        when: Tax Operations approves it again
        then: The API returns 409 CONFLICT with 'This address change is not waiting for approval.'
      - given: An approval ID does not match any change
        when: The approval is posted
        then: The API returns 404 NOT_FOUND.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - APPROVER_FOR_STATUS
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system validates the proposed address and returns one message per field. Nothing is saved when the address is invalid.
    criteria:
      - given: An Advisor posts an address with ZIP 'ABCDE'
        when: The request is handled
        then: The API returns 400 VALIDATION with the field 'proposedAddress.postalCode' set to 'Enter a 5-digit ZIP code'. The client has no address changes afterwards.
      - given: An address has an unknown state or a ZIP that is not 5 digits
        when: It is validated
        then: There is one error each for 'state' and 'postalCode'.
      - given: A valid address has a lower-case state such as 'ny'
        when: It is validated
        then: Values are trimmed and the state is upper-cased to 'NY'.
      - given: The advisor submits an empty form
        when: The server answers with field errors
        then: Messages such as 'Enter the street address' and 'Enter a 5-digit ZIP code' show next to their fields. Focus moves to the first field with an error.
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
  - id: CAP-ADDRESS-B08
    description: The system rejects a proposed address that matches the client's current address, ignoring case and extra spaces.
    criteria:
      - given: A client's current address is 41 Nassau Street, Princeton, NJ 08542
        when: An advisor proposes the same address with different case or extra spaces, such as ' princeton '
        then: The system returns a VALIDATION error (400) 'This is already the client’s mailing address.' and saves nothing.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one address change waiting for approval per client at a time.
    criteria:
      - given: A client has a change waiting for approval
        when: An advisor posts another change for that client
        then: "The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'"
      - given: A client has a pending change and the acting role is Advisor
        when: The client page is shown
        then: The form is replaced by a locked note naming the pending change id and saying another change can be requested once it is approved.
      - given: A client has a pending change
        when: The mailing address card is shown
        then: It shows a note that the change is waiting and the address stays in effect until then.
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
            - ClientPage
            - AddressChangeForm
      tests:
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The system returns a client with their address changes, newest first, and a 404 when the client does not exist.
    criteria:
      - given: A client has several address changes
        when: GET /api/clients/:id is called
        then: The response holds the client and addressChanges with the newest change first.
      - given: The client id does not exist
        when: GET /api/clients/C-9999 is called
        then: The API returns 404 NOT_FOUND 'Client not found.'
      - given: A client id in the browser URL does not exist
        when: The client page loads
        then: An error notice with a 'Back to clients' link is shown.
      - given: A client has no address changes
        when: The page is shown
        then: The 'No address changes yet' empty state is shown.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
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
            - PageLoading
            - EmptyState
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The system tells the advisor before submission whether the change takes effect immediately or needs two approvals.
    criteria:
      - given: The advisor has not chosen a state
        when: The form is shown
        then: The hint reads 'A move to another state needs approval first by a Supervising Principal and then by Tax Operations.'
      - given: The advisor picks a state different from the current one
        when: The hint updates
        then: It reads 'Moves from X to Y. This change needs approval first by a Supervising Principal and then by Tax Operations before it takes effect.'
      - given: The advisor picks the same state as the current one
        when: The hint updates
        then: It reads 'Stays in X. This change takes effect as soon as you submit.'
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
    description: The system shows each address change as a card with status, progress steps, old and new address, flagged documents and audit history.
    criteria:
      - given: A client has address changes
        when: The client page is shown
        then: Each change is an article named 'Address change AC-n' with its ID, title, requester and time, status badge, steps, 'Was' and 'New' addresses, and history.
      - given: An out-of-state change awaits the principal
        when: The steps are shown
        then: "'Requested' is done, 'Principal approval' is current, 'Tax Operations approval' is upcoming with 'After principal approval', and 'In effect' is upcoming."
      - given: An out-of-state change awaits Tax Operations
        when: The card is shown
        then: The badge reads 'Awaiting Tax Operations', the principal step is done with the approver's name, the Tax Operations step is current, and 'In effect' is upcoming.
      - given: An out-of-state change is effective
        when: The steps are shown
        then: Both approval steps are done and show their respective approvers' names.
      - given: A change has flagged documents
        when: The card is shown
        then: Each flagged document name is listed.
      - given: A history event is by the system
        when: It is shown
        then: It reads 'System' instead of a name and role.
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
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/format.ts
          symbols:
            - formatDateTime
            - formatDate
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AuditEvent
            - AddressChangeStatus
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system confirms submissions and approvals with a toast and notice, and shows API errors without losing the form.
    criteria:
      - given: An advisor submits a same-state change
        when: The API succeeds
        then: A toast 'Address updated' and the notice 'The new address is effective.' appear, the form is cleared, and the page scrolls to the top.
      - given: An advisor submits a move to another state
        when: The API succeeds
        then: A toast 'Change AC-n submitted' appears and the notice says the current address stays effective while approval is required.
      - given: A Supervising Principal approves an out-of-state change
        when: The API succeeds
        then: A toast 'Change AC-n approved' appears and the notice reads 'Supervising Principal approval recorded. Tax Operations approval is still required before the new address is effective.'
      - given: Tax Operations approves the second stage
        when: The API succeeds
        then: The notice reads 'Approved. The new address is effective.'
      - given: A submit or approval fails
        when: The API returns an error
        then: The error message shows in an error notice. For a submit, the typed address stays in the form and field errors show next to their fields.
      - given: A request is in progress
        when: The submit or approve button is shown
        then: The button is disabled and marked busy.
      - given: A toast is on screen
        when: 4.5 seconds pass or the user clicks 'Dismiss'
        then: The toast goes away. A newer toast replaces the one on screen.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - AddressChangeCard
            - ClientPage
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
            - LIFETIME_MS
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The system maps domain errors to HTTP statuses and returns a generic message for unexpected failures.
    criteria:
      - given: A rule fails
        when: The API responds
        then: "VALIDATION gives 400, FORBIDDEN 403, NOT_FOUND 404 and CONFLICT 409. The body is { error: { code, message, fields? } }."
      - given: An unexpected error is thrown
        when: The API responds
        then: It returns 500 with code INTERNAL and the message 'Something went wrong. Try again.' The error is logged on the server.
      - given: A request matches no route
        when: The API responds
        then: It returns 404 NOT_FOUND 'No such API route.'
      - given: An actor has a missing name, a name over 80 characters, or an unknown role
        when: A POST is sent
        then: The API returns 400 VALIDATION.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - STATUS
            - errorResponse
            - createApi
            - parse
            - actorSchema
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/api/contract.ts
          symbols:
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
  - id: CAP-ADDRESS-B15
    description: The system rejects Tax Operations approval when the actor's name matches the Supervising Principal approver's name.
    criteria:
      - given: A change awaits Tax Operations approval and has a Supervising Principal approval in its history
        when: An actor with role TAX_OPERATIONS and the same name as that approver posts approval
        then: The API returns 403 FORBIDDEN with 'Tax Operations approval must come from a different person than the Supervising Principal.' and the change remains pending.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
        - path: src/domain/errors.ts
          symbols:
            - DomainError
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: src/domain/address.test.ts
          name: keeps the change pending for Tax Operations after the principal approves
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval followed by Tax Operations approval.

## Purpose

Advisors change a client's mailing address. Supervising Principals and Tax Operations approve moves to another state. The system keeps the effective address and a history of each change.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, with no approval step and no flagged documents.

- **Given** A client lives in NJ and the actor is an Advisor, **when** The advisor submits a valid address that is also in NJ, **then** The API returns 201, the client's effective address is the new address, and the change has status EFFECTIVE with no flagged documents..
- **Given** A same-state change was submitted, **when** The client list is loaded, **then** The client has no pendingChangeStatus..
- **Given** A same-state change has been recorded, **when** The change card is shown, **then** The Steps list has no 'Principal approval' step, and 'In effect' shows 'No approval needed'..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `formatAddress`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `changeSteps`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `src/domain/address.test.ts`: "compares states without case or spaces"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for approval and flags two tax documents. The current address stays in effect.

- **Given** A client lives in NJ and the actor is an Advisor, **when** The advisor submits a valid address in NY, **then** The API returns 201, the change has status PENDING_PRINCIPAL_APPROVAL, and the client's effective address is still the NJ address..
- **Given** A state change was submitted, **when** The change is read, **then** flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'..
- **Given** A change is awaiting its first approval, **when** The client list is loaded, **then** The client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A change is awaiting its first approval, **when** The client page is shown, **then** The change card shows 'Awaiting approval', the flagged documents under 'Tax documents that may be affected', and a note that the current address stays in effect..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system keeps an out-of-state change pending after Supervising Principal approval and makes it effective after Tax Operations approval. It records both approvals in the change history.

- **Given** A change is awaiting Supervising Principal approval, **when** A Supervising Principal approves it, **then** The API returns 200, the status becomes PENDING_TAX_OPERATIONS_APPROVAL, and the client's effective address remains unchanged..
- **Given** A change is awaiting Tax Operations approval after the principal approved it, **when** A different person acting as Tax Operations approves it, **then** The API returns 200, the change becomes EFFECTIVE, and the proposed address becomes the client's effective address..
- **Given** Both approvals have been recorded, **when** The history is read, **then** Its actions are 'Address change requested', 'Sent for approval', 'Approved', 'Approved', and 'Address effective', in that order. Each approval records the approver's name, role and time, and earlier entries remain unchanged..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `APPROVER_FOR_STATUS`), `src/domain/types.ts` (`AddressChange`, `AddressChangeStatus`, `AuditEvent`), `server/api.ts` (`createApi`, `clientView`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "keeps the change pending for Tax Operations after the principal approves"; `src/domain/address.test.ts`: "makes the new address effective when Tax Operations approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change, and checks the role before it validates the address.

- **Given** The actor is a Supervising Principal, **when** They post an address change, even with an invalid address, **then** The API returns 403 FORBIDDEN, not 400, and nothing is saved..
- **Given** The actor is an Advisor, **when** They post a valid address change, **then** The change is accepted..
- **Given** The acting role is not Advisor, **when** The client page is shown, **then** The form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.

Code: `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `actorBodySchema`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/address.ts` (`proposeAddressChange`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/PageState.tsx` (`Locked`)

Tests: `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"

### CAP-ADDRESS-B05: The system requires a Supervising Principal for the first approval and Tax Operations for the second, and shows the approval control to the role needed at the current stage.

- **Given** A change is awaiting Supervising Principal approval, **when** An Advisor posts an approval, **then** The API returns 403 with 'You need the Supervising Principal role to approve an address change.'.
- **Given** A change is awaiting Tax Operations approval, **when** A Supervising Principal posts an approval, **then** The approval is refused because the Tax Operations role is required..
- **Given** A change is pending and the acting role is not the role required at that stage, **when** The change card is shown, **then** There is no approve button and a locked note identifies the role being awaited..
- **Given** A change is pending and the acting role is the role required at that stage, **when** The change card is shown, **then** The card shows 'Approve this change?' and 'Approve address change', and the current step caption reads 'Needs you'..
- **Given** A Supervising Principal can approve the first stage, **when** The approval control is shown, **then** It says Tax Operations must also approve before the new address takes effect..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`, `changeSteps`), `src/components/PageState.tsx` (`Locked`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "keeps the change pending for Tax Operations after the principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B06: The system refuses to approve an address change that is not waiting for approval.

- **Given** A change is already EFFECTIVE, **when** Tax Operations approves it again, **then** The API returns 409 CONFLICT with 'This address change is not waiting for approval.'.
- **Given** An approval ID does not match any change, **when** The approval is posted, **then** The API returns 404 NOT_FOUND..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `APPROVER_FOR_STATUS`), `server/api.ts` (`createApi`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B07: The system validates the proposed address and returns one message per field. Nothing is saved when the address is invalid.

- **Given** An Advisor posts an address with ZIP 'ABCDE', **when** The request is handled, **then** The API returns 400 VALIDATION with the field 'proposedAddress.postalCode' set to 'Enter a 5-digit ZIP code'. The client has no address changes afterwards..
- **Given** An address has an unknown state or a ZIP that is not 5 digits, **when** It is validated, **then** There is one error each for 'state' and 'postalCode'..
- **Given** A valid address has a lower-case state such as 'ny', **when** It is validated, **then** Values are trimmed and the state is upper-cased to 'NY'..
- **Given** The advisor submits an empty form, **when** The server answers with field errors, **then** Messages such as 'Enter the street address' and 'Enter a 5-digit ZIP code' show next to their fields. Focus moves to the first field with an error..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`parse`, `proposeBodySchema`, `createApi`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposed address that matches the client's current address, ignoring case and extra spaces.

- **Given** A client's current address is 41 Nassau Street, Princeton, NJ 08542, **when** An advisor proposes the same address with different case or extra spaces, such as ' princeton ', **then** The system returns a VALIDATION error (400) 'This is already the client’s mailing address.' and saves nothing..

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `src/domain/errors.ts` (`DomainError`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one address change waiting for approval per client at a time.

- **Given** A client has a change waiting for approval, **when** An advisor posts another change for that client, **then** The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'.
- **Given** A client has a pending change and the acting role is Advisor, **when** The client page is shown, **then** The form is replaced by a locked note naming the pending change id and saying another change can be requested once it is approved..
- **Given** A client has a pending change, **when** The mailing address card is shown, **then** It shows a note that the change is waiting and the address stays in effect until then..

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `server/api.test.ts`: "refuses a second change while one is pending (409)"; `src/domain/address.test.ts`: "refuses a second change while one is pending"

### CAP-ADDRESS-B10: The system returns a client with their address changes, newest first, and a 404 when the client does not exist.

- **Given** A client has several address changes, **when** GET /api/clients/:id is called, **then** The response holds the client and addressChanges with the newest change first..
- **Given** The client id does not exist, **when** GET /api/clients/C-9999 is called, **then** The API returns 404 NOT_FOUND 'Client not found.'.
- **Given** A client id in the browser URL does not exist, **when** The client page loads, **then** An error notice with a 'Back to clients' link is shown..
- **Given** A client has no address changes, **when** The page is shown, **then** The 'No address changes yet' empty state is shown..

Code: `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`, `PageLoading`, `EmptyState`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system tells the advisor before submission whether the change takes effect immediately or needs two approvals.

- **Given** The advisor has not chosen a state, **when** The form is shown, **then** The hint reads 'A move to another state needs approval first by a Supervising Principal and then by Tax Operations.'.
- **Given** The advisor picks a state different from the current one, **when** The hint updates, **then** It reads 'Moves from X to Y. This change needs approval first by a Supervising Principal and then by Tax Operations before it takes effect.'.
- **Given** The advisor picks the same state as the current one, **when** The hint updates, **then** It reads 'Stays in X. This change takes effect as soon as you submit.'.

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: none yet

### CAP-ADDRESS-B12: The system shows each address change as a card with status, progress steps, old and new address, flagged documents and audit history.

- **Given** A client has address changes, **when** The client page is shown, **then** Each change is an article named 'Address change AC-n' with its ID, title, requester and time, status badge, steps, 'Was' and 'New' addresses, and history..
- **Given** An out-of-state change awaits the principal, **when** The steps are shown, **then** 'Requested' is done, 'Principal approval' is current, 'Tax Operations approval' is upcoming with 'After principal approval', and 'In effect' is upcoming..
- **Given** An out-of-state change awaits Tax Operations, **when** The card is shown, **then** The badge reads 'Awaiting Tax Operations', the principal step is done with the approver's name, the Tax Operations step is current, and 'In effect' is upcoming..
- **Given** An out-of-state change is effective, **when** The steps are shown, **then** Both approval steps are done and show their respective approvers' names..
- **Given** A change has flagged documents, **when** The card is shown, **then** Each flagged document name is listed..
- **Given** A history event is by the system, **when** It is shown, **then** It reads 'System' instead of a name and role..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`, `ClientPage`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/format.ts` (`formatDateTime`, `formatDate`), `src/domain/types.ts` (`AddressChange`, `AuditEvent`, `AddressChangeStatus`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms submissions and approvals with a toast and notice, and shows API errors without losing the form.

- **Given** An advisor submits a same-state change, **when** The API succeeds, **then** A toast 'Address updated' and the notice 'The new address is effective.' appear, the form is cleared, and the page scrolls to the top..
- **Given** An advisor submits a move to another state, **when** The API succeeds, **then** A toast 'Change AC-n submitted' appears and the notice says the current address stays effective while approval is required..
- **Given** A Supervising Principal approves an out-of-state change, **when** The API succeeds, **then** A toast 'Change AC-n approved' appears and the notice reads 'Supervising Principal approval recorded. Tax Operations approval is still required before the new address is effective.'.
- **Given** Tax Operations approves the second stage, **when** The API succeeds, **then** The notice reads 'Approved. The new address is effective.'.
- **Given** A submit or approval fails, **when** The API returns an error, **then** The error message shows in an error notice. For a submit, the typed address stays in the form and field errors show next to their fields..
- **Given** A request is in progress, **when** The submit or approve button is shown, **then** The button is disabled and marked busy..
- **Given** A toast is on screen, **when** 4.5 seconds pass or the user clicks 'Dismiss', **then** The toast goes away. A newer toast replaces the one on screen..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`, `ClientPage`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/components/Notice.tsx` (`Notice`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The system maps domain errors to HTTP statuses and returns a generic message for unexpected failures.

- **Given** A rule fails, **when** The API responds, **then** VALIDATION gives 400, FORBIDDEN 403, NOT_FOUND 404 and CONFLICT 409. The body is { error: { code, message, fields? } }..
- **Given** An unexpected error is thrown, **when** The API responds, **then** It returns 500 with code INTERNAL and the message 'Something went wrong. Try again.' The error is logged on the server..
- **Given** A request matches no route, **when** The API responds, **then** It returns 404 NOT_FOUND 'No such API route.'.
- **Given** An actor has a missing name, a name over 80 characters, or an unknown role, **when** A POST is sent, **then** The API returns 400 VALIDATION..

Code: `server/api.ts` (`STATUS`, `errorResponse`, `createApi`, `parse`, `actorSchema`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "refuses a second change while one is pending (409)"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-ADDRESS-B15: The system rejects Tax Operations approval when the actor's name matches the Supervising Principal approver's name.

- **Given** A change awaits Tax Operations approval and has a Supervising Principal approval in its history, **when** An actor with role TAX_OPERATIONS and the same name as that approver posts approval, **then** The API returns 403 FORBIDDEN with 'Tax Operations approval must come from a different person than the Supervising Principal.' and the change remains pending..

Code: `src/domain/address.ts` (`approveAddressChange`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `src/domain/address.test.ts`: "keeps the change pending for Tax Operations after the principal approves"

## Business rules

- Only an Advisor can propose an address change. The role check runs before the address is validated.
- A Supervising Principal approves the first stage of an out-of-state change; Tax Operations approves the second.
- Tax Operations approval is rejected when its actor name exactly matches the name on the Supervising Principal approval in the change history.
- A change of state is a different two-letter state code, compared without case or surrounding spaces. It needs both approvals, and two documents are flagged: 'State tax residency certification' and 'State withholding election form'.
- A same-state change is EFFECTIVE at once and flags no documents.
- Until both approvals are complete, the client's effective address stays unchanged.
- A client can have only one change waiting for approval. This check runs before the same-address check.
- A proposed address equal to the current one (ignoring case, extra spaces and surrounding spaces) is rejected.
- Address rules: street 1 to 100 characters, city 1 to 60 characters, state is a US state code (including DC) shown upper-case, ZIP is exactly 5 digits. Values are trimmed.
- A change is pending while its status is not EFFECTIVE. The waiting statuses are PENDING_PRINCIPAL_APPROVAL and PENDING_TAX_OPERATIONS_APPROVAL.
- Each change keeps an append-only history. New entries are added for the request, the system step, each approval and the effective step.
- Address change IDs are sequential (AC-n) and come from a counter in the data file.
- The API returns a client's address changes newest first.

## Workflows

### Same-state address change

1. The advisor opens a client page and fills in street, city, state and ZIP.
2. The hint says the change takes effect as soon as it is submitted.
3. The advisor clicks 'Submit address change'.
4. The API checks the role and validates the address, then records the change as EFFECTIVE and updates the client.
5. The page shows the toast 'Address updated', the notice 'The new address is effective.' and the new mailing address.

### Move to another state with two approvals

1. The advisor enters an address in another state. The hint describes the two approvals, and the advisor submits the change.
2. The API records the change as PENDING_PRINCIPAL_APPROVAL and flags the two tax documents. The effective address does not change.
3. A Supervising Principal approves the change. The API records the approval and changes the status to PENDING_TAX_OPERATIONS_APPROVAL; the old address remains effective.
4. The page confirms the principal's approval and says Tax Operations approval is still required.
5. A different person acting as Tax Operations approves the change.
6. The API records the second approval, sets the change to EFFECTIVE and updates the client's address. The page confirms the new address is effective.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns { client, addressChanges } with the changes newest first. Returns 404 if the client does not exist. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the updated client view. Errors are 400, 403, 404 or 409. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal at the first stage; a different person acting as Tax Operations at the second. Returns 200 with the updated client view, or 403, 404 or 409. |

## Security

- There is no login. The actor (name and role) comes from the request body and is trusted, so any caller can claim any role.
- Role checks happen in the domain layer (requireRole), not only in the UI. The UI hides or locks actions the current role cannot use.
- The second approver check compares the submitted name exactly with the principal approval's recorded name; it does not verify identity.
- Every POST body is validated with Zod: the actor needs a non-empty name of at most 80 characters and a known role, and the address is validated field by field.
- Unexpected errors return a generic message with no internal detail.

## Known issues

- TODO-VERIFY: Approving an unknown change ID and a client mismatch have no test in the files seen.
- An approval attempt by the wrong role on a change that is already EFFECTIVE returns 409, not 403, because the pending check runs before the role check.
- The route hint and button states in the form (B11) have no direct UI test.
- The actor name sent by the client comes from the demo users, and the server does not check it matches the role. The different-person check relies on exact name equality.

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
- `src/components/Toast.tsx`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
