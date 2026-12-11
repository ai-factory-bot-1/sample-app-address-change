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
    description: The system holds a move to another state for Supervising Principal and then Tax Operations approval, and flags two tax documents. The current address stays in effect while it waits.
    criteria:
      - given: A client lives in NJ and the actor is an Advisor
        when: The advisor submits a valid address in NY
        then: The API returns 201, the change has status PENDING_PRINCIPAL_APPROVAL, and the effective address remains in NJ.
      - given: A state change was submitted
        when: The change is read
        then: Its flagged documents are 'State tax residency certification' and 'State withholding election form'.
      - given: A change is waiting at either approval stage
        when: The client list is loaded
        then: The client carries the corresponding pending change status.
      - given: A change is pending
        when: The client page is shown
        then: The card shows 'Awaiting approval', the flagged tax documents and a note that the current address stays in effect.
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
    description: A Supervising Principal's approval advances a state change to Tax Operations without changing the effective address.
    criteria:
      - given: A change is waiting for Supervising Principal approval
        when: A Supervising Principal approves it
        then: The API returns 200 with status PENDING_TAX_APPROVAL and the client's effective address remains unchanged.
      - given: The principal approves the change
        when: Its history is read
        then: An 'Approved' entry with the principal's name, role and time follows the existing entries, which remain unchanged.
      - given: The principal approves on the client page
        when: The request succeeds
        then: A toast confirms the approval and a notice says the change now waits for Tax Operations.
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
            - AddressChangeCard
            - ClientPage
            - approverLabel
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
      tests:
        - path: src/domain/address.test.ts
          name: needs principal then tax operations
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
    description: Approval controls and authorization follow the current stage of an address change.
    criteria:
      - given: A change is waiting for Supervising Principal approval
        when: The Supervising Principal views its card
        then: The card shows 'Approve this change?' and 'Approve address change', and explains that the change will then wait for Tax Operations.
      - given: A change is waiting for Tax Operations approval
        when: Tax Operations views its card
        then: The card shows the approval prompt and button and says the new address takes effect on approval.
      - given: A change is waiting for an approver and another role views the card
        when: The card renders
        then: It hides the approval button and shows a locked note naming the role needed.
      - given: A change is waiting for Tax Operations
        when: A Supervising Principal or Advisor posts an approval
        then: The API returns 403 FORBIDDEN naming Tax Operations, and the change is not applied.
      - given: A change is waiting for a Supervising Principal
        when: An Advisor posts an approval
        then: The API returns 403 FORBIDDEN naming the Supervising Principal.
      - given: A change is waiting for a Supervising Principal
        when: Tax Operations posts an approval
        then: The API returns 409 CONFLICT stating that the Supervising Principal must approve first.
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
          name: refuses out-of-order approval and requires a reason to refuse
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system refuses approvals that are out of order or no longer waiting.
    criteria:
      - given: A change is waiting for Supervising Principal approval
        when: Tax Operations attempts to approve it
        then: The system returns 409 CONFLICT saying the Supervising Principal must approve before Tax Operations, and changes nothing.
      - given: A change is already effective or refused
        when: An approval is posted
        then: The API returns 409 CONFLICT with 'This address change is not waiting for approval.' and changes nothing.
      - given: An approval ID does not match any change
        when: The approval is posted
        then: The API returns 404 NOT_FOUND.
      - given: A change is waiting for Tax Operations
        when: A Supervising Principal attempts to approve it
        then: The system returns 403 FORBIDDEN naming Tax Operations.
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
        - path: src/domain/address.test.ts
          name: refuses out-of-order approval and requires a reason to refuse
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
    description: The system allows only one address change waiting for approval per client at a time; a refused change does not keep the form locked.
    criteria:
      - given: A client has a change waiting at either approval stage
        when: An advisor posts another change
        then: "The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'"
      - given: A client has a pending change and the acting role is Advisor
        when: The client page is shown
        then: The form is replaced by a locked note naming the pending change, and the mailing address card says the current address stays in effect.
      - given: A client's change was refused and no other change is pending
        when: An Advisor opens the client page
        then: The refused change does not lock the address-change form, and the advisor can propose another change.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - isPending
            - refuseAddressChange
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
    description: The system tells the advisor before submission whether a change takes effect immediately or needs both approvals.
    criteria:
      - given: The advisor has not chosen a state
        when: The form is shown
        then: The hint reads 'A move to another state needs Supervising Principal approval, then Tax Operations approval.'
      - given: The advisor picks a state different from the current one
        when: The hint updates
        then: It names the old and new states and says Supervising Principal approval, then Tax Operations approval, is needed before the change takes effect.
      - given: The advisor picks the current state
        when: The hint updates
        then: It says the change takes effect as soon as it is submitted.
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
    description: The system shows each address change as a card with status, progress steps, addresses, flagged documents and audit history.
    criteria:
      - given: A client has address changes
        when: The client page is shown
        then: Each change is an article named 'Address change AC-n' with its ID, title, requester and time, status, steps, old and new addresses, and history.
      - given: A move is waiting for the principal
        when: The steps are shown
        then: Requested is done, Principal approval is current, and Tax Operations approval is upcoming after principal approval.
      - given: The principal has approved and Tax Operations has not
        when: The steps are shown
        then: Principal approval is done with the approver's name, Tax Operations approval is current, and its caption says 'Needs you' for the approver or 'Waiting for Tax Operations' for others.
      - given: Both approvals have been given
        when: The steps are shown
        then: Both approval steps are done and show their approvers' names, and In effect is done.
      - given: A change was refused
        when: The card is shown to an advisor
        then: It shows a Refused badge and a notice with the reason, refuser's name, role and time, plus the history. The Tax Operations step says 'Refused' and there is no In effect step.
      - given: A change has flagged documents or a system history event
        when: The card is shown
        then: It lists each flagged document and displays 'System' for the system event.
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
    description: The system confirms successful address actions with a toast and notice and displays errors without losing entered data.
    criteria:
      - given: An advisor submits a same-state change
        when: The API succeeds
        then: The toast says 'Address updated', the notice says 'The new address is effective.', the form clears and the page scrolls to the top.
      - given: An advisor submits a move to another state
        when: The API succeeds
        then: A 'Change AC-n submitted' toast and a notice about approval and the current address appear.
      - given: The principal or Tax Operations approves
        when: The API succeeds
        then: A 'Change AC-n approved' toast appears and the notice says either that the change waits for Tax Operations or that the new address is effective.
      - given: Tax Operations refuses a change
        when: The API succeeds
        then: A 'Change AC-n refused' toast and 'Refused. The current address stays in effect.' notice appear.
      - given: A submit or approval fails
        when: The API returns an error
        then: The error appears in a notice; a failed submission keeps the typed address and shows field errors.
      - given: A refusal fails
        when: The API returns an error
        then: The error appears beside the refusal reason input and the entered reason remains.
      - given: An address request is in progress
        when: Its action controls are shown
        then: The action buttons are disabled while the request is busy.
      - given: A toast is on screen
        when: 12 seconds pass or the user clicks 'Dismiss'
        then: The toast disappears; a newer toast replaces the one on screen.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - AddressChangeCard
            - ClientPage
            - approverLabel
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
    description: Tax Operations approval makes a state change effective and adds its approval to the history.
    criteria:
      - given: A Supervising Principal has approved a move to another state
        when: Tax Operations approves it
        then: The API returns 200, the change becomes EFFECTIVE and the client's mailing address becomes the proposed address.
      - given: Tax Operations approves the change
        when: The history is read
        then: An 'Approved' entry with the approver's name, Tax Operations role and time follows the principal's approval; an 'Address effective' system entry follows it and earlier entries remain unchanged.
      - given: Tax Operations approves on the client page
        when: The request succeeds
        then: The page shows an approval toast and the notice 'Approved. The new address is effective.'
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
            - AddressChangeCard
            - ClientPage
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/Toast.tsx
          symbols:
            - useToast
      tests:
        - path: src/domain/address.test.ts
          name: needs principal then tax operations
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B16
    description: Tax Operations can refuse a change at its approval stage by providing a reason, leaving the current address unchanged.
    criteria:
      - given: A change is waiting for Tax Operations
        when: Tax Operations submits a nonblank reason to refuse it
        then: The API returns 200, the change becomes REFUSED and the current mailing address remains unchanged.
      - given: Tax Operations submits a missing or blank reason
        when: The refusal is handled
        then: The API returns 400 VALIDATION with a reason field error and changes nothing.
      - given: A change is waiting for Tax Operations
        when: Another role posts a refusal
        then: The API returns 403 FORBIDDEN naming Tax Operations and changes nothing.
      - given: Tax Operations supplies a nonblank reason for a change not waiting at its stage
        when: The refusal is handled
        then: The API returns 409 CONFLICT and changes nothing.
      - given: A refusal succeeds
        when: The history is read
        then: A 'Refused' entry contains the trimmed reason and the refuser's name, role and time; all earlier entries, including the request and principal approval, remain unchanged.
      - given: Tax Operations views a change waiting for its approval
        when: The card renders
        then: It offers a required reason input and a 'Refuse address change' button.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - refuseAddressChange
            - canRefuseAddressChange
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - parse
            - clientView
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
        - path: src/components/Field.tsx
          symbols:
            - Field
            - describedBy
      tests:
        - path: server/api.test.ts
          name: validates, authorises and applies a refusal
        - path: src/domain/address.test.ts
          name: refuses out-of-order approval and requires a reason to refuse
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval followed by Tax Operations approval.

