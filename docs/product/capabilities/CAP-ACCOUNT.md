---
id: CAP-ACCOUNT
title: "CAP-ACCOUNT: Account opening"
description: Advisors submit account applications for Operations review. Users can list, filter and review applications; approval opens an account and creates a client.
sources:
  - server/api.ts
  - server/apiPlugin.ts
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
  - src/session.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An Advisor submits a new application and is taken to its detail page with a confirmation.
    criteria:
      - given: The user is acting as Advisor on the new application page
        when: They complete the applicant, residential address and account fields and submit
        then: The application is submitted, a confirmation toast appears and the application detail page opens.
      - given: An Advisor is completing the new application
        when: They select Cancel
        then: The Account opening list opens without submitting the form.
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
      - given: An Advisor has entered invalid or missing application fields
        when: They submit the application
        then: The API returns a validation error with at most one message per field path, the form displays the messages beside their fields and focuses the first invalid control.
      - given: An application contains an invalid address
        when: It is submitted
        then: The system requires a street address and city, a recognized US state or DC, and a five-digit ZIP code.
      - given: An application contains invalid applicant or account details
        when: It is submitted
        then: The system requires first and last names, an ISO date of birth, a valid email and phone, and valid account type, objective and risk selections.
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
      - given: An applicant has a valid date of birth and has not reached their 18th birthday
        when: An Advisor submits the application
        then: The system rejects it and reports that the applicant must be at least 18.
      - given: An underage applicant also has another invalid field
        when: The application is submitted
        then: The response includes both the age error and the other field error.
      - given: An applicant turns 18 on the current UTC date
        when: Their age is validated
        then: The age rule accepts them.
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
    description: Only an Advisor can submit an application.
    criteria:
      - given: The user is acting as Operations or Supervising Principal
        when: They open the new application page
        then: The form is replaced with a message that only an Advisor can start an application.
      - given: An API submission has a valid non-Advisor actor
        when: The submission is sent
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
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A valid submission receives a sequential application ID, a submitted status and an audit entry while awaiting Operations.
    criteria:
      - given: An Advisor submits a valid application
        when: The system saves it
        then: It assigns the next APP ID, records the submitter and submission time, sets the status to SUBMITTED and adds an Application submitted history event.
      - given: A submission is rejected
        when: The system reports the error
        then: It does not save an application for that submission.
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
            - validateApplication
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
    description: Operations approval opens the account and creates a client from the applicant.
    criteria:
      - given: An application is submitted and the user is acting as Operations
        when: They approve and open the account
        then: The application becomes APPROVED, receives a new account number and client ID, and a client is created with the applicant's name, email and address and the selected account type.
      - given: An application has been approved
        when: A user views its detail page
        then: The page shows that the account is open, displays the account number and provides a link to the new client.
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
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/api/client.ts
          symbols:
            - api
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
      tests:
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: Only Operations can approve a submitted application, and an application cannot be approved twice.
    criteria:
      - given: A submitted application is viewed by someone not acting as Operations
        when: They view its approval section
        then: They see that the application is waiting for Operations instead of an approval button.
      - given: An API approval is requested by an actor who is not Operations
        when: The system checks the request
        then: It rejects the approval with a forbidden error.
      - given: An application is already approved
        when: Operations requests approval again
        then: The system returns a conflict and does not create another client or account.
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
    description: The application detail page shows the submitted information, progress and history.
    criteria:
      - given: An application exists
        when: A user opens its detail page
        then: The page shows the applicant's name, date of birth, contact details and residential address, together with account type, investment objective and risk tolerance.
      - given: An application exists
        when: A user views its detail page
        then: The page shows its ID, submitter, submission time, status, progress steps and history in event order.
      - given: Operations approves an application
        when: The user views its history
        then: An Approved event is appended with the actor, time, account number and client ID.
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
            - submitApplication
            - approveApplication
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
    description: The Account opening page lists applications newest first with summary counts and row statuses.
    criteria:
      - given: Applications exist
        when: A user opens Account opening
        then: The list shows the most recently stored applications first, with applicant, ID, account type, submission details and status.
      - given: The application list has loaded
        when: A user views its summary
        then: They see counts for all applications, those in Operations review and those opened.
      - given: No applications exist
        when: A user opens Account opening
        then: The page shows an empty state.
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
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: Users filter the loaded application list by text and review status.
    criteria:
      - given: The application list has loaded
        when: A user enters search words
        then: The list shows rows containing every word, case-insensitively, across applicant name, application ID, email and account type.
      - given: The application list has loaded
        when: A user selects In review
        then: Only submitted applications are shown, and the switch can be combined with text search.
      - given: No applications match the current filters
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
    description: The application list offers a start action only to Advisors.
    criteria:
      - given: A user is acting as Advisor
        when: They open Account opening
        then: They can select Start new application to open the application form.
      - given: A user is acting as Operations or Supervising Principal
        when: They open Account opening
        then: The Start new application action is not shown.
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
    description: Users open an application from its list row or applicant link.
    criteria:
      - given: An application appears in the list
        when: A user selects its applicant link or clicks a non-interactive part of its row
        then: The application detail page opens.
      - given: A user is selecting text or using a modified click on a row
        when: They interact with it
        then: The row click handler does not navigate.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B13
    description: The application pages show loading and error states when records cannot be loaded or actions fail.
    criteria:
      - given: The list or an application detail is loading
        when: Its data has not yet arrived
        then: The page shows a loading placeholder.
      - given: An application detail cannot be loaded
        when: The request fails
        then: The page shows the error and a link back to Account opening.
      - given: An application submission or approval fails
        when: The response is received
        then: The page displays an error instead of reporting success.
    evidence:
      code:
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/components/PageState.tsx
          symbols:
            - ListLoading
            - PageLoading
            - PageError
        - path: src/components/Notice.tsx
          symbols:
            - Notice
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B14
    description: Application API requests use JSON and return structured errors.
    criteria:
      - given: A client sends an application POST without an application/json content type
        when: The API middleware receives it
        then: The API returns 415.
      - given: A client sends malformed JSON or a body larger than 100,000 bytes
        when: The API middleware reads it
        then: It returns 400 for malformed JSON or 413 for an oversized body.
      - given: An application request fails validation, authorization, lookup or a business conflict
        when: The API responds
        then: It returns a structured error with status 400, 403, 404 or 409 respectively; validation errors can include field messages.
    evidence:
      code:
        - path: server/apiPlugin.ts
          symbols:
            - apiPlugin
            - readJson
            - MAX_BODY_BYTES
            - send
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/api/contract.ts
          symbols:
            - ApiErrorBody
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests:
        - path: server/api.test.ts
          name: rejects an under-age applicant
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
---

