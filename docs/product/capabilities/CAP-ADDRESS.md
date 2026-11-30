---
id: CAP-ADDRESS
title: Address changes
description: An advisor changes a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Each change keeps its own history.
sources:
  - server/api.ts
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
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/format.ts
  - src/pages/ClientPage.tsx
behaviors:
  - id: CAP-ADDRESS-B01
    description: The system shows a client's profile with the current mailing address and every address change for that client, newest first.
    criteria:
      - given: A client exists, for example C-1001 in Princeton, NJ
        when: A user opens /clients/C-1001
        then: The page shows the client's name, ID, account number, account type, email and client-since date. It shows the effective mailing address and an 'Address changes' list with a count.
      - given: The client has no address changes
        when: The page loads
        then: The list shows the empty state 'No address changes yet'.
      - given: The client ID does not exist
        when: A user opens the page or calls GET /api/clients/:id
        then: The API returns 404 NOT_FOUND ('Client not found.'). The page shows an error notice with a 'Back to clients' link.
      - given: The client record is still loading
        when: The page renders
        then: A loading placeholder labelled 'Loading client…' is shown.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
        - path: server/api.ts
          symbols:
            - createApi
            - clientView
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/api/contract.ts
          symbols:
            - ClientView
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
            - EmptyState
        - path: src/format.ts
          symbols:
            - formatDate
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B02
    description: The system makes an address change within the same state effective immediately, with no approval and no flagged documents.
    criteria:
      - given: A client in NJ and an Advisor with no pending change
        when: The advisor submits a valid NJ address
        then: The API returns 201. The client's effective address is the new address. The change has status EFFECTIVE and no flagged documents.
      - given: A same-state change was just made
        when: The client list is requested
        then: The client has no pendingChangeStatus.
      - given: A same-state change card is shown
        when: The user looks at its steps
        then: There is no 'Principal approval' step. 'In effect' shows 'No approval needed'.
      - given: The advisor submits a same-state change in the UI
        when: The response arrives
        then: A toast 'Address updated' appears. A success notice 'The new address is effective.' appears and the form is cleared.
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
            - changeSteps
            - AddressChangeCard
      tests:
        - path: server/api.test.ts
          name: makes a same-state change effective at once and leaves nothing pending
        - path: src/domain/address.test.ts
          name: makes a same-state address effective immediately
    provenance: inferred
  - id: CAP-ADDRESS-B03
    description: The system holds a move to another state for Supervising Principal approval, flags two tax documents, and keeps the current address in effect until approval.
    criteria:
      - given: A client in NJ and an Advisor with no pending change
        when: The advisor submits a valid NY address
        then: The API returns 201. The change has status PENDING_PRINCIPAL_APPROVAL and changesState true. Its flaggedDocuments are 'State tax residency certification' and 'State withholding election form'. The client's effective address is still the NJ address.
      - given: A change is pending
        when: The client list is requested
        then: That client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL.
      - given: A change is pending
        when: The client page is shown
        then: A notice says a Supervising Principal must approve. The change card shows 'Awaiting approval' and the flagged documents under 'Tax documents that may be affected'. The mailing address card says the change is waiting and the address stays in effect.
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
            - AddressChangeForm
            - AddressChangeCard
            - approverLabel
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/api/contract.ts
          symbols:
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
    description: The system lets a Supervising Principal approve a pending address change, which makes the new address effective.
    criteria:
      - given: A pending NJ to NY change AC-2 and the user acting as Supervising Principal
        when: The user clicks 'Approve address change' on the card for AC-2
        then: The API returns 200. The change status is EFFECTIVE and the client's effective address is the proposed address. A toast 'Change AC-2 approved' and the notice 'Approved. The new address is effective.' appear.
      - given: A change was approved
        when: Its history is read
        then: The actions in order are 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'.
      - given: The approval request fails
        when: The response is an error
        then: The card shows the error message in an error notice.
      - given: The change ID does not exist
        when: POST /api/address-changes/:id/approve is called
        then: The API returns 404 ('Address change not found.').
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
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: server/api.test.ts
          name: holds a New Jersey to New York move until the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ADDRESS-B05
    description: The system rejects an approval from anyone but the Supervising Principal, and rejects approving a change that is not waiting.
    criteria:
      - given: A pending change
        when: An Advisor posts an approval
        then: "The API returns 403 FORBIDDEN: 'You need the Supervising Principal role to approve an address change.' The change stays pending."
      - given: A change that is already EFFECTIVE
        when: Anyone tries to approve it
        then: The domain throws CONFLICT 'This address change is not waiting for approval.' and the API returns 409.
      - given: A pending change and a user who is not a Supervising Principal
        when: The user views the change card
        then: No approve button is shown. A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - approveAddressChange
            - canApproveAddressChange
            - approverRole
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - errorResponse
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/address.test.ts
          name: refuses to approve a change twice
    provenance: inferred
  - id: CAP-ADDRESS-B06
    description: The system lets only an Advisor propose an address change, and checks the role before it validates the address.
    criteria:
      - given: The acting role is Supervising Principal or Operations
        when: A proposal is posted to /api/clients/:id/address-changes
        then: "The API returns 403 FORBIDDEN: 'You need the Advisor role to propose an address change.' It does this even when the address is invalid, so the result is not 400."
      - given: The user is not acting as Advisor
        when: The client page is shown
        then: "The change form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'"
      - given: The actor in the body is missing or malformed (empty name, name over 80 characters, unknown role)
        when: Any POST is made
        then: The API returns 400 VALIDATION with field errors under 'actor'.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
            - actorBodySchema
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
    provenance: inferred
  - id: CAP-ADDRESS-B07
    description: The system validates the proposed address, returns one message per field, shows each message next to its field, and saves nothing when it is invalid.
    criteria:
      - given: A proposed address with ZIP 'ABCDE'
        when: It is submitted
        then: "The API returns 400 VALIDATION with fields {'proposedAddress.postalCode': 'Enter a 5-digit ZIP code'}. The client has no new address change."
      - given: An address with an unknown state such as 'XX' and a ZIP that is not 5 digits
        when: It is validated
        then: Errors are reported for both state ('Choose a US state') and postalCode.
      - given: Lower-case state input such as 'ny'
        when: It is validated
        then: The state is trimmed and upper-cased to 'NY'.
      - given: The street is empty, or over 100 characters, or the city is empty or over 60
        when: It is validated
        then: The messages are 'Enter the street address', 'Use 100 characters or fewer', 'Enter the city' and 'Use 60 characters or fewer'.
      - given: An advisor submits the empty form
        when: The server responds with field errors
        then: "'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields. Focus moves to the first invalid field."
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
        - path: src/api/client.ts
          symbols:
            - ApiError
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
  - id: CAP-ADDRESS-B08
    description: The system rejects a proposal that repeats the client's current address, ignoring case and extra spaces.
    criteria:
      - given: A client's effective address
        when: An advisor proposes the same address with different case or spacing, for example city ' princeton '
        then: The request fails with VALIDATION 'This is already the client’s mailing address.' (HTTP 400, no field errors). The form shows the message in an error notice.
      - given: Two addresses that differ only in case or spacing
        when: State comparison is done
        then: The states are treated as equal, so ' nj ' is the same as 'NJ'.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - sameAddress
            - changesState
            - proposeAddressChange
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: src/domain/address.test.ts
          name: rejects a change to the address the client already has
        - path: src/domain/address.test.ts
          name: compares states without case or spaces
    provenance: inferred
  - id: CAP-ADDRESS-B09
    description: The system allows only one waiting address change per client at a time.
    criteria:
      - given: A client with a change pending approval
        when: An advisor posts another proposal
        then: "The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'"
      - given: A pending change exists and the user is an Advisor
        when: The client page is shown
        then: The form is replaced by a locked note naming the change ID, which says another change can be requested once it is approved.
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
        - path: server/api.test.ts
          name: refuses a second change while one is pending (409)
        - path: src/domain/address.test.ts
          name: refuses a second change while one is pending
    provenance: inferred
  - id: CAP-ADDRESS-B10
    description: The system tells the advisor, before they submit, whether the change will take effect at once or wait for approval.
    criteria:
      - given: No state is chosen in the form
        when: The form is shown
        then: The hint reads 'A move to another state needs Supervising Principal approval.'
      - given: The chosen state differs from the current state
        when: The state is selected
        then: The hint reads 'Moves from X to Y. This change waits for approval before it takes effect.'
      - given: The chosen state equals the current state
        when: The state is selected
        then: The hint reads 'Stays in X. This change takes effect as soon as you submit.'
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
        - path: src/components/Icon.tsx
          symbols:
            - Icon
      tests: []
    provenance: inferred
  - id: CAP-ADDRESS-B11
    description: The system shows each address change as a card with its status, requester, steps, old and new address, flagged documents, and an append-only history.
    criteria:
      - given: A client has address changes
        when: The page is shown
        then: Each change is an article named 'Address change AC-n' showing the title 'Move to another state' or 'Same-state change', 'Requested by <name> · <date>', and a status badge ('Awaiting approval' or 'Effective').
      - given: A change moves to another state
        when: The card is shown
        then: Steps are Requested, Principal approval, In effect. While pending, Principal approval is current ('Needs you' for a Supervising Principal, otherwise 'Waiting for approval'), and In effect says 'After approval'.
      - given: A change has history entries
        when: The card is shown
        then: The History list shows, oldest first, each action, time, detail and actor with role. System entries show 'System'.
      - given: A change is proposed or approved
        when: The record is saved
        then: "New history entries are appended. Earlier entries are never changed: the proposal adds 'Address change requested' then 'Sent for approval' or 'Address effective'. Approval adds 'Approved' then 'Address effective'."
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - changeSteps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/domain/types.ts
          symbols:
            - AddressChange
            - AddressChangeStatus
            - AuditEvent
            - Address
            - Client
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/format.ts
          symbols:
            - formatDateTime
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests:
        - path: src/domain/address.test.ts
          name: makes the new address effective when the Supervising Principal approves
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
---

