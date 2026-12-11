---
id: CAP-ACCOUNT
title: "CAP-ACCOUNT: Account opening"
description: Advisors submit account applications for Operations to review. Users can list and filter applications, review their details, and access the client created on approval.
sources:
  - server/api.ts
  - server/store.ts
  - src/api/client.ts
  - src/api/contract.ts
  - src/api/useResource.ts
  - src/components/AddressFields.tsx
  - src/components/Field.tsx
  - src/components/History.tsx
  - src/components/ListToolbar.tsx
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
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An Advisor submits an application and is taken to its review page with a confirmation toast.
    criteria:
      - given: The user is acting as an Advisor on the new application page
        when: The user completes the applicant, residential address and account fields with valid values and submits
        then: The application is submitted, a confirmation toast appears, and the application detail page opens.
      - given: An Advisor is filling in a new application
        when: The user selects Cancel
        then: The account opening list opens without submitting the application.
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
    description: The system validates application fields on the server and displays field errors on the form.
    criteria:
      - given: An Advisor submits an application with missing or invalid fields
        when: The server validates the application
        then: It rejects the submission with field errors keyed by field path, with at most one message per field.
      - given: The form receives field errors
        when: The errors are displayed
        then: Messages appear beside their fields and focus moves to the first field marked invalid.
      - given: An application has an invalid residential address
        when: It is submitted
        then: The system rejects an empty street or city, an unrecognized state, or a ZIP code that is not exactly five digits.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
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
      - given: An application contains a valid date of birth for an applicant who has not reached their 18th birthday
        when: The application is submitted
        then: The system rejects it with an age error on the date of birth field.
      - given: An under-age application also contains other invalid fields
        when: The application is validated
        then: The response includes both the age error and the other field errors.
      - given: An applicant turns 18 on the current UTC date
        when: The system checks their age
        then: The applicant meets the minimum age requirement.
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
            - errorResponse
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
    description: Only an Advisor can submit an account application.
    criteria:
      - given: The user is acting as a role other than Advisor
        when: The user opens the new application page
        then: The page shows that only an Advisor can start an application instead of displaying the form.
      - given: An API request has a valid actor whose role is not Advisor and invalid application fields
        when: The request attempts to submit an application
        then: The API returns 403 before validating the application fields.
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
            - errorResponse
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application receives a sequential ID, an audit entry and a status awaiting Operations review.
    criteria:
      - given: An Advisor submits a valid application
        when: The submission succeeds
        then: The system stores it with an APP-prefixed sequential ID, SUBMITTED status, submitter, submission time and an Application submitted history entry.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - pad
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - APPLICATION_APPROVER
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
            - AuditEvent
            - Db
        - path: server/store.ts
          symbols:
            - JsonStore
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
        then: The application becomes APPROVED, receives an account number and client ID, and gains an approval history entry.
      - given: Operations approves an application
        when: The client is created
        then: The client receives the applicant's name, email and residential address as its effective mailing address, along with the selected account type, a new client ID, account number and opening time.
      - given: An approved application has a client ID
        when: The user views the application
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
        - path: src/api/client.ts
          symbols:
            - api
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
        when: The user views its approval section
        then: The page shows that it is waiting for Operations instead of an approval button.
      - given: An application is submitted
        when: An actor who is not Operations attempts approval through the API
        then: The API rejects the approval with 403.
      - given: An application has already been approved
        when: Operations attempts to approve it again
        then: The API rejects the approval with 409 and does not create another client.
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
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
        - path: server/store.ts
          symbols:
            - JsonStore
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The application page shows submitted details, approval progress and history.
    criteria:
      - given: An application exists
        when: The user opens its detail page
        then: The page shows the applicant's name, date of birth, contact details and residential address, along with account type, investment objective and risk tolerance.
      - given: An application exists
        when: The user views its detail page
        then: The page shows its ID, submitter, submission time, status, progress and history; an opened account also shows its account number.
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
    description: The account opening page lists applications newest first with summary counts and status.
    criteria:
      - given: Applications exist
        when: The user opens account opening
        then: The list shows the most recently stored application first, with applicant, application ID, account type, submission details and status.
      - given: The application list has loaded
        when: The user views its summary
        then: The page shows counts for all applications, those in Operations review and those opened.
      - given: No applications exist
        when: The user opens account opening
        then: The page shows an empty state.
      - given: An application appears in the list
        when: The user opens its row or applicant link
        then: The application detail page opens.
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
    description: Users filter the loaded application list by text and review status.
    criteria:
      - given: The application list has loaded
        when: The user enters search words
        then: The list shows applications for which every word appears, case-insensitively, across the applicant name, application ID, email and account type label.
      - given: The application list has loaded
        when: The user selects In review
        then: Only submitted applications are shown, subject to any text filter.
      - given: The current filters match no applications
        when: The user selects Show all applications
        then: The text and review filters are cleared and focus returns to the search field.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/ListToolbar.tsx
          symbols:
            - ListToolbar
            - matchesQuery
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B11
    description: The account opening page offers the start-application action only to Advisors.
    criteria:
      - given: The account opening page is open
        when: The user is acting as an Advisor
        then: The page offers Start new application.
      - given: The account opening page is open
        when: The user is acting as Operations or Supervising Principal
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
    description: The system shows loading and error states when applications cannot be loaded.
    criteria:
      - given: The application list or an application detail is being retrieved
        when: The request has not finished
        then: The page shows a loading state.
      - given: An application ID does not exist
        when: The user requests its details
        then: The API returns 404 and the detail page shows the error with a link back to account opening.
      - given: The application list request fails
        when: The failure is received
        then: The list page displays an error notice.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - PageLoading
            - PageError
      tests: []
    provenance: inferred
