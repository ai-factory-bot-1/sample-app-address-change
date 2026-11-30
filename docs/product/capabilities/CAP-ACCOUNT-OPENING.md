---
id: CAP-ACCOUNT-OPENING
title: Account opening submission and approval
description: An advisor submits a new-account application and the system validates it, including a minimum applicant age of 18. Operations then approves it, which opens the account and creates the client.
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
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/format.ts
  - src/pages/ApplicationPage.tsx
  - src/pages/NewApplicationPage.tsx
behaviors:
  - id: CAP-ACCOUNT-OPENING-B01
    description: The system lets only an Advisor open the new application form. Any other role sees a locked message.
    criteria:
      - given: The user is acting as Supervising Principal or Operations
        when: They open /applications/new
        then: They see 'Only an Advisor can start an application', the text 'Switch to Advisor in the top bar.', and a 'Back to account opening' link. The form is not shown.
      - given: The user is acting as Advisor
        when: They open /applications/new
        then: They see the 'New account application' form with Applicant, Residential address and Account sections.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B02
    description: An advisor submits a completed application. The system saves it as 'Submitted', waiting for Operations, and opens its review page.
    criteria:
      - given: An Advisor has filled in every field with valid values
        when: They click 'Submit application'
        then: The system creates the application with the next APP-n ID and status SUBMITTED, records submittedBy and submittedAt, and shows a toast 'Application APP-n submitted'. The browser moves to /applications/APP-n, which shows the applicant's name and an 'Awaiting approval' badge.
      - given: The request is valid
        when: POST /api/applications succeeds
        then: The response is 201 with the application.
      - given: The seed has one application, APP-1
        when: The first new application is submitted
        then: It gets the ID APP-2.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: src/api/contract.ts
          symbols:
            - ApplicationResponse
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B03
    description: The submission records an audit entry. The entry says who submitted the application, when, and what for.
    criteria:
      - given: An Advisor submits an application
        when: The application is created
        then: Its history holds one entry. The action is 'Application submitted', the actor is the advisor's name and role, and the detail is '<account type label> for <first name> <last name>.'
      - given: The application page is open
        when: The history is rendered
        then: The History list shows the entry with its date and time and the actor with their role label.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - ACCOUNT_TYPE_LABELS
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/domain/types.ts
          symbols:
            - AuditEvent
            - AccountApplication
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B04
    description: The system rejects an application with missing or invalid fields. It reports every problem at once, with one message per field.
    criteria:
      - given: The email is 'not-an-email', the ZIP code is empty and the account type is empty
        when: The application is validated
        then: "A VALIDATION error lists the fields in this order: applicant.email, applicant.address.postalCode, accountType."
      - given: The advisor submits the form with invalid values
        when: The API returns 400 with fields
        then: Each message appears under its matching field, with the field marked invalid. The page shows an error notice. Focus moves to the first field in error.
      - given: The request is invalid
        when: POST /api/applications is called
        then: The status is 400 with code VALIDATION and nothing is saved.
      - given: First name, last name, date of birth, email or phone is empty or invalid
        when: The application is validated
        then: The messages include 'Enter the first name', 'Enter the last name', 'Enter the date of birth', 'Enter a valid email address' and 'Enter a valid phone number'.
      - given: An account type, investment objective or risk tolerance is not chosen
        when: The application is validated
        then: The message is 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - validateApplication
            - applicationSchema
            - emailSchema
            - phoneSchema
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: src/domain/types.ts
          symbols:
            - FieldErrors
            - AccountApplicationDraft
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
            - useFocusFirstError
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/api/client.ts
          symbols:
            - ApiError
      tests:
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B05
    description: The system rejects an applicant under 18. Age is counted in whole years, and the check runs even when other fields are also wrong.
    criteria:
      - given: The date of birth makes the applicant 17 on the day of submission
        when: The application is validated
        then: The applicant.dateOfBirth message is 'The applicant must be at least 18 years old'.
      - given: The applicant turns 18 on the submission day (2008-11-23 vs 2026-11-23)
        when: Age is calculated
        then: The age is 18 and the date is accepted. 2008-11-24 gives 17.
      - given: The applicant is under 18 and the account type is also empty
        when: The application is validated
        then: Both the date of birth error and 'Choose an account type' are returned together.
      - given: An under-age date of birth is posted
        when: POST /api/applications is called
        then: The status is 400 and the error for applicant.dateOfBirth matches 'at least 18'.
      - given: A user opens the form
        when: They look at the Date of birth field
        then: The hint 'The applicant must be at least 18 years old.' is shown under it.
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
  - id: CAP-ACCOUNT-OPENING-B06
    description: The system rejects a phone number that is not 7 to 20 phone characters or has fewer than 7 digits.
    criteria:
      - given: The phone is '-------'
        when: The application is validated
        then: The applicant.phone error is 'Enter a valid phone number'.
      - given: The phone is '(212) 555-0148'
        when: The application is validated
        then: The phone is accepted.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - phoneSchema
            - validateApplication
      tests:
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B07
    description: The system validates the applicant's residential address with the shared US address rules, and shows errors next to the address fields.
    criteria:
      - given: The state is lower case, such as 'ny'
        when: The address is parsed
        then: The state is stored as 'NY'.
      - given: The state is not a US state or the ZIP is not 5 digits
        when: The address is parsed
        then: "The state and postalCode fields each get an error: 'Choose a US state' and 'Enter a 5-digit ZIP code'."
      - given: The street is empty
        when: The address is validated
        then: The message is 'Enter the street address'. An empty city gives 'Enter the city'.
      - given: The API reports an error at applicant.address.postalCode
        when: The form re-renders
        then: The message appears under the 'ZIP code' field in the Residential address section.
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
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
      tests:
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B08
    description: The system lets only an Advisor submit an application through the API. The role is checked before the body is validated.
    criteria:
      - given: The actor's role is not ADVISOR
        when: POST /api/applications is called
        then: The status is 403 with code FORBIDDEN and the message 'You need the Advisor role to submit an account application.'
      - given: The actor object is missing or has an unknown role or an empty name
        when: POST /api/applications is called
        then: The status is 400 with code VALIDATION.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - actorSchema
            - actorBodySchema
            - STATUS
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B09
    description: The application review page shows what was submitted, the progress steps, and the audit history.
    criteria:
      - given: An application exists
        when: A user opens /applications/:id
        then: The page shows the applicant's name, application ID, submitter, submission time, a status badge, and the Applicant and Account detail cards. The Account card shows the account type, investment objective and risk tolerance as labels.
      - given: The application is SUBMITTED
        when: The page renders
        then: The steps are Submitted (done), Operations review (current) and Account open (upcoming). The Operations review caption reads 'Needs you' for Operations and 'Waiting for approval' for other roles.
      - given: The application is APPROVED
        when: The page renders
        then: All three steps are done. The Operations review caption is the approver's name and the Account open caption is the approval time. The account number is shown in the header facts.
      - given: The application is SUBMITTED
        when: A non-Operations role views it
        then: The text 'Waiting for Operations. Switch role in the top bar to approve.' is shown instead of the button.
      - given: The record is loading
        when: The page renders
        then: A loading placeholder labelled 'Loading application…' is shown.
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - Locked
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/domain/address.ts
          symbols:
            - formatAddress
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B10
    description: The system shows an error page when an application cannot be loaded, for example when its ID does not exist.
    criteria:
      - given: No application has the ID in the URL
        when: The page loads
        then: GET /api/applications/:id returns 404 'Application not found.'. The page shows that message in an error notice and a 'Back to account opening' link to /applications.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - PageError
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: server/api.ts
          symbols:
            - createApi
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B11
    description: Operations approves a submitted application. The system opens the account, creates the client, and marks the application Approved.
    criteria:
      - given: An application is SUBMITTED and the user is acting as Operations
        when: They click 'Approve and open account'
        then: The application becomes APPROVED with clientId and accountNumber set. A client is created with the applicant's full name, email, address as effective address, the account type, the account number and openedAt. A toast 'Application APP-n approved' appears.
      - given: The application was approved
        when: The page re-renders
        then: A success notice reads 'Account WS-… is open.' with a link 'View client C-…'. The badge reads 'Account opened'. The approval card is gone.
      - given: The seed counters are at the seed values
        when: Operations approves the next application
        then: The client ID is C-1005 and the account number is WS-400105. They are assigned in sequence. The response is 200 with application and client.
      - given: The account is open
        when: The user follows 'View client C-1005'
        then: The client page shows the applicant's address (New York, NY 10036 for APP-1) as the effective address. GET /api/clients/C-1005 returns 200.
      - given: The approval request fails
        when: The page gets an error
        then: The error message appears in an error notice under the button and the button is enabled again.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - approve
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
            - canApproveApplication
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Icon.tsx
          symbols:
            - SuccessMark
        - path: src/components/Toast.tsx
          symbols:
            - useToast
        - path: src/domain/types.ts
          symbols:
            - Client
            - AccountApplication
            - Db
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B12
    description: The approval writes an audit entry. It records who approved the application and which account and client were opened.
    criteria:
      - given: Operations approves an application
        when: The application is saved
        then: A history entry is appended with action 'Approved' and detail 'Account <number> opened for client <id>.'. Earlier entries are kept.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
        - path: src/components/History.tsx
          symbols:
            - History
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B13
    description: The system lets only Operations approve, and only while the application is Submitted. Other roles do not see the approve button.
    criteria:
      - given: The user is acting as Advisor or Supervising Principal
        when: They view a SUBMITTED application
        then: The 'Approve and open account' button is not shown. A locked note is shown instead.
      - given: The actor's role is not OPERATIONS
        when: POST /api/applications/:id/approve is called
        then: The status is 403 with the message 'You need the Operations role to approve an account application.'
      - given: The application is already APPROVED
        when: Approval is requested again
        then: The status is 409 with the message 'This application is not waiting for approval.' No second client or account is created.
      - given: The application ID does not exist
        when: Approval is requested
        then: The status is 404 'Application not found.'
      - given: An approval request is in progress
        when: The button is shown
        then: It is disabled and marked aria-busy.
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
          name: only lets Operations approve
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B14
    description: The system keeps data consistent. Each failed write saves nothing, and writes run one at a time.
    criteria:
      - given: A validation, role or conflict error occurs inside a write
        when: The request ends
        then: The data file is unchanged, and the ID counters are not advanced.
      - given: Unexpected errors occur
        when: The request ends
        then: The status is 500 with code INTERNAL and the message 'Something went wrong. Try again.'
      - given: An error occurs
        when: The API responds
        then: "The body is { error: { code, message, fields? } } with status 400, 403, 404 or 409 for VALIDATION, FORBIDDEN, NOT_FOUND or CONFLICT."
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - ApiResponse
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
            - request
      tests:
        - path: server/api.test.ts
          name: rejects an under-age applicant
    provenance: inferred