# Address changes

An advisor changes a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Each change keeps its own history.

## Purpose

Advisors use it to keep a client's mailing address current. Supervising Principals use it to approve moves to another state, which can affect tax documents. Every change keeps a visible audit trail.

## Behaviors

### CAP-ADDRESS-B01: The system shows a client's profile with the current mailing address and every address change for that client, newest first.

- **Given** A client exists, for example C-1001 in Princeton, NJ, **when** A user opens /clients/C-1001, **then** The page shows the client's name, ID, account number, account type, email and client-since date. It shows the effective mailing address and an 'Address changes' list with a count..
- **Given** The client has no address changes, **when** The page loads, **then** The list shows the empty state 'No address changes yet'..
- **Given** The client ID does not exist, **when** A user opens the page or calls GET /api/clients/:id, **then** The API returns 404 NOT_FOUND ('Client not found.'). The page shows an error notice with a 'Back to clients' link..
- **Given** The client record is still loading, **when** The page renders, **then** A loading placeholder labelled 'Loading client…' is shown..

Code: `src/pages/ClientPage.tsx` (`ClientPage`), `server/api.ts` (`createApi`, `clientView`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `ApiError`), `src/api/contract.ts` (`ClientView`), `src/components/PageState.tsx` (`PageLoading`, `PageError`, `EmptyState`), `src/format.ts` (`formatDate`)

