---
id: CAP-ACCOUNT
title: "CAP-ACCOUNT: Account opening"
description: Advisors submit account applications for Operations review. Users can list, filter and review applications; approval opens an account and creates a client.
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
  - src/session.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An advisor submits a new application and is taken to its review page with a confirmation toast.
    criteria:
      - given: The user is acting as Advisor and is on the new application page
        when: The user enters valid applicant, address and account details and submits
        then: The application is submitted, a confirmation toast appears, and the application review page opens.
      - given: An advisor is filling in a new application
        when: The advisor selects Cancel
        then: The account opening list opens without submitting the form.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates application fields on the server and shows field errors on the form.
    criteria:
      - given: An Advisor submits an application with missing or invalid fields
        when: The server validates the application
        then: It returns a validation error with at most one message per field path and does not create the application.
      - given: The application form receives field errors
        when: The errors are displayed
        then: Each applicable message appears beside its field and focus moves to the first invalid field.
      - given: An application includes an address
        when: The street or city is empty, the state is not a supported US state or DC, or the ZIP is not five digits
        then: The system reports errors for the invalid address fields.
      - given: An application includes contact and account details
        when: The email, phone, name, date of birth or an account selection is invalid
        then: The system reports the affected fields instead of accepting the application.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - emailSchema
            - phoneSchema
            - validateApplication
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
            - errorResponse
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
        - path: src/components/Field.tsx
          symbols:
            - Field
            - describedBy
            - useFocusFirstError
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects applicants under 18 and reports the age error alongside other field errors.
    criteria:
      - given: An application has a valid date of birth for an applicant younger than 18
        when: The application is submitted
        then: The system rejects it with an age error on the date of birth.
      - given: An applicant is under 18 and another application field is invalid
        when: The application is validated
        then: The response includes both the age error and the other field error.
      - given: An applicant turns 18 on the current UTC date
        when: The application is validated
        then: The age requirement is satisfied.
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
    description: Only an Advisor can submit an application.
    criteria:
      - given: A user is acting as Operations or Supervising Principal
        when: The user opens the new application page
        then: The page shows that only an Advisor can start an application instead of showing the form.
      - given: A submission request has a valid actor with a non-Advisor role and invalid application fields
        when: The API processes the request
        then: It returns a forbidden response before validating the application fields.
      - given: A submission request has an invalid or missing actor
        when: The API processes the request
        then: It rejects the actor before checking the submission role.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application receives a sequential ID, an audit entry and a status awaiting Operations review.
    criteria:
      - given: An Advisor submits a valid application
        when: The system saves it
        then: It assigns an APP-prefixed sequential ID, records the submitter and submission time, sets the status to SUBMITTED and adds an Application submitted history entry.
      - given: An application has just been submitted
        when: The user opens its page
        then: The application is shown as awaiting Operations approval.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - pad
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
            - AuditEvent
            - Db
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: Operations approval opens the account and creates a client from the applicant.
    criteria:
      - given: An application is submitted and the user is acting as Operations
        when: The user approves and opens the account
        then: The application becomes APPROVED, receives a client ID and account number, and gains an approval history entry.
      - given: Operations approves an application
        when: The client is created
        then: The client receives the applicant's name, email and residential address, the selected account type, a new account number and an opening time.
      - given: An application has been approved
        when: The user views its review page
        then: The page confirms that the account is open, displays its account number and links to the new client by ID.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
        - path: server/api.ts
          symbols:
            - createApi
            - pad
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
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
    description: Only Operations can approve an application, and only while it is submitted.
    criteria:
      - given: An application is awaiting approval and the user is not acting as Operations
        when: The user views the application
        then: The page shows that Operations must approve it instead of showing the approval button.
      - given: A submitted application and a valid actor with a non-Operations role
        when: The actor requests approval through the API
        then: The API returns a forbidden response.
      - given: An application has already been approved
        when: Operations requests approval again
        then: The API returns a conflict and does not create another client.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - APPLICATION_APPROVER
            - isPendingApplication
            - canApproveApplication
            - approveApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The application page shows submitted details, progress and history.
    criteria:
      - given: An existing application
        when: A user opens its page
        then: The page shows the applicant's name, date of birth, email, phone and residential address, together with account type, investment objective and risk tolerance.
      - given: An existing application
        when: A user reviews its status
        then: The page shows its ID, submitter, submission time, status, progress steps and history in event order.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/Steps.tsx
          symbols:
            - Steps
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The account opening page lists applications newest first with status and summary counts.
    criteria:
      - given: Applications exist
        when: A user opens Account opening
        then: The page lists the most recently stored applications first, with applicant, application ID, account type, submitter, submission time and status.
      - given: The application list has loaded
        when: A user views its summary
        then: The page shows counts for all applications, those in Operations review and those opened.
      - given: The application list has loaded with no applications
        when: A user views the page
        then: The page shows an empty state.
      - given: An application appears in the list
        when: A user selects its applicant link or clicks a non-interactive part of its row
        then: The application review page opens.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: src/components/Summary.tsx
          symbols:
            - Summary
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: Users filter loaded applications by text and review status.
    criteria:
      - given: The application list is loaded
        when: A user enters search words
        then: The list shows applications for which every word occurs, case-insensitively, across the applicant name, application ID, email or account type.
      - given: The application list is loaded
        when: A user selects In review
        then: Only submitted applications are shown, and any text filter still applies.
      - given: A filter returns no applications
        when: The user selects Show all applications
        then: The text and review filters clear and focus returns to the search field.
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
    description: The account opening list offers the start application action only to Advisors.
    criteria:
      - given: A user is acting as Advisor
        when: The user opens Account opening
        then: Start new application is available and opens the new application page.
      - given: A user is acting as Operations or Supervising Principal
        when: The user opens Account opening
        then: Start new application is not shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/session.tsx
          symbols:
            - useSession
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B12
    description: Application pages show loading and failure states.
    criteria:
      - given: The account opening list or an application is being fetched
        when: The response has not yet arrived
        then: The corresponding loading state is shown.
      - given: An application cannot be loaded, including when its ID is unknown
        when: The request fails
        then: The page shows the error and a link back to Account opening.
      - given: The application list or an approval request fails
        when: The failure is returned to the page
        then: The page shows an error message.
    evidence:
      code:
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - request
            - ApiError
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - PageLoading
            - PageError
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
      tests: []
    provenance: inferred
