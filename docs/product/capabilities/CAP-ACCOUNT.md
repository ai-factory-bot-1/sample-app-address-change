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
      - given: The user is acting as Advisor and has filled in every field with valid values
        when: They click 'Submit application'
        then: The application is saved with status SUBMITTED and the browser goes to /applications/APP-n. The page shows the applicant name and an 'Awaiting approval' badge. A toast says 'Application APP-n submitted'.
      - given: The user is on /applications/new as Advisor
        when: The page loads
        then: The form shows Applicant fields (First name, Last name, Date of birth, Email, Phone), the address fields (Street address, City, State, ZIP code) and the Account fields (Account type, Investment objective, Risk tolerance). It also shows a 'Submit application' button and a Cancel link back to /applications.
      - given: A submission is in progress
        when: The request has not finished
        then: The submit button is disabled and marked aria-busy.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/components/Toast.tsx
          symbols:
            - useToast
            - ToastProvider
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates every application field on the server and returns one message per field. The form shows each message next to its field and moves focus to the first field in error.
    criteria:
      - given: An advisor leaves fields empty or enters an invalid email, an empty ZIP code or no account type
        when: The application is submitted
        then: The API answers 400 VALIDATION with messages keyed by dotted path, for example applicant.email, applicant.address.postalCode and accountType. Nothing is saved.
      - given: The server returned field errors
        when: The form re-renders
        then: Each message appears under its field (applicant.* for applicant fields, applicant.address.* for address fields, and accountType, investmentObjective and riskTolerance for the selects). The first invalid field gets focus.
      - given: The phone value contains only separators, such as '-------'
        when: The application is validated
        then: The error for applicant.phone is 'Enter a valid phone number'.
      - given: Account type, investment objective or risk tolerance is not chosen
        when: The application is validated
        then: The messages are 'Choose an account type', 'Choose an investment objective' and 'Choose a risk tolerance'.
      - given: A valid application
        when: It is validated
        then: The parsed input is returned with trimmed strings and the state upper-cased.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - validateApplication
            - emailSchema
            - phoneSchema
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/domain/address.ts
          symbols:
            - addressSchema
            - US_STATES
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/components/Field.tsx
          symbols:
            - useFocusFirstError
            - Field
            - describedBy
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/api/client.ts
          symbols:
            - ApiError
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects an applicant under 18. The age error is reported together with the other field errors.
    criteria:
      - given: A date of birth that makes the applicant 17 on the day of submission, for example 2008-11-24 on 2026-11-23
        when: The application is validated
        then: The applicant.dateOfBirth error is 'The applicant must be at least 18 years old'.
      - given: A date of birth that makes the applicant exactly 18 on the day of submission
        when: The age is computed
        then: The age is 18 and the date of birth is accepted.
      - given: An under-age date of birth and another invalid field such as an empty account type
        when: The application is validated
        then: Both the applicant.dateOfBirth and accountType errors are returned in one response.
      - given: An under-age applicant submitted through the API
        when: POST /api/applications is called
        then: The response is 400 and fields['applicant.dateOfBirth'] mentions 'at least 18'.
      - given: The new-application form is open
        when: The user looks at the Date of birth field
        then: A hint reads 'The applicant must be at least 18 years old.'
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - MINIMUM_AGE
            - ageOn
            - validateApplication
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: server/api.ts
          symbols:
            - createApi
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
    description: Only the Advisor role can submit an application. The API checks the role before it validates the body, and the form shows a locked page to other roles.
    criteria:
      - given: The user is acting as Supervising Principal or Operations
        when: They open /applications/new
        then: The page shows 'Only an Advisor can start an application' with the text 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown.
      - given: A request whose actor role is not ADVISOR
        when: POST /api/applications is called
        then: The response is 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' This happens even if the body is also invalid.
      - given: The user is acting as Advisor
        when: They open the Account opening list
        then: A 'Start new application' button linking to /applications/new is shown. Other roles do not see it.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: server/api.ts
          symbols:
            - createApi
            - actorSchema
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application is stored with status SUBMITTED, a sequential ID and an audit entry. It then waits for Operations.
    criteria:
      - given: The seed holds APP-1
        when: An advisor submits a valid application
        then: The API answers 201 with application id 'APP-2' and status 'SUBMITTED'.
      - given: A valid application is submitted by Alex Morgan (Advisor)
        when: It is created
        then: submittedBy is 'Alex Morgan' and submittedAt is the current time. History holds one entry, 'Application submitted', with the detail '<account type label> for <First> <Last>.'
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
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
      - given: APP-1 is SUBMITTED and the user is acting as Operations
        when: They click 'Approve and open account' on /applications/APP-1
        then: A toast says 'Application APP-1 approved' and the page shows an 'Account opened' status. A notice says 'Account <number> is open.' and links to 'View client C-1005'.
      - given: The approval succeeded
        when: The user follows the 'View client C-1005' link
        then: The client page shows the applicant's address as the effective mailing address.
      - given: An application is approved through the API
        when: POST /api/applications/:id/approve is called by Operations
        then: The response is 200. The application status is APPROVED with clientId (for example C-1005) and accountNumber (for example WS-400105). A new client is returned, named '<First> <Last>', with the applicant's email, address and account type, and openedAt set to the approval time. GET /api/clients/C-1005 then returns 200.
      - given: An application is approved
        when: The history is read
        then: "A new entry is appended: action 'Approved', detail 'Account <accountNumber> opened for client <clientId>.', with the actor's name and role."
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
      - given: The application is SUBMITTED and the user is acting as Advisor or Supervising Principal
        when: They open the application page
        then: The 'Open this account?' card shows 'Waiting for Operations. Switch role in the top bar to approve.' with no approve button. The 'Operations review' step shows 'Waiting for approval'.
      - given: A request from a role other than Operations
        when: POST /api/applications/:id/approve is called
        then: The response is 403 with 'You need the Operations role to approve an account application.'
      - given: An application that is already APPROVED
        when: Approval is requested again
        then: The response is 409 CONFLICT with 'This application is not waiting for approval.' No second client is created.
      - given: An unknown application ID
        when: It is approved or fetched
        then: The response is 404 'Application not found.' and the page shows an error notice with a 'Back to account opening' button.
      - given: The approve call fails
        when: The error comes back
        then: The page shows the error message in an error notice under the button.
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
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - Locked
            - PageError
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The application page shows what was submitted, where it stands and its history.
    criteria:
      - given: An application exists
        when: The user opens /applications/:id
        then: The page shows the applicant's name, application ID, submitted by, submitted time, a status badge and a Steps tracker (Submitted, Operations review, Account open). Cards show the Applicant details (name, date of birth, email, phone, residential address) and the Account details (account type, investment objective, risk tolerance).
      - given: The application is SUBMITTED
        when: The page is shown
        then: "'Operations review' is the current step. Its caption is 'Needs you' for Operations and 'Waiting for approval' for other roles. 'Account open' is upcoming with 'After approval'."
      - given: The application is APPROVED
        when: The page is shown
        then: All steps are done. The approver's name and the approval time appear in the captions. The account number shows in the header and the approval card is gone.
      - given: The page is loading
        when: No data has arrived yet
        then: A 'Loading application…' placeholder is shown.
      - given: Any application
        when: The History section renders
        then: Entries show oldest first with action, time, detail and 'actor · role' (or 'System').
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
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
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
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
        when: The user opens /applications
        then: A table shows Applicant (name and email), Application ID, Account type, Submitted (time and 'by <name>'), and a Status badge. Newest applications come first.
      - given: 2 applications exist and 1 is SUBMITTED
        when: The page loads
        then: The summary shows 'Applications' = 2, 'In Operations review' = 1 and 'Opened' = 1. The review count is orange only when it is above zero. The subtitle says '1 application needs Operations approval. The account opens once it is approved.'
      - given: No application is SUBMITTED
        when: The page loads
        then: The subtitle says 'No applications are waiting for approval.'
      - given: The user is acting as Operations and an application is waiting
        when: The summary renders
        then: The review note reads 'Waiting for you'. For other roles it reads 'With Operations'. With none waiting it reads 'Nothing is waiting'.
      - given: The list has no applications
        when: The page loads
        then: An empty state 'No applications yet' is shown. Advisors also get a 'Start new application' button.
      - given: The list is loading or failed to load
        when: The page renders
        then: A loading placeholder, or an error notice with the message, is shown.
      - given: The list is shown
        when: The user clicks a row, or the applicant name link
        then: The browser goes to /applications/:id. Clicks on links or buttons inside the row are not hijacked, and neither are modified clicks or a text selection.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: server/api.ts
          symbols:
            - createApi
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
        - path: src/api/useResource.ts
          symbols:
            - useResource
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: Users can narrow the loaded applications with a text search and an 'In review' switch.
    criteria:
      - given: The list has applications
        when: The user types words into 'Filter applications'
        then: Only rows where every word appears in the first name, last name, application ID, email or account type label (case-insensitive) stay. The count reads '<shown> of <total> applications'.
      - given: The user turns on 'In review'
        when: The list refreshes
        then: Only SUBMITTED applications are shown. The switch shows the waiting count.
      - given: No row matches
        when: The filter is applied
        then: An empty state 'No applications match' appears. With only the switch on, it says 'Nothing in review'. A 'Show all applications' button clears the search and the switch and focuses the search box.
      - given: A search text is entered
        when: The user clicks 'Clear search'
        then: The text is cleared and the search box gets focus.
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
---