## Purpose

Advisors change a client's mailing address. Supervising Principals and Tax Operations review moves to another state, and Tax Operations can refuse them. The system keeps the current address until a change takes effect and records each change's history.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately, with no approval step and no flagged documents.

- **Given** A client lives in NJ and the actor is an Advisor, **when** The advisor submits a valid address that is also in NJ, **then** The API returns 201, the client's effective address is the new address, and the change has status EFFECTIVE with no flagged documents..
- **Given** A same-state change was submitted, **when** The client list is loaded, **then** The client has no pendingChangeStatus..
- **Given** A same-state change has been recorded, **when** The change card is shown, **then** The Steps list has no 'Principal approval' step, and 'In effect' shows 'No approval needed'..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `formatAddress`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `changeSteps`, `AddressChangeCard`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `src/domain/address.test.ts`: "compares states without case or spaces"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal and then Tax Operations approval, and flags two tax documents. The current address stays in effect while it waits.

- **Given** A client lives in NJ and the actor is an Advisor, **when** The advisor submits a valid address in NY, **then** The API returns 201, the change has status PENDING_PRINCIPAL_APPROVAL, and the effective address remains in NJ..
- **Given** A state change was submitted, **when** The change is read, **then** Its flagged documents are 'State tax residency certification' and 'State withholding election form'..
- **Given** A change is waiting at either approval stage, **when** The client list is loaded, **then** The client carries the corresponding pending change status..
- **Given** A change is pending, **when** The client page is shown, **then** The card shows 'Awaiting approval', the flagged tax documents and a note that the current address stays in effect..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `changeSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: A Supervising Principal's approval advances a state change to Tax Operations without changing the effective address.

- **Given** A change is waiting for Supervising Principal approval, **when** A Supervising Principal approves it, **then** The API returns 200 with status PENDING_TAX_APPROVAL and the client's effective address remains unchanged..
- **Given** The principal approves the change, **when** Its history is read, **then** An 'Approved' entry with the principal's name, role and time follows the existing entries, which remain unchanged..
- **Given** The principal approves on the client page, **when** The request succeeds, **then** A toast confirms the approval and a notice says the change now waits for Tax Operations..

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `ClientPage`, `approverLabel`), `src/components/History.tsx` (`History`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/domain/address.test.ts`: "needs principal then tax operations"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change, and checks the role before it validates the address.

