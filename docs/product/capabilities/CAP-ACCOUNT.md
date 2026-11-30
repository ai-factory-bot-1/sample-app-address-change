---
id: CAP-ACCOUNT
title: Account opening
description: An advisor submits a new-account application for an applicant. The system validates it, including a minimum age of 18. Operations approves it, which opens the account and adds the applicant as a client. Users can list, search and filter applications.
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
  - src/pages/ApplicationPage.tsx
  - src/pages/ApplicationsPage.tsx
  - src/pages/NewApplicationPage.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An advisor fills in the new-application form and submits it. The system saves it as SUBMITTED, shows a confirmation toast and opens the application's page.
    criteria:
      - given: The user is acting as Advisor on /applications/new and has filled in every field with valid values
        when: They click 'Submit application'
        then: The application is created with status SUBMITTED, the toast 'Application APP-n submitted' appears and the browser moves to /applications/APP-n, which shows the applicant's name and the 'Awaiting approval' badge.
      - given: A valid application is posted to the API by an Advisor
        when: POST /api/applications is called
        then: The response is 201 with an application that has the next sequential ID (for example APP-2) and status SUBMITTED.
      - given: An application has just been submitted
        when: The record is read
        then: It has submittedBy set to the advisor's name, submittedAt set to the submit time, and a history entry 'Application submitted' that names the account type and the applicant.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: server/api.ts
          symbols:
            - createApi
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
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: Only an Advisor can start or submit an application. Other roles see a locked page in the UI, and the API rejects their submissions with 403.
    criteria:
      - given: The user is acting as Supervising Principal or Operations
        when: They open /applications/new
        then: The page shows 'Only an Advisor can start an application', the hint 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown.
      - given: The actor's role is not ADVISOR
        when: POST /api/applications is called
        then: The response is 403 FORBIDDEN with the message 'You need the Advisor role to submit an account application.' This check runs before the application fields are validated.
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
            - STATUS
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system validates the application and returns one message per invalid field. The form shows each message next to its field and moves focus to the first field with an error. Nothing is saved when validation fails.
    criteria:
      - given: An application has an invalid email, an empty ZIP code and no account type
        when: It is validated
        then: The errors are keyed 'applicant.email', 'applicant.address.postalCode' and 'accountType', and the code is VALIDATION (HTTP 400).
      - given: The advisor submits the form with empty selects
        when: The server responds with field errors
        then: "'Choose an account type', 'Choose an investment objective' and 'Choose a risk tolerance' appear under the matching selects, the first field in error gets focus, and the page shows the general error 'Check the highlighted fields.'"
      - given: First name or last name is blank, or has more than 50 characters
        when: The application is validated
        then: The field is rejected. A blank first name gives 'Enter the first name' and a blank last name gives 'Enter the last name'.
      - given: The date of birth is not a valid ISO date
        when: The application is validated
        then: The error 'Enter the date of birth' is reported for 'applicant.dateOfBirth'.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - validateApplication
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
            - useFocusFirstError
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - ApiResponse
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-B04
    description: The system rejects an applicant who is under 18. The age check runs together with the other field checks, so all problems are reported at once.
    criteria:
      - given: The applicant turns 18 on the day of submission
        when: The application is validated
        then: The age check passes, because age is counted in whole years.
      - given: The applicant turns 18 the day after submission
        when: The application is validated
        then: The date of birth is rejected with 'The applicant must be at least 18 years old'.
      - given: The applicant is under 18 and another field, such as the account type, is also invalid
        when: The application is validated
        then: Both 'applicant.dateOfBirth' and 'accountType' errors are returned in the same response.
      - given: An under-age date of birth is posted to the API
        when: POST /api/applications is called
        then: The response is 400 and the 'applicant.dateOfBirth' message matches 'at least 18'.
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
  - id: CAP-ACCOUNT-B05
    description: The system validates the applicant's contact details. The email must be valid, and the phone number must use only digits, +, parentheses, hyphens and spaces, with 7 to 20 characters and at least 7 digits.
    criteria:
      - given: The email is 'not-an-email'
        when: The application is validated
        then: The error 'Enter a valid email address' is reported for 'applicant.email'.
      - given: The phone number is '-------'
        when: The application is validated
        then: The error 'Enter a valid phone number' is reported for 'applicant.phone'.
      - given: The phone number is '(212) 555-0148'
        when: The application is validated
        then: The phone number is accepted.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - emailSchema
            - phoneSchema
            - applicationSchema
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
      tests:
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: The system validates the applicant's residential address with the shared address rules. The state is upper-cased, the ZIP code must be 5 digits, and street and city are required. The form shows errors under the matching address field.
    criteria:
      - given: The ZIP code is empty or not 5 digits
        when: The application is validated
        then: "'Enter a 5-digit ZIP code' is shown for 'applicant.address.postalCode'."
      - given: The state is not a US state or DC
        when: The application is validated
        then: "'Choose a US state' is shown for 'applicant.address.state'."
      - given: The street is empty
        when: The application is validated
        then: "'Enter the street address' is shown under 'Street address'."
      - given: A state is entered in lower case
        when: The address is parsed
        then: It is stored in upper case.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - addressSchema
            - US_STATES
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
      tests:
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: Operations approves a submitted application from the application page. The account opens and the applicant becomes a client with a new client ID and account number.
    criteria:
      - given: The user is acting as Operations and opens a SUBMITTED application
        when: They click 'Approve and open account'
        then: The toast 'Application APP-n approved' appears and the status badge changes to 'Account opened'. A success notice shows the account number with a 'View client C-n' link.
      - given: Operations approves APP-1 on seed data
        when: The approval succeeds
        then: "A client is created from the applicant: name 'First Last', their email, the account type, the applicant's address as the effective address, and openedAt set to the approval time. The application gets the clientId and accountNumber."
      - given: Operations approves APP-2 and the counters stand at the seed values
        when: POST /api/applications/:id/approve is called
        then: The response is 200 with application status APPROVED, clientId 'C-1005' and accountNumber 'WS-400105', and the client is then readable at /api/clients/C-1005.
      - given: The application was approved
        when: The user follows 'View client C-1005'
        then: The client page opens and shows the applicant's address as the effective address.
      - given: An application is approved
        when: Its history is read
        then: An 'Approved' entry is appended with the detail 'Account <number> opened for client <id>.'. Earlier entries are kept.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
            - ApplicationResponse
        - path: src/components/Notice.tsx
          symbols:
            - Notice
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
  - id: CAP-ACCOUNT-B08
    description: Only Operations can approve an application. Other roles see a locked note instead of the approve button, and the API answers 403.
    criteria:
      - given: The user is acting as Advisor or Supervising Principal and the application is SUBMITTED
        when: They open the application page
        then: The 'Open this account?' card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button. The review step caption reads 'Waiting for approval'.
      - given: The user is acting as Operations and the application is SUBMITTED
        when: They open the application page
        then: The 'Approve and open account' button is shown and the review step caption reads 'Needs you'.
      - given: The actor's role is not OPERATIONS
        when: POST /api/applications/:id/approve is called
        then: The response is 403 with 'You need the Operations role to approve an account application.' and nothing is saved.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
            - approveApplication
            - APPLICATION_APPROVER
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/components/PageState.tsx
          symbols:
            - Locked
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The system refuses to approve an application that is not waiting for approval. The API answers 409 and the page shows the error.
    criteria:
      - given: APP-1 has already been approved
        when: Operations approves APP-1 again
        then: The response is 409 CONFLICT with 'This application is not waiting for approval.' and no second client is created.
      - given: The approve request fails
        when: The application page receives the error
        then: The error message is shown in an error notice below the button, and the button becomes enabled again.
      - given: An application is already approved
        when: Its page is opened
        then: The 'Open this account?' approval card is not shown.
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
      tests:
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: "The application page shows what was submitted: the applicant, the account details, the status, a progress strip and the audit history."
    criteria:
      - given: An application exists
        when: The user opens /applications/:id
        then: The page shows the applicant's name as the heading, a status badge, the application ID, who submitted it and when. It also shows the date of birth, email, phone, residential address, account type, investment objective and risk tolerance with readable labels.
      - given: The application is SUBMITTED
        when: The page renders the progress steps
        then: "'Submitted' is done, 'Operations review' is current, and 'Account open' is upcoming with the caption 'After approval'."
      - given: The application is APPROVED
        when: The page renders the progress steps
        then: All three steps are done. The review step shows the approver's name and 'Account open' shows the approval time. The account number appears in the facts list.
      - given: An application has history entries
        when: The page renders the History section
        then: Entries are listed oldest first with action, time, detail and 'actor · role'.
      - given: The application ID does not exist
        when: The page loads
        then: An error notice 'Application not found.' is shown with a 'Back to account opening' link. While loading, a placeholder 'Loading application…' is shown.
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
        - path: src/components/PageState.tsx
          symbols:
            - PageError
            - PageLoading
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/api/useResource.ts
          symbols:
            - useResource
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
  - id: CAP-ACCOUNT-B11
    description: The applications list shows every application, newest first. A summary strip shows counts for all, in review and opened, and a subtitle says how many need Operations approval.
    criteria:
      - given: Applications exist
        when: The user opens /applications
        then: A table shows the applicant (name and email), application ID, account type, submitted time and submitter, and a status badge. The newest application is first.
      - given: Two applications are SUBMITTED
        when: The page loads
        then: The subtitle reads '2 applications need Operations approval. The account opens once it is approved.' The 'In Operations review' figure is 2, with the note 'Waiting for you' for Operations and 'With Operations' for other roles.
      - given: No application is SUBMITTED
        when: The page loads
        then: The subtitle reads 'No applications are waiting for approval.' and the review note reads 'Nothing is waiting'.
      - given: The list is loading, or loading fails
        when: The page renders
        then: A 'Loading applications' placeholder is shown while loading. If it fails, an error notice shows the message.
      - given: There are no applications
        when: The page loads
        then: An empty state 'No applications yet' is shown with the text 'An application shows up here as soon as an advisor submits it.'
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
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
            - ListLoading
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ACCOUNT-B12
    description: Users can narrow the loaded applications by typing a search and by switching to 'In review'. The toolbar shows a count and a way to clear the filters.
    criteria:
      - given: The list has applications
        when: The user types words into 'Filter applications'
        then: Only applications where every word appears (case-insensitive) in the first name, last name, application ID, email or account-type label are shown. The count reads 'X of Y applications'.
      - given: The list has applications
        when: The user clicks the 'In review' segment
        then: Only SUBMITTED applications are shown. The segment shows the number waiting, and the segment is marked pressed.
      - given: A search has text
        when: The user clicks 'Clear search'
        then: The search is emptied and focus returns to the search box.
      - given: The filters match nothing
        when: The table would be empty
        then: The page shows 'No applications match' with the hint 'Try an applicant name or an application ID.' When only 'In review' is on and the search is empty, it shows 'Nothing in review'. A 'Show all applications' button resets both filters.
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
  - id: CAP-ACCOUNT-B13
    description: Clicking anywhere on an application row opens that application. The applicant's name is a real link for keyboards.
    criteria:
      - given: The list shows applications
        when: The user clicks a plain area of a row
        then: The browser moves to /applications/:id.
      - given: The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, has text selected, or clicks a link, button, input, select, textarea or label in the row
        when: They click the row
        then: The row click does not navigate. The clicked control handles the click.
      - given: An application is SUBMITTED
        when: Its row is drawn
        then: The row is marked 'needs-person' so the system highlights it as waiting for someone.
    evidence:
      code:
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B14
    description: Only an Advisor sees the 'Start new application' button on the applications list and its empty state.
    criteria:
      - given: The user is acting as Advisor
        when: They open /applications
        then: A 'Start new application' button linking to /applications/new is shown in the page header, and in the empty state when there are no applications.
      - given: The user is acting as Supervising Principal or Operations
        when: They open /applications
        then: No 'Start new application' button is shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B15
    description: Application, client and account IDs are sequential and predictable. They come from stored counters and are saved with the record.
    criteria:
      - given: The seed has APP-1 and four clients
        when: A new application is submitted
        then: Its ID is APP-2.
      - given: The seed counters
        when: An application is approved
        then: The client ID is C-1005 and the account number is WS-400105. The counters then increase by one.
      - given: An approval fails (for example 403 or 409)
        when: The request ends
        then: Nothing is saved, because the store only saves when the change function does not throw.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/types.ts
          symbols:
            - Db
            - AccountApplication
            - AccountApplicationInput
            - AccountApplicationStatus
            - Client
      tests:
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
    provenance: inferred
