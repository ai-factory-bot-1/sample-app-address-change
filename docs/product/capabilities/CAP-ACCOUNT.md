---
id: CAP-ACCOUNT
title: Account opening
description: Advisors submit new-account applications for Operations approval. Users browse applications, review their details and follow the link to the client created when an account opens.
sources:
  - server/api.ts
  - server/apiPlugin.ts
  - server/store.ts
  - src/App.tsx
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
  - src/router.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ACCOUNT-B01
    description: An advisor completes and submits a new-account application, then sees its review page and a confirmation toast.
    criteria:
      - given: The user is acting as Advisor and opens the new application page
        when: The user completes the applicant name, date of birth, email, phone, residential address, account type, investment objective and risk tolerance, and submits
        then: The system creates the application, navigates to its detail page and shows a submission confirmation toast.
      - given: The advisor is completing the form
        when: The advisor chooses Cancel
        then: The system returns to the account opening list without submitting the form.
      - given: The advisor is completing the form
        when: The advisor opens the account selections
        then: The form offers Individual brokerage, Traditional IRA and Roth IRA; Capital preservation, Income, Growth and Speculation; and Conservative, Moderate and Aggressive risk tolerances.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
            - EMPTY_APPLICANT
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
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
    description: The system validates application fields on the server and displays field errors next to the form controls.
    criteria:
      - given: An advisor submits an application with missing or invalid fields
        when: The server validates the application
        then: It returns a validation error with at most one message for each field path, and the form displays those messages and focuses the first invalid control.
      - given: An application contains invalid applicant or address details
        when: It is submitted
        then: The system requires nonempty first and last names of at most 50 characters, a valid ISO date, a valid email, and a phone containing at least seven digits in an allowed 7–20 character format.
      - given: An application contains an invalid residential address
        when: It is submitted
        then: The system requires a street of at most 100 characters, a city of at most 60 characters, a listed US state or DC, and a five-digit ZIP code.
      - given: An application has an empty or unsupported account type, investment objective or risk tolerance
        when: It is submitted
        then: The system rejects the application and reports the affected selections.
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
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects applicants under 18 and reports the age error alongside other field errors.
    criteria:
      - given: An applicant has a valid date of birth but has not reached their 18th birthday on the server's current UTC date
        when: The advisor submits the application
        then: The system rejects it with a date-of-birth error, including errors for other invalid fields.
      - given: An applicant turns 18 on the server's current UTC date
        when: The system checks the applicant's age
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
      - given: The user is acting as Operations or Supervising Principal
        when: The user opens the new application page
        then: The system shows a locked page instead of the form.
      - given: A submission request contains a valid actor whose role is not Advisor
        when: The API receives the request
        then: It rejects the request with 403 before validating the application fields.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - errorResponse
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: A submitted application receives a sequential ID, a submitted status and a history entry, and waits for Operations.
    criteria:
      - given: An Advisor submits a valid application
        when: The system saves it
        then: It assigns the next APP ID, records the submitter and submission time, sets status to SUBMITTED and adds an Application submitted history event.
      - given: An application has just been submitted
        when: A user opens it
        then: It appears as awaiting Operations review.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - isPendingApplication
        - path: server/api.ts
          symbols:
            - createApi
        - path: server/store.ts
          symbols:
            - JsonStore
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
    description: Operations opens an account by approving its application, creating a client and linking it from the application.
    criteria:
      - given: An application is submitted and the user is acting as Operations
        when: The user selects Approve and open account
        then: The application becomes APPROVED, receives a new client ID and account number, and records an approval event.
      - given: Operations has approved an application
        when: The new client and application are viewed
        then: The client has the applicant's name, email and residential address, the selected account type and the new account number; the application shows the account number and a link to the new client.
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
      - given: A submitted application is open under a role other than Operations
        when: The user views its approval section
        then: The system shows that Operations must approve instead of showing the approval button.
      - given: A submitted application and a valid non-Operations actor
        when: The actor requests approval through the API
        then: The system rejects the request with 403.
      - given: An application is already approved
        when: Operations requests approval again
        then: The system rejects the request with 409 and does not create another client.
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
    description: The application detail page shows the submitted details, progress, status and history.
    criteria:
      - given: An existing application
        when: A user opens its detail page
        then: The page shows the applicant's name, date of birth, email, phone and residential address, plus account type, investment objective and risk tolerance.
      - given: An existing application
        when: A user reviews its status
        then: The page shows its ID, submitter, submission time, status, submission and Operations review progress, and history entries in recorded order.
      - given: An approved application
        when: A user opens its detail page
        then: The page shows the opened account and a link to the created client.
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
        then: The page lists applications in reverse stored order with applicant, ID, account type, submission details and status.
      - given: The application list has loaded
        when: A user reviews its summary
        then: The page shows counts for all applications, those in Operations review and those opened.
      - given: No applications exist
        when: A user opens Account opening
        then: The page shows a no-applications empty state.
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
    description: Users can filter loaded applications by text and by whether they are in review.
    criteria:
      - given: The application list is loaded
        when: A user enters a search
        then: The list keeps applications whose applicant name, application ID, email or account type contains every search word, ignoring case.
      - given: The application list is loaded
        when: A user selects In review
        then: Only submitted applications remain, further narrowed by any search text.
      - given: The selected filters produce no results
        when: The user selects Show all applications
        then: The search and review filters clear and focus returns to the search field.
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
    description: The application list offers Start new application only to an Advisor.
    criteria:
      - given: A user opens the Account opening list
        when: The user is acting as Advisor
        then: The page offers Start new application.
      - given: A user opens the Account opening list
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
            - ActorProvider
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B12
    description: Users can open an application from the list and return to the list from its detail page.
    criteria:
      - given: The application list contains a row
        when: A user follows the applicant link or clicks a non-interactive part of the row
        then: The system opens that application's detail page.
      - given: A user is on an application detail page
        when: The user follows the Account opening breadcrumb
        then: The system opens the application list.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/openRow.ts
          symbols:
            - openRow
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/App.tsx
          symbols:
            - Page
        - path: src/router.tsx
          symbols:
            - Link
            - navigate
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B13
    description: The application pages show loading and error states when records cannot be loaded or actions fail.
    criteria:
      - given: The application list or an application detail is being fetched
        when: The response has not yet arrived
        then: The corresponding loading state is shown.
      - given: An application detail request fails, including for an unknown ID
        when: The request completes
        then: The page shows an error and a link back to Account opening; the API returns 404 for an unknown application.
      - given: A submission or approval request fails
        when: The request completes
        then: The page displays the error and lets the user try the action again.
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
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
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