---

# CAP-ACCOUNT: Account opening

Advisors submit account applications for Operations review. Users can list, filter and review applications; approval opens an account and creates a client.

## Purpose

Advisors use account opening to submit applicant and account details. Operations reviews submitted applications and opens accounts by approving them.

## Behaviors

### CAP-ACCOUNT-B01: An advisor submits a new application and is taken to its review page with a confirmation toast.

- **Given** The user is acting as Advisor and is on the new application page, **when** The user enters valid applicant, address and account details and submits, **then** The application is submitted, a confirmation toast appears, and the application review page opens..
- **Given** An advisor is filling in a new application, **when** The advisor selects Cancel, **then** The account opening list opens without submitting the form..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields on the server and shows field errors on the form.

- **Given** An Advisor submits an application with missing or invalid fields, **when** The server validates the application, **then** It returns a validation error with at most one message per field path and does not create the application..
- **Given** The application form receives field errors, **when** The errors are displayed, **then** Each applicable message appears beside its field and focus moves to the first invalid field..
- **Given** An application includes an address, **when** The street or city is empty, the state is not a supported US state or DC, or the ZIP is not five digits, **then** The system reports errors for the invalid address fields..
- **Given** An application includes contact and account details, **when** The email, phone, name, date of birth or an account selection is invalid, **then** The system reports the affected fields instead of accepting the application..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An application has a valid date of birth for an applicant younger than 18, **when** The application is submitted, **then** The system rejects it with an age error on the date of birth..
- **Given** An applicant is under 18 and another application field is invalid, **when** The application is validated, **then** The response includes both the age error and the other field error..
- **Given** An applicant turns 18 on the current UTC date, **when** The application is validated, **then** The age requirement is satisfied..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application.

- **Given** A user is acting as Operations or Supervising Principal, **when** The user opens the new application page, **then** The page shows that only an Advisor can start an application instead of showing the form..
- **Given** A submission request has a valid actor with a non-Advisor role and invalid application fields, **when** The API processes the request, **then** It returns a forbidden response before validating the application fields..
- **Given** A submission request has an invalid or missing actor, **when** The API processes the request, **then** It rejects the actor before checking the submission role..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application receives a sequential ID, an audit entry and a status awaiting Operations review.

- **Given** An Advisor submits a valid application, **when** The system saves it, **then** It assigns an APP-prefixed sequential ID, records the submitter and submission time, sets the status to SUBMITTED and adds an Application submitted history entry..
- **Given** An application has just been submitted, **when** The user opens its page, **then** The application is shown as awaiting Operations approval..