---

# Account opening

An advisor submits a new-account application for an applicant. The system validates it, including a minimum age of 18. Operations approves it, which opens the account and adds the applicant as a client. Users can list, search and filter applications.

## Purpose

Advisors use it to onboard new clients. Operations reviews and approves each application, and everyone else can see where each application stands. The account number and client ID are only created when Operations approves.

## Behaviors

### CAP-ACCOUNT-B01: An advisor fills in the new-application form and submits it. The system saves it as SUBMITTED, shows a confirmation toast and opens the application's page.

- **Given** The user is acting as Advisor on /applications/new and has filled in every field with valid values, **when** They click 'Submit application', **then** The application is created with status SUBMITTED, the toast 'Application APP-n submitted' appears and the browser moves to /applications/APP-n, which shows the applicant's name and the 'Awaiting approval' badge..
- **Given** A valid application is posted to the API by an Advisor, **when** POST /api/applications is called, **then** The response is 201 with an application that has the next sequential ID (for example APP-2) and status SUBMITTED..
- **Given** An application has just been submitted, **when** The record is read, **then** It has submittedBy set to the advisor's name, submittedAt set to the submit time, and a history entry 'Application submitted' that names the account type and the applicant..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/domain/accountOpening.ts` (`submitApplication`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`), `src/components/Toast.tsx` (`useToast`, `ToastProvider`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/domain/accountOpening.test.ts`: "submits for Operations review"

