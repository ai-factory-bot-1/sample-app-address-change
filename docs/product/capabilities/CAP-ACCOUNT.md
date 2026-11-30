---
id: CAP-ACCOUNT
title: Account opening
description: An advisor submits a new-account application. The system checks required fields and a minimum applicant age of 18. Operations reviews and approves it, which opens the account and creates the client.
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
    description: An advisor submits a complete new-account application. The system saves it as SUBMITTED with a sequential APP-n ID and opens its detail page.
    criteria:
      - given: The user is acting as Advisor and has filled in every field with valid values
        when: They click 'Submit application'
        then: The application is saved with status SUBMITTED, the 'Application APP-n submitted' toast shows, and the browser goes to /applications/APP-n, where the applicant's name and 'Awaiting approval' are shown
      - given: The seed holds APP-1
        when: An advisor submits the first new application through the API
        then: The response is 201 with an application whose id is 'APP-2' and status is 'SUBMITTED'
      - given: An advisor submits an application
        when: The application is saved
        then: Its history holds one entry, 'Application submitted', by the advisor, with the account type label and the applicant's name
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApplicationResponse
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system checks every applicant and account field and returns one message per invalid field. All problems are reported together.
    criteria:
      - given: An application with an invalid email, an empty ZIP code and no account type
        when: It is validated
        then: The errors are keyed 'applicant.email', 'applicant.address.postalCode' and 'accountType', and nothing is saved
      - given: A phone number such as '-------' that has fewer than 7 digits
        when: It is validated
        then: The 'applicant.phone' error is 'Enter a valid phone number'
      - given: A complete, valid application
        when: It is validated
        then: It is accepted
      - given: The street address is empty, the state is not a US state, or the ZIP code is not 5 digits
        when: The application is validated
        then: The address fields report 'Enter the street address', 'Choose a US state' or 'Enter a 5-digit ZIP code'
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
            - US_STATES
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects an applicant who is under 18. Age is counted in whole years.
    criteria:
      - given: An applicant whose 18th birthday is after today
        when: The application is submitted
        then: The response is 400 and 'applicant.dateOfBirth' says 'The applicant must be at least the age of 18 years old'
      - given: An applicant who turns 18 today
        when: Age is calculated
        then: The age is 18 and the date of birth is accepted
      - given: An applicant who turns 18 tomorrow
        when: Age is calculated
        then: The age is 17
      - given: An under-age applicant who also has another invalid field
        when: The application is validated
        then: Both the age error and the other field error are returned together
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
    description: The new-application form shows each server field error next to its field, shows the error message at the top, and moves focus to the first field with an error.
    criteria:
      - given: The advisor submits a form with an invalid value
        when: The server returns field errors
        then: Each message appears under the matching field and the field is marked aria-invalid
      - given: Field errors have just been shown
        when: The form re-renders
        then: Focus moves to the first invalid field and it is scrolled to the middle of the screen
      - given: The advisor leaves 'Account type', 'Investment objective' or 'Risk tolerance' empty
        when: They submit
        then: The empty values are sent as they are and the server reports 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'
      - given: A submission is in progress
        when: The form is shown
        then: The 'Submit application' button is disabled
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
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
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: Only an Advisor can submit an application. Other roles see a locked page instead of the form, and the API refuses them with 403.
    criteria:
      - given: The user is acting as Operations or Supervising Principal
        when: They open /applications/new
        then: They see 'Only an Advisor can start an application', 'Switch to Advisor in the top bar.' and a 'Back to account opening' link, and no form
      - given: A request to submit an application carries an actor whose role is not ADVISOR
        when: POST /api/applications is called
        then: The response is 403 FORBIDDEN, 'You need the Advisor role to submit an account application.', and the role is checked before the fields are validated
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: Operations approves a submitted application. The system marks it APPROVED, opens an account and creates the applicant as a client.
    criteria:
      - given: The user is acting as Operations and APP-1 is SUBMITTED
        when: They click 'Approve and open account'
        then: The page shows 'Account opened', the toast 'Application APP-1 approved' appears, and a 'View client C-1005' link is shown
      - given: An application is approved
        when: The client is created
        then: The client gets id C-1005, a name made of the first and last name, the applicant's email, account number WS-400105, the application's account type and the applicant's address as the effective address
      - given: The applicant was approved
        when: The user follows 'View client C-1005'
        then: The client page shows the applicant's address as the effective address
      - given: An application is approved
        when: The result is saved
        then: The application gets clientId and accountNumber, and its history gains an 'Approved' entry that names the account and client
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
            - canApproveApplication
            - isPendingApplication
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
        - path: src/components/Toast.tsx
          symbols:
            - useToast
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: Only Operations can approve an application. Other roles see a locked note on the review page, and the API refuses them with 403.
    criteria:
      - given: The user is acting as Advisor or Supervising Principal and the application is SUBMITTED
        when: They open the application page
        then: They see 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button
      - given: A non-Operations actor
        when: They call POST /api/applications/:id/approve
        then: The response is 403 with 'You need the Operations role to approve an account application.'
      - given: The application is already APPROVED
        when: The page is shown
        then: The approval card is not shown
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - canApproveApplication
            - APPLICATION_APPROVER
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The system refuses to approve an application that is not waiting for approval.
    criteria:
      - given: APP-1 has already been approved
        when: Operations approves it again through the API
        then: The response is 409 CONFLICT and nothing changes
      - given: An approved application
        when: approveApplication is called on it again
        then: It throws 'This application is not waiting for approval.'
      - given: The approve call fails
        when: The review page handles the error
        then: The error message appears in an error notice under the approve button
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - isPendingApplication
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests:
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The application page shows what was submitted, the progress steps, the approval card and the audit history.
    criteria:
      - given: A SUBMITTED application
        when: The page opens
        then: It shows the applicant's name as the heading, the 'Awaiting approval' badge, application ID, submitted by, submitted time, applicant details, account details, and 'Waiting for Operations' text
      - given: A SUBMITTED application
        when: The steps are shown
        then: "'Submitted' is done, 'Operations review' is current with the caption 'Needs you' for Operations or 'Waiting for approval' for others, and 'Account open' is upcoming"
      - given: An APPROVED application
        when: The page opens
        then: The badge reads 'Account opened', all three steps are done, the account number is shown, and a success notice links to the client
      - given: The application ID does not exist
        when: The page opens
        then: An error notice with 'Application not found.' and a 'Back to account opening' button is shown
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
        - path: src/domain/address.ts
          symbols:
            - formatAddress
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: The applications list shows summary counts, the applications newest first, and the status of each.
    criteria:
      - given: Applications exist
        when: The user opens /applications
        then: A summary shows 'Applications', 'In Operations review' and 'Opened' counts, and a table lists applicant, application ID, account type, submitted time and status, with the newest first
      - given: Applications are waiting for approval
        when: The page loads
        then: The subtitle says how many need Operations approval, and 'In Operations review' reads 'Waiting for you' for Operations or 'With Operations' for other roles
      - given: No application is waiting
        when: The page loads
        then: The subtitle reads 'No applications are waiting for approval.'
      - given: There are no applications
        when: The page loads
        then: "'No applications yet' is shown"
      - given: The user clicks a row, but not a link or button
        when: The click lands
        then: The application page opens
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: src/components/Summary.tsx
          symbols:
            - Summary
            - SummaryItem
        - path: src/components/openRow.ts
          symbols:
            - openRow
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - EmptyState
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ACCOUNT-B11
    description: The applications list can be searched and narrowed to applications in review. Filtering happens on the rows already loaded.
    criteria:
      - given: The list is loaded
        when: The user types words in 'Filter applications'
        then: Only applications where every word appears in the first name, last name, ID, email or account type label remain, and the count reads 'X of Y applications'
      - given: The 'In review' switch is on
        when: The list is shown
        then: Only SUBMITTED applications are listed
      - given: No row matches
        when: The list is shown
        then: "'No applications match' (or 'Nothing in review') is shown with a 'Show all applications' button that clears the search and the switch"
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
  - id: CAP-ACCOUNT-B12
    description: Only an Advisor sees the 'Start new application' button on the applications list.
    criteria:
      - given: The user is acting as Advisor
        when: They open /applications
        then: A 'Start new application' link to /applications/new is shown in the header (and in the empty state when there are no applications)
      - given: The user is acting as Operations or Supervising Principal
        when: They open /applications
        then: The button is not shown
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B13
    description: "The system gives predictable IDs to new records: APP-n for applications, C-n for clients and WS-n for account numbers."
    criteria:
      - given: The seed data
        when: An application is submitted and approved
        then: The application is APP-2, the client C-1005 and the account WS-400105
      - given: An approval fails
        when: The data is saved
        then: Nothing is saved, so no counter moves
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/types.ts
          symbols:
            - Db
      tests:
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
---

