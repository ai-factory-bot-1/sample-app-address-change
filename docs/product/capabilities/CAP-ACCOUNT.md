---
id: CAP-ACCOUNT
title: Account opening
description: An advisor submits a new-account application. Operations reviews and approves it, which opens the account and creates the client. Users can list, filter and view applications.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/ListToolbar.tsx
  - src/components/Notice.tsx
  - src/components/PageState.tsx
  - src/components/StatusBadge.tsx
  - src/components/Steps.tsx
  - src/components/Summary.tsx
  - src/components/Toast.tsx
  - src/components/openRow.ts
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/format.ts
  - src/pages/ApplicationPage.tsx
  - src/pages/ApplicationsPage.tsx
  - src/pages/NewApplicationPage.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An advisor fills in the new-application form and submits it. The system then opens the new application's page and shows a confirmation toast.
    criteria:
      - given: The user is acting as Advisor and has filled in every field of the form at /applications/new
        when: They click 'Submit application'
        then: The browser goes to /applications/APP-n for the new application. A toast reads 'Application APP-n submitted', and the page shows the 'Awaiting approval' badge.
      - given: The form is submitting
        when: The request is in flight
        then: The 'Submit application' button is disabled and marked busy.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/components/Toast.tsx
          symbols:
            - useToast
            - ToastProvider
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates every application field on the server and returns one message per field. The form shows each message next to its field and moves focus to the first field in error.
    criteria:
      - given: An application has an invalid email and an empty ZIP code
        when: It is submitted
        then: The response is 400 VALIDATION with field errors keyed 'applicant.email' and 'applicant.address.postalCode', one message per field.
      - given: An account type, investment objective or risk tolerance is left on 'Choose…'
        when: The form is submitted
        then: The server reports 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance' for that field.
      - given: The phone number has no digits, for example '-------'
        when: The application is validated
        then: The error for 'applicant.phone' is 'Enter a valid phone number'.
      - given: The server returned field errors
        when: The form re-renders
        then: Each message appears under its field, the field is marked aria-invalid, and focus moves to the first invalid field.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - validateApplication
            - emailSchema
            - phoneSchema
        - path: src/domain/address.ts
          symbols:
            - addressSchema
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/errors.ts
          symbols:
            - DomainError
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
        - path: src/api/client.ts
          symbols:
            - ApiError
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
            - useFocusFirstError
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects an applicant under 18. The age error is reported together with the other field errors.
    criteria:
      - given: The date of birth is less than 18 whole years before today
        when: The application is validated
        then: "'applicant.dateOfBirth' has the message 'The applicant must be at least 18 years old' and nothing is saved (400)."
      - given: The applicant is under 18 and another field is also invalid
        when: The application is validated
        then: Both the age error and the other field error are returned in the same response.
      - given: The applicant turns 18 today
        when: Age is calculated
        then: Age counts whole years, so the applicant is 18 and is accepted. The day before the birthday they are 17.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - MINIMUM_AGE
            - ageOn
            - validateApplication
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
      tests:
        - path: src/domain/accountOpening.test.ts
          name: requires the applicant to be at least 18
        - path: src/domain/accountOpening.test.ts
          name: reports an under-age applicant together with other field errors
        - path: src/domain/accountOpening.test.ts
          name: counts age in whole years
        - path: server/api.test.ts
          name: rejects an under-age applicant
    provenance: inferred
  - id: CAP-ACCOUNT-B04
    description: Only an Advisor can submit an application. The API checks the role before validating the application, and the form is locked for other roles.
    criteria:
      - given: The user is acting as Supervising Principal, Operations or Tax Operations
        when: They open /applications/new
        then: The page shows 'Only an Advisor can start an application' and a 'Back to account opening' link, without the form.
      - given: A POST to /api/applications has an actor whose known role is not ADVISOR
        when: The server handles it
        then: It returns 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' before validating the application.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - actorSchema
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application is stored with status SUBMITTED, a sequential ID and an audit entry. It then waits for Operations.
    criteria:
      - given: The seed holds APP-1 and an advisor submits a valid application
        when: The server saves it
        then: The response is 201 with id 'APP-2' and status 'SUBMITTED'. submittedBy is the advisor's name and submittedAt is the current time.
      - given: An application was just submitted
        when: Its history is read
        then: It holds one 'Application submitted' entry, written by the advisor, with the detail '<Account type> for <First> <Last>.'
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
            - ACCOUNT_TYPE_LABELS
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
            - AccountApplicationInput
            - AccountApplicationStatus
            - AuditEvent
            - Db
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: Operations approves a submitted application. The account opens, a client is created from the applicant, and the application shows the account number and client ID.
    criteria:
      - given: APP-2 is SUBMITTED and the user is acting as Operations
        when: They click 'Approve and open account'
        then: The application becomes APPROVED with clientId 'C-1005' and accountNumber 'WS-400105'. A toast reads 'Application APP-2 approved'. The page shows the 'Account opened' badge and a link 'View client C-1005'.
      - given: An application is approved
        when: The client is created
        then: The client takes the applicant's full name, email and residential address as the effective mailing address, the application's account type, and the approval time as openedAt. GET /api/clients/C-1005 then returns 200.
      - given: An application is approved
        when: Its history is read
        then: "It ends with an 'Approved' entry: 'Account <number> opened for client <id>.'"
      - given: The approve request fails
        when: The page gets the error
        then: The button re-enables and the error message appears in a notice.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
            - ApplicationResponse
        - path: src/domain/types.ts
          symbols:
            - Client
            - Db
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Toast.tsx
          symbols:
            - useToast
      tests:
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: Only Operations can approve, and only an application that is still SUBMITTED. The system refuses any other approval, and the page hides the button from other roles.
    criteria:
      - given: The actor's role is not OPERATIONS
        when: They approve an application
        then: The domain throws FORBIDDEN 'You need the Operations role to approve an account application.' (403).
      - given: An application is already APPROVED
        when: Operations approves it again
        then: The server returns 409 CONFLICT 'This application is not waiting for approval.'
      - given: The application is SUBMITTED and the user is not Operations
        when: They open the application page
        then: The 'Approval' card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button.
      - given: The application is APPROVED
        when: The page is shown
        then: The 'Open this account?' approval card is not shown.
      - given: The application ID does not exist
        when: Approve is called
        then: The server returns 404 'Application not found.'
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - canApproveApplication
            - isPendingApplication
            - APPLICATION_APPROVER
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The application page shows what was submitted, where it stands and its history.
    criteria:
      - given: An application exists
        when: A user opens /applications/:id
        then: The page shows the applicant's name, an 'Application ID', 'Submitted by' and 'Submitted' facts, a status badge, and Applicant and Account cards. It also shows the history of audit events, oldest first.
      - given: The application is SUBMITTED
        when: The page is shown
        then: The steps are Submitted (done), Operations review (current, captioned 'Needs you' for Operations or 'Waiting for approval' for others) and Account open (upcoming, 'After approval').
      - given: The application is APPROVED
        when: The page is shown
        then: All three steps are done. A success notice gives the account number and a 'View client <id>' link, and the Account fact shows the account number.
      - given: The application ID does not exist
        when: The page loads
        then: An error notice and a 'Back to account opening' link are shown. A loading placeholder shows while it loads.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/api/useResource.ts
          symbols:
            - useResource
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
            - Locked
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The Account opening page lists applications, newest first, with summary counts and a status for each row.
    criteria:
      - given: Applications exist
        when: A user opens /applications
        then: Rows are shown newest first. Each has the applicant, application ID, account type, submitted time and submitter, and a status badge ('Awaiting approval' or 'Account opened').
      - given: Applications are loaded
        when: The summary strip renders
        then: It shows the total, the number 'In Operations review' (status SUBMITTED), and the number 'Opened'. The note on 'In Operations review' reads 'Nothing is waiting', 'Waiting for you' (Operations) or 'With Operations'.
      - given: At least one application is SUBMITTED
        when: The header renders
        then: The subtitle says how many applications need Operations approval. Otherwise it says 'No applications are waiting for approval.'
      - given: The user clicks a row, or its name link
        when: The click is not on a control and no modifier key is held
        then: The browser opens that application's page.
      - given: There are no applications
        when: The page loads
        then: It shows 'No applications yet'. A loading placeholder shows while loading, and an error notice if loading fails.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/components/Summary.tsx
          symbols:
            - Summary
            - SummaryItem
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/components/openRow.ts
          symbols:
            - openRow
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
            - ListLoading
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: Users can narrow the loaded applications with a text search and an 'In review' switch.
    criteria:
      - given: Applications are loaded
        when: The user types words in 'Filter applications'
        then: Only rows where every word appears (any case) in the first name, last name, application ID, email or account type label are shown. The count reads '<n> of <total> applications'.
      - given: Applications are loaded
        when: The user clicks the 'In review' switch
        then: Only SUBMITTED applications are shown. The switch shows the waiting count.
      - given: The filters match no rows
        when: The list renders
        then: It shows 'No applications match' (or 'Nothing in review' with only the switch on) and a 'Show all applications' button. The button clears both filters and focuses the search box.
      - given: The search box has text
        when: The user clicks 'Clear search'
        then: The text is cleared and focus returns to the box.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B11
    description: The Account opening page offers 'Start new application' only to the Advisor role.
    criteria:
      - given: The user is acting as Advisor
        when: They open /applications
        then: A 'Start new application' link to /applications/new appears in the header and in the empty state when there are no applications.
      - given: The user is acting as Supervising Principal, Operations or Tax Operations
        when: They open /applications
        then: The link is not shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
