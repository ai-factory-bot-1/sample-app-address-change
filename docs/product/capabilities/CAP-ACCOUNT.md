---
id: CAP-ACCOUNT
title: Account opening
description: Advisors submit account applications; Operations reviews and approves them to open accounts and create clients.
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
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An advisor submits a new application and is taken to its review page with a confirmation.
    criteria:
      - given: The user is acting as an Advisor on the new application page
        when: The user enters valid applicant, residential address, account type, investment objective and risk tolerance details and submits
        then: The application is submitted, a confirmation toast appears and the new application page opens.
      - given: The user is entering a new application
        when: The user selects Cancel
        then: The Account opening list opens without submitting the form.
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
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
        - path: src/api/client.ts
          symbols:
            - api
            - request
        - path: src/router.tsx
          symbols:
            - navigate
            - Link
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates application fields and shows field errors on the form.
    criteria:
      - given: An Advisor submits an application with missing or invalid fields
        when: The server validates the application
        then: It rejects the submission and returns the first error for each invalid field; the form displays those messages next to the fields and focuses the first invalid control.
      - given: An application includes applicant names, contact details and a residential address
        when: The server validates them
        then: Names must be nonempty and at most 50 characters each; the date must be a valid ISO date; email must be valid; phone must contain 7 to 20 permitted characters and at least seven digits; street and city must be nonempty and at most 100 and 60 characters respectively; state must be a listed US state or DC and ZIP must be exactly five digits.
      - given: An application has an empty or unsupported account type, investment objective or risk tolerance
        when: The application is submitted
        then: The server rejects the selection and returns a field error.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - emailSchema
            - phoneSchema
            - validateApplication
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
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/api/client.ts
          symbols:
            - ApiError
            - request
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
        - path: src/components/Field.tsx
          symbols:
            - Field
            - Select
            - describedBy
            - useFocusFirstError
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
      - given: An application has a valid date of birth and the applicant has not yet reached their 18th birthday
        when: The application is submitted
        then: The server rejects it with an age error, including any other field errors in the same response.
      - given: An applicant turns 18 on the current UTC date
        when: The server checks their age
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
      - given: The user is not acting as an Advisor
        when: The user opens the new application page
        then: The page shows a locked message instead of the form.
      - given: A submission has a valid actor with a non-Advisor role
        when: The API receives it, even if application fields are invalid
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
            - actorSchema
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application receives an ID, submission history and a status awaiting Operations review.
    criteria:
      - given: An Advisor submits a valid application
        when: The submission succeeds
        then: The system stores it with a sequential APP ID, SUBMITTED status, submitter, timestamp and an Application submitted history entry.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
            - AuditEvent
            - Db
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: Operations approves an application, opening an account and creating a client.
    criteria:
      - given: An application is submitted and the user is acting as Operations
        when: The user approves and opens the account
        then: The application becomes APPROVED, receives an account number and client ID, and gains an approval history entry; the new client receives the applicant's name, email and residential address and the selected account type.
      - given: An application has been approved
        when: The user views its review page
        then: The page shows that the account is open, its account number and a link to the new client.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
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
      - given: An application is awaiting approval
        when: A user who is not acting as Operations views it or requests approval
        then: The page shows a waiting message instead of the approval button, and the API rejects the approval as forbidden.
      - given: An application has already been approved
        when: Operations requests approval again
        then: The API returns a conflict and does not open another account or create another client.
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
        - path: server/store.ts
          symbols:
            - JsonStore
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
    description: The application review page shows submitted details, progress and history.
    criteria:
      - given: An application exists
        when: A user opens its review page
        then: The page shows the applicant's name, date of birth, contact details and residential address; the account selections; submission details; status; progress; and history.
      - given: The user views application history
        when: History entries are displayed
        then: Each entry shows its action, detail, timestamp and actor or System, in stored order.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
            - BADGES
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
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
    description: The Account opening page lists applications newest first with status and summary counts.
    criteria:
      - given: Applications exist
        when: A user opens Account opening
        then: The page lists applications in reverse stored order, with applicant, ID, account type, submission details and status, and shows counts for all applications, those in Operations review and those opened.
      - given: No applications exist
        when: A user opens Account opening
        then: The page shows an empty state instead of the application table.
      - given: An application appears in the list
        when: The user opens its name link or clicks a non-interactive part of its row
        then: Its review page opens.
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
    description: Users filter loaded applications by text and by applications in review.
    criteria:
      - given: The application list has loaded
        when: A user enters search words
        then: The list shows applications for which every word occurs case-insensitively across the applicant's first or last name, application ID, email or account type label.
      - given: The application list has loaded
        when: A user selects In review
        then: Only submitted applications are shown, combined with any text filter.
      - given: No application matches the active filters
        when: The user selects Show all applications
        then: Both filters clear and focus returns to the search field.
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
    description: The application list offers the start action only to Advisors.
    criteria:
      - given: A user opens the Account opening list
        when: The user is acting as an Advisor
        then: The Start new application action is available.
      - given: A user opens the Account opening list
        when: The user is acting as Operations or Supervising Principal
        then: The Start new application action is not shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/domain/types.ts
          symbols:
            - Role
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B12
    description: The application pages show loading and error states when records cannot be loaded.
    criteria:
      - given: The application list or an application review page is loading
        when: The request has not completed
        then: The page shows its loading state.
      - given: An application ID does not exist or a review request fails
        when: The user opens its review page
        then: The page shows the error and a link back to Account opening.
      - given: The application list request fails
        when: The user opens Account opening
        then: The page shows an error notice.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
            - loadApplications
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/api/useResource.ts
          symbols:
            - useResource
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
      tests: []
    provenance: inferred