Code: `server/api.ts` (`createApi`, `pad`), `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `src/domain/types.ts` (`AccountApplication`, `AuditEvent`, `Db`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B06: Operations approval opens the account and creates a client from the applicant.

- **Given** An application is submitted and the user is acting as Operations, **when** The user approves and opens the account, **then** The application becomes APPROVED, receives a client ID and account number, and gains an approval history entry..
- **Given** Operations approves an application, **when** The client is created, **then** The client receives the applicant's name, email and residential address, the selected account type, a new account number and an opening time..
- **Given** An application has been approved, **when** The user views its review page, **then** The page confirms that the account is open, displays its account number and links to the new client by ID..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`, `pad`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/domain/types.ts` (`AccountApplication`, `Client`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve an application, and only while it is submitted.

- **Given** An application is awaiting approval and the user is not acting as Operations, **when** The user views the application, **then** The page shows that Operations must approve it instead of showing the approval button..
- **Given** A submitted application and a valid actor with a non-Operations role, **when** The actor requests approval through the API, **then** The API returns a forbidden response..
- **Given** An application has already been approved, **when** Operations requests approval again, **then** The API returns a conflict and does not create another client..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B08: The application page shows submitted details, progress and history.

- **Given** An existing application, **when** A user opens its page, **then** The page shows the applicant's name, date of birth, email, phone and residential address, together with account type, investment objective and risk tolerance..
- **Given** An existing application, **when** A user reviews its status, **then** The page shows its ID, submitter, submission time, status, progress steps and history in event order..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/format.ts` (`formatDate`, `formatDateTime`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The account opening page lists applications newest first with status and summary counts.

- **Given** Applications exist, **when** A user opens Account opening, **then** The page lists the most recently stored applications first, with applicant, application ID, account type, submitter, submission time and status..
- **Given** The application list has loaded, **when** A user views its summary, **then** The page shows counts for all applications, those in Operations review and those opened..
- **Given** The application list has loaded with no applications, **when** A user views the page, **then** The page shows an empty state..
- **Given** An application appears in the list, **when** A user selects its applicant link or clicks a non-interactive part of its row, **then** The application review page opens..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users filter loaded applications by text and review status.

- **Given** The application list is loaded, **when** A user enters search words, **then** The list shows applications for which every word occurs, case-insensitively, across the applicant name, application ID, email or account type..
- **Given** The application list is loaded, **when** A user selects In review, **then** Only submitted applications are shown, and any text filter still applies..
- **Given** A filter returns no applications, **when** The user selects Show all applications, **then** The text and review filters clear and focus returns to the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B11: The account opening list offers the start application action only to Advisors.

- **Given** A user is acting as Advisor, **when** The user opens Account opening, **then** Start new application is available and opens the new application page..
- **Given** A user is acting as Operations or Supervising Principal, **when** The user opens Account opening, **then** Start new application is not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ACCOUNT-B12: Application pages show loading and failure states.

- **Given** The account opening list or an application is being fetched, **when** The response has not yet arrived, **then** The corresponding loading state is shown..
- **Given** An application cannot be loaded, including when its ID is unknown, **when** The request fails, **then** The page shows the error and a link back to Account opening..
- **Given** The application list or an approval request fails, **when** The failure is returned to the page, **then** The page shows an error message..

Code: `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`request`, `ApiError`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`), `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

## Business rules

- Applications require first and last names, a date of birth, email, phone, residential address, account type, investment objective and risk tolerance.
- First and last names are trimmed, required and limited to 50 characters each. Email must be valid; phone must contain 7 to 20 permitted characters and at least seven digits.
- The residential address requires a street of at most 100 characters, a city of at most 60 characters, a supported US state or DC, and a five-digit ZIP code. State codes are trimmed and uppercased.
- Applicants must be at least 18 on the current UTC date. Age errors can be returned with other field errors.
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- A valid submission has status SUBMITTED and waits for Operations. Approval changes it to APPROVED, opens an account and creates a client.
- The applicant's residential address becomes the new client's effective mailing address. The new client receives the applicant's name and email and the selected account type.
- Submission and approval append history entries. Application, client and account identifiers use sequential counters.
- Application list filtering operates on the loaded list; every search word must match somewhere in the searchable values.

## Workflows

### Submit an application

1. An Advisor opens Account opening and selects Start new application.
2. The Advisor enters applicant, residential address and account details and submits.
3. If validation fails, the form shows the returned errors. Otherwise the system saves the submitted application and opens its review page.

### Review and approve an application

1. A user finds an application in Account opening and opens its review page.
2. Operations reviews the applicant and account details and selects Approve and open account.
3. The system marks the application approved, creates the client and account identifiers, and shows a link to the client.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns applications in reverse storage order, newest first. |
| GET | `/api/applications/:id` | Returns one application or a 404 error if it is not found. |
| POST | `/api/applications` | Accepts actor, applicant, accountType, investmentObjective and riskTolerance; validates and submits an Advisor's application. |
| POST | `/api/applications/:id/approve` | Accepts actor; Operations approves a submitted application and receives the updated application and created client. |

## Security

- The application has no login. The UI uses the selected demo actor for requests.
- The API validates the actor and checks for the Advisor role before validating application fields on submission.
- The API requires the Operations role to approve an application.
- The API trusts the actor name and role supplied in the request body; the role checks are not authentication.

## Known issues

- The application list, filtering, locked submission page, form error focus and application loading/error states have no direct tests in the supplied test files.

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
- `src/session.tsx`