# Account opening

An advisor submits a new-account application. The system checks required fields and a minimum applicant age of 18. Operations reviews and approves it, which opens the account and creates the client.

## Purpose

Advisors use it to onboard a new client by submitting an account application. Operations uses it to review submitted applications and approve them. Approval opens the account and adds the applicant to Clients.

## Behaviors

### CAP-ACCOUNT-B01: An advisor submits a complete new-account application. The system saves it as SUBMITTED with a sequential APP-n ID and opens its detail page.

- **Given** The user is acting as Advisor and has filled in every field with valid values, **when** They click 'Submit application', **then** The application is saved with status SUBMITTED, the 'Application APP-n submitted' toast shows, and the browser goes to /applications/APP-n, where the applicant's name and 'Awaiting approval' are shown.
- **Given** The seed holds APP-1, **when** An advisor submits the first new application through the API, **then** The response is 201 with an application whose id is 'APP-2' and status is 'SUBMITTED'.
- **Given** An advisor submits an application, **when** The application is saved, **then** Its history holds one entry, 'Application submitted', by the advisor, with the account type label and the applicant's name.

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/domain/accountOpening.ts` (`submitApplication`, `ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApplicationResponse`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/domain/accountOpening.test.ts`: "submits for Operations review"

### CAP-ACCOUNT-B02: The system checks every applicant and account field and returns one message per invalid field. All problems are reported together.

