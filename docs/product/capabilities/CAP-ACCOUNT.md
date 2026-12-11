---
id: CAP-ACCOUNT
title: "CAP-ACCOUNT: Account opening"
description: Advisors submit account applications for Operations approval. Users can list, filter and review applications; approval opens an account and creates a client.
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
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An Advisor submits a new application and is taken to its review page with a confirmation toast.
    criteria:
      - given: An Advisor is on the new application page
        when: They enter valid applicant, residential address and account details and submit
        then: The system creates the application, shows a submission toast and opens the new application's page.
      - given: An Advisor is filling in an application
        when: They select Cancel
        then: The system returns to the account opening list without submitting.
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
        - path: src/router.tsx
          symbols:
            - navigate
            - Link
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates application fields on the server and shows field errors on the form.
    criteria:
      - given: An Advisor submits an application with invalid or missing fields
        when: The server validates the submission
        then: It returns a validation error with the first message for each invalid field, and it does not create an application.
      - given: The form receives field errors
        when: It displays the response
        then: It shows messages beside the corresponding fields and focuses the first invalid control.
      - given: An application contains address or contact details
        when: It is submitted
        then: The server requires a street, city, supported US state or DC, five-digit ZIP, valid email and phone containing at least seven digits.
      - given: An application has missing or unsupported account selections
        when: It is submitted
        then: The server reports the affected account type, investment objective or risk tolerance fields.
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
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects applicants under 18 and reports the age error alongside other field errors.
    criteria:
      - given: An applicant has a valid date of birth and is younger than 18 on the server's current UTC date
        when: An Advisor submits the application
        then: The server rejects it and reports an age error on the date of birth.
      - given: An under-age applicant also has another invalid field
        when: The application is submitted
        then: The response includes both the age error and the other field error.
      - given: An applicant turns 18 on the server's current UTC date
        when: Their age is checked
        then: They satisfy the minimum-age rule.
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
      - given: The selected role is not Advisor
        when: A user opens the new application page
        then: The page shows a locked message instead of the application form.
      - given: A submission has a valid actor with a role other than Advisor and invalid application fields
        when: It is sent to the API
        then: The API rejects it as forbidden before validating the application fields.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application receives a sequential ID, a submitted status and an audit entry, and waits for Operations.
    criteria:
      - given: An Advisor submits valid application details
        when: The submission succeeds
        then: The application is stored with an APP-prefixed sequential ID, SUBMITTED status, submitter, submission time and an Application submitted history entry.
      - given: An application has just been submitted
        when: A user opens its review page
        then: The page shows that Operations review is pending.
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
      - given: A submitted application is awaiting Operations review
        when: Operations approves it
        then: The system marks it APPROVED, assigns a client ID and account number, creates the client and appends an approval history entry.
      - given: An application is approved
        when: The client is created
        then: The client receives the applicant's name, email and residential address, the selected account type and the new account number.
      - given: An application has been approved
        when: A user views its page
        then: The page shows the account number and a link to the new client.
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
      - given: A submitted application is open under a role other than Operations
        when: The user views the approval section
        then: The page shows a waiting message instead of the approval button.
      - given: A submitted application is open under the Operations role
        when: The user views the approval section
        then: The page offers Approve and open account.
      - given: An actor without the Operations role attempts approval through the API
        when: The request is processed
        then: The API rejects the request as forbidden.
      - given: An application has already been approved
        when: Operations attempts to approve it again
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
      - given: An application exists
        when: A user opens it
        then: The page shows the applicant's name, date of birth, email, phone and residential address, plus account type, investment objective and risk tolerance.
      - given: An application exists
        when: A user reviews its status
        then: The page shows its ID, submitter, submission time, status, progress steps and chronological history.
      - given: An application is approved
        when: A user views its progress
        then: Operations review and account opening are shown as complete.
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
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The Account opening page lists applications newest first with summary counts and row statuses.
    criteria:
      - given: Applications exist
        when: A user opens Account opening
        then: The page lists the newest submitted application first and shows applicant, application ID, account type, submission details and status for each row.
      - given: The application list has loaded
        when: A user views its summary
        then: The page shows counts for all applications, applications in Operations review and opened accounts.
      - given: There are no applications
        when: The list loads
        then: The page shows an empty state.
      - given: An application appears in the list
        when: The user opens its name link or clicks a non-interactive part of its row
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
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: Users can filter loaded applications by text and review status.
    criteria:
      - given: The application list has loaded
        when: A user enters search words
        then: The list shows applications matching every word, case-insensitively, across applicant first name, last name, application ID, email and account type.
      - given: The application list has loaded
        when: A user selects In review
        then: Only submitted applications are shown; the text search still applies.
      - given: The active filters match no applications
        when: The user selects Show all applications
        then: The system clears both filters and focuses the search field.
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
    description: The Account opening page offers the start-application action only to an Advisor.
    criteria:
      - given: The user is acting as an Advisor
        when: They view Account opening
        then: The page offers Start new application.
      - given: The user is acting as Operations or Supervising Principal
        when: They view Account opening
        then: The page does not offer Start new application.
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
    description: Application pages show loading and error states when records cannot be loaded.
    criteria:
      - given: The application list or a review page is loading
        when: The request has not finished
        then: The page shows a loading state.
      - given: The application list cannot be loaded
        when: The request fails
        then: The list page shows an error message.
      - given: An application ID does not exist or its request fails
        when: A user opens the review page
        then: The page shows an error and a link back to Account opening.
      - given: An approval request fails
        when: Operations remains on the review page
        then: The page shows the error and allows another attempt.
    evidence:
      code:
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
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
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
      tests: []
    provenance: inferred
