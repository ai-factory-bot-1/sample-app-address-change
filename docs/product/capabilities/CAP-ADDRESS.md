---
id: CAP-ADDRESS
title: Address changes
description: An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Each change has a step view and a history.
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
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system makes a same-state address change effective immediately and leaves nothing pending.
    criteria:
      - given: An Advisor is acting on a client whose address is in NJ
        when: They submit a valid new address that is also in NJ
        then: The API returns 201, the client's effective address is the new address, and the change has status EFFECTIVE with no flagged documents.
      - given: A same-state change was just submitted
        when: The client list is loaded
        then: That client has no pendingChangeStatus.
      - given: A same-state change was just submitted in the UI
        when: The response arrives
        then: The page shows the toast 'Address updated' and the notice 'The new address is effective.'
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
  - id: CAP-ADDRESS-B02
    description: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The current address stays effective until approval.
    criteria:
      - given: An Advisor is acting on a client whose address is in NJ
        when: They submit a valid address in NY
        then: The API returns 201 and the change has status PENDING_PRINCIPAL_APPROVAL with changesState true. The client's effective address is still the NJ address.
      - given: A state-change request is created
        when: The change is read
        then: flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'.
      - given: A change is pending
        when: The client list is loaded
        then: That client shows pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A pending change exists in the UI
        when: The client page renders
        then: It shows a note that the change is waiting and the address stays in effect, an 'Awaiting approval' badge on the change card, and the flagged documents listed under 'Tax documents that may be affected'.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - STATE_CHANGE_DOCUMENTS
            - changesState
            - isPending
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeCard
            - AddressChangeForm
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
    description: The system lets a Supervising Principal approve a pending change, which makes the proposed address effective.
    criteria:
      - given: A change is pending and the actor is a Supervising Principal
        when: They approve it
        then: The API returns 200, the change status is EFFECTIVE, and the client's effective address is the proposed address.
      - given: A change is pending and the acting role is Supervising Principal
        when: The client page shows the change card
        then: The card shows an 'Approve address change' button. After approval the page shows the toast 'Change AC-n approved' and the notice 'Approved. The new address is effective.'
      - given: A change is pending and the acting role is not Supervising Principal
        when: The change card renders
        then: No approve button shows. A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'
      - given: A pending change
        when: The domain is asked who may approve
        then: The approver role is SUPERVISING_PRINCIPAL. canApproveAddressChange is true for a Supervising Principal and false for an Advisor.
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
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - approverLabel
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B04
    description: The system lets only an Advisor propose an address change, and checks the role before validating the address.
    criteria:
      - given: The actor's role is Supervising Principal
        when: They post an address change
        then: The API returns 403 with the message 'You need the Advisor role to propose an address change.' It does this even when the address is invalid.
      - given: The acting role is not Advisor
        when: The client page renders
        then: "The form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'"
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - STATUS
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system rejects an approval from anyone who is not a Supervising Principal.
    criteria:
      - given: A pending change
        when: An Advisor posts to the approve endpoint
        then: The API returns 403.
      - given: A pending change
        when: The domain approves with an Advisor actor
        then: It throws 'You need the Supervising Principal role to approve an address change.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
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
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system validates the proposed address and returns one message per field. Nothing is saved when it is invalid.
    criteria:
      - given: A proposed address with ZIP 'ABCDE'
        when: It is submitted
        then: "The API returns 400 with fields {'proposedAddress.postalCode': 'Enter a 5-digit ZIP code'}, and the client's address changes list stays empty."
      - given: A proposed address with an unknown state and a ZIP of fewer than 5 digits
        when: It is validated
        then: Both the state and the postalCode fields have errors.
      - given: A lower-case state such as 'ny'
        when: It is validated
        then: The state is upper-cased to 'NY'.
      - given: The form is submitted empty in the UI
        when: The server responds with field errors
        then: Messages such as 'Enter the street address' and 'Enter a 5-digit ZIP code' show next to the matching fields and focus moves to the first field with an error.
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
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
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
  - id: CAP-ADDRESS-B07
    description: The system decides whether a change moves to another state by comparing state codes without regard to case or surrounding spaces.
    criteria:
      - given: A client in NJ
        when: The proposed state is ' nj '
        then: changesState is false, so the change is same-state.
      - given: A client in NJ
        when: The proposed state is NY
        then: changesState is true.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - changesState
      tests:
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B08
    description: The system rejects a proposed address that is the same as the client's current address, ignoring case and spacing.
    criteria:
      - given: A client's current address
        when: An Advisor proposes the same address with different case or extra spaces, for example city ' princeton '
        then: "The system rejects it with a VALIDATION error: 'This is already the client’s mailing address.'"
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - proposeAddressChange
        - path: server/api.ts
          symbols:
            - STATUS
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one pending address change per client and tells the user why a second one is blocked.
    criteria:
      - given: A client already has a pending change
        when: An Advisor submits another change
        then: The API returns 409 (CONFLICT) and nothing is saved.
      - given: A client has a pending change and the acting role is Advisor
        when: The client page renders
        then: The form is replaced by a locked note saying address change AC-n is waiting and another can be requested once it is approved.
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
            - AddressChangeForm
            - ClientPage
      tests:
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The system refuses to approve a change that is not waiting for approval.
    criteria:
      - given: A change that is already EFFECTIVE
        when: A Supervising Principal approves it again
        then: "The system rejects it with a CONFLICT error: 'This address change is not waiting for approval.' The API returns 409."
      - given: An approval request for a change ID that does not exist
        when: It is posted
        then: The API returns 404 with 'Address change not found.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - approverRole
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The system shows the advisor, before they submit, what will happen to the address they are entering.
    criteria:
      - given: The Advisor has not chosen a state
        when: The form is shown
        then: A hint reads 'A move to another state needs Supervising Principal approval.'
      - given: The Advisor chooses a state different from the current one
        when: The form updates
        then: The hint says the address moves from the current state to the chosen state and waits for approval.
      - given: The Advisor chooses the same state as the current one
        when: The form updates
        then: The hint says the change takes effect as soon as it is submitted.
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
    description: The system shows each address change as a step view that fits its route. A same-state change has no approval step.
    criteria:
      - given: A pending move to another state
        when: The change card renders
        then: The steps are Requested (done), Principal approval (current, caption 'Needs you' for an approver or 'Waiting for approval' for others) and In effect (upcoming, 'After approval').
      - given: An approved move to another state
        when: The change card renders
        then: All three steps are done. Principal approval shows the approver's name and In effect shows the date and time of the last history event.
      - given: A same-state change
        when: The change card renders
        then: Only Requested and In effect show, and In effect has the caption 'No approval needed'.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - changeSteps
            - AddressChangeCard
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B13
    description: The system records every address change with an append-only history that shows who did what and when.
    criteria:
      - given: A move to another state is proposed
        when: The change is created
        then: History holds 'Address change requested' and 'Sent for approval'. The second entry is by System and names the old and new state.
      - given: A pending change is approved
        when: The change is updated
        then: "'Approved' (by the approver) and 'Address effective' (by System) are appended after the earlier entries."
      - given: A same-state change
        when: It is created
        then: History holds 'Address change requested' and 'Address effective' (by System).
      - given: A change card renders
        when: History is shown
        then: Entries are listed oldest first with the action, time, detail, and actor with role label, or 'System'.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/domain/types.ts
          symbols:
            - AuditEvent
            - AddressChange
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
    provenance: inferred
  - id: CAP-ADDRESS-B14
    description: The system returns a client with their address changes, newest first, and returns 404 for an unknown client.
    criteria:
      - given: A client has several address changes
        when: GET /api/clients/:id is called
        then: The response has the client and addressChanges with the newest change first.
      - given: A client ID that does not exist
        when: GET /api/clients/:id is called
        then: The API returns 404.
      - given: The client page is opened for an ID that does not exist
        when: The load fails
        then: The page shows the error message and a 'Back to clients' link.
      - given: A change was submitted or approved from the client page
        when: The response arrives
        then: The page replaces its data with the returned client view and scrolls to the top.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/contract.ts
          symbols:
            - ClientView
            - ClientsResponse
            - ClientSummary
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/components/PageState.tsx
          symbols:
            - PageError
            - PageLoading
            - EmptyState
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B15
    description: The system confirms what the user just did with a short-lived toast and a notice that explains the new state.
    criteria:
      - given: A state-change request was submitted
        when: The response arrives
        then: A toast reads 'Change AC-n submitted'. A notice says the state changes, so a Supervising Principal must approve and the current address stays effective until then.
      - given: A toast is shown
        when: 4.5 seconds pass or the user clicks Dismiss
        then: The toast goes away. Only one toast shows at a time.
      - given: A submit or approve call fails
        when: The error returns
        then: An error notice with the server message shows, and the button is enabled again.
    evidence:
      code:
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
            - LIFETIME_MS
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
            - AddressChangeCard
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
---

