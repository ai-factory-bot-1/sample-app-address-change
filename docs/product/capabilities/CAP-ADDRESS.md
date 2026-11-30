---
id: CAP-ADDRESS
title: Address changes
description: An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval.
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
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system validates a proposed address and returns one message per invalid field.
    criteria:
      - given: An advisor submits an address with a ZIP code that is not 5 digits
        when: The proposal is sent
        then: "The system answers 400 VALIDATION with the field error 'proposedAddress.postalCode': 'Enter a 5-digit ZIP code', and no address change is saved."
      - given: An address has an empty street or city, or a state that is not a US state code
        when: The proposal is validated
        then: The messages are 'Enter the street address', 'Enter the city' and 'Choose a US state'.
      - given: A street is longer than 100 characters or a city is longer than 60
        when: The address is validated
        then: The message is 'Use 100 characters or fewer' or 'Use 60 characters or fewer'.
      - given: An address has a lower-case state such as 'ny' and surrounding spaces
        when: The address is validated
        then: The values are trimmed and the state is upper-cased to 'NY'.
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
      tests:
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system makes a same-state address change effective immediately, with no approval step and no flagged documents.
    criteria:
      - given: A client lives in NJ and an advisor proposes another NJ address
        when: The proposal is accepted
        then: The answer is 201, the change status is EFFECTIVE, flaggedDocuments is empty and the client's effective address is the new address.
      - given: A same-state change was just made
        when: The client list is loaded
        then: The client has no pendingChangeStatus.
      - given: A same-state change is made
        when: Its history is read
        then: It has 'Address change requested' and a System entry 'Address effective'.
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
      tests:
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect meanwhile.
    criteria:
      - given: A client lives in NJ and an advisor proposes a New York address
        when: The proposal is accepted
        then: The answer is 201, the status is PENDING_PRINCIPAL_APPROVAL and changesState is true. The client's effective address is still the NJ address.
      - given: A state change is proposed
        when: The change is created
        then: flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'.
      - given: A state change is pending
        when: The client list is loaded
        then: That client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A state change is created
        when: Its history is read
        then: It has 'Address change requested' and a System entry 'Sent for approval' that says Supervising Principal approval is required.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - changesState
            - STATE_CHANGE_DOCUMENTS
            - APPROVER_FOR_STATUS
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/contract.ts
          symbols:
            - ClientView
            - ClientSummary
            - ClientsResponse
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/domain/address.test.ts
          name: holds a change of state for Supervising Principal approval and flags tax documents
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system lets only an Advisor propose an address change, and checks the role before it validates the address.
    criteria:
      - given: The actor is a Supervising Principal or Operations
        when: They propose an address change
        then: The system answers 403 FORBIDDEN with 'You need the Advisor role to propose an address change.'
      - given: A non-advisor sends an invalid address
        when: The proposal is sent
        then: The answer is 403, not 400.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
            - STATUS
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
      tests:
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system rejects a proposal that matches the client's current address and allows only one waiting change per client.
    criteria:
      - given: The proposed address equals the current one after ignoring case and extra spaces
        when: The proposal is made
        then: The system answers 400 VALIDATION with 'This is already the client’s mailing address.'
      - given: A client already has a change waiting for approval
        when: An advisor proposes another change
        then: The system answers 409 CONFLICT with 'This client already has an address change waiting for approval.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - sameAddress
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - errorResponse
      tests:
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system makes the proposed address effective when a Supervising Principal approves a pending change, and adds the approval to the history.
    criteria:
      - given: A change is PENDING_PRINCIPAL_APPROVAL
        when: A Supervising Principal approves it
        then: The answer is 200, the status is EFFECTIVE and the client's effective address is the proposed address.
      - given: A change is approved
        when: Its history is read
        then: "The actions are, in order: 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'."
      - given: A pending change
        when: The domain is asked who may approve it
        then: The approver is SUPERVISING_PRINCIPAL and canApproveAddressChange is true only for that role.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
            - canApproveAddressChange
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
      tests:
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system refuses an approval from the wrong role, an approval of a change that is not waiting, or an approval of an unknown change.
    criteria:
      - given: A pending change
        when: An Advisor tries to approve it
        then: The system answers 403 FORBIDDEN with 'You need the Supervising Principal role to approve an address change.'
      - given: A change that is already EFFECTIVE
        when: A Supervising Principal approves it
        then: The system answers 409 CONFLICT, 'This address change is not waiting for approval.'
      - given: An unknown change ID
        when: An approval is sent
        then: The system answers 404 NOT_FOUND, 'Address change not found.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B08
    description: The system returns a client with their address changes, newest first, and answers 404 for an unknown client.
    criteria:
      - given: A client has several address changes
        when: The client is loaded
        then: addressChanges are listed newest first.
      - given: A client ID that does not exist
        when: The client is requested
        then: The system answers 404 NOT_FOUND, 'Client not found.'
      - given: A client has no changes
        when: The client is loaded
        then: addressChanges is empty.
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
            - ApiError
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: server/api.test.ts
          name: returns field errors for an invalid address and saves nothing
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The client page shows the address-change form to an Advisor, with a hint on what will happen before they submit.
    criteria:
      - given: The acting role is Advisor and no change is pending
        when: The client page opens
        then: The 'Change mailing address' form shows Street address, City, State, ZIP code and a 'Submit address change' button.
      - given: No state is chosen in the form
        when: The form is shown
        then: The hint says 'A move to another state needs Supervising Principal approval.'
      - given: The chosen state differs from the current state
        when: The hint updates
        then: It says the change moves from the old state to the new one and waits for approval.
      - given: The chosen state equals the current state
        when: The hint updates
        then: It says the change takes effect as soon as you submit.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
        - path: src/domain/address.ts
          symbols:
            - changesState
            - US_STATES
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The client page shows field errors from the server next to the matching inputs, and moves focus to the first field with an error.
    criteria:
      - given: An Advisor submits the empty form
        when: The server answers 400 with field errors
        then: "'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields."
      - given: The form has errors
        when: The errors are shown
        then: The first invalid control gets focus and is scrolled to the middle of the screen.
      - given: The server rejects the change without field errors
        when: The error is received
        then: Its message appears in an error notice above the form.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/components/Field.tsx
          symbols:
            - Field
            - describedBy
            - useFocusFirstError
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests:
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The client page locks the address-change form with a note when the user is not an Advisor or a change is already pending.
    criteria:
      - given: The acting role is not Advisor
        when: The client page opens
        then: The form is replaced by 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'
      - given: The acting role is Advisor and a change is pending
        when: The client page opens
        then: The form is replaced by a note naming the pending change ID, saying you can request another once it is approved.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - ClientPage
        - path: src/components/PageState.tsx
          symbols:
            - Locked
        - path: src/domain/address.ts
          symbols:
            - isPending
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B12
    description: After a submit or an approval, the client page shows a toast and a page notice, and updates the effective address.
    criteria:
      - given: An Advisor submits a same-state change
        when: The server accepts it
        then: A toast says 'Address updated', the notice says 'The new address is effective.' and the form is cleared.
      - given: An Advisor submits a move to another state
        when: The server accepts it
        then: A toast says 'Change AC-n submitted'. The notice says a Supervising Principal must approve and the current address stays effective until then.
      - given: A Supervising Principal approves a pending change
        when: The approval succeeds
        then: A toast says 'Change AC-n approved', the notice says 'Approved. The new address is effective.' and the effective address shows the new address.
      - given: A toast is shown
        when: 4.5 seconds pass or the user clicks Dismiss
        then: The toast disappears. Only one toast shows at a time.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
            - approverLabel
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
            - LIFETIME_MS
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/useResource.ts
          symbols:
            - useResource
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: Each address change shows as a card with status, progress steps, old and new address, flagged tax documents, an approval area and its history.
    criteria:
      - given: A pending move to another state
        when: The card is shown
        then: It is named 'Address change AC-n'. The badge says 'Awaiting approval', the steps are Requested, Principal approval (current) and In effect, and the two tax documents are listed.
      - given: A same-state change
        when: The card is shown
        then: The badge says 'Effective' and there is no Principal approval step. The In effect caption says 'No approval needed'.
      - given: A pending change and a Supervising Principal is acting
        when: The card is shown
        then: The 'Approve address change' button and the caption 'Needs you' appear.
      - given: A pending change and the acting role is not Supervising Principal
        when: The card is shown
        then: A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.' and there is no button.
      - given: A change has history
        when: The card is shown
        then: The history lists each entry with action, time, detail and the actor and role, or 'System'.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - changeSteps
            - approverLabel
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
        - path: src/components/PageState.tsx
          symbols:
            - Locked
            - EmptyState
        - path: src/format.ts
          symbols:
            - formatDateTime
        - path: src/domain/address.ts
          symbols:
            - canApproveAddressChange
            - approverRole
            - isPending
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The client page shows a loading placeholder while data loads, an error page with a back link when loading fails, and an empty state when the client has no changes.
    criteria:
      - given: The client data is loading
        when: The page renders
        then: A 'Loading client…' placeholder shows.
      - given: The client ID does not exist
        when: The page loads
        then: An error notice shows the server message and a 'Back to clients' link.
      - given: The client has no address changes
        when: The page loads
        then: The empty state 'No address changes yet' shows.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: src/api/useResource.ts
          symbols:
            - useResource
            - ResourceState
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
            - EmptyState
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B15
    description: The browser API client turns failed API calls into errors that carry the server message, status and field errors.
    criteria:
      - given: The server answers with a non-2xx status and an error body
        when: The browser client reads it
        then: It throws an ApiError with the message, the status and the fields.
      - given: The failed response has no readable body
        when: The browser client reads it
        then: The message is 'Request failed (status)'.
    evidence:
      code:
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
            - request
        - path: src/api/contract.ts
          symbols:
            - ApiErrorBody
        - path: src/domain/types.ts
          symbols:
            - FieldErrors
      tests:
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ADDRESS-B16
    description: The system records every address change with an append-only audit history of who did what and when.
    criteria:
      - given: An advisor proposes a change
        when: It is saved
        then: The history starts with an 'Address change requested' entry showing the old and new address, the actor's name and role, and a timestamp.
      - given: A pending change is approved
        when: It is saved
        then: Entries 'Approved' (by the principal) and 'Address effective' (by System) are added after the existing entries.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
            - formatAddress
        - path: src/domain/types.ts
          symbols:
            - AuditEvent
            - AddressChange
            - AddressChangeStatus
        - path: src/components/History.tsx
          symbols:
            - History
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval.