---

# Account opening submission and approval

An advisor submits a new-account application and the system validates it, including a minimum applicant age of 18. Operations then approves it, which opens the account and creates the client.

## Purpose

Advisors use it to onboard a new client by entering an application. Operations uses it to review and approve the application, which opens the account and adds the applicant to Clients.

## Behaviors

### CAP-ACCOUNT-OPENING-B01: The system lets only an Advisor open the new application form. Any other role sees a locked message.

- **Given** The user is acting as Supervising Principal or Operations, **when** They open /applications/new, **then** They see 'Only an Advisor can start an application', the text 'Switch to Advisor in the top bar.', and a 'Back to account opening' link. The form is not shown..
- **Given** The user is acting as Advisor, **when** They open /applications/new, **then** They see the 'New account application' form with Applicant, Residential address and Account sections..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/components/PageState.tsx` (`EmptyState`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-OPENING-B02: An advisor submits a completed application. The system saves it as 'Submitted', waiting for Operations, and opens its review page.

- **Given** An Advisor has filled in every field with valid values, **when** They click 'Submit application', **then** The system creates the application with the next APP-n ID and status SUBMITTED, records submittedBy and submittedAt, and shows a toast 'Application APP-n submitted'. The browser moves to /applications/APP-n, which shows the applicant's name and an 'Awaiting approval' badge..
- **Given** The request is valid, **when** POST /api/applications succeeds, **then** The response is 201 with the application..
- **Given** The seed has one application, APP-1, **when** The first new application is submitted, **then** It gets the ID APP-2..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`, `request`), `src/api/contract.ts` (`ApplicationResponse`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/domain/accountOpening.test.ts`: "submits for Operations review"

### CAP-ACCOUNT-OPENING-B03: The submission records an audit entry. The entry says who submitted the application, when, and what for.

- **Given** An Advisor submits an application, **when** The application is created, **then** Its history holds one entry. The action is 'Application submitted', the actor is the advisor's name and role, and the detail is '<account type label> for <first name> <last name>.'.
- **Given** The application page is open, **when** The history is rendered, **then** The History list shows the entry with its date and time and the actor with their role label..

Code: `src/domain/accountOpening.ts` (`submitApplication`, `ACCOUNT_TYPE_LABELS`), `src/components/History.tsx` (`History`), `src/domain/types.ts` (`AuditEvent`, `AccountApplication`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"

### CAP-ACCOUNT-OPENING-B04: The system rejects an application with missing or invalid fields. It reports every problem at once, with one message per field.

- **Given** The email is 'not-an-email', the ZIP code is empty and the account type is empty, **when** The application is validated, **then** A VALIDATION error lists the fields in this order: applicant.email, applicant.address.postalCode, accountType..
- **Given** The advisor submits the form with invalid values, **when** The API returns 400 with fields, **then** Each message appears under its matching field, with the field marked invalid. The page shows an error notice. Focus moves to the first field in error..
- **Given** The request is invalid, **when** POST /api/applications is called, **then** The status is 400 with code VALIDATION and nothing is saved..
- **Given** First name, last name, date of birth, email or phone is empty or invalid, **when** The application is validated, **then** The messages include 'Enter the first name', 'Enter the last name', 'Enter the date of birth', 'Enter a valid email address' and 'Enter a valid phone number'..
- **Given** An account type, investment objective or risk tolerance is not chosen, **when** The application is validated, **then** The message is 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'..

Code: `src/domain/accountOpening.ts` (`validateApplication`, `applicationSchema`, `emailSchema`, `phoneSchema`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/domain/types.ts` (`FieldErrors`, `AccountApplicationDraft`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/components/Notice.tsx` (`Notice`), `src/api/client.ts` (`ApiError`)

Tests: `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "accepts a complete application"

### CAP-ACCOUNT-OPENING-B05: The system rejects an applicant under 18. Age is counted in whole years, and the check runs even when other fields are also wrong.

- **Given** The date of birth makes the applicant 17 on the day of submission, **when** The application is validated, **then** The applicant.dateOfBirth message is 'The applicant must be at least 18 years old'..
- **Given** The applicant turns 18 on the submission day (2008-11-23 vs 2026-11-23), **when** Age is calculated, **then** The age is 18 and the date is accepted. 2008-11-24 gives 17..
- **Given** The applicant is under 18 and the account type is also empty, **when** The application is validated, **then** Both the date of birth error and 'Choose an account type' are returned together..
- **Given** An under-age date of birth is posted, **when** POST /api/applications is called, **then** The status is 400 and the error for applicant.dateOfBirth matches 'at least 18'..
- **Given** A user opens the form, **when** They look at the Date of birth field, **then** The hint 'The applicant must be at least 18 years old.' is shown under it..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-OPENING-B06: The system rejects a phone number that is not 7 to 20 phone characters or has fewer than 7 digits.

- **Given** The phone is '-------', **when** The application is validated, **then** The applicant.phone error is 'Enter a valid phone number'..
- **Given** The phone is '(212) 555-0148', **when** The application is validated, **then** The phone is accepted..

Code: `src/domain/accountOpening.ts` (`phoneSchema`, `validateApplication`)

Tests: `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"

### CAP-ACCOUNT-OPENING-B07: The system validates the applicant's residential address with the shared US address rules, and shows errors next to the address fields.

- **Given** The state is lower case, such as 'ny', **when** The address is parsed, **then** The state is stored as 'NY'..
- **Given** The state is not a US state or the ZIP is not 5 digits, **when** The address is parsed, **then** The state and postalCode fields each get an error: 'Choose a US state' and 'Enter a 5-digit ZIP code'..
- **Given** The street is empty, **when** The address is validated, **then** The message is 'Enter the street address'. An empty city gives 'Enter the city'..
- **Given** The API reports an error at applicant.address.postalCode, **when** The form re-renders, **then** The message appears under the 'ZIP code' field in the Residential address section..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/domain/accountOpening.ts` (`applicationSchema`)

Tests: `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-OPENING-B08: The system lets only an Advisor submit an application through the API. The role is checked before the body is validated.

- **Given** The actor's role is not ADVISOR, **when** POST /api/applications is called, **then** The status is 403 with code FORBIDDEN and the message 'You need the Advisor role to submit an account application.'.
- **Given** The actor object is missing or has an unknown role or an empty name, **when** POST /api/applications is called, **then** The status is 400 with code VALIDATION..

Code: `server/api.ts` (`createApi`, `actorSchema`, `actorBodySchema`, `STATUS`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/errors.ts` (`DomainError`)

Tests: none yet

### CAP-ACCOUNT-OPENING-B09: The application review page shows what was submitted, the progress steps, and the audit history.

- **Given** An application exists, **when** A user opens /applications/:id, **then** The page shows the applicant's name, application ID, submitter, submission time, a status badge, and the Applicant and Account detail cards. The Account card shows the account type, investment objective and risk tolerance as labels..
- **Given** The application is SUBMITTED, **when** The page renders, **then** The steps are Submitted (done), Operations review (current) and Account open (upcoming). The Operations review caption reads 'Needs you' for Operations and 'Waiting for approval' for other roles..
- **Given** The application is APPROVED, **when** The page renders, **then** All three steps are done. The Operations review caption is the approver's name and the Account open caption is the approval time. The account number is shown in the header facts..
- **Given** The application is SUBMITTED, **when** A non-Operations role views it, **then** The text 'Waiting for Operations. Switch role in the top bar to approve.' is shown instead of the button..
- **Given** The record is loading, **when** The page renders, **then** A loading placeholder labelled 'Loading application…' is shown..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/Avatar.tsx` (`Avatar`), `src/components/PageState.tsx` (`PageLoading`, `Locked`), `src/api/useResource.ts` (`useResource`), `src/format.ts` (`formatDate`, `formatDateTime`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/address.ts` (`formatAddress`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-OPENING-B10: The system shows an error page when an application cannot be loaded, for example when its ID does not exist.

- **Given** No application has the ID in the URL, **when** The page loads, **then** GET /api/applications/:id returns 404 'Application not found.'. The page shows that message in an error notice and a 'Back to account opening' link to /applications..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`PageError`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `ApiError`), `server/api.ts` (`createApi`)

Tests: none yet

### CAP-ACCOUNT-OPENING-B11: Operations approves a submitted application. The system opens the account, creates the client, and marks the application Approved.

- **Given** An application is SUBMITTED and the user is acting as Operations, **when** They click 'Approve and open account', **then** The application becomes APPROVED with clientId and accountNumber set. A client is created with the applicant's full name, email, address as effective address, the account type, the account number and openedAt. A toast 'Application APP-n approved' appears..
- **Given** The application was approved, **when** The page re-renders, **then** A success notice reads 'Account WS-… is open.' with a link 'View client C-…'. The badge reads 'Account opened'. The approval card is gone..
- **Given** The seed counters are at the seed values, **when** Operations approves the next application, **then** The client ID is C-1005 and the account number is WS-400105. They are assigned in sequence. The response is 200 with application and client..
- **Given** The account is open, **when** The user follows 'View client C-1005', **then** The client page shows the applicant's address (New York, NY 10036 for APP-1) as the effective address. GET /api/clients/C-1005 returns 200..
- **Given** The approval request fails, **when** The page gets an error, **then** The error message appears in an error notice under the button and the button is enabled again..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `approve`), `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`, `canApproveApplication`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/components/Notice.tsx` (`Notice`), `src/components/Icon.tsx` (`SuccessMark`), `src/components/Toast.tsx` (`useToast`), `src/domain/types.ts` (`Client`, `AccountApplication`, `Db`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-OPENING-B12: The approval writes an audit entry. It records who approved the application and which account and client were opened.

- **Given** Operations approves an application, **when** The application is saved, **then** A history entry is appended with action 'Approved' and detail 'Account <number> opened for client <id>.'. Earlier entries are kept..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `src/components/History.tsx` (`History`)

Tests: none yet

### CAP-ACCOUNT-OPENING-B13: The system lets only Operations approve, and only while the application is Submitted. Other roles do not see the approve button.

- **Given** The user is acting as Advisor or Supervising Principal, **when** They view a SUBMITTED application, **then** The 'Approve and open account' button is not shown. A locked note is shown instead..
- **Given** The actor's role is not OPERATIONS, **when** POST /api/applications/:id/approve is called, **then** The status is 403 with the message 'You need the Operations role to approve an account application.'.
- **Given** The application is already APPROVED, **when** Approval is requested again, **then** The status is 409 with the message 'This application is not waiting for approval.' No second client or account is created..
- **Given** The application ID does not exist, **when** Approval is requested, **then** The status is 404 'Application not found.'.
- **Given** An approval request is in progress, **when** The button is shown, **then** It is disabled and marked aria-busy..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`), `src/domain/roles.ts` (`requireRole`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-OPENING-B14: The system keeps data consistent. Each failed write saves nothing, and writes run one at a time.

- **Given** A validation, role or conflict error occurs inside a write, **when** The request ends, **then** The data file is unchanged, and the ID counters are not advanced..
- **Given** Unexpected errors occur, **when** The request ends, **then** The status is 500 with code INTERNAL and the message 'Something went wrong. Try again.'.
- **Given** An error occurs, **when** The API responds, **then** The body is { error: { code, message, fields? } } with status 400, 403, 404 or 409 for VALIDATION, FORBIDDEN, NOT_FOUND or CONFLICT..

Code: `server/api.ts` (`createApi`, `STATUS`, `ApiResponse`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/api/contract.ts` (`ApiErrorBody`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `server/api.test.ts`: "rejects an under-age applicant"

## Business rules

- Only an Advisor can submit an application. Only Operations can approve one. The approver role is set by APPLICATION_APPROVER = 'OPERATIONS'.
- The applicant must be at least 18 years old (MINIMUM_AGE). Age is counted in whole years on the UTC date. A person who turns 18 on the submission day is accepted.
- Required applicant fields: first name and last name (1 to 50 characters after trimming), date of birth (ISO date YYYY-MM-DD), email, phone, and a full address.
- The email must be a valid email address. The phone must be 7 to 20 characters from digits, +, (, ), - and spaces, and have at least 7 digits.
- The address needs a street (1 to 100 characters), a city (1 to 60 characters), a US state code (upper-cased on parse) and a 5-digit ZIP.
- Account type is Individual brokerage, Traditional IRA or Roth IRA. Investment objective is Capital preservation, Income, Growth or Speculation. Risk tolerance is Conservative, Moderate or Aggressive.
- The date-of-birth age check runs even when other fields fail, so one response reports all field errors. It does not run if the date of birth already has a format error.
- A new application has status SUBMITTED. Approval is allowed only from SUBMITTED, and the new status is APPROVED.
- On approval the client is created from the application: name is 'first last', email is the applicant's email, the effective address is the applicant's residential address, the account type is the application's, and openedAt is the approval time.
- Application IDs are APP-n, client IDs are C-n and account numbers are WS-n. They come from counters in the data file, so they are sequential and predictable.
- The role check comes before body validation, so a wrong role gets 403 even if the body is invalid.
- Every audit-worthy action appends to the record's history ('Application submitted', 'Approved'). Past entries are not edited or removed.
- Pages ask the domain functions who may act (canApproveApplication, isPendingApplication) and do not compare roles themselves.

## Workflows

### Submit and approve a new account

1. An Advisor opens 'Start new application' (or /applications/new) and fills in the applicant, address and account sections.
2. The Advisor clicks 'Submit application'. The server checks the role, validates the input and the minimum age, and saves the application as SUBMITTED with the next APP-n ID.
3. If there are field errors, they are shown next to each field and focus moves to the first one. The Advisor fixes them and submits again.
4. The browser opens /applications/APP-n, showing 'Awaiting approval' and the note that it is waiting for Operations.
5. The user switches 'Acting as' to Operations and opens the application.
6. Operations clicks 'Approve and open account'.
7. The server checks that the role is Operations and the application is still SUBMITTED, creates the client and account number, marks the application APPROVED and adds a history entry.
8. The page shows 'Account … is open' with a link to the new client, and the status 'Account opened'.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Validates the body and returns 201 { application } with status SUBMITTED. Returns 400 with field errors, or 403. |
| GET | `/api/applications/:id` | Returns 200 { application }, or 404 if the ID is unknown. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Opens the account and creates the client. Returns 200 { application, client }. Returns 403, 404, or 409 if already approved. |

## Security

- There is no login. The actor (name and role) comes from the request body and is trusted as sent. The role is picked in the browser's 'Acting as' control, so the role checks stop only accidental misuse, not a caller who sends another role.
- The server checks the role on both write routes with requireRole: ADVISOR to submit and OPERATIONS to approve. It does not rely on the UI hiding buttons.
- The actor name must be 1 to 80 characters after trimming, and the role must be one of ROLE_LABELS. Otherwise the server returns 400.
- All inputs are validated with Zod on the server. Error messages from domain errors are safe to show. Unexpected errors return a generic 500 message and are logged on the server.
- Request bodies must be JSON and are limited to 100,000 bytes. The server returns 415 for a non-JSON content type, 413 when the body is too large, and 400 for invalid JSON.

## Known issues

- TODO-VERIFY: The code does not check whether the same applicant (name, email, or date of birth) was already submitted or is already a client. Duplicate applications and clients appear possible.
- The actor identity is not authenticated; any caller can claim to be Operations or an Advisor (see security).
- No test covers the 403 response when a non-Advisor posts to POST /api/applications, or the 403 and 404 responses of POST /api/applications/:id/approve through the API. The 403 for approval is covered only at the domain level.
- No test covers the NewApplicationPage lock screen for non-Advisor roles, the 'Application not found' error page, or a failed approval's error notice.
- Age is calculated on the UTC date of the server clock, so near midnight the result can differ from the applicant's local date.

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
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/format.ts`
- `src/pages/ApplicationPage.tsx`
- `src/pages/NewApplicationPage.tsx`