---

# Account opening

An advisor submits a new-account application. Operations reviews and approves it, which opens the account and creates the client. Users can list, filter and view applications.

## Purpose

Advisors use it to start onboarding a new client. Operations uses it to review applications and open accounts. Everyone can see where each application stands.

## Behaviors

### CAP-ACCOUNT-B01: An advisor fills in the new-application form and submits it. The system then opens the new application's page and shows a confirmation toast.

- **Given** The user is acting as Advisor and has filled in every field of the form at /applications/new, **when** They click 'Submit application', **then** The browser goes to /applications/APP-n for the new application. A toast reads 'Application APP-n submitted', and the page shows the 'Awaiting approval' badge..
- **Given** The form is submitting, **when** The request is in flight, **then** The 'Submit application' button is disabled and marked busy..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/api/client.ts` (`api`, `ApiError`), `src/components/Toast.tsx` (`useToast`, `ToastProvider`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B02: The system validates every application field on the server and returns one message per field. The form shows each message next to its field and moves focus to the first field in error.

- **Given** An application has an invalid email and an empty ZIP code, **when** It is submitted, **then** The response is 400 VALIDATION with field errors keyed 'applicant.email' and 'applicant.address.postalCode', one message per field..
- **Given** An account type, investment objective or risk tolerance is left on 'Choose…', **when** The form is submitted, **then** The server reports 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance' for that field..
- **Given** The phone number has no digits, for example '-------', **when** The application is validated, **then** The error for 'applicant.phone' is 'Enter a valid phone number'..
- **Given** The server returned field errors, **when** The form re-renders, **then** Each message appears under its field, the field is marked aria-invalid, and focus moves to the first invalid field..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `phoneSchema`), `src/domain/address.ts` (`addressSchema`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`), `src/api/client.ts` (`ApiError`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects an applicant under 18. The age error is reported together with the other field errors.

- **Given** The date of birth is less than 18 whole years before today, **when** The application is validated, **then** 'applicant.dateOfBirth' has the message 'The applicant must be at least 18 years old' and nothing is saved (400)..
- **Given** The applicant is under 18 and another field is also invalid, **when** The application is validated, **then** Both the age error and the other field error are returned in the same response..
- **Given** The applicant turns 18 today, **when** Age is calculated, **then** Age counts whole years, so the applicant is 18 and is accepted. The day before the birthday they are 17..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application. The API checks the role before validating the application, and the form is locked for other roles.

- **Given** The user is acting as Supervising Principal, Operations or Tax Operations, **when** They open /applications/new, **then** The page shows 'Only an Advisor can start an application' and a 'Back to account opening' link, without the form..
- **Given** A POST to /api/applications has an actor whose known role is not ADVISOR, **when** The server handles it, **then** It returns 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' before validating the application..

Code: `server/api.ts` (`createApi`, `actorSchema`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/accountOpening.ts` (`submitApplication`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application is stored with status SUBMITTED, a sequential ID and an audit entry. It then waits for Operations.

- **Given** The seed holds APP-1 and an advisor submits a valid application, **when** The server saves it, **then** The response is 201 with id 'APP-2' and status 'SUBMITTED'. submittedBy is the advisor's name and submittedAt is the current time..
- **Given** An application was just submitted, **when** Its history is read, **then** It holds one 'Application submitted' entry, written by the advisor, with the detail '<Account type> for <First> <Last>.'.

Code: `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`, `ACCOUNT_TYPE_LABELS`), `server/api.ts` (`createApi`), `src/domain/types.ts` (`AccountApplication`, `AccountApplicationInput`, `AccountApplicationStatus`, `AuditEvent`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B06: Operations approves a submitted application. The account opens, a client is created from the applicant, and the application shows the account number and client ID.

- **Given** APP-2 is SUBMITTED and the user is acting as Operations, **when** They click 'Approve and open account', **then** The application becomes APPROVED with clientId 'C-1005' and accountNumber 'WS-400105'. A toast reads 'Application APP-2 approved'. The page shows the 'Account opened' badge and a link 'View client C-1005'..
- **Given** An application is approved, **when** The client is created, **then** The client takes the applicant's full name, email and residential address as the effective mailing address, the application's account type, and the approval time as openedAt. GET /api/clients/C-1005 then returns 200..
- **Given** An application is approved, **when** Its history is read, **then** It ends with an 'Approved' entry: 'Account <number> opened for client <id>.'.
- **Given** The approve request fails, **when** The page gets the error, **then** The button re-enables and the error message appears in a notice..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`, `ApplicationResponse`), `src/domain/types.ts` (`Client`, `Db`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`useToast`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve, and only an application that is still SUBMITTED. The system refuses any other approval, and the page hides the button from other roles.

- **Given** The actor's role is not OPERATIONS, **when** They approve an application, **then** The domain throws FORBIDDEN 'You need the Operations role to approve an account application.' (403)..
- **Given** An application is already APPROVED, **when** Operations approves it again, **then** The server returns 409 CONFLICT 'This application is not waiting for approval.'.
- **Given** The application is SUBMITTED and the user is not Operations, **when** They open the application page, **then** The 'Approval' card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button..
- **Given** The application is APPROVED, **when** The page is shown, **then** The 'Open this account?' approval card is not shown..
- **Given** The application ID does not exist, **when** Approve is called, **then** The server returns 404 'Application not found.'.

Code: `src/domain/accountOpening.ts` (`approveApplication`, `canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`), `src/domain/roles.ts` (`requireRole`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B08: The application page shows what was submitted, where it stands and its history.

- **Given** An application exists, **when** A user opens /applications/:id, **then** The page shows the applicant's name, an 'Application ID', 'Submitted by' and 'Submitted' facts, a status badge, and Applicant and Account cards. It also shows the history of audit events, oldest first..
- **Given** The application is SUBMITTED, **when** The page is shown, **then** The steps are Submitted (done), Operations review (current, captioned 'Needs you' for Operations or 'Waiting for approval' for others) and Account open (upcoming, 'After approval')..
- **Given** The application is APPROVED, **when** The page is shown, **then** All three steps are done. A success notice gives the account number and a 'View client <id>' link, and the Account fact shows the account number..
- **Given** The application ID does not exist, **when** The page loads, **then** An error notice and a 'Back to account opening' link are shown. A loading placeholder shows while it loads..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/api/useResource.ts` (`useResource`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/Avatar.tsx` (`Avatar`), `src/components/PageState.tsx` (`PageLoading`, `PageError`, `Locked`), `src/format.ts` (`formatDate`, `formatDateTime`), `src/domain/address.ts` (`formatAddress`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B09: The Account opening page lists applications, newest first, with summary counts and a status for each row.

- **Given** Applications exist, **when** A user opens /applications, **then** Rows are shown newest first. Each has the applicant, application ID, account type, submitted time and submitter, and a status badge ('Awaiting approval' or 'Account opened')..
- **Given** Applications are loaded, **when** The summary strip renders, **then** It shows the total, the number 'In Operations review' (status SUBMITTED), and the number 'Opened'. The note on 'In Operations review' reads 'Nothing is waiting', 'Waiting for you' (Operations) or 'With Operations'..
- **Given** At least one application is SUBMITTED, **when** The header renders, **then** The subtitle says how many applications need Operations approval. Otherwise it says 'No applications are waiting for approval.'.
- **Given** The user clicks a row, or its name link, **when** The click is not on a control and no modifier key is held, **then** The browser opens that application's page..
- **Given** There are no applications, **when** The page loads, **then** It shows 'No applications yet'. A loading placeholder shows while loading, and an error notice if loading fails..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApplicationsResponse`), `src/api/useResource.ts` (`useResource`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/openRow.ts` (`openRow`), `src/components/PageState.tsx` (`EmptyState`, `ListLoading`), `src/components/Notice.tsx` (`Notice`), `src/components/Avatar.tsx` (`Avatar`), `src/format.ts` (`formatDateTime`)

Tests: none yet

### CAP-ACCOUNT-B10: Users can narrow the loaded applications with a text search and an 'In review' switch.

- **Given** Applications are loaded, **when** The user types words in 'Filter applications', **then** Only rows where every word appears (any case) in the first name, last name, application ID, email or account type label are shown. The count reads '<n> of <total> applications'..
- **Given** Applications are loaded, **when** The user clicks the 'In review' switch, **then** Only SUBMITTED applications are shown. The switch shows the waiting count..
- **Given** The filters match no rows, **when** The list renders, **then** It shows 'No applications match' (or 'Nothing in review' with only the switch on) and a 'Show all applications' button. The button clears both filters and focuses the search box..
- **Given** The search box has text, **when** The user clicks 'Clear search', **then** The text is cleared and focus returns to the box..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B11: The Account opening page offers 'Start new application' only to the Advisor role.

- **Given** The user is acting as Advisor, **when** They open /applications, **then** A 'Start new application' link to /applications/new appears in the header and in the empty state when there are no applications..
- **Given** The user is acting as Supervising Principal, Operations or Tax Operations, **when** They open /applications, **then** The link is not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

## Business rules

- Applicants must be at least 18 years old (MINIMUM_AGE). Age is counted in whole years from the date of birth, using UTC dates.
- Required applicant fields: first and last name (1–50 characters), an ISO date of birth, a valid email, a phone number, and a full US address.
- A phone number is 7–20 characters from digits, +, (, ), - and spaces, and contains at least 7 digits.
- The address needs a street (up to 100 characters), a city (up to 60), a US state code (upper-cased) and a 5-digit ZIP code.
- Account type is Individual brokerage, Traditional IRA or Roth IRA. Investment objective is Capital preservation, Income, Growth or Speculation. Risk tolerance is Conservative, Moderate or Aggressive.
- Only an Advisor submits an application. Only Operations (APPLICATION_APPROVER) approves one.
- An application has status SUBMITTED until approved, then APPROVED. Only SUBMITTED applications can be approved, and approval happens once.
- Approval creates a client with the next client ID (C-<counter+1>) and account number (WS-<counter+1>). The counters only advance when the approval succeeds.
- Application IDs are sequential (APP-<counter>), and the counter increments on each submit attempt that reaches the store.
- The applicant's residential address becomes the new client's effective mailing address.
- Application history is append-only: submission and approval each add an audit entry.
- The list is newest first, because the server reverses the stored order.

## Workflows

### Submit and approve an application

1. An advisor opens /applications/new (the page is locked for other roles) and fills in applicant, residential address and account details.
2. They click 'Submit application'. The browser POSTs { actor, applicant, accountType, investmentObjective, riskTolerance } to /api/applications.
3. The server checks the actor's role, then validates the fields and the age. It returns field errors (400) or stores the application as SUBMITTED with an ID like APP-2 (201).
4. The browser shows a toast and opens /applications/APP-2, which shows 'Awaiting approval'.
5. Operations switches role and clicks 'Approve and open account'. The browser POSTs { actor } to /api/applications/APP-2/approve.
6. The server marks the application APPROVED, creates the client, and returns both. The page shows 'Account opened', the account number and a link to the client.

### Find an application

1. The user opens Account opening in the sidebar (/applications).
2. They read the summary counts and the rows, newest first.
3. They narrow the rows with the search box or the 'In review' switch.
4. They click a row or the applicant's name to open the application page.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists all applications, newest first. |
| GET | `/api/applications/:id` | Returns one application, or 404 NOT_FOUND. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Returns 201 with the application, 400 with field errors, or 403. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Returns 200 with { application, client }, 403, 404 or 409 when the application is not waiting for approval. |

## Security

- The actor (name and role) comes in the request body and is trusted as sent. There is no login or server-side session, so role checks only enforce the demo's rules.
- The actor body is validated: the name is 1–80 characters and the role must be a known role. An invalid actor returns 400 VALIDATION.
- POST /api/applications checks the Advisor role before it validates the application. The approve route validates the actor, then the domain checks the Operations role.
- Domain errors map to HTTP statuses: VALIDATION 400, FORBIDDEN 403, NOT_FOUND 404, CONFLICT 409. Other errors return a generic 500 'Something went wrong. Try again.' without internal details.
- The UI hides or locks controls the current role cannot use, but the server enforces the rules independently.

## Known issues

- No automated test covers the 403 for a non-Advisor submitting an application, the list page, the filtering, or the application page 404 state.
- The server does not check for duplicate applicants. TODO-VERIFY: whether duplicates should be blocked.
- On a successful submit, the form keeps the busy state until the page changes, because only the error path resets it.
- The shared address and role modules (src/domain/address.ts, src/domain/roles.ts) are also used by the address-change capability. Changes to them affect both.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/ListToolbar.tsx`
- `src/components/Notice.tsx`
- `src/components/PageState.tsx`
- `src/components/StatusBadge.tsx`
- `src/components/Steps.tsx`
- `src/components/Summary.tsx`
- `src/components/Toast.tsx`
- `src/components/openRow.ts`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