- **Given** The actor is a Supervising Principal, **when** They post an address change, even with an invalid address, **then** The API returns 403 FORBIDDEN, not 400, and nothing is saved..
- **Given** The actor is an Advisor, **when** They post a valid address change, **then** The change is accepted..
- **Given** The acting role is not Advisor, **when** The client page is shown, **then** The form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.

Code: `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `actorBodySchema`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/address.ts` (`proposeAddressChange`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/PageState.tsx` (`Locked`)

Tests: `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"

### CAP-ADDRESS-B05: Approval controls and authorization follow the current stage of an address change.

- **Given** A change is waiting for Supervising Principal approval, **when** The Supervising Principal views its card, **then** The card shows 'Approve this change?' and 'Approve address change', and explains that the change will then wait for Tax Operations..
- **Given** A change is waiting for Tax Operations approval, **when** Tax Operations views its card, **then** The card shows the approval prompt and button and says the new address takes effect on approval..
- **Given** A change is waiting for an approver and another role views the card, **when** The card renders, **then** It hides the approval button and shows a locked note naming the role needed..
- **Given** A change is waiting for Tax Operations, **when** A Supervising Principal or Advisor posts an approval, **then** The API returns 403 FORBIDDEN naming Tax Operations, and the change is not applied..
- **Given** A change is waiting for a Supervising Principal, **when** An Advisor posts an approval, **then** The API returns 403 FORBIDDEN naming the Supervising Principal..
- **Given** A change is waiting for a Supervising Principal, **when** Tax Operations posts an approval, **then** The API returns 409 CONFLICT stating that the Supervising Principal must approve first..

Code: `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`, `changeSteps`), `src/components/PageState.tsx` (`Locked`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/address.test.ts`: "refuses out-of-order approval and requires a reason to refuse"

### CAP-ADDRESS-B06: The system refuses approvals that are out of order or no longer waiting.

- **Given** A change is waiting for Supervising Principal approval, **when** Tax Operations attempts to approve it, **then** The system returns 409 CONFLICT saying the Supervising Principal must approve before Tax Operations, and changes nothing..
- **Given** A change is already effective or refused, **when** An approval is posted, **then** The API returns 409 CONFLICT with 'This address change is not waiting for approval.' and changes nothing..
- **Given** An approval ID does not match any change, **when** The approval is posted, **then** The API returns 404 NOT_FOUND..
- **Given** A change is waiting for Tax Operations, **when** A Supervising Principal attempts to approve it, **then** The system returns 403 FORBIDDEN naming Tax Operations..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `APPROVER_FOR_STATUS`), `server/api.ts` (`createApi`, `STATUS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"; `src/domain/address.test.ts`: "refuses out-of-order approval and requires a reason to refuse"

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

### CAP-ADDRESS-B09: The system allows only one address change waiting for approval per client at a time; a refused change does not keep the form locked.

- **Given** A client has a change waiting at either approval stage, **when** An advisor posts another change, **then** The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'.
- **Given** A client has a pending change and the acting role is Advisor, **when** The client page is shown, **then** The form is replaced by a locked note naming the pending change, and the mailing address card says the current address stays in effect..
- **Given** A client's change was refused and no other change is pending, **when** An Advisor opens the client page, **then** The refused change does not lock the address-change form, and the advisor can propose another change..

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`, `refuseAddressChange`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`)