- **Given** An application with an invalid email, an empty ZIP code and no account type, **when** It is validated, **then** The errors are keyed 'applicant.email', 'applicant.address.postalCode' and 'accountType', and nothing is saved.
- **Given** A phone number such as '-------' that has fewer than 7 digits, **when** It is validated, **then** The 'applicant.phone' error is 'Enter a valid phone number'.
- **Given** A complete, valid application, **when** It is validated, **then** It is accepted.
- **Given** The street address is empty, the state is not a US state, or the ZIP code is not 5 digits, **when** The application is validated, **then** The address fields report 'Enter the street address', 'Choose a US state' or 'Enter a 5-digit ZIP code'.

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `phoneSchema`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"

### CAP-ACCOUNT-B03: The system rejects an applicant who is under 18. Age is counted in whole years.

- **Given** An applicant whose 18th birthday is after today, **when** The application is submitted, **then** The response is 400 and 'applicant.dateOfBirth' says 'The applicant must be at least 18 years old'.
- **Given** An applicant who turns 18 today, **when** Age is calculated, **then** The age is 18 and the date of birth is accepted.
- **Given** An applicant who turns 18 tomorrow, **when** Age is calculated, **then** The age is 17.
- **Given** An under-age applicant who also has another invalid field, **when** The application is validated, **then** Both the age error and the other field error are returned together.

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: The new-application form shows each server field error next to its field, shows the error message at the top, and moves focus to the first field with an error.