# Address changes

An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Each change has a step view and a history.

## Purpose

Advisors change a client's mailing address, and Supervising Principals approve moves to another state. The approval step exists because a state change affects tax documents. Every change keeps an audit trail.

## Behaviors

### CAP-ADDRESS-B01: The system makes a same-state address change effective immediately and leaves nothing pending.

- **Given** An Advisor is acting on a client whose address is in NJ, **when** They submit a valid new address that is also in NJ, **then** The API returns 201, the client's effective address is the new address, and the change has status EFFECTIVE with no flagged documents..
- **Given** A same-state change was just submitted, **when** The client list is loaded, **then** That client has no pendingChangeStatus..
- **Given** A same-state change was just submitted in the UI, **when** The response arrives, **then** The page shows the toast 'Address updated' and the notice 'The new address is effective.'.

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`, `formatAddress`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`)

Tests: `src/domain/address.test.ts`: "makes a same-state address effective immediately"; `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"

### CAP-ADDRESS-B02: The system holds a move to another state for Supervising Principal approval and flags two tax documents. The current address stays effective until approval.

- **Given** An Advisor is acting on a client whose address is in NJ, **when** They submit a valid address in NY, **then** The API returns 201 and the change has status PENDING_PRINCIPAL_APPROVAL with changesState true. The client's effective address is still the NJ address..
- **Given** A state-change request is created, **when** The change is read, **then** flaggedDocuments holds 'State tax residency certification' and 'State withholding election form'..
- **Given** A change is pending, **when** The client list is loaded, **then** That client shows pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A pending change exists in the UI, **when** The client page renders, **then** It shows a note that the change is waiting and the address stays in effect, an 'Awaiting approval' badge on the change card, and the flagged documents listed under 'Tax documents that may be affected'..

Code: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `changesState`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeCard`, `AddressChangeForm`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B03: The system lets a Supervising Principal approve a pending change, which makes the proposed address effective.