## Purpose

Advisors use it to update a client's mailing address. Supervising Principals use it to approve moves to another state, which can affect tax documents. Every change keeps an audit history.

## Behaviors

### CAP-ADDRESS-B01: The system validates a proposed address and returns one message per invalid field.

- **Given** An advisor submits an address with a ZIP code that is not 5 digits, **when** The proposal is sent, **then** The system answers 400 VALIDATION with the field error 'proposedAddress.postalCode': 'Enter a 5-digit ZIP code', and no address change is saved..
- **Given** An address has an empty street or city, or a state that is not a US state code, **when** The proposal is validated, **then** The messages are 'Enter the street address', 'Enter the city' and 'Choose a US state'..
- **Given** A street is longer than 100 characters or a city is longer than 60, **when** The address is validated, **then** The message is 'Use 100 characters or fewer' or 'Use 60 characters or fewer'..
- **Given** An address has a lower-case state such as 'ny' and surrounding spaces, **when** The address is validated, **then** The values are trimmed and the state is upper-cased to 'NY'..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ADDRESS-B02: The system makes a same-state address change effective immediately, with no approval step and no flagged documents.

- **Given** A client lives in NJ and an advisor proposes another NJ address, **when** The proposal is accepted, **then** The answer is 201, the change status is EFFECTIVE, flaggedDocuments is empty and the client's effective address is the new address..
- **Given** A same-state change was just made, **when** The client list is loaded, **then** The client has no pendingChangeStatus..
- **Given** A same-state change is made, **when** Its history is read, **then** It has 'Address change requested' and a System entry 'Address effective'..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `formatAddress`), `server/api.ts` (`createApi`, `clientView`)