Tests: `server/api.test.ts`: "returns 404 for an unknown client"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B02: The system makes an address change within the same state effective immediately, with no approval and no flagged documents.

- **Given** A client in NJ and an Advisor with no pending change, **when** The advisor submits a valid NJ address, **then** The API returns 201. The client's effective address is the new address. The change has status EFFECTIVE and no flagged documents..
- **Given** A same-state change was just made, **when** The client list is requested, **then** The client has no pendingChangeStatus..
- **Given** A same-state change card is shown, **when** The user looks at its steps, **then** There is no 'Principal approval' step. 'In effect' shows 'No approval needed'..
- **Given** The advisor submits a same-state change in the UI, **when** The response arrives, **then** A toast 'Address updated' appears. A success notice 'The new address is effective.' appears and the form is cleared..

Code: `src/domain/address.ts` (`proposeAddressChange`, `changesState`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `changeSteps`, `AddressChangeCard`)

Tests: `server/api.test.ts`: "makes a same-state change effective at once and leaves nothing pending"; `src/domain/address.test.ts`: "makes a same-state address effective immediately"

### CAP-ADDRESS-B03: The system holds a move to another state for Supervising Principal approval, flags two tax documents, and keeps the current address in effect until approval.

- **Given** A client in NJ and an Advisor with no pending change, **when** The advisor submits a valid NY address, **then** The API returns 201. The change has status PENDING_PRINCIPAL_APPROVAL and changesState true. Its flaggedDocuments are 'State tax residency certification' and 'State withholding election form'. The client's effective address is still the NJ address..
- **Given** A change is pending, **when** The client list is requested, **then** That client has pendingChangeStatus PENDING_PRINCIPAL_APPROVAL..
- **Given** A change is pending, **when** The client page is shown, **then** A notice says a Supervising Principal must approve. The change card shows 'Awaiting approval' and the flagged documents under 'Tax documents that may be affected'. The mailing address card says the change is waiting and the address stays in effect..