# Account opening

Advisors submit new-account applications for Operations approval. Users browse applications, review their details and follow the link to the client created when an account opens.

## Purpose

Advisors use this capability to submit applicant and account details. Operations reviews submitted applications and opens accounts, while users can track each application's status and history.

## Behaviors

### CAP-ACCOUNT-B01: An advisor completes and submits a new-account application, then sees its review page and a confirmation toast.

- **Given** The user is acting as Advisor and opens the new application page, **when** The user completes the applicant name, date of birth, email, phone, residential address, account type, investment objective and risk tolerance, and submits, **then** The system creates the application, navigates to its detail page and shows a submission confirmation toast..
- **Given** The advisor is completing the form, **when** The advisor chooses Cancel, **then** The system returns to the account opening list without submitting the form..
- **Given** The advisor is completing the form, **when** The advisor opens the account selections, **then** The form offers Individual brokerage, Traditional IRA and Roth IRA; Capital preservation, Income, Growth and Speculation; and Conservative, Moderate and Aggressive risk tolerances..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/router.tsx` (`navigate`, `Link`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B02: The system validates application fields on the server and displays field errors next to the form controls.

- **Given** An advisor submits an application with missing or invalid fields, **when** The server validates the application, **then** It returns a validation error with at most one message for each field path, and the form displays those messages and focuses the first invalid control..
- **Given** An application contains invalid applicant or address details, **when** It is submitted, **then** The system requires nonempty first and last names of at most 50 characters, a valid ISO date, a valid email, and a phone containing at least seven digits in an allowed 7–20 character format..
- **Given** An application contains an invalid residential address, **when** It is submitted, **then** The system requires a street of at most 100 characters, a city of at most 60 characters, a listed US state or DC, and a five-digit ZIP code..
- **Given** An application has an empty or unsupported account type, investment objective or risk tolerance, **when** It is submitted, **then** The system rejects the application and reports the affected selections..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `emailSchema`, `phoneSchema`, `validateApplication`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/domain/validation.ts` (`toFieldErrors`), `server/api.ts` (`createApi`, `errorResponse`), `src/api/client.ts` (`ApiError`, `request`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/AddressFields.tsx` (`AddressFields`), `src/components/Field.tsx` (`Field`, `describedBy`, `useFocusFirstError`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B03: The system rejects applicants under 18 and reports the age error alongside other field errors.

- **Given** An applicant has a valid date of birth but has not reached their 18th birthday on the server's current UTC date, **when** The advisor submits the application, **then** The system rejects it with a date-of-birth error, including errors for other invalid fields..
- **Given** An applicant turns 18 on the server's current UTC date, **when** The system checks the applicant's age, **then** The age requirement is satisfied..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: Only an Advisor can submit an application.

- **Given** The user is acting as Operations or Supervising Principal, **when** The user opens the new application page, **then** The system shows a locked page instead of the form..
- **Given** A submission request contains a valid actor whose role is not Advisor, **when** The API receives the request, **then** It rejects the request with 403 before validating the application fields..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`, `readActor`, `errorResponse`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`)

Tests: none yet

### CAP-ACCOUNT-B05: A submitted application receives a sequential ID, a submitted status and a history entry, and waits for Operations.

- **Given** An Advisor submits a valid application, **when** The system saves it, **then** It assigns the next APP ID, records the submitter and submission time, sets status to SUBMITTED and adds an Application submitted history event..
- **Given** An application has just been submitted, **when** A user opens it, **then** It appears as awaiting Operations review..

Code: `src/domain/accountOpening.ts` (`submitApplication`, `isPendingApplication`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B06: Operations opens an account by approving its application, creating a client and linking it from the application.

- **Given** An application is submitted and the user is acting as Operations, **when** The user selects Approve and open account, **then** The application becomes APPROVED, receives a new client ID and account number, and records an approval event..
- **Given** Operations has approved an application, **when** The new client and application are viewed, **then** The client has the applicant's name, email and residential address, the selected account type and the new account number; the application shows the account number and a link to the new client..

Code: `src/domain/accountOpening.ts` (`approveApplication`), `server/api.ts` (`createApi`), `server/store.ts` (`JsonStore`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B07: Only Operations can approve a submitted application, and an application cannot be approved twice.

- **Given** A submitted application is open under a role other than Operations, **when** The user views its approval section, **then** The system shows that Operations must approve instead of showing the approval button..
- **Given** A submitted application and a valid non-Operations actor, **when** The actor requests approval through the API, **then** The system rejects the request with 403..
- **Given** An application is already approved, **when** Operations requests approval again, **then** The system rejects the request with 409 and does not create another client..

Code: `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `errorResponse`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B08: The application detail page shows the submitted details, progress, status and history.

- **Given** An existing application, **when** A user opens its detail page, **then** The page shows the applicant's name, date of birth, email, phone and residential address, plus account type, investment objective and risk tolerance..
- **Given** An existing application, **when** A user reviews its status, **then** The page shows its ID, submitter, submission time, status, submission and Operations review progress, and history entries in recorded order..
- **Given** An approved application, **when** A user opens its detail page, **then** The page shows the opened account and a link to the created client..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/Steps.tsx` (`Steps`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/format.ts` (`formatDate`, `formatDateTime`), `server/api.ts` (`createApi`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The Account opening page lists applications newest first with summary counts and row statuses.

- **Given** Applications exist, **when** A user opens Account opening, **then** The page lists applications in reverse stored order with applicant, ID, account type, submission details and status..
- **Given** The application list has loaded, **when** A user reviews its summary, **then** The page shows counts for all applications, those in Operations review and those opened..
- **Given** No applications exist, **when** A user opens Account opening, **then** The page shows a no-applications empty state..

Code: `server/api.ts` (`createApi`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B10: Users can filter loaded applications by text and by whether they are in review.

- **Given** The application list is loaded, **when** A user enters a search, **then** The list keeps applications whose applicant name, application ID, email or account type contains every search word, ignoring case..
- **Given** The application list is loaded, **when** A user selects In review, **then** Only submitted applications remain, further narrowed by any search text..
- **Given** The selected filters produce no results, **when** The user selects Show all applications, **then** The search and review filters clear and focus returns to the search field..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B11: The application list offers Start new application only to an Advisor.

- **Given** A user opens the Account opening list, **when** The user is acting as Advisor, **then** The page offers Start new application..
- **Given** A user opens the Account opening list, **when** The user is acting as Operations or Supervising Principal, **then** The page does not offer Start new application..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`, `ActorProvider`)

Tests: none yet

### CAP-ACCOUNT-B12: Users can open an application from the list and return to the list from its detail page.

- **Given** The application list contains a row, **when** A user follows the applicant link or clicks a non-interactive part of the row, **then** The system opens that application's detail page..
- **Given** A user is on an application detail page, **when** The user follows the Account opening breadcrumb, **then** The system opens the application list..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/openRow.ts` (`openRow`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/App.tsx` (`Page`), `src/router.tsx` (`Link`, `navigate`)

Tests: none yet

### CAP-ACCOUNT-B13: The application pages show loading and error states when records cannot be loaded or actions fail.

- **Given** The application list or an application detail is being fetched, **when** The response has not yet arrived, **then** The corresponding loading state is shown..
- **Given** An application detail request fails, including for an unknown ID, **when** The request completes, **then** The page shows an error and a link back to Account opening; the API returns 404 for an unknown application..
- **Given** A submission or approval request fails, **when** The request completes, **then** The page displays the error and lets the user try the action again..

Code: `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`request`, `ApiError`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/components/PageState.tsx` (`ListLoading`, `PageLoading`, `PageError`), `server/api.ts` (`createApi`, `errorResponse`)

Tests: none yet

## Business rules

- An application requires applicant identity and contact details, a residential address, an account type, an investment objective and a risk tolerance.
- Applicants must be at least 18 whole years old, calculated against the server's current UTC date.
- The residential address requires a listed US state or DC and a five-digit ZIP code; state codes are trimmed and uppercased.
- Only an Advisor submits applications. A submitted application waits for Operations and receives a sequential APP ID.
- Only Operations approves an application, and only while its status is SUBMITTED.
- Approval opens the account, assigns sequential client and account numbers, and creates a client whose effective mailing address is the applicant's residential address.
- Submission and approval add events to the application's history.
- Application lists are returned in reverse stored order. Search and review filtering operate on the loaded list.

## Workflows

### Submit an application

1. Act as Advisor and open Start new application.
2. Enter applicant, residential address and account details.
3. Submit the application and correct any displayed errors.
4. Review the new application while it waits for Operations.

### Review and open an account

1. Open Account opening and select a submitted application.
2. Review the applicant, account details, progress and history.
3. Act as Operations and select Approve and open account.
4. Follow the new client link from the approved application.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Returns applications in reverse stored order. |
| GET | `/api/applications/:id` | Returns one application, or 404 if it does not exist. |
| POST | `/api/applications` | Accepts an actor and application fields; an Advisor submits a valid application and receives it with status 201. |
| POST | `/api/applications/:id/approve` | Accepts an actor; Operations approves a submitted application and receives the updated application and created client. |

## Security

- There is no login. The UI uses a selected demo actor, and the API accepts the actor name and role supplied in each mutation request.
- The API validates actor names and roles and enforces Advisor submission and Operations approval, but these role claims are not authenticated.
- POST requests through the API middleware require JSON; invalid JSON, unsupported content types and bodies over 100,000 bytes are rejected.
- Domain errors map to HTTP 400 for validation, 403 for forbidden actions, 404 for missing records and 409 for conflicts.

## Known issues

- The API trusts the actor supplied by the caller, so its role checks do not provide authenticated authorization.
- There are no dedicated tests for application list filtering, list navigation, the locked submission page or application form error focus.

## Sources

- `server/api.ts`
- `server/apiPlugin.ts`
- `server/store.ts`
- `src/App.tsx`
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
- `src/router.tsx`
- `src/session.tsx`