Tests: `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B03: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The client's current address stays in effect meanwhile.

- **Given** A client lives in NJ and an advisor proposes a New York address, **when** The proposal is accepted, **then** The answer is 201, the status is PENDING_PRINCIPAL_APPROVAL and changesState is true. The client's effective address is still the NJ address..
- **Given** A state change is proposed, **when** The change is created, **then** flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'..
- **Given** A state change is pending, **when** The client list is loaded, **then** That client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A state change is created, **when** Its history is read, **then** It has 'Address change requested' and a System entry 'Sent for approval' that says Supervising Principal approval is required..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `STATE_CHANGE_DOCUMENTS`, `APPROVER_FOR_STATUS`, `isPending`), `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`, `ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change, and checks the role before it validates the address.

- **Given** The actor is a Supervising Principal or Operations, **when** They propose an address change, **then** The system answers 403 FORBIDDEN with 'You need the Advisor role to propose an address change.'.
- **Given** A non-advisor sends an invalid address, **when** The proposal is sent, **then** The answer is 403, not 400..

Code: `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `STATUS`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/address.ts` (`proposeAddressChange`)

Tests: `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"

### CAP-ADDRESS-B05: The system rejects a proposal that matches the client's current address and allows only one waiting change per client.

- **Given** The proposed address equals the current one after ignoring case and extra spaces, **when** The proposal is made, **then** The system answers 400 VALIDATION with 'This is already the client’s mailing address.'.
- **Given** A client already has a change waiting for approval, **when** An advisor proposes another change, **then** The system answers 409 CONFLICT with 'This client already has an address change waiting for approval.'.

Code: `src/domain/address.ts` (`proposeAddressChange`, `sameAddress`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`)