### CAP-ACCOUNT-B02: Only an Advisor can start or submit an application. Other roles see a locked page in the UI, and the API rejects their submissions with 403.

- **Given** The user is acting as Supervising Principal or Operations, **when** They open /applications/new, **then** The page shows 'Only an Advisor can start an application', the hint 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown..
- **Given** The actor's role is not ADVISOR, **when** POST /api/applications is called, **then** The response is 403 FORBIDDEN with the message 'You need the Advisor role to submit an account application.' This check runs before the application fields are validated..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`, `STATUS`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B03: The system validates the application and returns one message per invalid field. The form shows each message next to its field and moves focus to the first field with an error. Nothing is saved when validation fails.

- **Given** An application has an invalid email, an empty ZIP code and no account type, **when** It is validated, **then** The errors are keyed 'applicant.email', 'applicant.address.postalCode' and 'accountType', and the code is VALIDATION (HTTP 400)..
- **Given** The advisor submits the form with empty selects, **when** The server responds with field errors, **then** 'Choose an account type', 'Choose an investment objective' and 'Choose a risk tolerance' appear under the matching selects, the first field in error gets focus, and the page shows the general error 'Check the highlighted fields.'.
- **Given** First name or last name is blank, or has more than 50 characters, **when** The application is validated, **then** The field is rejected. A blank first name gives 'Enter the first name' and a blank last name gives 'Enter the last name'..
- **Given** The date of birth is not a valid ISO date, **when** The application is validated, **then** The error 'Enter the date of birth' is reported for 'applicant.dateOfBirth'..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/api/client.ts` (`ApiError`, `api`), `server/api.ts` (`createApi`, `STATUS`, `ApiResponse`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-B04: The system rejects an applicant who is under 18. The age check runs together with the other field checks, so all problems are reported at once.

- **Given** The applicant turns 18 on the day of submission, **when** The application is validated, **then** The age check passes, because age is counted in whole years..
- **Given** The applicant turns 18 the day after submission, **when** The application is validated, **then** The date of birth is rejected with 'The applicant must be at least 18 years old'..
- **Given** The applicant is under 18 and another field, such as the account type, is also invalid, **when** The application is validated, **then** Both 'applicant.dateOfBirth' and 'accountType' errors are returned in the same response..
- **Given** An under-age date of birth is posted to the API, **when** POST /api/applications is called, **then** The response is 400 and the 'applicant.dateOfBirth' message matches 'at least 18'..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B05: The system validates the applicant's contact details. The email must be valid, and the phone number must use only digits, +, parentheses, hyphens and spaces, with 7 to 20 characters and at least 7 digits.

- **Given** The email is 'not-an-email', **when** The application is validated, **then** The error 'Enter a valid email address' is reported for 'applicant.email'..
- **Given** The phone number is '-------', **when** The application is validated, **then** The error 'Enter a valid phone number' is reported for 'applicant.phone'..
- **Given** The phone number is '(212) 555-0148', **when** The application is validated, **then** The phone number is accepted..

Code: `src/domain/accountOpening.ts` (`emailSchema`, `phoneSchema`, `applicationSchema`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-B06: The system validates the applicant's residential address with the shared address rules. The state is upper-cased, the ZIP code must be 5 digits, and street and city are required. The form shows errors under the matching address field.

- **Given** The ZIP code is empty or not 5 digits, **when** The application is validated, **then** 'Enter a 5-digit ZIP code' is shown for 'applicant.address.postalCode'..
- **Given** The state is not a US state or DC, **when** The application is validated, **then** 'Choose a US state' is shown for 'applicant.address.state'..
- **Given** The street is empty, **when** The application is validated, **then** 'Enter the street address' is shown under 'Street address'..
- **Given** A state is entered in lower case, **when** The address is parsed, **then** It is stored in upper case..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/domain/accountOpening.ts` (`applicationSchema`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-B07: Operations approves a submitted application from the application page. The account opens and the applicant becomes a client with a new client ID and account number.

- **Given** The user is acting as Operations and opens a SUBMITTED application, **when** They click 'Approve and open account', **then** The toast 'Application APP-n approved' appears and the status badge changes to 'Account opened'. A success notice shows the account number with a 'View client C-n' link..
- **Given** Operations approves APP-1 on seed data, **when** The approval succeeds, **then** A client is created from the applicant: name 'First Last', their email, the account type, the applicant's address as the effective address, and openedAt set to the approval time. The application gets the clientId and accountNumber..
- **Given** Operations approves APP-2 and the counters stand at the seed values, **when** POST /api/applications/:id/approve is called, **then** The response is 200 with application status APPROVED, clientId 'C-1005' and accountNumber 'WS-400105', and the client is then readable at /api/clients/C-1005..
- **Given** The application was approved, **when** The user follows 'View client C-1005', **then** The client page opens and shows the applicant's address as the effective address..
- **Given** An application is approved, **when** Its history is read, **then** An 'Approved' entry is appended with the detail 'Account <number> opened for client <id>.'. Earlier entries are kept..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`, `ApplicationResponse`), `src/components/Notice.tsx` (`Notice`), `src/components/Toast.tsx` (`useToast`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B08: Only Operations can approve an application. Other roles see a locked note instead of the approve button, and the API answers 403.

- **Given** The user is acting as Advisor or Supervising Principal and the application is SUBMITTED, **when** They open the application page, **then** The 'Open this account?' card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no approve button. The review step caption reads 'Waiting for approval'..
- **Given** The user is acting as Operations and the application is SUBMITTED, **when** They open the application page, **then** The 'Approve and open account' button is shown and the review step caption reads 'Needs you'..
- **Given** The actor's role is not OPERATIONS, **when** POST /api/applications/:id/approve is called, **then** The response is 403 with 'You need the Operations role to approve an account application.' and nothing is saved..

Code: `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`, `approveApplication`, `APPLICATION_APPROVER`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/PageState.tsx` (`Locked`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The system refuses to approve an application that is not waiting for approval. The API answers 409 and the page shows the error.

- **Given** APP-1 has already been approved, **when** Operations approves APP-1 again, **then** The response is 409 CONFLICT with 'This application is not waiting for approval.' and no second client is created..
- **Given** The approve request fails, **when** The application page receives the error, **then** The error message is shown in an error notice below the button, and the button becomes enabled again..
- **Given** An application is already approved, **when** Its page is opened, **then** The 'Open this account?' approval card is not shown..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `isPendingApplication`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"

### CAP-ACCOUNT-B10: The application page shows what was submitted: the applicant, the account details, the status, a progress strip and the audit history.

- **Given** An application exists, **when** The user opens /applications/:id, **then** The page shows the applicant's name as the heading, a status badge, the application ID, who submitted it and when. It also shows the date of birth, email, phone, residential address, account type, investment objective and risk tolerance with readable labels..
- **Given** The application is SUBMITTED, **when** The page renders the progress steps, **then** 'Submitted' is done, 'Operations review' is current, and 'Account open' is upcoming with the caption 'After approval'..
- **Given** The application is APPROVED, **when** The page renders the progress steps, **then** All three steps are done. The review step shows the approver's name and 'Account open' shows the approval time. The account number appears in the facts list..
- **Given** An application has history entries, **when** The page renders the History section, **then** Entries are listed oldest first with action, time, detail and 'actor · role'..
- **Given** The application ID does not exist, **when** The page loads, **then** An error notice 'Application not found.' is shown with a 'Back to account opening' link. While loading, a placeholder 'Loading application…' is shown..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/PageState.tsx` (`PageError`, `PageLoading`), `src/components/Avatar.tsx` (`Avatar`), `src/api/useResource.ts` (`useResource`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B11: The applications list shows every application, newest first. A summary strip shows counts for all, in review and opened, and a subtitle says how many need Operations approval.

- **Given** Applications exist, **when** The user opens /applications, **then** A table shows the applicant (name and email), application ID, account type, submitted time and submitter, and a status badge. The newest application is first..
- **Given** Two applications are SUBMITTED, **when** The page loads, **then** The subtitle reads '2 applications need Operations approval. The account opens once it is approved.' The 'In Operations review' figure is 2, with the note 'Waiting for you' for Operations and 'With Operations' for other roles..
- **Given** No application is SUBMITTED, **when** The page loads, **then** The subtitle reads 'No applications are waiting for approval.' and the review note reads 'Nothing is waiting'..
- **Given** The list is loading, or loading fails, **when** The page renders, **then** A 'Loading applications' placeholder is shown while loading. If it fails, an error notice shows the message..
- **Given** There are no applications, **when** The page loads, **then** An empty state 'No applications yet' is shown with the text 'An application shows up here as soon as an advisor submits it.'.

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`EmptyState`, `ListLoading`), `src/components/Notice.tsx` (`Notice`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApplicationsResponse`), `server/api.ts` (`createApi`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B12: Users can narrow the loaded applications by typing a search and by switching to 'In review'. The toolbar shows a count and a way to clear the filters.

- **Given** The list has applications, **when** The user types words into 'Filter applications', **then** Only applications where every word appears (case-insensitive) in the first name, last name, application ID, email or account-type label are shown. The count reads 'X of Y applications'..
- **Given** The list has applications, **when** The user clicks the 'In review' segment, **then** Only SUBMITTED applications are shown. The segment shows the number waiting, and the segment is marked pressed..
- **Given** A search has text, **when** The user clicks 'Clear search', **then** The search is emptied and focus returns to the search box..
- **Given** The filters match nothing, **when** The table would be empty, **then** The page shows 'No applications match' with the hint 'Try an applicant name or an application ID.' When only 'In review' is on and the search is empty, it shows 'Nothing in review'. A 'Show all applications' button resets both filters..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B13: Clicking anywhere on an application row opens that application. The applicant's name is a real link for keyboards.

- **Given** The list shows applications, **when** The user clicks a plain area of a row, **then** The browser moves to /applications/:id..
- **Given** The user holds Cmd, Ctrl, Shift or Alt, uses a non-primary button, has text selected, or clicks a link, button, input, select, textarea or label in the row, **when** They click the row, **then** The row click does not navigate. The clicked control handles the click..
- **Given** An application is SUBMITTED, **when** Its row is drawn, **then** The row is marked 'needs-person' so the system highlights it as waiting for someone..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-ACCOUNT-B14: Only an Advisor sees the 'Start new application' button on the applications list and its empty state.

- **Given** The user is acting as Advisor, **when** They open /applications, **then** A 'Start new application' button linking to /applications/new is shown in the page header, and in the empty state when there are no applications..
- **Given** The user is acting as Supervising Principal or Operations, **when** They open /applications, **then** No 'Start new application' button is shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-ACCOUNT-B15: Application, client and account IDs are sequential and predictable. They come from stored counters and are saved with the record.

- **Given** The seed has APP-1 and four clients, **when** A new application is submitted, **then** Its ID is APP-2..
- **Given** The seed counters, **when** An application is approved, **then** The client ID is C-1005 and the account number is WS-400105. The counters then increase by one..
- **Given** An approval fails (for example 403 or 409), **when** The request ends, **then** Nothing is saved, because the store only saves when the change function does not throw..

Code: `server/api.ts` (`createApi`), `src/domain/types.ts` (`Db`, `AccountApplication`, `AccountApplicationInput`, `AccountApplicationStatus`, `Client`)

Tests: `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"

## Business rules

- Only the ADVISOR role can submit an application (requireRole in submitApplication). The server checks this before validating the body.
- Only the OPERATIONS role (APPLICATION_APPROVER) can approve an application.
- An application is pending only while its status is SUBMITTED. Only a pending application can be approved. Approving an APPROVED application is a CONFLICT.
- The applicant must be at least MINIMUM_AGE (18) whole years old on the submission date. Age is counted from UTC calendar dates.
- Required fields: first and last name (max 50 characters each), date of birth (valid ISO date), email, phone, address (street max 100, city max 60, a US state or DC, 5-digit ZIP), account type, investment objective and risk tolerance.
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- Phone numbers match /^[0-9+()\-\s]{7,20}$/ and contain at least 7 digits. Text fields are trimmed before validation.
- On approval the new client takes the applicant's full name, email and address, the application's account type, openedAt equal to the approval time, and a new client ID and account number.
- Every action adds an entry to the application's history: 'Application submitted' on submit and 'Approved' on approval. Earlier entries are never edited or removed.
- Status badges: SUBMITTED shows 'Awaiting approval' in orange (a person must act). APPROVED shows 'Account opened' in green.
- The API lists applications newest first (the stored array is reversed).

## Workflows

### Submit and approve an application

1. Acting as Advisor, the user opens /applications and clicks 'Start new application' (or goes to /applications/new).
2. They fill in the applicant, residential address and account sections and click 'Submit application'.
3. The server checks the role, validates all fields (including age 18+) and stores the application as SUBMITTED with the ID APP-n and a history entry.
4. The browser shows the toast 'Application APP-n submitted' and opens /applications/APP-n with the 'Awaiting approval' badge.
5. The user switches to Operations in the top bar and opens the application.
6. They click 'Approve and open account'.
7. The server creates the client and account number, marks the application APPROVED with the clientId and accountNumber, and appends the 'Approved' history entry.
8. The page shows the toast 'Application APP-n approved', the badge 'Account opened', and a notice with a 'View client C-n' link.

### Fix a rejected submission

1. The advisor clicks 'Submit application' with missing or invalid values.
2. The server returns 400 with field errors, and nothing is saved.
3. The form shows the general message and the per-field messages, and focus moves to the first invalid field.
4. The advisor corrects the fields and submits again.

### Find an application in the list

1. The user opens /applications.
2. They type part of a name, ID, email or account type in 'Filter applications' and/or click 'In review'.
3. The table and the count narrow to the matches.
4. They click a row or the applicant's name to open the application.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists all applications, newest first. Returns { applications }. |
| GET | `/api/applications/:id` | Returns one application as { application }. Returns 404 NOT_FOUND if it does not exist. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Returns 201 with { application } in status SUBMITTED. Returns 400 VALIDATION with per-field messages, or 403 FORBIDDEN. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Opens the account and creates the client. Returns 200 with { application, client }. Returns 403, 404 or 409 (not waiting for approval). |

## Security

- Role checks happen in the domain functions (requireRole) and on the server. The UI also hides or locks actions, but the server is the real check.
- The actor (name and role) is validated with Zod (name 1 to 80 characters, a known role) but is taken from the request body. The demo has no login and the server cannot verify the caller.
- The role check on submit runs before field validation, so an unauthorised caller gets 403 and no field details.
- All inputs are validated with Zod on the server. Errors use the shape { error: { code, message, fields? } }. Unexpected errors return a generic 500 'Something went wrong. Try again.' and log the details on the server.
- Failed submit and approve requests save nothing, because the store only writes when the change function finishes without error.

## Known issues

- TODO-VERIFY: Roles are chosen in the browser and sent in the request body, so any caller can claim any role. This looks intentional for the demo (no login).
- GET /api/applications and GET /api/applications/:id return the applicant's date of birth, email, phone and address to any caller, with no role check.
- The system does not detect duplicate applications or duplicate clients. The same applicant can be submitted and approved more than once.
- No tests cover the non-Advisor rejection on POST /api/applications, the filter and search on the applications list, the 'Only an Advisor can start an application' page, or the application-not-found page.
- The ageOn function counts age from UTC dates, so near midnight the result can differ from the user's local date.
- src/domain/address.ts, roles.ts, types.ts and several shared components are used by this capability and also by CAP-ADDRESS and CAP-CLIENTS. Changing them can affect those capabilities.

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
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