---

# Account opening

Advisors submit account applications; Operations reviews and approves them to open accounts and create clients.

## Purpose

Advisors use this capability to collect applicant and account details. Operations uses it to review submitted applications and open accounts, while users can find and inspect applications.

## Behaviors

### CAP-ACCOUNT-B01: An advisor submits a new application and is taken to its review page with a confirmation.

- **Given** The user is acting as an Advisor on the new application page, **when** The user enters valid applicant, residential address, account type, investment objective and risk tolerance details and submits, **then** The application is submitted, a confirmation toast appears and the new application page opens..
- **Given** The user is entering a new application, **when** The user selects Cancel, **then** The Account opening list opens without submitting the form..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/api/client.ts` (`api`, `request`), `src/router.tsx` (`navigate`, `Link`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields and shows field errors on the form.

- **Given** An Advisor submits an application with missing or invalid fields, **when** The server validates the application, **then** It rejects the submission and returns the first error for each invalid field; the form displays those messages next to the fields and focuses the first invalid control..
- **Given** An application includes applicant names, contact details and a residential address, **when** The server validates them, **then** Names must be nonempty and at most 50 characters each; the date must be a valid ISO date; email must be valid; phone must contain 7 to 20 permitted characters and at least seven digits; street and city must be nonempty and at most 100 and 60 characters respectively; state must be a listed US state or DC and ZIP must be exactly five digits..
- **Given** An application has an empty or unsupported account type, investment objective or risk tolerance, **when** The application is submitted, **then** The server rejects the selection and returns a field error..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`, `ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/api/client.ts` (`ApiError`, `request`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An application has a valid date of birth and the applicant has not yet reached their 18th birthday, **when** The application is submitted, **then** The server rejects it with an age error, including any other field errors in the same response..
- **Given** An applicant turns 18 on the current UTC date, **when** The server checks their age, **then** The applicant meets the minimum age requirement..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application.

- **Given** The user is not acting as an Advisor, **when** The user opens the new application page, **then** The page shows a locked message instead of the form..
- **Given** A submission has a valid actor with a non-Advisor role, **when** The API receives it, even if application fields are invalid, **then** The API rejects it as forbidden before validating the application fields..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`, `actorSchema`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application receives an ID, submission history and a status awaiting Operations review.

- **Given** An Advisor submits a valid application, **when** The submission succeeds, **then** The system stores it with a sequential APP ID, SUBMITTED status, submitter, timestamp and an Application submitted history entry..

Code: `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `src/domain/types.ts` (`AccountApplication`, `AuditEvent`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B06: Operations approves an application, opening an account and creating a client.

- **Given** An application is submitted and the user is acting as Operations, **when** The user approves and opens the account, **then** The application becomes APPROVED, receives an account number and client ID, and gains an approval history entry; the new client receives the applicant's name, email and residential address and the selected account type..
- **Given** An application has been approved, **when** The user views its review page, **then** The page shows that the account is open, its account number and a link to the new client..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/api/client.ts` (`api`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve an application, and only while it is submitted.

- **Given** An application is awaiting approval, **when** A user who is not acting as Operations views it or requests approval, **then** The page shows a waiting message instead of the approval button, and the API rejects the approval as forbidden..
- **Given** An application has already been approved, **when** Operations requests approval again, **then** The API returns a conflict and does not open another account or create another client..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `server/store.ts` (`JsonStore`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B08: The application review page shows submitted details, progress and history.

- **Given** An application exists, **when** A user opens its review page, **then** The page shows the applicant's name, date of birth, contact details and residential address; the account selections; submission details; status; progress; and history..
- **Given** The user views application history, **when** History entries are displayed, **then** Each entry shows its action, detail, timestamp and actor or System, in stored order..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/format.ts` (`formatDate`, `formatDateTime`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The Account opening page lists applications newest first with status and summary counts.

- **Given** Applications exist, **when** A user opens Account opening, **then** The page lists applications in reverse stored order, with applicant, ID, account type, submission details and status, and shows counts for all applications, those in Operations review and those opened..
- **Given** No applications exist, **when** A user opens Account opening, **then** The page shows an empty state instead of the application table..
- **Given** An application appears in the list, **when** The user opens its name link or clicks a non-interactive part of its row, **then** Its review page opens..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/openRow.ts` (`openRow`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users filter loaded applications by text and by applications in review.

- **Given** The application list has loaded, **when** A user enters search words, **then** The list shows applications for which every word occurs case-insensitively across the applicant's first or last name, application ID, email or account type label..
- **Given** The application list has loaded, **when** A user selects In review, **then** Only submitted applications are shown, combined with any text filter..
- **Given** No application matches the active filters, **when** The user selects Show all applications, **then** Both filters clear and focus returns to the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`)

Tests: none yet

### CAP-ACCOUNT-B11: The application list offers the start action only to Advisors.

- **Given** A user opens the Account opening list, **when** The user is acting as an Advisor, **then** The Start new application action is available..
- **Given** A user opens the Account opening list, **when** The user is acting as Operations or Supervising Principal, **then** The Start new application action is not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/domain/types.ts` (`Role`)

Tests: none yet

### CAP-ACCOUNT-B12: The application pages show loading and error states when records cannot be loaded.

- **Given** The application list or an application review page is loading, **when** The request has not completed, **then** The page shows its loading state..
- **Given** An application ID does not exist or a review request fails, **when** The user opens its review page, **then** The page shows the error and a link back to Account opening..
- **Given** The application list request fails, **when** The user opens Account opening, **then** The page shows an error notice..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/useResource.ts` (`useResource`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`), `src/components/Notice.tsx` (`Notice`), `server/api.ts` (`createApi`)

Tests: none yet

## Business rules

- Only Advisors submit applications; Operations approves them.
- Applicants must be at least 18 years old, calculated in whole years using the current UTC date.
- Applicant first and last names, date of birth, valid email, valid phone and residential address are required. Names are limited to 50 characters each.
- Phone accepts 7 to 20 digits, plus signs, parentheses, hyphens or whitespace and must contain at least seven digits.
- The address requires a street, city, listed US state or DC and five-digit ZIP. Street is limited to 100 characters and city to 60; state is trimmed and uppercased.
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- A valid submission is stored as SUBMITTED with an APP ID, submitter, submission time and history entry.
- Approval applies only to SUBMITTED applications. It sets APPROVED, appends history, assigns a client ID and account number, and creates a client using the applicant's name, email and residential address and the application account type.
- The application list is returned in reverse stored order. The In review filter selects SUBMITTED applications.

## Workflows

### Submit an application

1. Act as an Advisor and start a new application.
2. Enter applicant, residential address and account details.
3. Submit the form and correct any reported field errors.
4. Open the submitted application's review page and wait for Operations.

### Review and open an account

1. Open Account opening and find the application using the list or its filters.
2. Open the application and review its details, status and history.
3. Act as Operations and approve the submitted application.
4. View the opened account number and follow the link to the new client.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns applications in reverse stored order. |
| GET | `/api/applications/:id` | Returns one application or a 404 error if it does not exist. |
| POST | `/api/applications` | Accepts actor, applicant, accountType, investmentObjective and riskTolerance; validates and submits an Advisor application. |
| POST | `/api/applications/:id/approve` | Accepts an actor; Operations approves a submitted application, opening an account and returning the application and new client. |

## Security

- The application has no login. The API accepts an actor name and role in each write request and checks the supplied role; it does not authenticate that identity.
- Submission requires an Advisor actor. A valid actor is parsed and its role checked before application fields are validated.
- Approval requires an Operations actor. Application reads do not require an actor.
- Domain errors return 400 for validation, 403 for forbidden actions, 404 for missing records and 409 for conflicts.

## Known issues

- Actor identity and role are supplied by the caller and are not authenticated, so the role checks are not an authorization boundary against an untrusted caller.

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