Tests: `server/api.test.ts`: "refuses a second change while one is pending (409)"; `src/domain/address.test.ts`: "refuses a second change while one is pending"; `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B06: The system makes the proposed address effective when a Supervising Principal approves a pending change, and adds the approval to the history.

- **Given** A change is PENDING_PRINCIPAL_APPROVAL, **when** A Supervising Principal approves it, **then** The answer is 200, the status is EFFECTIVE and the client's effective address is the proposed address..
- **Given** A change is approved, **when** Its history is read, **then** The actions are, in order: 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'..
- **Given** A pending change, **when** The domain is asked who may approve it, **then** The approver is SUPERVISING_PRINCIPAL and canApproveAddressChange is true only for that role..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `canApproveAddressChange`, `isPending`), `server/api.ts` (`createApi`, `clientView`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B07: The system refuses an approval from the wrong role, an approval of a change that is not waiting, or an approval of an unknown change.

- **Given** A pending change, **when** An Advisor tries to approve it, **then** The system answers 403 FORBIDDEN with 'You need the Supervising Principal role to approve an address change.'.
- **Given** A change that is already EFFECTIVE, **when** A Supervising Principal approves it, **then** The system answers 409 CONFLICT, 'This address change is not waiting for approval.'.
- **Given** An unknown change ID, **when** An approval is sent, **then** The system answers 404 NOT_FOUND, 'Address change not found.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B08: The system returns a client with their address changes, newest first, and answers 404 for an unknown client.

- **Given** A client has several address changes, **when** The client is loaded, **then** addressChanges are listed newest first..
- **Given** A client ID that does not exist, **when** The client is requested, **then** The system answers 404 NOT_FOUND, 'Client not found.'.
- **Given** A client has no changes, **when** The client is loaded, **then** addressChanges is empty..

Code: `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`), `src/api/client.ts` (`api`, `ApiError`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"

### CAP-ADDRESS-B09: The client page shows the address-change form to an Advisor, with a hint on what will happen before they submit.

- **Given** The acting role is Advisor and no change is pending, **when** The client page opens, **then** The 'Change mailing address' form shows Street address, City, State, ZIP code and a 'Submit address change' button..
- **Given** No state is chosen in the form, **when** The form is shown, **then** The hint says 'A move to another state needs Supervising Principal approval.'.
- **Given** The chosen state differs from the current state, **when** The hint updates, **then** It says the change moves from the old state to the new one and waits for approval..
- **Given** The chosen state equals the current state, **when** The hint updates, **then** It says the change takes effect as soon as you submit..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`), `src/domain/address.ts` (`changesState`, `US_STATES`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B10: The client page shows field errors from the server next to the matching inputs, and moves focus to the first field with an error.

- **Given** An Advisor submits the empty form, **when** The server answers 400 with field errors, **then** 'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields..
- **Given** The form has errors, **when** The errors are shown, **then** The first invalid control gets focus and is scrolled to the middle of the screen..
- **Given** The server rejects the change without field errors, **when** The error is received, **then** Its message appears in an error notice above the form..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/components/AddressFields.tsx` (`AddressFields`), `src/api/client.ts` (`ApiError`, `api`), `src/components/Notice.tsx` (`Notice`)

Tests: `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B11: The client page locks the address-change form with a note when the user is not an Advisor or a change is already pending.

- **Given** The acting role is not Advisor, **when** The client page opens, **then** The form is replaced by 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.
- **Given** The acting role is Advisor and a change is pending, **when** The client page opens, **then** The form is replaced by a note naming the pending change ID, saying you can request another once it is approved..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`), `src/components/PageState.tsx` (`Locked`), `src/domain/address.ts` (`isPending`)

Tests: none yet

### CAP-ADDRESS-B12: After a submit or an approval, the client page shows a toast and a page notice, and updates the effective address.

- **Given** An Advisor submits a same-state change, **when** The server accepts it, **then** A toast says 'Address updated', the notice says 'The new address is effective.' and the form is cleared..
- **Given** An Advisor submits a move to another state, **when** The server accepts it, **then** A toast says 'Change AC-n submitted'. The notice says a Supervising Principal must approve and the current address stays effective until then..
- **Given** A Supervising Principal approves a pending change, **when** The approval succeeds, **then** A toast says 'Change AC-n approved', the notice says 'Approved. The new address is effective.' and the effective address shows the new address..
- **Given** A toast is shown, **when** 4.5 seconds pass or the user clicks Dismiss, **then** The toast disappears. Only one toast shows at a time..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`, `approverLabel`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B13: Each address change shows as a card with status, progress steps, old and new address, flagged tax documents, an approval area and its history.

- **Given** A pending move to another state, **when** The card is shown, **then** It is named 'Address change AC-n'. The badge says 'Awaiting approval', the steps are Requested, Principal approval (current) and In effect, and the two tax documents are listed..
- **Given** A same-state change, **when** The card is shown, **then** The badge says 'Effective' and there is no Principal approval step. The In effect caption says 'No approval needed'..
- **Given** A pending change and a Supervising Principal is acting, **when** The card is shown, **then** The 'Approve address change' button and the caption 'Needs you' appear..
- **Given** A pending change and the acting role is not Supervising Principal, **when** The card is shown, **then** A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.' and there is no button..
- **Given** A change has history, **when** The card is shown, **then** The history lists each entry with action, time, detail and the actor and role, or 'System'..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`, `approverLabel`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/PageState.tsx` (`Locked`, `EmptyState`), `src/format.ts` (`formatDateTime`), `src/domain/address.ts` (`canApproveAddressChange`, `approverRole`, `isPending`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B14: The client page shows a loading placeholder while data loads, an error page with a back link when loading fails, and an empty state when the client has no changes.

- **Given** The client data is loading, **when** The page renders, **then** A 'Loading client…' placeholder shows..
- **Given** The client ID does not exist, **when** The page loads, **then** An error notice shows the server message and a 'Back to clients' link..
- **Given** The client has no address changes, **when** The page loads, **then** The empty state 'No address changes yet' shows..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `src/api/useResource.ts` (`useResource`, `ResourceState`), `src/components/PageState.tsx` (`PageLoading`, `PageError`, `EmptyState`), `src/api/client.ts` (`api`, `ApiError`)

Tests: none yet

### CAP-ADDRESS-B15: The browser API client turns failed API calls into errors that carry the server message, status and field errors.

- **Given** The server answers with a non-2xx status and an error body, **when** The browser client reads it, **then** It throws an ApiError with the message, the status and the fields..
- **Given** The failed response has no readable body, **when** The browser client reads it, **then** The message is 'Request failed (status)'..

Code: `src/api/client.ts` (`ApiError`, `api`, `request`), `src/api/contract.ts` (`ApiErrorBody`), `src/domain/types.ts` (`FieldErrors`)

Tests: `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B16: The system records every address change with an append-only audit history of who did what and when.

- **Given** An advisor proposes a change, **when** It is saved, **then** The history starts with an 'Address change requested' entry showing the old and new address, the actor's name and role, and a timestamp..
- **Given** A pending change is approved, **when** It is saved, **then** Entries 'Approved' (by the principal) and 'Address effective' (by System) are added after the existing entries..

Code: `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`, `formatAddress`), `src/domain/types.ts` (`AuditEvent`, `AddressChange`, `AddressChangeStatus`), `src/components/History.tsx` (`History`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

## Business rules

- Only the ADVISOR role can propose an address change. The role is checked before the address is validated.
- Only the SUPERVISING_PRINCIPAL role can approve a pending address change (APPROVER_FOR_STATUS).
- A change is a state change when the trimmed, upper-cased two-letter state differs from the current address.
- A same-state change is EFFECTIVE at once, has no flagged documents and needs no approval.
- A move to another state is PENDING_PRINCIPAL_APPROVAL and flags 'State tax residency certification' and 'State withholding election form'. The client's effective address does not change until approval.
- A change counts as pending while its status is not EFFECTIVE (isPending).
- A client can have only one pending change at a time (409 CONFLICT).
- A proposed address that equals the current one, ignoring case and extra spaces, is rejected with a VALIDATION error.
- Address rules: street 1–100 characters, city 1–60 characters, state a valid US state or DC code, ZIP exactly 5 digits. Values are trimmed and the state is upper-cased.
- A change can be approved only once, and only for the client it belongs to (otherwise 409 CONFLICT).
- History entries are only appended, never edited or removed.
- Change IDs are sequential (AC-1, AC-2, …), taken from the db.counters.addressChange counter.

## Workflows

### Same-state address change

1. An Advisor opens a client page and fills in the address form.
2. The hint says the change takes effect as soon as you submit.
3. The Advisor clicks 'Submit address change'.
4. The server validates the address and saves a change with status EFFECTIVE.
5. The client's effective address updates. The page shows the toast 'Address updated' and the notice 'The new address is effective.'

### Move to another state with approval

1. An Advisor enters an address in a different state and submits.
2. The server saves a change with status PENDING_PRINCIPAL_APPROVAL and flags the two tax documents.
3. The page shows the notice that a Supervising Principal must approve. The current address stays effective, and the form is locked until the change is resolved.
4. The user switches to Supervising Principal in the top bar.
5. The Principal opens the change card, checks the flagged documents and clicks 'Approve address change'.
6. The server sets the change to EFFECTIVE, updates the client address and appends 'Approved' and 'Address effective' to the history.
7. The page shows 'Approved. The new address is effective.'

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients` | Lists clients. A client with a change waiting for approval carries pendingChangeStatus. |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. Answers 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Answers 201 with the client view, 400 for validation, 403 for the wrong role, 404 for an unknown client and 409 if a change is already pending. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal only. Answers 200 with the client view, 403 for the wrong role, 404 for an unknown change or client and 409 if the change is not waiting for approval. |

## Security

- There is no login. The actor (name and role) comes from the request body, and the UI sets it from the 'Acting as' picker. The server trusts the role it is sent, so role checks are not real authentication.
- The actor is validated with a Zod schema: name 1–80 characters after trimming, role one of the known roles. An invalid actor gives 400 VALIDATION.
- The server checks the role (requireRole) in the domain functions for both proposing and approving. The UI hides or locks controls, but the server enforces the rules.
- Proposal input is validated server-side with addressSchema. Unexpected errors return a generic 500 INTERNAL message and do not expose details.
- Writes are saved with a temp file and rename, one at a time. If a change throws, nothing is saved.

## Known issues

- The role is self-declared in the request body, so any caller can claim to be a Supervising Principal. This is by design for the demo.
- On approval, the server looks up the change and the client before it checks the role, so an unknown change ID gives 404 even for the wrong role. A proposal checks the role first.
- The 'Approved. The change now waits for a …' branch in AddressChangeCard cannot happen today, because there is only one approval status.
- The 404 for an unknown change on approve and the locked-form states (non-Advisor, pending change) have no tests.
- The 'Same address' rejection has no field errors, so its message shows only in the form's error notice.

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
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