# CAP-ACCOUNT: Account opening

Advisors submit account applications for Operations review. Users can list, filter and review applications; approval opens an account and creates a client.

## Purpose

Advisors use account opening to submit applicant and investment details. Operations reviews submitted applications and opens accounts; other users can follow their progress.

## Behaviors

### CAP-ACCOUNT-B01: An Advisor submits a new application and is taken to its detail page with a confirmation.

- **Given** The user is acting as Advisor on the new application page, **when** They complete the applicant, residential address and account fields and submit, **then** The application is submitted, a confirmation toast appears and the application detail page opens..
- **Given** An Advisor is completing the new application, **when** They select Cancel, **then** The Account opening list opens without submitting the form..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields on the server and shows field errors on the form.

- **Given** An Advisor has entered invalid or missing application fields, **when** They submit the application, **then** The API returns a validation error with at most one message per field path, the form displays the messages beside their fields and focuses the first invalid control..
- **Given** An application contains an invalid address, **when** It is submitted, **then** The system requires a street address and city, a recognized US state or DC, and a five-digit ZIP code..
- **Given** An application contains invalid applicant or account details, **when** It is submitted, **then** The system requires first and last names, an ISO date of birth, a valid email and phone, and valid account type, objective and risk selections..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `errorResponse`), `src/api/client.ts` (`ApiError`, `request`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An applicant has a valid date of birth and has not reached their 18th birthday, **when** An Advisor submits the application, **then** The system rejects it and reports that the applicant must be at least 18..
- **Given** An underage applicant also has another invalid field, **when** The application is submitted, **then** The response includes both the age error and the other field error..
- **Given** An applicant turns 18 on the current UTC date, **when** Their age is validated, **then** The age rule accepts them..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application.

- **Given** The user is acting as Operations or Supervising Principal, **when** They open the new application page, **then** The form is replaced with a message that only an Advisor can start an application..
- **Given** An API submission has a valid non-Advisor actor, **when** The submission is sent, **then** The API returns 403 before validating the application fields..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`)

Tests: none yet

### CAP-ACCOUNT-B05: A valid submission receives a sequential application ID, a submitted status and an audit entry while awaiting Operations.

- **Given** An Advisor submits a valid application, **when** The system saves it, **then** It assigns the next APP ID, records the submitter and submission time, sets the status to SUBMITTED and adds an Application submitted history event..
- **Given** A submission is rejected, **when** The system reports the error, **then** It does not save an application for that submission..

Code: `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/domain/accountOpening.ts` (`submitApplication`, `validateApplication`), `src/domain/types.ts` (`AccountApplication`, `AuditEvent`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B06: Operations approval opens the account and creates a client from the applicant.

- **Given** An application is submitted and the user is acting as Operations, **when** They approve and open the account, **then** The application becomes APPROVED, receives a new account number and client ID, and a client is created with the applicant's name, email and address and the selected account type..
- **Given** An application has been approved, **when** A user views its detail page, **then** The page shows that the account is open, displays the account number and provides a link to the new client..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve a submitted application, and an application cannot be approved twice.

- **Given** A submitted application is viewed by someone not acting as Operations, **when** They view its approval section, **then** They see that the application is waiting for Operations instead of an approval button..
- **Given** An API approval is requested by an actor who is not Operations, **when** The system checks the request, **then** It rejects the approval with a forbidden error..
- **Given** An application is already approved, **when** Operations requests approval again, **then** The system returns a conflict and does not create another client or account..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `server/api.ts` (`createApi`, `errorResponse`), `server/store.ts` (`JsonStore`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B08: The application detail page shows the submitted information, progress and history.

- **Given** An application exists, **when** A user opens its detail page, **then** The page shows the applicant's name, date of birth, contact details and residential address, together with account type, investment objective and risk tolerance..
- **Given** An application exists, **when** A user views its detail page, **then** The page shows its ID, submitter, submission time, status, progress steps and history in event order..
- **Given** Operations approves an application, **when** The user views its history, **then** An Approved event is appended with the actor, time, account number and client ID..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`), `src/format.ts` (`formatDate`, `formatDateTime`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The Account opening page lists applications newest first with summary counts and row statuses.

- **Given** Applications exist, **when** A user opens Account opening, **then** The list shows the most recently stored applications first, with applicant, ID, account type, submission details and status..
- **Given** The application list has loaded, **when** A user views its summary, **then** They see counts for all applications, those in Operations review and those opened..
- **Given** No applications exist, **when** A user opens Account opening, **then** The page shows an empty state..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users filter the loaded application list by text and review status.

- **Given** The application list has loaded, **when** A user enters search words, **then** The list shows rows containing every word, case-insensitively, across applicant name, application ID, email and account type..
- **Given** The application list has loaded, **when** A user selects In review, **then** Only submitted applications are shown, and the switch can be combined with text search..
- **Given** No applications match the current filters, **when** The user selects Show all applications, **then** The text and review filters clear and focus returns to the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B11: The application list offers a start action only to Advisors.

- **Given** A user is acting as Advisor, **when** They open Account opening, **then** They can select Start new application to open the application form..
- **Given** A user is acting as Operations or Supervising Principal, **when** They open Account opening, **then** The Start new application action is not shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ACCOUNT-B12: Users open an application from its list row or applicant link.

- **Given** An application appears in the list, **when** A user selects its applicant link or clicks a non-interactive part of its row, **then** The application detail page opens..
- **Given** A user is selecting text or using a modified click on a row, **when** They interact with it, **then** The row click handler does not navigate..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/openRow.ts` (`openRow`, `INTERACTIVE`)

Tests: none yet

### CAP-ACCOUNT-B13: The application pages show loading and error states when records cannot be loaded or actions fail.

- **Given** The list or an application detail is loading, **when** Its data has not yet arrived, **then** The page shows a loading placeholder..
- **Given** An application detail cannot be loaded, **when** The request fails, **then** The page shows the error and a link back to Account opening..
- **Given** An application submission or approval fails, **when** The response is received, **then** The page displays an error instead of reporting success..

Code: `src/api/useResource.ts` (`useResource`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`), `src/components/Notice.tsx` (`Notice`)