- **Given** A change is pending and the actor is a Supervising Principal, **when** They approve it, **then** The API returns 200, the change status is EFFECTIVE, and the client's effective address is the proposed address..
- **Given** A change is pending and the acting role is Supervising Principal, **when** The client page shows the change card, **then** The card shows an 'Approve address change' button. After approval the page shows the toast 'Change AC-n approved' and the notice 'Approved. The new address is effective.'.
- **Given** A change is pending and the acting role is not Supervising Principal, **when** The change card renders, **then** No approve button shows. A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'.
- **Given** A pending change, **when** The domain is asked who may approve, **then** The approver role is SUPERVISING_PRINCIPAL. canApproveAddressChange is true for a Supervising Principal and false for an Advisor..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets only an Advisor propose an address change, and checks the role before validating the address.

- **Given** The actor's role is Supervising Principal, **when** They post an address change, **then** The API returns 403 with the message 'You need the Advisor role to propose an address change.' It does this even when the address is invalid..
- **Given** The acting role is not Advisor, **when** The client page renders, **then** The form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.

Code: `src/domain/address.ts` (`proposeAddressChange`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `server/api.ts` (`createApi`, `readActor`, `STATUS`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ADDRESS-B05: The system rejects an approval from anyone who is not a Supervising Principal.

- **Given** A pending change, **when** An Advisor posts to the approve endpoint, **then** The API returns 403..
- **Given** A pending change, **when** The domain approves with an Advisor actor, **then** It throws 'You need the Supervising Principal role to approve an address change.'.

Code: `src/domain/address.ts` (`approveAddressChange`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"

### CAP-ADDRESS-B06: The system validates the proposed address and returns one message per field. Nothing is saved when it is invalid.

- **Given** A proposed address with ZIP 'ABCDE', **when** It is submitted, **then** The API returns 400 with fields {'proposedAddress.postalCode': 'Enter a 5-digit ZIP code'}, and the client's address changes list stays empty..
- **Given** A proposed address with an unknown state and a ZIP of fewer than 5 digits, **when** It is validated, **then** Both the state and the postalCode fields have errors..
- **Given** A lower-case state such as 'ny', **when** It is validated, **then** The state is upper-cased to 'NY'..
- **Given** The form is submitted empty in the UI, **when** The server responds with field errors, **then** Messages such as 'Enter the street address' and 'Enter a 5-digit ZIP code' show next to the matching fields and focus moves to the first field with an error..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`parse`, `proposeBodySchema`, `createApi`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `api`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B07: The system decides whether a change moves to another state by comparing state codes without regard to case or surrounding spaces.

- **Given** A client in NJ, **when** The proposed state is ' nj ', **then** changesState is false, so the change is same-state..
- **Given** A client in NJ, **when** The proposed state is NY, **then** changesState is true..

Code: `src/domain/address.ts` (`changesState`)

Tests: `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B08: The system rejects a proposed address that is the same as the client's current address, ignoring case and spacing.

- **Given** A client's current address, **when** An Advisor proposes the same address with different case or extra spaces, for example city ' princeton ', **then** The system rejects it with a VALIDATION error: 'This is already the client’s mailing address.'.

Code: `src/domain/address.ts` (`sameAddress`, `proposeAddressChange`), `server/api.ts` (`STATUS`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"

### CAP-ADDRESS-B09: The system allows only one pending address change per client and tells the user why a second one is blocked.

- **Given** A client already has a pending change, **when** An Advisor submits another change, **then** The API returns 409 (CONFLICT) and nothing is saved..
- **Given** A client has a pending change and the acting role is Advisor, **when** The client page renders, **then** The form is replaced by a locked note saying address change AC-n is waiting and another can be requested once it is approved..

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`)

Tests: `server/api.test.ts`: "refuses a second change while one is pending (409)"; `src/domain/address.test.ts`: "refuses a second change while one is pending"

### CAP-ADDRESS-B10: The system refuses to approve a change that is not waiting for approval.

- **Given** A change that is already EFFECTIVE, **when** A Supervising Principal approves it again, **then** The system rejects it with a CONFLICT error: 'This address change is not waiting for approval.' The API returns 409..
- **Given** An approval request for a change ID that does not exist, **when** It is posted, **then** The API returns 404 with 'Address change not found.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B11: The system shows the advisor, before they submit, what will happen to the address they are entering.

- **Given** The Advisor has not chosen a state, **when** The form is shown, **then** A hint reads 'A move to another state needs Supervising Principal approval.'.
- **Given** The Advisor chooses a state different from the current one, **when** The form updates, **then** The hint says the address moves from the current state to the chosen state and waits for approval..
- **Given** The Advisor chooses the same state as the current one, **when** The form updates, **then** The hint says the change takes effect as soon as it is submitted..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`)

Tests: none yet

### CAP-ADDRESS-B12: The system shows each address change as a step view that fits its route. A same-state change has no approval step.

- **Given** A pending move to another state, **when** The change card renders, **then** The steps are Requested (done), Principal approval (current, caption 'Needs you' for an approver or 'Waiting for approval' for others) and In effect (upcoming, 'After approval')..
- **Given** An approved move to another state, **when** The change card renders, **then** All three steps are done. Principal approval shows the approver's name and In effect shows the date and time of the last history event..
- **Given** A same-state change, **when** The change card renders, **then** Only Requested and In effect show, and In effect has the caption 'No approval needed'..

Code: `src/pages/ClientPage.tsx` (`changeSteps`, `AddressChangeCard`), `src/components/Steps.tsx` (`Steps`, `Step`)

Tests: none yet

### CAP-ADDRESS-B13: The system records every address change with an append-only history that shows who did what and when.

- **Given** A move to another state is proposed, **when** The change is created, **then** History holds 'Address change requested' and 'Sent for approval'. The second entry is by System and names the old and new state..
- **Given** A pending change is approved, **when** The change is updated, **then** 'Approved' (by the approver) and 'Address effective' (by System) are appended after the earlier entries..
- **Given** A same-state change, **when** It is created, **then** History holds 'Address change requested' and 'Address effective' (by System)..
- **Given** A change card renders, **when** History is shown, **then** Entries are listed oldest first with the action, time, detail, and actor with role label, or 'System'..

Code: `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/components/History.tsx` (`History`), `src/domain/types.ts` (`AuditEvent`, `AddressChange`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"

### CAP-ADDRESS-B14: The system returns a client with their address changes, newest first, and returns 404 for an unknown client.

- **Given** A client has several address changes, **when** GET /api/clients/:id is called, **then** The response has the client and addressChanges with the newest change first..
- **Given** A client ID that does not exist, **when** GET /api/clients/:id is called, **then** The API returns 404..
- **Given** The client page is opened for an ID that does not exist, **when** The load fails, **then** The page shows the error message and a 'Back to clients' link..
- **Given** A change was submitted or approved from the client page, **when** The response arrives, **then** The page replaces its data with the returned client view and scrolls to the top..

Code: `server/api.ts` (`createApi`, `clientView`), `src/api/contract.ts` (`ClientView`, `ClientsResponse`, `ClientSummary`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`PageError`, `PageLoading`, `EmptyState`), `src/pages/ClientPage.tsx` (`ClientPage`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B15: The system confirms what the user just did with a short-lived toast and a notice that explains the new state.

- **Given** A state-change request was submitted, **when** The response arrives, **then** A toast reads 'Change AC-n submitted'. A notice says the state changes, so a Supervising Principal must approve and the current address stays effective until then..
- **Given** A toast is shown, **when** 4.5 seconds pass or the user clicks Dismiss, **then** The toast goes away. Only one toast shows at a time..
- **Given** A submit or approve call fails, **when** The error returns, **then** An error notice with the server message shows, and the button is enabled again..

Code: `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/components/Notice.tsx` (`Notice`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

## Business rules

- Only an Advisor can propose an address change.
- Only a Supervising Principal can approve a pending address change.
- A change that keeps the same two-letter state is EFFECTIVE at once, with no flagged documents.
- A change to another state gets status PENDING_PRINCIPAL_APPROVAL and flags 'State tax residency certification' and 'State withholding election form'.
- While a change is pending, the client's effective address does not change.
- A client can have only one pending change at a time. A change is pending when its status is not EFFECTIVE.
- A proposed address that equals the current one (ignoring case and extra spaces) is rejected.
- Address rules: street 1–100 characters, city 1–60 characters, state must be a US state or DC (upper-cased), ZIP exactly 5 digits.
- The role is checked before the address is validated, so a wrong role gets 403 even with a bad body.
- A change can be approved only once. It must be pending and belong to the client.
- Address change IDs are sequential, in the form AC-n, taken from a counter in the data file.
- History entries are only appended, never edited or removed.

## Workflows

### Same-state address change

1. The Advisor opens the client page and fills in street address, city, state and ZIP code.
2. The hint says the change takes effect as soon as it is submitted.
3. The Advisor clicks 'Submit address change'.
4. The API checks the role and the address and creates a change with status EFFECTIVE.
5. The client's mailing address updates, and the page shows the toast 'Address updated' and the notice 'The new address is effective.'

### Move to another state with Supervising Principal approval

1. The Advisor enters an address in a different state and submits.
2. The API creates change AC-n with status PENDING_PRINCIPAL_APPROVAL and the two flagged tax documents. The effective address is unchanged.
3. The page shows the notice that a Supervising Principal must approve, the 'Awaiting approval' badge, and the flagged documents. The form is locked until the change is approved.
4. The user switches the acting role to Supervising Principal in the top bar.
5. The Supervising Principal clicks 'Approve address change' on the change card.
6. The API sets the change to EFFECTIVE, updates the client's address and adds 'Approved' and 'Address effective' to the history.
7. The page shows 'Approved. The new address is effective.'

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns the client and their address changes, newest first. Returns 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the client view. Errors: 400 VALIDATION with fields, 403, 404, 409. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal only. Returns 200 with the client view. Errors: 403, 404, 409. |
| GET | `/api/clients` | Lists clients, with pendingChangeStatus when an address change is waiting for approval. This is the part of the list that this capability affects. |

## Security

- There is no login. The actor (name and role) comes from the request body, and the server trusts it. Roles are enforced on the server in the domain via requireRole, so the UI locks are not the only protection.
- The actor body is validated with Zod: the name is a trimmed string of 1–80 characters and the role must be one of ADVISOR, SUPERVISING_PRINCIPAL or OPERATIONS.
- Error responses carry only DomainError messages. Any other error returns 500 INTERNAL with a generic message.
- Approval permission is decided by approverRole and canApproveAddressChange in the domain. Pages do not compare roles themselves for approval.

## Known issues

- TODO-VERIFY: Authentication. The acting role is chosen by the caller (the demo 'Acting as' picker), so any client can claim any role.
- The approval history detail text is fixed as 'Supervising Principal approved the change.' and the 'Move to another state' hint text names the Supervising Principal directly. A different approver role would need these changed.
- On the approve route, the role is checked after the change and client are looked up. A wrong role on an unknown change ID gets 404, not 403.
- The proposed-address check for a second pending change runs before the check for an identical address. A user with a pending change sees the pending error first.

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
- `src/pages/ClientPage.tsx`