---

# CAP-ACCOUNT: Account opening

Advisors submit account applications for Operations approval. Users can list, filter and review applications; approval opens an account and creates a client.

## Purpose

Advisors use account applications to submit applicant and investment details. Operations reviews submitted applications and opens accounts by approving them.

## Behaviors

### CAP-ACCOUNT-B01: An Advisor submits a new application and is taken to its review page with a confirmation toast.

- **Given** An Advisor is on the new application page, **when** They enter valid applicant, residential address and account details and submit, **then** The system creates the application, shows a submission toast and opens the new application's page..
- **Given** An Advisor is filling in an application, **when** They select Cancel, **then** The system returns to the account opening list without submitting..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/router.tsx` (`navigate`, `Link`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields on the server and shows field errors on the form.

- **Given** An Advisor submits an application with invalid or missing fields, **when** The server validates the submission, **then** It returns a validation error with the first message for each invalid field, and it does not create an application..
- **Given** The form receives field errors, **when** It displays the response, **then** It shows messages beside the corresponding fields and focuses the first invalid control..
- **Given** An application contains address or contact details, **when** It is submitted, **then** The server requires a street, city, supported US state or DC, five-digit ZIP, valid email and phone containing at least seven digits..
- **Given** An application has missing or unsupported account selections, **when** It is submitted, **then** The server reports the affected account type, investment objective or risk tolerance fields..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An applicant has a valid date of birth and is younger than 18 on the server's current UTC date, **when** An Advisor submits the application, **then** The server rejects it and reports an age error on the date of birth..
- **Given** An under-age applicant also has another invalid field, **when** The application is submitted, **then** The response includes both the age error and the other field error..
- **Given** An applicant turns 18 on the server's current UTC date, **when** Their age is checked, **then** They satisfy the minimum-age rule..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application.

- **Given** The selected role is not Advisor, **when** A user opens the new application page, **then** The page shows a locked message instead of the application form..
- **Given** A submission has a valid actor with a role other than Advisor and invalid application fields, **when** It is sent to the API, **then** The API rejects it as forbidden before validating the application fields..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application receives a sequential ID, a submitted status and an audit entry, and waits for Operations.

- **Given** An Advisor submits valid application details, **when** The submission succeeds, **then** The application is stored with an APP-prefixed sequential ID, SUBMITTED status, submitter, submission time and an Application submitted history entry..
- **Given** An application has just been submitted, **when** A user opens its review page, **then** The page shows that Operations review is pending..

Code: `server/api.ts` (`createApi`, `pad`), `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `src/domain/types.ts` (`AccountApplication`, `AuditEvent`, `Db`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B06: Operations approval opens the account and creates a client from the applicant.

- **Given** A submitted application is awaiting Operations review, **when** Operations approves it, **then** The system marks it APPROVED, assigns a client ID and account number, creates the client and appends an approval history entry..
- **Given** An application is approved, **when** The client is created, **then** The client receives the applicant's name, email and residential address, the selected account type and the new account number..
- **Given** An application has been approved, **when** A user views its page, **then** The page shows the account number and a link to the new client..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`, `pad`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/domain/types.ts` (`AccountApplication`, `Client`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve an application, and only while it is submitted.

- **Given** A submitted application is open under a role other than Operations, **when** The user views the approval section, **then** The page shows a waiting message instead of the approval button..
- **Given** A submitted application is open under the Operations role, **when** The user views the approval section, **then** The page offers Approve and open account..
- **Given** An actor without the Operations role attempts approval through the API, **when** The request is processed, **then** The API rejects the request as forbidden..
- **Given** An application has already been approved, **when** Operations attempts to approve it again, **then** The API returns a conflict and does not create another client..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B08: The application page shows submitted details, progress and history.

- **Given** An application exists, **when** A user opens it, **then** The page shows the applicant's name, date of birth, email, phone and residential address, plus account type, investment objective and risk tolerance..
- **Given** An application exists, **when** A user reviews its status, **then** The page shows its ID, submitter, submission time, status, progress steps and chronological history..
- **Given** An application is approved, **when** A user views its progress, **then** Operations review and account opening are shown as complete..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The Account opening page lists applications newest first with summary counts and row statuses.

- **Given** Applications exist, **when** A user opens Account opening, **then** The page lists the newest submitted application first and shows applicant, application ID, account type, submission details and status for each row..
- **Given** The application list has loaded, **when** A user views its summary, **then** The page shows counts for all applications, applications in Operations review and opened accounts..
- **Given** There are no applications, **when** The list loads, **then** The page shows an empty state..
- **Given** An application appears in the list, **when** The user opens its name link or clicks a non-interactive part of its row, **then** The application review page opens..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/openRow.ts` (`openRow`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users can filter loaded applications by text and review status.

- **Given** The application list has loaded, **when** A user enters search words, **then** The list shows applications matching every word, case-insensitively, across applicant first name, last name, application ID, email and account type..
- **Given** The application list has loaded, **when** A user selects In review, **then** Only submitted applications are shown; the text search still applies..
- **Given** The active filters match no applications, **when** The user selects Show all applications, **then** The system clears both filters and focuses the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B11: The Account opening page offers the start-application action only to an Advisor.

- **Given** The user is acting as an Advisor, **when** They view Account opening, **then** The page offers Start new application..
- **Given** The user is acting as Operations or Supervising Principal, **when** They view Account opening, **then** The page does not offer Start new application..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ACCOUNT-B12: Application pages show loading and error states when records cannot be loaded.

- **Given** The application list or a review page is loading, **when** The request has not finished, **then** The page shows a loading state..
- **Given** The application list cannot be loaded, **when** The request fails, **then** The list page shows an error message..
- **Given** An application ID does not exist or its request fails, **when** A user opens the review page, **then** The page shows an error and a link back to Account opening..
- **Given** An approval request fails, **when** Operations remains on the review page, **then** The page shows the error and allows another attempt..

Code: `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`, `request`, `ApiError`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`), `src/components/Notice.tsx` (`Notice`), `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

## Business rules

- Applicant first and last names are required and each may contain at most 50 characters after trimming.
- The applicant must be at least 18 years old on the server's current UTC date.
- The residential address requires a street, city, supported US state or DC, and a five-digit ZIP code. The state is normalized to uppercase.
- Email must be valid. Phone must use permitted phone characters, be 7 to 20 characters long and contain at least seven digits.
- Account type is Individual brokerage, Traditional IRA or Roth IRA. Investment objective is Capital preservation, Income, Growth or Speculation. Risk tolerance is Conservative, Moderate or Aggressive.
- Only submitted applications await Operations approval. Approval opens the account, creates a client and records the approval.
- The applicant's residential address becomes the new client's effective mailing address.

## Workflows

### Submit an application

1. Act as an Advisor and start a new application.
2. Enter applicant, residential address and account details.
3. Submit the application and correct any reported field errors.
4. Open the newly created application, which waits for Operations review.

### Review and open an account

1. Open an application from the Account opening list.
2. Review the applicant, account details, progress and history.
3. Act as Operations and approve the submitted application.
4. View the opened account number or follow the link to the created client.

### Find an application

1. Open Account opening.
2. Optionally enter search words or select In review.
3. Open an application from the filtered list.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns applications newest first. |
| GET | `/api/applications/:id` | Returns one application, or 404 if it does not exist. |
| POST | `/api/applications` | Accepts actor and application fields, validates them and creates a submitted application for an Advisor. |
| POST | `/api/applications/:id/approve` | Accepts actor, approves a submitted application as Operations, and returns the application and created client. |

## Security

- The API requires a valid actor name and supported role in application submission and approval requests.
- The API checks for the Advisor role before validating application fields and requires Operations for approval.
- The app has no login; role selection and the actor supplied to the API are not authenticated.

## Known issues

- The API trusts the actor name and role supplied in the request, so role checks do not establish the caller's identity.
- No application-specific tests cover list filtering, loading and error states, the non-Advisor form lock, or the application form's field-error focus behavior.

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
- `src/router.tsx`
- `src/session.tsx`