# Account opening

An advisor submits a new-account application. Operations reviews and approves it, which opens the account and creates the client. Users can list, filter and view applications.

## Purpose

Advisors use it to onboard a new client with a validated application. Operations uses it to approve the application, which opens the account and adds the client. Other roles can view applications and see where each one stands.

## Behaviors

### CAP-ACCOUNT-B01: An advisor fills in the new-application form and submits it. The system then opens the new application's page and shows a confirmation toast.

- **Given** The user is acting as Advisor and has filled in every field with valid values, **when** They click 'Submit application', **then** The application is saved with status SUBMITTED and the browser goes to /applications/APP-n. The page shows the applicant name and an 'Awaiting approval' badge. A toast says 'Application APP-n submitted'..
- **Given** The user is on /applications/new as Advisor, **when** The page loads, **then** The form shows Applicant fields (First name, Last name, Date of birth, Email, Phone), the address fields (Street address, City, State, ZIP code) and the Account fields (Account type, Investment objective, Risk tolerance). It also shows a 'Submit application' button and a Cancel link back to /applications..
- **Given** A submission is in progress, **when** The request has not finished, **then** The submit button is disabled and marked aria-busy..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`), `src/api/client.ts` (`api`), `src/components/Toast.tsx` (`useToast`, `ToastProvider`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates every application field on the server and returns one message per field. The form shows each message next to its field and moves focus to the first field in error.

- **Given** An advisor leaves fields empty or enters an invalid email, an empty ZIP code or no account type, **when** The application is submitted, **then** The API answers 400 VALIDATION with messages keyed by dotted path, for example applicant.email, applicant.address.postalCode and accountType. Nothing is saved..
- **Given** The server returned field errors, **when** The form re-renders, **then** Each message appears under its field (applicant.* for applicant fields, applicant.address.* for address fields, and accountType, investmentObjective and riskTolerance for the selects). The first invalid field gets focus..
- **Given** The phone value contains only separators, such as '-------', **when** The application is validated, **then** The error for applicant.phone is 'Enter a valid phone number'..
- **Given** Account type, investment objective or risk tolerance is not chosen, **when** The application is validated, **then** The messages are 'Choose an account type', 'Choose an investment objective' and 'Choose a risk tolerance'..
- **Given** A valid application, **when** It is validated, **then** The parsed input is returned with trimmed strings and the state upper-cased..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `phoneSchema`, `ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/components/Field.tsx` (`useFocusFirstError`, `Field`, `describedBy`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/api/client.ts` (`ApiError`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects an applicant under 18. The age error is reported together with the other field errors.

- **Given** A date of birth that makes the applicant 17 on the day of submission, for example 2008-11-24 on 2026-11-23, **when** The application is validated, **then** The applicant.dateOfBirth error is 'The applicant must be at least 18 years old'..
- **Given** A date of birth that makes the applicant exactly 18 on the day of submission, **when** The age is computed, **then** The age is 18 and the date of birth is accepted..
- **Given** An under-age date of birth and another invalid field such as an empty account type, **when** The application is validated, **then** Both the applicant.dateOfBirth and accountType errors are returned in one response..
- **Given** An under-age applicant submitted through the API, **when** POST /api/applications is called, **then** The response is 400 and fields['applicant.dateOfBirth'] mentions 'at least 18'..
- **Given** The new-application form is open, **when** The user looks at the Date of birth field, **then** A hint reads 'The applicant must be at least 18 years old.'.

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only the Advisor role can submit an application. The API checks the role before it validates the body, and the form shows a locked page to other roles.

- **Given** The user is acting as Supervising Principal or Operations, **when** They open /applications/new, **then** The page shows 'Only an Advisor can start an application' with the text 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown..
- **Given** A request whose actor role is not ADVISOR, **when** POST /api/applications is called, **then** The response is 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' This happens even if the body is also invalid..
- **Given** The user is acting as Advisor, **when** They open the Account opening list, **then** A 'Start new application' button linking to /applications/new is shown. Other roles do not see it..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/accountOpening.ts` (`submitApplication`), `server/api.ts` (`createApi`, `actorSchema`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application is stored with status SUBMITTED, a sequential ID and an audit entry. It then waits for Operations.

- **Given** The seed holds APP-1, **when** An advisor submits a valid application, **then** The API answers 201 with application id 'APP-2' and status 'SUBMITTED'..
- **Given** A valid application is submitted by Alex Morgan (Advisor), **when** It is created, **then** submittedBy is 'Alex Morgan' and submittedAt is the current time. History holds one entry, 'Application submitted', with the detail '<account type label> for <First> <Last>.'.

Code: `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `server/api.ts` (`createApi`), `src/domain/types.ts` (`AccountApplication`, `AccountApplicationInput`, `AccountApplicationStatus`, `AuditEvent`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B06: Operations approves a submitted application. The account opens, a client is created from the applicant, and the application shows the account number and client ID.

- **Given** APP-1 is SUBMITTED and the user is acting as Operations, **when** They click 'Approve and open account' on /applications/APP-1, **then** A toast says 'Application APP-1 approved' and the page shows an 'Account opened' status. A notice says 'Account <number> is open.' and links to 'View client C-1005'..
- **Given** The approval succeeded, **when** The user follows the 'View client C-1005' link, **then** The client page shows the applicant's address as the effective mailing address..
- **Given** An application is approved through the API, **when** POST /api/applications/:id/approve is called by Operations, **then** The response is 200. The application status is APPROVED with clientId (for example C-1005) and accountNumber (for example WS-400105). A new client is returned, named '<First> <Last>', with the applicant's email, address and account type, and openedAt set to the approval time. GET /api/clients/C-1005 then returns 200..
- **Given** An application is approved, **when** The history is read, **then** A new entry is appended: action 'Approved', detail 'Account <accountNumber> opened for client <clientId>.', with the actor's name and role..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`, `ApplicationResponse`), `src/domain/types.ts` (`Client`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve, and only an application that is still SUBMITTED. The system refuses any other approval, and the page hides the button from other roles.

- **Given** The application is SUBMITTED and the user is acting as Advisor or Supervising Principal, **when** They open the application page, **then** The 'Open this account?' card shows 'Waiting for Operations. Switch role in the top bar to approve.' with no approve button. The 'Operations review' step shows 'Waiting for approval'..
- **Given** A request from a role other than Operations, **when** POST /api/applications/:id/approve is called, **then** The response is 403 with 'You need the Operations role to approve an account application.'.
- **Given** An application that is already APPROVED, **when** Approval is requested again, **then** The response is 409 CONFLICT with 'This application is not waiting for approval.' No second client is created..
- **Given** An unknown application ID, **when** It is approved or fetched, **then** The response is 404 'Application not found.' and the page shows an error notice with a 'Back to account opening' button..
- **Given** The approve call fails, **when** The error comes back, **then** The page shows the error message in an error notice under the button..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`), `src/domain/roles.ts` (`requireRole`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`Locked`, `PageError`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B08: The application page shows what was submitted, where it stands and its history.

- **Given** An application exists, **when** The user opens /applications/:id, **then** The page shows the applicant's name, application ID, submitted by, submitted time, a status badge and a Steps tracker (Submitted, Operations review, Account open). Cards show the Applicant details (name, date of birth, email, phone, residential address) and the Account details (account type, investment objective, risk tolerance)..
- **Given** The application is SUBMITTED, **when** The page is shown, **then** 'Operations review' is the current step. Its caption is 'Needs you' for Operations and 'Waiting for approval' for other roles. 'Account open' is upcoming with 'After approval'..
- **Given** The application is APPROVED, **when** The page is shown, **then** All steps are done. The approver's name and the approval time appear in the captions. The account number shows in the header and the approval card is gone..
- **Given** The page is loading, **when** No data has arrived yet, **then** A 'Loading application…' placeholder is shown..
- **Given** Any application, **when** The History section renders, **then** Entries show oldest first with action, time, detail and 'actor · role' (or 'System')..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Notice.tsx` (`Notice`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/components/Avatar.tsx` (`Avatar`), `src/format.ts` (`formatDate`, `formatDateTime`), `src/api/useResource.ts` (`useResource`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B09: The Account opening page lists applications, newest first, with summary counts and a status for each row.

- **Given** Applications exist, **when** The user opens /applications, **then** A table shows Applicant (name and email), Application ID, Account type, Submitted (time and 'by <name>'), and a Status badge. Newest applications come first..
- **Given** 2 applications exist and 1 is SUBMITTED, **when** The page loads, **then** The summary shows 'Applications' = 2, 'In Operations review' = 1 and 'Opened' = 1. The review count is orange only when it is above zero. The subtitle says '1 application needs Operations approval. The account opens once it is approved.'.
- **Given** No application is SUBMITTED, **when** The page loads, **then** The subtitle says 'No applications are waiting for approval.'.
- **Given** The user is acting as Operations and an application is waiting, **when** The summary renders, **then** The review note reads 'Waiting for you'. For other roles it reads 'With Operations'. With none waiting it reads 'Nothing is waiting'..
- **Given** The list has no applications, **when** The page loads, **then** An empty state 'No applications yet' is shown. Advisors also get a 'Start new application' button..
- **Given** The list is loading or failed to load, **when** The page renders, **then** A loading placeholder, or an error notice with the message, is shown..
- **Given** The list is shown, **when** The user clicks a row, or the applicant name link, **then** The browser goes to /applications/:id. Clicks on links or buttons inside the row are not hijacked, and neither are modified clicks or a text selection..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `server/api.ts` (`createApi`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/openRow.ts` (`openRow`), `src/components/PageState.tsx` (`EmptyState`, `ListLoading`), `src/components/Avatar.tsx` (`Avatar`), `src/api/contract.ts` (`ApplicationsResponse`), `src/api/useResource.ts` (`useResource`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B10: Users can narrow the loaded applications with a text search and an 'In review' switch.

- **Given** The list has applications, **when** The user types words into 'Filter applications', **then** Only rows where every word appears in the first name, last name, application ID, email or account type label (case-insensitive) stay. The count reads '<shown> of <total> applications'..
- **Given** The user turns on 'In review', **when** The list refreshes, **then** Only SUBMITTED applications are shown. The switch shows the waiting count..
- **Given** No row matches, **when** The filter is applied, **then** An empty state 'No applications match' appears. With only the switch on, it says 'Nothing in review'. A 'Show all applications' button clears the search and the switch and focuses the search box..
- **Given** A search text is entered, **when** The user clicks 'Clear search', **then** The text is cleared and the search box gets focus..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

## Business rules

- The applicant must be at least 18 years old (MINIMUM_AGE). Age is counted in whole years from the ISO date of birth against the UTC date of the request.
- The age check runs even when other fields are invalid, so all problems are reported at once. It is skipped if the date of birth is already invalid.
- First and last name are trimmed, required and at most 50 characters. Date of birth must be an ISO date (YYYY-MM-DD). Email must be a valid email address after trimming.
- Phone must be 7 to 20 characters from digits, +, (, ), - and spaces, and must contain at least 7 digits.
- The address needs a street (1 to 100 characters), a city (1 to 60 characters), a valid US state code (upper-cased on parse) and a 5-digit ZIP code.
- Account type is one of Individual brokerage, Traditional IRA or Roth IRA. Investment objective is Capital preservation, Income, Growth or Speculation. Risk tolerance is Conservative, Moderate or Aggressive.
- Only an Advisor can submit an application. Only Operations can approve it (APPLICATION_APPROVER).
- An application is pending only while its status is SUBMITTED. Approving a non-pending application fails with CONFLICT.
- Approval creates a client with the applicant's full name, email and residential address as the effective address. The client takes the application's account type, a new account number and an openedAt equal to the approval time.
- IDs come from counters in the data file: APP-n for applications, C-n for clients and WS-n for account numbers. Counters are incremented only when the change is saved.
- Every submission and approval appends an audit entry to the application's history. Past entries are never edited.
- Domain errors map to HTTP codes: VALIDATION 400, FORBIDDEN 403, NOT_FOUND 404, CONFLICT 409. Any other error returns 500 INTERNAL.
- Orange is used only where a person needs to act: SUBMITTED rows and badges, and the review count when above zero.

## Workflows

### Open a new account

1. An advisor opens /applications/new, or clicks 'Start new application' on the Account opening list.
2. The advisor fills in the applicant, address and account fields, then clicks 'Submit application'.
3. The server checks the role, validates the input including age 18+, and saves the application as SUBMITTED with the next APP-n ID.
4. The browser goes to /applications/APP-n, which shows 'Awaiting approval'.
5. The user switches 'Acting as' to Operations and opens the application.
6. Operations clicks 'Approve and open account'.
7. The server marks the application APPROVED, creates the client and account number, and adds a history entry.
8. The page shows 'Account opened' with a link to the new client.

### Fix a rejected submission

1. The advisor submits the form with missing or invalid values.
2. The server returns 400 with per-field messages.
3. The form shows each message next to its field and focuses the first one in error.
4. The advisor corrects the values and submits again.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists all applications, newest first. Returns { applications }. |
| GET | `/api/applications/:id` | Returns { application }. 404 NOT_FOUND if the ID does not exist. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Returns 201 { application } with status SUBMITTED, or 400, 403. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Returns 200 { application, client } and opens the account. Returns 404, 403 or 409 (not waiting). |

## Security

- There is no login. The acting user is the { name, role } object the browser sends in each POST body, taken from the 'Acting as' picker.
- The server validates the actor with a Zod schema: name 1 to 80 characters, role one of the known roles. It enforces roles in domain code (requireRole), not in the UI.
- POST /api/applications checks the Advisor role before it validates the application. A non-advisor gets 403 and no field errors.
- The UI hides the approve button and the form from the wrong role, but the server decides.
- Application data comes only from validated input. Error messages from DomainError are safe to show. Unexpected errors return a generic 500 message and are logged.
- GET endpoints for applications have no role check, so any role can read every application, including date of birth, email and phone.

## Known issues

- TODO-VERIFY: The actor is not authenticated, so any caller can claim any role by editing the request body. This is the demo's design, but it means the role rules protect against mistakes, not abuse.
- In POST /api/applications/:id/approve the lookup runs before the role check. An unknown ID returns 404 even for a user without the Operations role.
- The system does not check for duplicate applicants, duplicate emails or an applicant who is already a client.
- The date of birth is checked only for age 18+. There is no upper limit, and a future date is rejected only because it gives an age under 18.
- The applications list has no paging. The filter works only on rows already loaded in the browser.
- The helper 'pad' in server/api.ts only converts the number to a string and adds no zero padding, so the name is misleading.
- After approval, ApplicationPage updates only the application. A client list that was loaded earlier is not refreshed until the page reloads.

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