Code: `src/domain/address.ts` (`proposeAddressChange`, `STATE_CHANGE_DOCUMENTS`, `changesState`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`, `AddressChangeCard`, `approverLabel`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/api/contract.ts` (`ClientSummary`, `ClientsResponse`)

Tests: `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/domain/address.test.ts`: "holds a change of state for Supervising Principal approval and flags tax documents"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B04: The system lets a Supervising Principal approve a pending address change, which makes the new address effective.

- **Given** A pending NJ to NY change AC-2 and the user acting as Supervising Principal, **when** The user clicks 'Approve address change' on the card for AC-2, **then** The API returns 200. The change status is EFFECTIVE and the client's effective address is the proposed address. A toast 'Change AC-2 approved' and the notice 'Approved. The new address is effective.' appear..
- **Given** A change was approved, **when** Its history is read, **then** The actions in order are 'Address change requested', 'Sent for approval', 'Approved', 'Address effective'..
- **Given** The approval request fails, **when** The response is an error, **then** The card shows the error message in an error notice..
- **Given** The change ID does not exist, **when** POST /api/address-changes/:id/approve is called, **then** The API returns 404 ('Address change not found.')..

Code: `src/domain/address.ts` (`approveAddressChange`, `approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `server/api.ts` (`createApi`, `clientView`), `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/components/Notice.tsx` (`Notice`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `server/api.test.ts`: "holds a New Jersey to New York move until the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ADDRESS-B05: The system rejects an approval from anyone but the Supervising Principal, and rejects approving a change that is not waiting.

- **Given** A pending change, **when** An Advisor posts an approval, **then** The API returns 403 FORBIDDEN: 'You need the Supervising Principal role to approve an address change.' The change stays pending..
- **Given** A change that is already EFFECTIVE, **when** Anyone tries to approve it, **then** The domain throws CONFLICT 'This address change is not waiting for approval.' and the API returns 409..
- **Given** A pending change and a user who is not a Supervising Principal, **when** The user views the change card, **then** No approve button is shown. A locked note says 'Waiting for a Supervising Principal. Switch role in the top bar to approve.'.

Code: `src/domain/address.ts` (`approveAddressChange`, `canApproveAddressChange`, `approverRole`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`), `src/pages/ClientPage.tsx` (`AddressChangeCard`), `src/components/PageState.tsx` (`Locked`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/address.test.ts`: "refuses to approve a change twice"

### CAP-ADDRESS-B06: The system lets only an Advisor propose an address change, and checks the role before it validates the address.

- **Given** The acting role is Supervising Principal or Operations, **when** A proposal is posted to /api/clients/:id/address-changes, **then** The API returns 403 FORBIDDEN: 'You need the Advisor role to propose an address change.' It does this even when the address is invalid, so the result is not 400..
- **Given** The user is not acting as Advisor, **when** The client page is shown, **then** The change form is replaced by a locked note: 'Only an Advisor can change a client's address. Switch to Advisor in the top bar.'.
- **Given** The actor in the body is missing or malformed (empty name, name over 80 characters, unknown role), **when** Any POST is made, **then** The API returns 400 VALIDATION with field errors under 'actor'..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `actorBodySchema`), `src/domain/address.ts` (`proposeAddressChange`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"

### CAP-ADDRESS-B07: The system validates the proposed address, returns one message per field, shows each message next to its field, and saves nothing when it is invalid.

- **Given** A proposed address with ZIP 'ABCDE', **when** It is submitted, **then** The API returns 400 VALIDATION with fields {'proposedAddress.postalCode': 'Enter a 5-digit ZIP code'}. The client has no new address change..
- **Given** An address with an unknown state such as 'XX' and a ZIP that is not 5 digits, **when** It is validated, **then** Errors are reported for both state ('Choose a US state') and postalCode..
- **Given** Lower-case state input such as 'ny', **when** It is validated, **then** The state is trimmed and upper-cased to 'NY'..
- **Given** The street is empty, or over 100 characters, or the city is empty or over 60, **when** It is validated, **then** The messages are 'Enter the street address', 'Use 100 characters or fewer', 'Enter the city' and 'Use 60 characters or fewer'..
- **Given** An advisor submits the empty form, **when** The server responds with field errors, **then** 'Enter the street address' and 'Enter a 5-digit ZIP code' appear next to their fields. Focus moves to the first invalid field..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `parse`, `proposeBodySchema`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `server/api.test.ts`: "returns field errors for an invalid address and saves nothing"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ADDRESS-B08: The system rejects a proposal that repeats the client's current address, ignoring case and extra spaces.

- **Given** A client's effective address, **when** An advisor proposes the same address with different case or spacing, for example city ' princeton ', **then** The request fails with VALIDATION 'This is already the client’s mailing address.' (HTTP 400, no field errors). The form shows the message in an error notice..
- **Given** Two addresses that differ only in case or spacing, **when** State comparison is done, **then** The states are treated as equal, so ' nj ' is the same as 'NJ'..

Code: `src/domain/address.ts` (`sameAddress`, `changesState`, `proposeAddressChange`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/domain/address.test.ts`: "rejects a change to the address the client already has"; `src/domain/address.test.ts`: "compares states without case or spaces"

### CAP-ADDRESS-B09: The system allows only one waiting address change per client at a time.

- **Given** A client with a change pending approval, **when** An advisor posts another proposal, **then** The API returns 409 CONFLICT: 'This client already has an address change waiting for approval.'.
- **Given** A pending change exists and the user is an Advisor, **when** The client page is shown, **then** The form is replaced by a locked note naming the change ID, which says another change can be requested once it is approved..

Code: `src/domain/address.ts` (`proposeAddressChange`, `isPending`), `server/api.ts` (`createApi`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `ClientPage`)

Tests: `server/api.test.ts`: "refuses a second change while one is pending (409)"; `src/domain/address.test.ts`: "refuses a second change while one is pending"

### CAP-ADDRESS-B10: The system tells the advisor, before they submit, whether the change will take effect at once or wait for approval.

- **Given** No state is chosen in the form, **when** The form is shown, **then** The hint reads 'A move to another state needs Supervising Principal approval.'.
- **Given** The chosen state differs from the current state, **when** The state is selected, **then** The hint reads 'Moves from X to Y. This change waits for approval before it takes effect.'.
- **Given** The chosen state equals the current state, **when** The state is selected, **then** The hint reads 'Stays in X. This change takes effect as soon as you submit.'.

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/domain/address.ts` (`changesState`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Icon.tsx` (`Icon`)

Tests: none yet

### CAP-ADDRESS-B11: The system shows each address change as a card with its status, requester, steps, old and new address, flagged documents, and an append-only history.

- **Given** A client has address changes, **when** The page is shown, **then** Each change is an article named 'Address change AC-n' showing the title 'Move to another state' or 'Same-state change', 'Requested by <name> · <date>', and a status badge ('Awaiting approval' or 'Effective')..
- **Given** A change moves to another state, **when** The card is shown, **then** Steps are Requested, Principal approval, In effect. While pending, Principal approval is current ('Needs you' for a Supervising Principal, otherwise 'Waiting for approval'), and In effect says 'After approval'..
- **Given** A change has history entries, **when** The card is shown, **then** The History list shows, oldest first, each action, time, detail and actor with role. System entries show 'System'..
- **Given** A change is proposed or approved, **when** The record is saved, **then** New history entries are appended. Earlier entries are never changed: the proposal adds 'Address change requested' then 'Sent for approval' or 'Address effective'. Approval adds 'Approved' then 'Address effective'..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `changeSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/types.ts` (`AddressChange`, `AddressChangeStatus`, `AuditEvent`, `Address`, `Client`), `src/components/Avatar.tsx` (`Avatar`), `src/format.ts` (`formatDateTime`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/domain/address.test.ts`: "makes the new address effective when the Supervising Principal approves"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

## Business rules

- Only an Advisor can propose an address change. Only a Supervising Principal can approve one.
- A change that keeps the same two-letter state (compared ignoring case and spaces) is EFFECTIVE at once and has no flagged documents.
- A change to a different state gets status PENDING_PRINCIPAL_APPROVAL and flags 'State tax residency certification' and 'State withholding election form'.
- While a change is pending, the client's effective address does not change.
- A client can have only one pending change. A second proposal fails with 409.
- A proposal equal to the current address (ignoring case and spacing) is refused with a VALIDATION error.
- Address rules: street 1–100 characters; city 1–60 characters; state must be a US state or DC code (upper-cased); ZIP exactly 5 digits. All values are trimmed.
- The actor must have a name of 1–80 characters and a known role.
- The API checks the actor's role before it validates the address.
- Address change IDs are sequential and look like AC-n. The counter is saved only when the change is saved.
- History entries are only appended, never edited or removed.
- A change is pending while its status is not EFFECTIVE (isPending).

## Workflows

### Same-state address change

1. Advisor opens /clients/:id.
2. Advisor fills in street, city, state and ZIP with the same state as the current address.
3. The hint says the change takes effect as soon as it is submitted.
4. Advisor clicks 'Submit address change'.
5. The system makes the new address effective. A toast 'Address updated' and the notice 'The new address is effective.' appear, and the change shows as Effective.

### Move to another state with approval

1. Advisor opens /clients/:id and enters an address in a different state.
2. The hint says the change waits for approval.
3. Advisor clicks 'Submit address change'.
4. The system creates a PENDING_PRINCIPAL_APPROVAL change and flags two tax documents. The current address stays in effect, and the form is locked until approval.
5. The user switches 'Acting as' to Supervising Principal.
6. The Supervising Principal reviews the card and clicks 'Approve address change'.
7. The system makes the new address effective, adds history entries, and shows 'Approved. The new address is effective.'

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/clients/:id` | Returns one client and their address changes, newest first. Returns 404 if the client is unknown. |
| POST | `/api/clients/:id/address-changes` | Body { actor, proposedAddress }. Advisor only. Returns 201 with the client view. Errors: 400 VALIDATION, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT. |
| POST | `/api/address-changes/:id/approve` | Body { actor }. Supervising Principal only. Returns 200 with the client view. Errors: 403, 404, 409. |
| GET | `/api/clients` | Lists clients. Each client with a change waiting has pendingChangeStatus. The list screen itself belongs to CAP-CLIENTS. |

## Security

- There is no login. The role comes from the 'actor' sent in the request body and is picked in the top bar, so the API trusts the caller's claimed role. This is demo behavior.
- The API enforces roles server-side with requireRole and approverRole, not only in the UI. A wrong role gets 403.
- Every POST body is validated with Zod (actor, address) before data is changed. Invalid input returns 400 with per-field messages.
- Unexpected server errors return a generic 500 'Something went wrong. Try again.' without internal details. Domain error messages are meant to be shown to users.

## Known issues

- The role is not authenticated: any caller can send any actor name and role.
- In AddressChangeCard the 'waits for a …' message after approval can't be reached today, because approval always makes the change EFFECTIVE.
- The approve route returns 404 or 409 (unknown or not-pending change) before it checks the role. A wrong-role user gets 403 only for a pending change.
- The helper 'pad' in server/api.ts does not pad numbers. It only converts them to strings, so the name is misleading.
- TODO-VERIFY: whether the 'Address change requested' history detail should show the normalized (upper-cased) state. The detail uses the parsed address, so it shows upper case.
- The UI hint compares the state the user selected with the current state directly. The final decision is made by the server.

## Sources

- `server/api.ts`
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
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ClientPage.tsx`