---

# CAP-ACCOUNT: Account opening

Advisors submit account applications for Operations to review. Users can list and filter applications, review their details, and access the client created on approval.

## Purpose

Advisors use account applications to submit applicant and account details. Operations reviews submitted applications and opens accounts by approving them.

## Behaviors

### CAP-ACCOUNT-B01: An Advisor submits an application and is taken to its review page with a confirmation toast.

- **Given** The user is acting as an Advisor on the new application page, **when** The user completes the applicant, residential address and account fields with valid values and submits, **then** The application is submitted, a confirmation toast appears, and the application detail page opens..
- **Given** An Advisor is filling in a new application, **when** The user selects Cancel, **then** The account opening list opens without submitting the application..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/router.tsx` (`navigate`, `Link`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields on the server and displays field errors on the form.

- **Given** An Advisor submits an application with missing or invalid fields, **when** The server validates the application, **then** It rejects the submission with field errors keyed by field path, with at most one message per field..
- **Given** The form receives field errors, **when** The errors are displayed, **then** Messages appear beside their fields and focus moves to the first field marked invalid..
- **Given** An application has an invalid residential address, **when** It is submitted, **then** The system rejects an empty street or city, an unrecognized state, or a ZIP code that is not exactly five digits..

Code: `server/api.ts` (`createApi`, `errorResponse`), `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`), `src/api/client.ts` (`ApiError`, `request`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An application contains a valid date of birth for an applicant who has not reached their 18th birthday, **when** The application is submitted, **then** The system rejects it with an age error on the date of birth field..
- **Given** An under-age application also contains other invalid fields, **when** The application is validated, **then** The response includes both the age error and the other field errors..
- **Given** An applicant turns 18 on the current UTC date, **when** The system checks their age, **then** The applicant meets the minimum age requirement..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an account application.

- **Given** The user is acting as a role other than Advisor, **when** The user opens the new application page, **then** The page shows that only an Advisor can start an application instead of displaying the form..
- **Given** An API request has a valid actor whose role is not Advisor and invalid application fields, **when** The request attempts to submit an application, **then** The API returns 403 before validating the application fields..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `errorResponse`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/accountOpening.ts` (`submitApplication`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application receives a sequential ID, an audit entry and a status awaiting Operations review.

- **Given** An Advisor submits a valid application, **when** The submission succeeds, **then** The system stores it with an APP-prefixed sequential ID, SUBMITTED status, submitter, submission time and an Application submitted history entry..

Code: `server/api.ts` (`createApi`, `pad`), `src/domain/accountOpening.ts` (`submitApplication`, `APPLICATION_APPROVER`), `src/domain/types.ts` (`AccountApplication`, `AuditEvent`, `Db`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B06: Operations approval opens the account and creates a client from the applicant.

- **Given** An application is submitted and the user is acting as Operations, **when** The user approves and opens the account, **then** The application becomes APPROVED, receives an account number and client ID, and gains an approval history entry..
- **Given** Operations approves an application, **when** The client is created, **then** The client receives the applicant's name, email and residential address as its effective mailing address, along with the selected account type, a new client ID, account number and opening time..
- **Given** An approved application has a client ID, **when** The user views the application, **then** The page shows the account number and a link to the new client..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`, `pad`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/domain/types.ts` (`AccountApplication`, `Client`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve an application, and only while it is submitted.

- **Given** A submitted application is open under a role other than Operations, **when** The user views its approval section, **then** The page shows that it is waiting for Operations instead of an approval button..
- **Given** An application is submitted, **when** An actor who is not Operations attempts approval through the API, **then** The API rejects the approval with 403..
- **Given** An application has already been approved, **when** Operations attempts to approve it again, **then** The API rejects the approval with 409 and does not create another client..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `server/api.ts` (`createApi`, `errorResponse`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B08: The application page shows submitted details, approval progress and history.

- **Given** An application exists, **when** The user opens its detail page, **then** The page shows the applicant's name, date of birth, contact details and residential address, along with account type, investment objective and risk tolerance..
- **Given** An application exists, **when** The user views its detail page, **then** The page shows its ID, submitter, submission time, status, progress and history; an opened account also shows its account number..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B09: The account opening page lists applications newest first with summary counts and status.

- **Given** Applications exist, **when** The user opens account opening, **then** The list shows the most recently stored application first, with applicant, application ID, account type, submission details and status..
- **Given** The application list has loaded, **when** The user views its summary, **then** The page shows counts for all applications, those in Operations review and those opened..
- **Given** No applications exist, **when** The user opens account opening, **then** The page shows an empty state..
- **Given** An application appears in the list, **when** The user opens its row or applicant link, **then** The application detail page opens..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/openRow.ts` (`openRow`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users filter the loaded application list by text and review status.

- **Given** The application list has loaded, **when** The user enters search words, **then** The list shows applications for which every word appears, case-insensitively, across the applicant name, application ID, email and account type label..
- **Given** The application list has loaded, **when** The user selects In review, **then** Only submitted applications are shown, subject to any text filter..
- **Given** The current filters match no applications, **when** The user selects Show all applications, **then** The text and review filters are cleared and focus returns to the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-ACCOUNT-B11: The account opening page offers the start-application action only to Advisors.

- **Given** The account opening page is open, **when** The user is acting as an Advisor, **then** The page offers Start new application..
- **Given** The account opening page is open, **when** The user is acting as Operations or Supervising Principal, **then** The page does not offer Start new application..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ACCOUNT-B12: The system shows loading and error states when applications cannot be loaded.

- **Given** The application list or an application detail is being retrieved, **when** The request has not finished, **then** The page shows a loading state..
- **Given** An application ID does not exist, **when** The user requests its details, **then** The API returns 404 and the detail page shows the error with a link back to account opening..
- **Given** The application list request fails, **when** The failure is received, **then** The list page displays an error notice..

Code: `server/api.ts` (`createApi`, `errorResponse`), `src/api/useResource.ts` (`useResource`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`)

Tests: none yet

## Business rules

- Applicants must be at least 18 whole years old on the current UTC date.
- First and last names are required and each is limited to 50 characters. A valid date of birth, email, phone and residential address are required.
- Phone numbers allow digits, plus signs, parentheses, hyphens and whitespace; they must contain 7 to 20 allowed characters and at least seven digits.
- Residential addresses require a street of at most 100 characters, a city of at most 60 characters, a recognized state or DC, and a five-digit ZIP code. State codes are normalized to uppercase.
- Account type must be Individual brokerage, Traditional IRA or Roth IRA. Investment objective must be Capital preservation, Income, Growth or Speculation. Risk tolerance must be Conservative, Moderate or Aggressive.
- Applications start as SUBMITTED and wait for Operations. Approval changes the status to APPROVED and creates a client and account number.
- Submission and approval add entries to the application's history.

## Workflows

### Submit an application

1. Act as an Advisor and open Start new application.
2. Enter applicant and residential address details, then select an account type, investment objective and risk tolerance.
3. Submit the application and correct any reported field errors.
4. Open the newly submitted application's detail page and see that it awaits Operations review.

### Review and open an account

1. Open account opening and optionally filter the list to applications in review.
2. Open an application and review its applicant, account details and history.
3. Act as Operations and select Approve and open account.
4. See the opened account and follow the client link.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns applications in reverse storage order, newest first. |
| GET | `/api/applications/:id` | Returns one application, or 404 if it does not exist. |
| POST | `/api/applications` | Accepts an actor and application fields; an Advisor submits a validated application and receives it with status 201. |
| POST | `/api/applications/:id/approve` | Accepts an actor; Operations approves a submitted application and receives the updated application and created client. |

## Security

- The new application page and submission API restrict submission to the Advisor role. The API validates the actor before checking the role, then validates application fields.
- Approval requires the Operations role. Other roles do not see the approval button on a submitted application's detail page.
- There is no login or authenticated identity: the UI uses a selected demo role, and the API accepts an actor name and role in the request body.

## Known issues

- The API trusts the actor supplied in the request body, so role checks do not authenticate the caller or prove the actor's identity. See server/api.ts: actorSchema and readActor; src/domain/roles.ts: requireRole.
- No direct automated tests are present for application list filtering, list ordering, the new-application role lock, or focus on the first invalid application field.

## Sources

- `server/api.ts`
- `server/store.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
- `src/api/useResource.ts`
- `src/components/AddressFields.tsx`
- `src/components/Field.tsx`
- `src/components/History.tsx`
- `src/components/ListToolbar.tsx`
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
- `src/router.tsx`
- `src/session.tsx`