Tests: none yet

### CAP-ACCOUNT-B14: Application API requests use JSON and return structured errors.

- **Given** A client sends an application POST without an application/json content type, **when** The API middleware receives it, **then** The API returns 415..
- **Given** A client sends malformed JSON or a body larger than 100,000 bytes, **when** The API middleware reads it, **then** It returns 400 for malformed JSON or 413 for an oversized body..
- **Given** An application request fails validation, authorization, lookup or a business conflict, **when** The API responds, **then** It returns a structured error with status 400, 403, 404 or 409 respectively; validation errors can include field messages..

Code: `server/apiPlugin.ts` (`apiPlugin`, `readJson`, `MAX_BODY_BYTES`, `send`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/api/contract.ts` (`ApiErrorBody`), `src/domain/errors.ts` (`DomainError`)

Tests: `server/api.test.ts`: "rejects an under-age applicant"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

## Business rules

- Only Advisors submit applications; only Operations approves them.
- Applicants must be at least 18 on the current UTC date. Age errors are returned with other validation errors.
- First and last names are required and limited to 50 characters each. Email must be valid; phone must contain at least seven digits, use permitted phone characters and be 7 to 20 characters long after trimming.
- The residential address requires a street address, city, recognized US state or DC and five-digit ZIP. Street and city are limited to 100 and 60 characters respectively.
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- A valid submission is SUBMITTED and waits for Operations. Approval changes it to APPROVED, opens an account and creates a client whose initial mailing address is the applicant's residential address.
- An application that is no longer submitted cannot be approved again. Submission and approval add history events.
- Application, client and account IDs use incrementing stored counters. Application list ordering reverses storage order.

## Workflows

### Submit an application

1. Act as Advisor and open Start new application.
2. Enter applicant details, residential address, account type, investment objective and risk tolerance.
3. Submit and correct any reported field errors.
4. Open the submitted application's detail page and wait for Operations review.

### Review and open an account

1. Open an application from the Account opening list.
2. Review the applicant, account details, progress and history.
3. Act as Operations and select Approve and open account.
4. See the account number and follow the link to the new client.

### Find an application

1. Open Account opening.
2. Optionally enter search words and select In review.
3. Open a matching application, or clear the filters to show all applications.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists applications in reverse storage order. |
| GET | `/api/applications/:id` | Returns one application, or 404 if it does not exist. |
| POST | `/api/applications` | Accepts an actor and application fields; an Advisor submits a valid application and receives it with status 201. |
| POST | `/api/applications/:id/approve` | Accepts an actor; Operations approves a submitted application and receives the updated application and new client. |

## Security

- There is no login. The browser uses a selectable demo actor, and the API accepts the actor name and role supplied in the request body.
- The API validates the actor and enforces the Advisor role for submission and the Operations role for approval. For a valid actor, submission checks the role before validating application fields.
- Application list and detail GET endpoints do not require an actor.
- The API middleware requires JSON content type for POST requests and limits request bodies to 100,000 bytes.

## Known issues

- The API trusts the caller-supplied actor role and name; role checks are not authentication and callers can impersonate a demo role.
- Application list filtering, application form field-error focus, application role-gating UI and HTTP middleware error handling have no dedicated tests in the supplied test files.
- JsonStore serializes mutations within one store instance; the code does not coordinate writes between separate server processes using the same data file.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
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
- `src/session.tsx`