Tests: `server/api.test.ts`: "refuses a second change while one is pending (409)"; `src/domain/address.test.ts`: "refuses a second change while one is pending"

### CAP-ADDRESS-B10: The system returns a client with their address changes, newest first, and a 404 when the client does not exist.

- **Given** A client has several address changes, **when** GET /api/clients/:id is called, **then** The response holds the client and addressChanges with the newest change first..
- **Given** The client id does not exist, **when** GET /api/clients/C-9999 is called, **then** The API returns 404 NOT_FOUND 'Client not found.'.
- **Given** A client id in the browser URL does not exist, **when** The client page loads, **then** An error notice with a 'Back to clients' link is shown..
- **Given** A client has no address changes, **when** The page is shown, **then** The 'No address changes yet' empty state is shown..

Code: `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/PageState.tsx` (`PageError`, `PageLoading`, `EmptyState`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"

### CAP-ADDRESS-B11: The system tells the advisor before submission whether a change takes effect immediately or needs both approvals.

- **Given** The advisor has not chosen a state, **when** The form is shown, **then** The hint reads 'A move to another state needs Supervising Principal approval, then Tax Operations approval.'.
- **Given** The advisor picks a state different from the current one, **when** The hint updates, **then** It names the old and new states and says Supervising Principal approval, then Tax Operations approval, is needed before the change takes effect..
- **Given** The advisor picks the current state, **when** The hint updates, **then** It says the change takes effect as soon as it is submitted..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: none yet

### CAP-ADDRESS-B12: The system shows each address change as a card with status, progress steps, addresses, flagged documents and audit history.

- **Given** A client has address changes, **when** The client page is shown, **then** Each change is an article named 'Address change AC-n' with its ID, title, requester and time, status, steps, old and new addresses, and history..
- **Given** A move is waiting for the principal, **when** The steps are shown, **then** Requested is done, Principal approval is current, and Tax Operations approval is upcoming after principal approval..
- **Given** The principal has approved and Tax Operations has not, **when** The steps are shown, **then** Principal approval is done with the approver's name, Tax Operations approval is current, and its caption says 'Needs you' for the approver or 'Waiting for Tax Operations' for others..
- **Given** Both approvals have been given, **when** The steps are shown, **then** Both approval steps are done and show their approvers' names, and In effect is done..
- **Given** A change was refused, **when** The card is shown to an advisor, **then** It shows a Refused badge and a notice with the reason, refuser's name, role and time, plus the history. The Tax Operations step says 'Refused' and there is no In effect step..
- **Given** A change has flagged documents or a system history event, **when** The card is shown, **then** It lists each flagged document and displays 'System' for the system event..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`, `ClientPage`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/format.ts` (`formatDateTime`), `src/domain/types.ts` (`AddressChange`, `AuditEvent`, `AddressChangeStatus`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: The system confirms successful address actions with a toast and notice and displays errors without losing entered data.

- **Given** An advisor submits a same-state change, **when** The API succeeds, **then** The toast says 'Address updated', the notice says 'The new address is effective.', the form clears and the page scrolls to the top..
- **Given** An advisor submits a move to another state, **when** The API succeeds, **then** A 'Change AC-n submitted' toast and a notice about approval and the current address appear..
- **Given** The principal or Tax Operations approves, **when** The API succeeds, **then** A 'Change AC-n approved' toast appears and the notice says either that the change waits for Tax Operations or that the new address is effective..
- **Given** Tax Operations refuses a change, **when** The API succeeds, **then** A 'Change AC-n refused' toast and 'Refused. The current address stays in effect.' notice appear..
- **Given** A submit or approval fails, **when** The API returns an error, **then** The error appears in a notice; a failed submission keeps the typed address and shows field errors..
- **Given** A refusal fails, **when** The API returns an error, **then** The error appears beside the refusal reason input and the entered reason remains..
- **Given** An address request is in progress, **when** Its action controls are shown, **then** The action buttons are disabled while the request is busy..
- **Given** A toast is on screen, **when** 12 seconds pass or the user clicks 'Dismiss', **then** The toast disappears; a newer toast replaces the one on screen..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`, `ClientPage`, `approverLabel`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/components/Notice.tsx` (`Notice`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B14: The system maps domain errors to HTTP statuses and returns a generic message for unexpected failures.

- **Given** A rule fails, **when** The API responds, **then** VALIDATION gives 400, FORBIDDEN 403, NOT_FOUND 404 and CONFLICT 409. The body is { error: { code, message, fields? } }..
- **Given** An unexpected error is thrown, **when** The API responds, **then** It returns 500 with code INTERNAL and the message 'Something went wrong. Try again.' The error is logged on the server..
- **Given** A request matches no route, **when** The API responds, **then** It returns 404 NOT_FOUND 'No such API route.'.
- **Given** An actor has a missing name, a name over 80 characters, or an unknown role, **when** A POST is sent, **then** The API returns 400 VALIDATION..

Code: `server/api.ts` (`STATUS`, `errorResponse`, `createApi`, `parse`, `actorSchema`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`), `src/api/client.ts` (`ApiError`, `api`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "refuses a second change while one is pending (409)"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-ADDRESS-B15: Tax Operations approval makes a state change effective and adds its approval to the history.

- **Given** A Supervising Principal has approved a move to another state, **when** Tax Operations approves it, **then** The API returns 200, the change becomes EFFECTIVE and the client's mailing address becomes the proposed address..
- **Given** Tax Operations approves the change, **when** The history is read, **then** An 'Approved' entry with the approver's name, Tax Operations role and time follows the principal's approval; an 'Address effective' system entry follows it and earlier entries remain unchanged..
- **Given** Tax Operations approves on the client page, **when** The request succeeds, **then** The page shows an approval toast and the notice 'Approved. The new address is effective.'.

Code: `src/domain/address.ts` (`approveAddressChange`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `ClientPage`), `src/components/History.tsx` (`History`), `src/components/Toast.tsx` (`useToast`)

Tests: `src/domain/address.test.ts`: "needs principal then tax operations"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B16: Tax Operations can refuse a change at its approval stage by providing a reason, leaving the current address unchanged.

- **Given** A change is waiting for Tax Operations, **when** Tax Operations submits a nonblank reason to refuse it, **then** The API returns 200, the change becomes REFUSED and the current mailing address remains unchanged..
- **Given** Tax Operations submits a missing or blank reason, **when** The refusal is handled, **then** The API returns 400 VALIDATION with a reason field error and changes nothing..
- **Given** A change is waiting for Tax Operations, **when** Another role posts a refusal, **then** The API returns 403 FORBIDDEN naming Tax Operations and changes nothing..
- **Given** Tax Operations supplies a nonblank reason for a change not waiting at its stage, **when** The refusal is handled, **then** The API returns 409 CONFLICT and changes nothing..
- **Given** A refusal succeeds, **when** The history is read, **then** A 'Refused' entry contains the trimmed reason and the refuser's name, role and time; all earlier entries, including the request and principal approval, remain unchanged..
- **Given** Tax Operations views a change waiting for its approval, **when** The card renders, **then** It offers a required reason input and a 'Refuse address change' button..

Code: `src/domain/address.ts` (`refuseAddressChange`, `canRefuseAddressChange`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `readActor`, `parse`, `clientView`), `src/api/client.ts` (`api`), `src/pages/ClientPage.tsx` (`AddressChangeCard`), `src/components/Field.tsx` (`Field`, `describedBy`)

Tests: `server/api.test.ts`: "validates, authorises and applies a refusal"; `src/domain/address.test.ts`: "refuses out-of-order approval and requires a reason to refuse"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"

## Business rules

- Only an Advisor can propose an address change. The role check runs before the address is validated.
- For a state change, a Supervising Principal approves first and Tax Operations approves second. Only Tax Operations can refuse, and only while the change waits for Tax Operations.
- A change of state is a different two-letter state code, compared without case or surrounding spaces. It flags 'State tax residency certification' and 'State withholding election form'.
- A same-state change is EFFECTIVE at once and flags no documents.
- The effective address stays unchanged until Tax Operations approves a state change; refusal leaves it unchanged.
- A client can have only one change waiting for approval. This check runs before the same-address check.
- A proposed address equal to the current one, ignoring case and extra spaces, is rejected.
- Address rules: street 1 to 100 characters, city 1 to 60 characters, state is a US state code including DC shown upper-case, and ZIP is exactly 5 digits. Values are trimmed.
- A change is pending only in PENDING_PRINCIPAL_APPROVAL or PENDING_TAX_APPROVAL. EFFECTIVE and REFUSED are not pending.
- A refusal reason is trimmed and must not be blank.
- Each change keeps an append-only history. Requests, approvals, refusals and effective steps add entries without changing earlier entries.
- Address change IDs are sequential (AC-n) and come from a counter in the data file.
- The API returns a client's address changes newest first.

## Workflows

### Same-state address change

1. The advisor opens a client page and fills in street, city, state and ZIP.
2. The hint says the change takes effect as soon as it is submitted.
3. The advisor clicks 'Submit address change'.
4. The API checks the role and validates the address, then records the change as EFFECTIVE and updates the client.
5. The page shows the toast 'Address updated', the notice 'The new address is effective.' and the new mailing address.

### Move to another state

1. The advisor enters an address in another state and submits it.
2. The API records PENDING_PRINCIPAL_APPROVAL and flags the two tax documents. The current address remains effective and the form is locked while the change waits.
3. The user switches to Supervising Principal and approves the change.
4. The API appends the principal's approval and sets PENDING_TAX_APPROVAL without changing the address. The page says the change waits for Tax Operations.
5. The user switches to Tax Operations and approves the change.
6. The API appends the Tax Operations approval and effective event, sets EFFECTIVE and updates the address. The page shows an approval toast and an effective-address notice.

### Refuse a state change

1. After the principal approves, the user switches to Tax Operations.
2. Tax Operations enters a reason and clicks 'Refuse address change'.
3. The API validates the reason, appends the refusal and sets REFUSED without changing the address.
4. The page shows the refusal notice and history. An Advisor can propose another change if none is pending.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns { client, addressChanges } with changes newest first, or 404 if the client does not exist. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the updated client view, or 400, 403, 404 or 409. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. The current stage determines the approver. Returns 200 with the updated client view, or 400, 403, 404 or 409. |
| POST | `/api/address-changes/:id/refuse` | Body { actor, reason }. Tax Operations only. Returns 200 with the updated client view, or 400, 403, 404 or 409. |

## Security

- There is no login. The actor's name and role come from the request body and are trusted, so any caller can claim any role.
- The server enforces role checks independently of the UI. Refusal checks Tax Operations before parsing the reason; approval checks the current stage and required role.
- Every POST actor is validated: the name is non-empty and at most 80 characters, and the role must be known. Addresses and refusal reasons are also validated.
- Unexpected errors return a generic message with no internal detail.

## Known issues

- TODO-VERIFY: Approval of an unknown change ID and a client mismatch have no test in the files seen.
- Tax Operations approval before the principal returns 409, not the 403 requested for other roles at the principal stage. An approval of an effective or refused change also returns 409 before a role check.
- A principal attempting a second approval while the change waits for Tax Operations receives 403, not the conflict requested for an approval outside the actor's stage.
- The route hints and form button states have no direct UI test.
- The actor name sent by the client comes from the demo users, and the server does not check that it matches the role.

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