- **Given** The advisor submits a form with an invalid value, **when** The server returns field errors, **then** Each message appears under the matching field and the field is marked aria-invalid.
- **Given** Field errors have just been shown, **when** The form re-renders, **then** Focus moves to the first invalid field and it is scrolled to the middle of the screen.
- **Given** The advisor leaves 'Account type', 'Investment objective' or 'Risk tolerance' empty, **when** They submit, **then** The empty values are sent as they are and the server reports 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'.
- **Given** A submission is in progress, **when** The form is shown, **then** The 'Submit application' button is disabled.

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Notice.tsx` (`Notice`), `src/api/client.ts` (`ApiError`, `api`), `src/domain/accountOpening.ts` (`applicationSchema`)

Tests: none yet

### CAP-ACCOUNT-B05: Only an Advisor can submit an application. Other roles see a locked page instead of the form, and the API refuses them with 403.

- **Given** The user is acting as Operations or Supervising Principal, **when** They open /applications/new, **then** They see 'Only an Advisor can start an application', 'Switch to Advisor in the top bar.' and a 'Back to account opening' link, and no form.
- **Given** A request to submit an application carries an actor whose role is not ADVISOR, **when** POST /api/applications is called, **then** The response is 403 FORBIDDEN, 'You need the Advisor role to submit an account application.', and the role is checked before the fields are validated.

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B06: Operations approves a submitted application. The system marks it APPROVED, opens an account and creates the applicant as a client.

- **Given** The user is acting as Operations and APP-1 is SUBMITTED, **when** They click 'Approve and open account', **then** The page shows 'Account opened', the toast 'Application APP-1 approved' appears, and a 'View client C-1005' link is shown.
- **Given** An application is approved, **when** The client is created, **then** The client gets id C-1005, a name made of the first and last name, the applicant's email, account number WS-400105, the application's account type and the applicant's address as the effective address.
- **Given** The applicant was approved, **when** The user follows 'View client C-1005', **then** The client page shows the applicant's address as the effective address.
- **Given** An application is approved, **when** The result is saved, **then** The application gets clientId and accountNumber, and its history gains an 'Approved' entry that names the account and client.

Code: `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`, `canApproveApplication`, `isPendingApplication`), `server/api.ts` (`createApi`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/components/Toast.tsx` (`useToast`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B07: Only Operations can approve an application. Other roles see a locked note on the review page, and the API refuses them with 403.

- **Given** The user is acting as Advisor or Supervising Principal and the application is SUBMITTED, **when** They open the application page, **then** They see 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button.
- **Given** A non-Operations actor, **when** They call POST /api/applications/:id/approve, **then** The response is 403 with 'You need the Operations role to approve an account application.'.
- **Given** The application is already APPROVED, **when** The page is shown, **then** The approval card is not shown.

Code: `src/domain/accountOpening.ts` (`approveApplication`, `canApproveApplication`, `APPLICATION_APPROVER`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B08: The system refuses to approve an application that is not waiting for approval.

- **Given** APP-1 has already been approved, **when** Operations approves it again through the API, **then** The response is 409 CONFLICT and nothing changes.
- **Given** An approved application, **when** approveApplication is called on it again, **then** It throws 'This application is not waiting for approval.'.
- **Given** The approve call fails, **when** The review page handles the error, **then** The error message appears in an error notice under the approve button.

Code: `src/domain/accountOpening.ts` (`approveApplication`, `isPendingApplication`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/errors.ts` (`DomainError`)

Tests: `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B09: The application page shows what was submitted, the progress steps, the approval card and the audit history.

- **Given** A SUBMITTED application, **when** The page opens, **then** It shows the applicant's name as the heading, the 'Awaiting approval' badge, application ID, submitted by, submitted time, applicant details, account details, and 'Waiting for Operations' text.
- **Given** A SUBMITTED application, **when** The steps are shown, **then** 'Submitted' is done, 'Operations review' is current with the caption 'Needs you' for Operations or 'Waiting for approval' for others, and 'Account open' is upcoming.
- **Given** An APPROVED application, **when** The page opens, **then** The badge reads 'Account opened', all three steps are done, the account number is shown, and a success notice links to the client.
- **Given** The application ID does not exist, **when** The page opens, **then** An error notice with 'Application not found.' and a 'Back to account opening' button is shown.

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Avatar.tsx` (`Avatar`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/format.ts` (`formatDate`, `formatDateTime`), `src/domain/address.ts` (`formatAddress`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B10: The applications list shows summary counts, the applications newest first, and the status of each.

- **Given** Applications exist, **when** The user opens /applications, **then** A summary shows 'Applications', 'In Operations review' and 'Opened' counts, and a table lists applicant, application ID, account type, submitted time and status, with the newest first.
- **Given** Applications are waiting for approval, **when** The page loads, **then** The subtitle says how many need Operations approval, and 'In Operations review' reads 'Waiting for you' for Operations or 'With Operations' for other roles.
- **Given** No application is waiting, **when** The page loads, **then** The subtitle reads 'No applications are waiting for approval.'.
- **Given** There are no applications, **when** The page loads, **then** 'No applications yet' is shown.
- **Given** The user clicks a row, but not a link or button, **when** The click lands, **then** The application page opens.

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/openRow.ts` (`openRow`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`ListLoading`, `EmptyState`), `src/api/useResource.ts` (`useResource`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ApplicationsResponse`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B11: The applications list can be searched and narrowed to applications in review. Filtering happens on the rows already loaded.

- **Given** The list is loaded, **when** The user types words in 'Filter applications', **then** Only applications where every word appears in the first name, last name, ID, email or account type label remain, and the count reads 'X of Y applications'.
- **Given** The 'In review' switch is on, **when** The list is shown, **then** Only SUBMITTED applications are listed.
- **Given** No row matches, **when** The list is shown, **then** 'No applications match' (or 'Nothing in review') is shown with a 'Show all applications' button that clears the search and the switch.

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B12: Only an Advisor sees the 'Start new application' button on the applications list.

- **Given** The user is acting as Advisor, **when** They open /applications, **then** A 'Start new application' link to /applications/new is shown in the header (and in the empty state when there are no applications).
- **Given** The user is acting as Operations or Supervising Principal, **when** They open /applications, **then** The button is not shown.

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-ACCOUNT-B13: The system gives predictable IDs to new records: APP-n for applications, C-n for clients and WS-n for account numbers.

- **Given** The seed data, **when** An application is submitted and approved, **then** The application is APP-2, the client C-1005 and the account WS-400105.
- **Given** An approval fails, **when** The data is saved, **then** Nothing is saved, so no counter moves.

Code: `server/api.ts` (`createApi`), `src/domain/types.ts` (`Db`)

Tests: `server/api.test.ts`: "submits an application and opens the account on Operations approval"

## Business rules

- Required applicant fields are first name and last name (1 to 50 characters after trimming), date of birth (ISO date), email, phone and a full address.
- The phone number must be 7 to 20 characters from digits, +, (, ), -, and spaces, and must contain at least 7 digits.
- The email must be a valid email address after trimming.
- The address needs a street (up to 100 characters), a city (up to 60), a US state code and a 5-digit ZIP code. The state is upper-cased.
- Account type is one of Individual brokerage, Traditional IRA or Roth IRA. Investment objective is one of Capital preservation, Income, Growth or Speculation. Risk tolerance is one of Conservative, Moderate or Aggressive.
- The applicant must be at least 18 (MINIMUM_AGE). Age is counted in whole years using UTC dates, and is checked even when other fields are invalid.
- Only the ADVISOR role submits an application. Only the OPERATIONS role approves one (APPLICATION_APPROVER).
- An application is pending only while its status is SUBMITTED. Only a pending application can be approved. The statuses are SUBMITTED and APPROVED.
- Approval creates the client with the applicant's address as the effective address, the application's account type and openedAt set to the approval time.
- Every submit and approve appends a history entry (action, detail, actor name, role, time). Existing entries are not changed.
- Validation failures return the message 'Check the highlighted fields.' with one message per dotted field path, and the first issue per path wins.
- The status badge shows SUBMITTED as 'Awaiting approval' (orange, a person must act) and APPROVED as 'Account opened' (green).

## Workflows

### Submit and approve a new account

1. An Advisor opens 'Start new application' (/applications/new) and fills in applicant, residential address and account sections.
2. The Advisor clicks 'Submit application'.
3. The server checks the role, then validates fields and age, and saves the application as SUBMITTED with the next APP-n ID.
4. The browser shows the 'Application APP-n submitted' toast and opens /applications/APP-n with 'Awaiting approval'.
5. Operations switches to the Operations role and opens the application from the list or its link.
6. Operations reviews the details and clicks 'Approve and open account'.
7. The server marks the application APPROVED, assigns the next client ID and account number, and creates the client.
8. The page shows 'Account opened', the account number and a link 'View client C-n'.

### Fix a rejected application

1. The Advisor submits the form with invalid or missing values.
2. The server returns 400 with per-field messages.
3. The form shows the messages beside the fields and focuses the first invalid field.
4. The Advisor corrects the values and submits again.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists all applications, newest first. Returns { applications }. |
| GET | `/api/applications/:id` | Returns one application as { application }, or 404 NOT_FOUND. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Returns 201 with { application }, 400 with field errors, or 403. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Returns 200 with { application, client }, 403, 404 or 409 if the application is not waiting for approval. |

## Security

- There is no login. The actor (name and role) is sent in the request body and is trusted as given, and the role is chosen in the UI. The server's role checks are authorization rules, not authentication.
- The submit endpoint checks the Advisor role before it validates the body, so a wrong role gets 403 and not 400.
- The approve endpoint checks the Operations role inside the domain function, after loading the application.
- The actor must have a non-empty name of at most 80 characters and a known role, or the request fails validation.
- Error responses use the code and message only. Unexpected errors return a generic 500 'Something went wrong. Try again.' and the details are logged on the server only.
- Writes go through one queue and an atomic file replace, and a failed change saves nothing.

## Known issues

- TODO-VERIFY: the UI list says 'In review' and 'In Operations review', while the status badge says 'Awaiting approval' for the same SUBMITTED state. Check whether the wording is meant to differ.
- The code does not check for duplicate applicants, so the same person can be submitted twice, and each approval creates a separate client.
- After approval, ApplicationPage keeps only the application from the response. The created client is not shown on the page, and the page links to it by ID.
- The new-application form's field-error display and the role lock for non-advisors have no test. The applications list, search and filter also have no UI tests.
- Age is calculated from UTC dates, so it may differ from the applicant's local birthday near midnight.
- ApplicationPage.approve ignores the response's client, and a failed approve shows the server message in an error notice that is not covered by a test.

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
