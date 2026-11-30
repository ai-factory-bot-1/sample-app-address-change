---
id: CAP-ACCOUNT
title: Account opening
description: An advisor submits a new-account application. The server checks its fields and that the applicant is at least 18. Operations reviews and approves it, which opens the account and adds the applicant as a client. Users can list, filter and open applications.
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
behaviors:
  - id: CAP-ACCOUNT-B01
    description: The system checks every application field and returns one message per invalid field, keyed by a dotted path such as applicant.address.postalCode.
    criteria:
      - given: An application with a bad email, an empty ZIP code and no account type
        when: It is validated
        then: The system rejects it with a VALIDATION error. The field errors are applicant.email, applicant.address.postalCode and accountType, in that order.
      - given: A complete, valid application
        when: It is validated
        then: The system accepts it and returns the parsed application.
      - given: An application where first name, last name, date of birth, email, phone or address is missing or invalid, or account type, investment objective or risk tolerance is not chosen
        when: It is validated
        then: Each problem field gets a message such as 'Enter the first name', 'Enter the date of birth', 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'. Only the first issue per field is kept.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - validateApplication
            - emailSchema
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
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system rejects an applicant under 18 and reports the age error together with any other field errors.
    criteria:
      - given: A valid application whose date of birth makes the applicant 17
        when: It is validated or submitted through the API
        then: The system rejects it with status 400 and applicant.dateOfBirth says 'The applicant must be at least 18 years old'.
      - given: An under-age applicant and an empty account type
        when: The application is validated
        then: The errors include both applicant.dateOfBirth and accountType.
      - given: A date of birth exactly 18 years before today, and one a day later
        when: Age is calculated in whole years using UTC dates
        then: The first gives 18 and the second gives 17.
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
  - id: CAP-ACCOUNT-B03
    description: The system rejects a phone number that is not 7 to 20 allowed characters or has fewer than 7 digits.
    criteria:
      - given: A phone value of '-------'
        when: The application is validated
        then: applicant.phone is 'Enter a valid phone number'.
      - given: A phone like '(212) 555-0148'
        when: The application is validated
        then: The phone is accepted.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - phoneSchema
            - applicationSchema
      tests:
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
    provenance: inferred
  - id: CAP-ACCOUNT-B04
    description: "The system validates the applicant's residential address as a US address: street, city, a known state and a 5-digit ZIP code. It upper-cases the state."
    criteria:
      - given: An applicant address with an empty ZIP code
        when: The application is validated
        then: applicant.address.postalCode is reported as an error.
      - given: An address with state 'ma' in lower case
        when: It is parsed
        then: The state is stored as 'MA'.
      - given: A ZIP code that is not 5 digits, or a state that is not a US state
        when: The application is validated
        then: The messages are 'Enter a 5-digit ZIP code' and 'Choose a US state'.
    evidence:
      code:
        - path: src/domain/address.ts
          symbols:
            - addressSchema
            - US_STATES
            - formatAddress
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: An advisor submits an application. The system stores it with status SUBMITTED, the next APP-n ID, the submitter's name and time, and a first history entry.
    criteria:
      - given: The acting user is an Advisor and the application is valid
        when: They POST /api/applications
        then: The system responds 201 with the application. Its status is SUBMITTED and its ID is the next APP number (APP-2 on seed data).
      - given: A submitted application
        when: Its history is read
        then: It has one 'Application submitted' entry whose detail reads '<account type label> for <first> <last>.'. submittedBy is the advisor's name.
      - given: An invalid application
        when: It is submitted
        then: The system responds 400 with field errors and stores nothing.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - validateApplication
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - parse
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
    description: Only an Advisor can submit an application. The role is checked before the application is validated.
    criteria:
      - given: The actor's role is Supervising Principal or Operations
        when: They submit an application
        then: The system responds 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' and stores nothing.
      - given: An actor with a missing name or an unknown role
        when: They submit an application
        then: The system responds 400 VALIDATION.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - readActor
            - actorSchema
            - actorBodySchema
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
            - DEMO_USERS
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: Operations approves a submitted application. The application becomes APPROVED, the account is opened, and the applicant becomes a client.
    criteria:
      - given: A SUBMITTED application and the acting user is Operations
        when: They POST /api/applications/:id/approve
        then: The system responds 200. The application is APPROVED with a clientId and accountNumber, and a new client is returned in the same response.
      - given: Seed counters that give C-1005 and WS-400105 next
        when: The approval succeeds
        then: The client is C-1005 named '<first> <last>'. The client takes the applicant's email, the application's account type and the applicant's address as its effective address. The account number is WS-400105. The open time is the approval time.
      - given: An approved application
        when: GET /api/clients/:clientId is called
        then: The new client is found (200).
      - given: An approved application
        when: Its history is read
        then: A new 'Approved' entry says 'Account <number> opened for client <id>.'. Earlier entries are kept.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ApproveApplicationResponse
        - path: src/domain/types.ts
          symbols:
            - Client
            - Db
      tests:
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: Only Operations can approve an application, and only while it is waiting.
    criteria:
      - given: A SUBMITTED application and the actor is an Advisor
        when: They approve it
        then: The system responds 403 with 'You need the Operations role to approve an account application.' and the application is unchanged.
      - given: An application that is already APPROVED
        when: Operations approves it again
        then: The system responds 409 CONFLICT with 'This application is not waiting for approval.' and creates no second client.
      - given: An application ID that does not exist
        when: An approval is sent
        then: The system responds 404 'Application not found.'
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - isPendingApplication
            - canApproveApplication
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
            - errorResponse
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: The system lists applications newest first and returns one application by ID.
    criteria:
      - given: Several applications are stored
        when: GET /api/applications is called
        then: The system responds 200 with { applications } in reverse order of creation.
      - given: An existing application ID
        when: GET /api/applications/:id is called
        then: The system responds 200 with { application }.
      - given: An unknown application ID
        when: GET /api/applications/:id is called
        then: The system responds 404 NOT_FOUND.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
            - ApplicationResponse
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: The Account opening page shows a summary of counts and a table of applications. The header line says how many applications wait for Operations approval.
    criteria:
      - given: Two applications are waiting for approval
        when: The user opens /applications
        then: The subtitle reads '2 applications need Operations approval. The account opens once it is approved.' When none wait, it reads 'No applications are waiting for approval.'
      - given: Applications are loaded
        when: The page renders
        then: The summary shows Applications (total), In Operations review (SUBMITTED count) and Opened (the rest). The review note is 'Waiting for you' for Operations, 'With Operations' for other roles and 'Nothing is waiting' at zero.
      - given: Applications are loaded
        when: The table renders
        then: Each row shows the applicant's name and email, application ID, account type, submitted time with 'by <name>' and a status badge. Waiting rows are marked as needing a person.
      - given: The list request fails
        when: The page renders
        then: An error notice shows the message. While loading, a loading placeholder shows.
      - given: There are no applications
        when: The page renders
        then: An empty state reads 'No applications yet'.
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
            - BADGES
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
            - ListLoading
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/format.ts
          symbols:
            - formatDateTime
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B11
    description: Users filter the loaded applications by search text and by an 'In review' switch.
    criteria:
      - given: The list is loaded
        when: The user types words into 'Filter applications'
        then: Only applications where every word appears in the first name, last name, ID, email or account type label remain. The match ignores case. The count reads 'N of M applications'.
      - given: The list is loaded
        when: The user turns on 'In review'
        then: Only SUBMITTED applications remain. The button shows the waiting count.
      - given: The filter matches nothing
        when: The table would be empty
        then: An empty state reads 'No applications match', or 'Nothing in review' when only the switch is on. 'Show all applications' clears both filters and focuses the search box.
      - given: A search text is present
        when: The user presses the 'Clear search' button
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
  - id: CAP-ACCOUNT-B12
    description: Clicking an application row, or its name link, opens that application. A click on a control inside the row, a modified click, or a click while text is selected does not open it.
    criteria:
      - given: The applications table is shown
        when: The user clicks a row (not on a link or button)
        then: The app navigates to /applications/<id>.
      - given: The table is shown
        when: The user clicks with Cmd, Ctrl, Shift or Alt, or with a non-primary button, or has text selected
        then: The row does not navigate.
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
  - id: CAP-ACCOUNT-B13
    description: Only an Advisor sees the 'Start new application' button on the Account opening page.
    criteria:
      - given: The user acts as Advisor
        when: They open /applications
        then: "'Start new application' links to /applications/new, in the header and in the empty state."
      - given: The user acts as Supervising Principal or Operations
        when: They open /applications
        then: No 'Start new application' button is shown.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B14
    description: The new application form collects applicant, address and account details. It shows server field errors next to the matching fields and moves focus to the first one.
    criteria:
      - given: The user acts as Advisor
        when: They fill in every field and press 'Submit application'
        then: The app shows a toast 'Application <id> submitted' and opens /applications/<id>, where the applicant's name and 'Awaiting approval' are shown.
      - given: The form has invalid or empty fields
        when: The user submits
        then: The server's messages show under the matching fields (for example under 'Account type' or 'ZIP code'). A general error notice shows, the first invalid field gets focus, and no application is created.
      - given: A request is in progress
        when: The form is busy
        then: "'Submit application' is disabled."
      - given: The form is shown
        when: The user presses Cancel
        then: The app goes to /applications.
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
            - useFocusFirstError
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
        - path: src/domain/types.ts
          symbols:
            - AccountApplicationDraft
            - Applicant
            - FieldErrors
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-B15
    description: The new application page is locked for roles other than Advisor.
    criteria:
      - given: The user acts as Supervising Principal or Operations
        when: They open /applications/new
        then: The page shows 'Only an Advisor can start an application' with 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B16
    description: The application review page shows the submission details, a status badge, a progress track and the history.
    criteria:
      - given: An existing application
        when: The user opens /applications/:id
        then: The page shows the applicant's name, application ID, submitted by, submitted time, the account number once opened, a status badge ('Awaiting approval' or 'Account opened'), and the Applicant and Account cards (date of birth, email, phone, residential address, account type, investment objective, risk tolerance).
      - given: A SUBMITTED application
        when: The progress track is shown
        then: "'Submitted' is done, 'Operations review' is current, and 'Account open' is upcoming with 'After approval'. The review caption is 'Needs you' for Operations and 'Waiting for approval' for others."
      - given: An APPROVED application
        when: The progress track is shown
        then: All three steps are done. The approver's name and the approval time are shown as captions.
      - given: The application ID does not exist
        when: The page loads
        then: An error notice with a 'Back to account opening' link shows. While loading, a loading placeholder shows.
      - given: An application with history
        when: The page renders
        then: The history lists each entry, oldest first, with action, time, detail and 'actor · role' (or 'System').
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
        - path: src/components/PageState.tsx
          symbols:
            - PageError
            - PageLoading
        - path: src/format.ts
          symbols:
            - formatDate
            - formatDateTime
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B17
    description: On the review page, only Operations sees the 'Approve and open account' button, and only while the application waits. Other roles see a locked note.
    criteria:
      - given: A SUBMITTED application and the user acts as Operations
        when: They open the page
        then: The 'Open this account?' card shows an enabled 'Approve and open account' button.
      - given: A SUBMITTED application and the user acts as Advisor or Supervising Principal
        when: They open the page
        then: The card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no button.
      - given: An APPROVED application
        when: The page renders
        then: The approval card is not shown.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B18
    description: After Operations approves, the review page updates in place with a toast, a success notice and a link to the new client.
    criteria:
      - given: Operations presses 'Approve and open account'
        when: The approval succeeds
        then: A toast 'Application <id> approved' shows. The badge becomes 'Account opened'. A notice 'Account <number> is open.' links to 'View client <clientId>'.
      - given: The notice link is followed
        when: The client page opens
        then: It shows the applicant's address as the effective address.
      - given: The approval request fails
        when: The button was pressed
        then: An error notice shows the server message, and the button is enabled again.
      - given: The request is in progress
        when: The button is pressed
        then: The button is disabled and marked busy.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/components/Toast.tsx
          symbols:
            - ToastProvider
            - useToast
            - LIFETIME_MS
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/Icon.tsx
          symbols:
            - SuccessMark
        - path: src/api/useResource.ts
          symbols:
            - useResource
        - path: src/api/client.ts
          symbols:
            - api
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B19
    description: API failures use one error shape. Domain errors map to 400, 403, 404 and 409, and unexpected errors return a generic 500.
    criteria:
      - given: A domain error is thrown
        when: The API answers
        then: "The body is { error: { code, message, fields? } } with status 400 for VALIDATION, 403 for FORBIDDEN, 404 for NOT_FOUND and 409 for CONFLICT."
      - given: An unexpected error is thrown
        when: The API answers
        then: The response is 500 with code INTERNAL and 'Something went wrong. Try again.'
      - given: No route matches
        when: The API is called
        then: The response is 404 'No such API route.'
      - given: A failed call from the browser
        when: The client reads the response
        then: It throws an ApiError carrying the message, status and per-field messages.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - errorResponse
            - STATUS
            - createApi
            - ApiResponse
        - path: src/api/client.ts
          symbols:
            - ApiError
            - api
        - path: src/api/contract.ts
          symbols:
            - ApiErrorBody
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
      tests:
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
        - path: server/api.test.ts
          name: rejects an under-age applicant
    provenance: inferred
---

# Account opening

An advisor submits a new-account application. The server checks its fields and that the applicant is at least 18. Operations reviews and approves it, which opens the account and adds the applicant as a client. Users can list, filter and open applications.

## Purpose

Advisors use it to onboard a new client with the client present. Operations uses it to review and approve those applications, so the account opens and the applicant appears under Clients. Everyone else can see where each application stands.

## Behaviors

### CAP-ACCOUNT-B01: The system checks every application field and returns one message per invalid field, keyed by a dotted path such as applicant.address.postalCode.

- **Given** An application with a bad email, an empty ZIP code and no account type, **when** It is validated, **then** The system rejects it with a VALIDATION error. The field errors are applicant.email, applicant.address.postalCode and accountType, in that order..
- **Given** A complete, valid application, **when** It is validated, **then** The system accepts it and returns the parsed application..
- **Given** An application where first name, last name, date of birth, email, phone or address is missing or invalid, or account type, investment objective or risk tolerance is not chosen, **when** It is validated, **then** Each problem field gets a message such as 'Enter the first name', 'Enter the date of birth', 'Choose an account type', 'Choose an investment objective' or 'Choose a risk tolerance'. Only the first issue per field is kept..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `src/domain/accountOpening.test.ts`: "accepts a complete application"; `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-B02: The system rejects an applicant under 18 and reports the age error together with any other field errors.

- **Given** A valid application whose date of birth makes the applicant 17, **when** It is validated or submitted through the API, **then** The system rejects it with status 400 and applicant.dateOfBirth says 'The applicant must be at least 18 years old'..
- **Given** An under-age applicant and an empty account type, **when** The application is validated, **then** The errors include both applicant.dateOfBirth and accountType..
- **Given** A date of birth exactly 18 years before today, and one a day later, **when** Age is calculated in whole years using UTC dates, **then** The first gives 18 and the second gives 17..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B03: The system rejects a phone number that is not 7 to 20 allowed characters or has fewer than 7 digits.

- **Given** A phone value of '-------', **when** The application is validated, **then** applicant.phone is 'Enter a valid phone number'..
- **Given** A phone like '(212) 555-0148', **when** The application is validated, **then** The phone is accepted..

Code: `src/domain/accountOpening.ts` (`phoneSchema`, `applicationSchema`)

Tests: `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"

### CAP-ACCOUNT-B04: The system validates the applicant's residential address as a US address: street, city, a known state and a 5-digit ZIP code. It upper-cases the state.

- **Given** An applicant address with an empty ZIP code, **when** The application is validated, **then** applicant.address.postalCode is reported as an error..
- **Given** An address with state 'ma' in lower case, **when** It is parsed, **then** The state is stored as 'MA'..
- **Given** A ZIP code that is not 5 digits, or a state that is not a US state, **when** The application is validated, **then** The messages are 'Enter a 5-digit ZIP code' and 'Choose a US state'..

Code: `src/domain/address.ts` (`addressSchema`, `US_STATES`, `formatAddress`), `src/domain/accountOpening.ts` (`applicationSchema`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`)

Tests: `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"

### CAP-ACCOUNT-B05: An advisor submits an application. The system stores it with status SUBMITTED, the next APP-n ID, the submitter's name and time, and a first history entry.

- **Given** The acting user is an Advisor and the application is valid, **when** They POST /api/applications, **then** The system responds 201 with the application. Its status is SUBMITTED and its ID is the next APP number (APP-2 on seed data)..
- **Given** A submitted application, **when** Its history is read, **then** It has one 'Application submitted' entry whose detail reads '<account type label> for <first> <last>.'. submittedBy is the advisor's name..
- **Given** An invalid application, **when** It is submitted, **then** The system responds 400 with field errors and stores nothing..

Code: `src/domain/accountOpening.ts` (`submitApplication`, `validateApplication`), `server/api.ts` (`createApi`, `readActor`, `parse`), `src/domain/types.ts` (`AccountApplication`, `AccountApplicationInput`, `AccountApplicationStatus`, `AuditEvent`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B06: Only an Advisor can submit an application. The role is checked before the application is validated.

- **Given** The actor's role is Supervising Principal or Operations, **when** They submit an application, **then** The system responds 403 FORBIDDEN with 'You need the Advisor role to submit an account application.' and stores nothing..
- **Given** An actor with a missing name or an unknown role, **when** They submit an application, **then** The system responds 400 VALIDATION..

Code: `server/api.ts` (`createApi`, `readActor`, `actorSchema`, `actorBodySchema`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`, `DEMO_USERS`)

Tests: none yet

### CAP-ACCOUNT-B07: Operations approves a submitted application. The application becomes APPROVED, the account is opened, and the applicant becomes a client.

- **Given** A SUBMITTED application and the acting user is Operations, **when** They POST /api/applications/:id/approve, **then** The system responds 200. The application is APPROVED with a clientId and accountNumber, and a new client is returned in the same response..
- **Given** Seed counters that give C-1005 and WS-400105 next, **when** The approval succeeds, **then** The client is C-1005 named '<first> <last>'. The client takes the applicant's email, the application's account type and the applicant's address as its effective address. The account number is WS-400105. The open time is the approval time..
- **Given** An approved application, **when** GET /api/clients/:clientId is called, **then** The new client is found (200)..
- **Given** An approved application, **when** Its history is read, **then** A new 'Approved' entry says 'Account <number> opened for client <id>.'. Earlier entries are kept..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ApproveApplicationResponse`), `src/domain/types.ts` (`Client`, `Db`)

Tests: `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B08: Only Operations can approve an application, and only while it is waiting.

- **Given** A SUBMITTED application and the actor is an Advisor, **when** They approve it, **then** The system responds 403 with 'You need the Operations role to approve an account application.' and the application is unchanged..
- **Given** An application that is already APPROVED, **when** Operations approves it again, **then** The system responds 409 CONFLICT with 'This application is not waiting for approval.' and creates no second client..
- **Given** An application ID that does not exist, **when** An approval is sent, **then** The system responds 404 'Application not found.'.

Code: `src/domain/accountOpening.ts` (`approveApplication`, `isPendingApplication`, `canApproveApplication`, `APPLICATION_APPROVER`), `src/domain/roles.ts` (`requireRole`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `server/api.test.ts`: "refuses to approve the same application twice (409)"

### CAP-ACCOUNT-B09: The system lists applications newest first and returns one application by ID.

- **Given** Several applications are stored, **when** GET /api/applications is called, **then** The system responds 200 with { applications } in reverse order of creation..
- **Given** An existing application ID, **when** GET /api/applications/:id is called, **then** The system responds 200 with { application }..
- **Given** An unknown application ID, **when** GET /api/applications/:id is called, **then** The system responds 404 NOT_FOUND..

Code: `server/api.ts` (`createApi`), `src/api/contract.ts` (`ApplicationsResponse`, `ApplicationResponse`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B10: The Account opening page shows a summary of counts and a table of applications. The header line says how many applications wait for Operations approval.

- **Given** Two applications are waiting for approval, **when** The user opens /applications, **then** The subtitle reads '2 applications need Operations approval. The account opens once it is approved.' When none wait, it reads 'No applications are waiting for approval.'.
- **Given** Applications are loaded, **when** The page renders, **then** The summary shows Applications (total), In Operations review (SUBMITTED count) and Opened (the rest). The review note is 'Waiting for you' for Operations, 'With Operations' for other roles and 'Nothing is waiting' at zero..
- **Given** Applications are loaded, **when** The table renders, **then** Each row shows the applicant's name and email, application ID, account type, submitted time with 'by <name>' and a status badge. Waiting rows are marked as needing a person..
- **Given** The list request fails, **when** The page renders, **then** An error notice shows the message. While loading, a loading placeholder shows..
- **Given** There are no applications, **when** The page renders, **then** An empty state reads 'No applications yet'..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/PageState.tsx` (`EmptyState`, `ListLoading`), `src/components/Notice.tsx` (`Notice`), `src/components/Avatar.tsx` (`Avatar`), `src/api/useResource.ts` (`useResource`), `src/format.ts` (`formatDateTime`)

Tests: none yet

### CAP-ACCOUNT-B11: Users filter the loaded applications by search text and by an 'In review' switch.

- **Given** The list is loaded, **when** The user types words into 'Filter applications', **then** Only applications where every word appears in the first name, last name, ID, email or account type label remain. The match ignores case. The count reads 'N of M applications'..
- **Given** The list is loaded, **when** The user turns on 'In review', **then** Only SUBMITTED applications remain. The button shows the waiting count..
- **Given** The filter matches nothing, **when** The table would be empty, **then** An empty state reads 'No applications match', or 'Nothing in review' when only the switch is on. 'Show all applications' clears both filters and focuses the search box..
- **Given** A search text is present, **when** The user presses the 'Clear search' button, **then** The text is cleared and the search box gets focus..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B12: Clicking an application row, or its name link, opens that application. A click on a control inside the row, a modified click, or a click while text is selected does not open it.

- **Given** The applications table is shown, **when** The user clicks a row (not on a link or button), **then** The app navigates to /applications/<id>..
- **Given** The table is shown, **when** The user clicks with Cmd, Ctrl, Shift or Alt, or with a non-primary button, or has text selected, **then** The row does not navigate..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-ACCOUNT-B13: Only an Advisor sees the 'Start new application' button on the Account opening page.

- **Given** The user acts as Advisor, **when** They open /applications, **then** 'Start new application' links to /applications/new, in the header and in the empty state..
- **Given** The user acts as Supervising Principal or Operations, **when** They open /applications, **then** No 'Start new application' button is shown..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: none yet

### CAP-ACCOUNT-B14: The new application form collects applicant, address and account details. It shows server field errors next to the matching fields and moves focus to the first one.

- **Given** The user acts as Advisor, **when** They fill in every field and press 'Submit application', **then** The app shows a toast 'Application <id> submitted' and opens /applications/<id>, where the applicant's name and 'Awaiting approval' are shown..
- **Given** The form has invalid or empty fields, **when** The user submits, **then** The server's messages show under the matching fields (for example under 'Account type' or 'ZIP code'). A general error notice shows, the first invalid field gets focus, and no application is created..
- **Given** A request is in progress, **when** The form is busy, **then** 'Submit application' is disabled..
- **Given** The form is shown, **when** The user presses Cancel, **then** The app goes to /applications..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`), `src/api/client.ts` (`api`, `ApiError`), `src/domain/types.ts` (`AccountApplicationDraft`, `Applicant`, `FieldErrors`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ACCOUNT-B15: The new application page is locked for roles other than Advisor.

- **Given** The user acts as Supervising Principal or Operations, **when** They open /applications/new, **then** The page shows 'Only an Advisor can start an application' with 'Switch to Advisor in the top bar.' and a 'Back to account opening' link. No form is shown..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`)

Tests: none yet

### CAP-ACCOUNT-B16: The application review page shows the submission details, a status badge, a progress track and the history.

- **Given** An existing application, **when** The user opens /applications/:id, **then** The page shows the applicant's name, application ID, submitted by, submitted time, the account number once opened, a status badge ('Awaiting approval' or 'Account opened'), and the Applicant and Account cards (date of birth, email, phone, residential address, account type, investment objective, risk tolerance)..
- **Given** A SUBMITTED application, **when** The progress track is shown, **then** 'Submitted' is done, 'Operations review' is current, and 'Account open' is upcoming with 'After approval'. The review caption is 'Needs you' for Operations and 'Waiting for approval' for others..
- **Given** An APPROVED application, **when** The progress track is shown, **then** All three steps are done. The approver's name and the approval time are shown as captions..
- **Given** The application ID does not exist, **when** The page loads, **then** An error notice with a 'Back to account opening' link shows. While loading, a loading placeholder shows..
- **Given** An application with history, **when** The page renders, **then** The history lists each entry, oldest first, with action, time, detail and 'actor · role' (or 'System')..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/Steps.tsx` (`Steps`, `Step`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`), `src/components/PageState.tsx` (`PageError`, `PageLoading`), `src/format.ts` (`formatDate`, `formatDateTime`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B17: On the review page, only Operations sees the 'Approve and open account' button, and only while the application waits. Other roles see a locked note.

- **Given** A SUBMITTED application and the user acts as Operations, **when** They open the page, **then** The 'Open this account?' card shows an enabled 'Approve and open account' button..
- **Given** A SUBMITTED application and the user acts as Advisor or Supervising Principal, **when** They open the page, **then** The card shows 'Waiting for Operations. Switch role in the top bar to approve.' and no button..
- **Given** An APPROVED application, **when** The page renders, **then** The approval card is not shown..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B18: After Operations approves, the review page updates in place with a toast, a success notice and a link to the new client.

- **Given** Operations presses 'Approve and open account', **when** The approval succeeds, **then** A toast 'Application <id> approved' shows. The badge becomes 'Account opened'. A notice 'Account <number> is open.' links to 'View client <clientId>'..
- **Given** The notice link is followed, **when** The client page opens, **then** It shows the applicant's address as the effective address..
- **Given** The approval request fails, **when** The button was pressed, **then** An error notice shows the server message, and the button is enabled again..
- **Given** The request is in progress, **when** The button is pressed, **then** The button is disabled and marked busy..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`, `LIFETIME_MS`), `src/components/Notice.tsx` (`Notice`), `src/components/Icon.tsx` (`SuccessMark`), `src/api/useResource.ts` (`useResource`), `src/api/client.ts` (`api`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B19: API failures use one error shape. Domain errors map to 400, 403, 404 and 409, and unexpected errors return a generic 500.

- **Given** A domain error is thrown, **when** The API answers, **then** The body is { error: { code, message, fields? } } with status 400 for VALIDATION, 403 for FORBIDDEN, 404 for NOT_FOUND and 409 for CONFLICT..
- **Given** An unexpected error is thrown, **when** The API answers, **then** The response is 500 with code INTERNAL and 'Something went wrong. Try again.'.
- **Given** No route matches, **when** The API is called, **then** The response is 404 'No such API route.'.
- **Given** A failed call from the browser, **when** The client reads the response, **then** It throws an ApiError carrying the message, status and per-field messages..

Code: `server/api.ts` (`errorResponse`, `STATUS`, `createApi`, `ApiResponse`), `src/api/client.ts` (`ApiError`, `api`), `src/api/contract.ts` (`ApiErrorBody`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `server/api.test.ts`: "refuses to approve the same application twice (409)"; `server/api.test.ts`: "rejects an under-age applicant"

## Business rules

- An applicant must be at least 18 years old (MINIMUM_AGE). Age is counted in whole years from the UTC date.
- Only an Advisor can submit an application. Only Operations can approve one (APPLICATION_APPROVER).
- An application is pending only while its status is SUBMITTED. Approving an application that is not pending is a CONFLICT.
- Approving opens the account and creates a client from the applicant. The new client's name is '<first> <last>', and the applicant's email, address and the application's account type carry over.
- IDs are sequential and come from stored counters: APP-n for applications, C-n for clients and WS-n for account numbers. The client and account counters only move on a successful approval.
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- First and last name are required (at most 50 characters each). The date of birth must be a valid ISO date. The email must be a valid address. The phone must be 7 to 20 characters of digits, +, (, ), - or spaces, with at least 7 digits.
- The applicant address needs a street (at most 100 characters), a city (at most 60), a US state and a 5-digit ZIP code. The state is upper-cased.
- Field errors are keyed by dotted path. Only the first message per path is kept.
- Every submission and approval appends an entry to the application's history. Past entries are never changed.
- An empty select on the form is sent as an empty string, so the server reports it as a missing choice.
- Orange 'needs a person' styling marks SUBMITTED applications and the approval card. Green marks an opened account.

## Workflows

### Submit and approve an application

1. An Advisor opens Account opening and presses 'Start new application'.
2. The advisor fills in applicant details, residential address, account type, investment objective and risk tolerance.
3. The advisor presses 'Submit application'. The server checks the role, then validates the fields and the age.
4. On success the application is stored as SUBMITTED. A toast shows and the review page opens with 'Awaiting approval'.
5. Operations opens the application and presses 'Approve and open account'.
6. The server creates the client and account number and marks the application APPROVED. The page shows 'Account opened' and a link to the new client.

### Fix a rejected submission

1. The advisor submits the form with a missing or invalid field.
2. The server answers 400 with field errors.
3. The form shows each message next to its field, and focus moves to the first invalid field.
4. The advisor corrects the fields and submits again.

### Find an application

1. The user opens Account opening.
2. The user types in 'Filter applications' or turns on 'In review'.
3. The table narrows to matching rows.
4. The user clicks a row or the applicant's name to open the review page.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists applications, newest first, as { applications }. |
| GET | `/api/applications/:id` | Returns one application as { application }, or 404. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Responds 201 with { application }, 400 with field errors, or 403. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Opens the account and creates the client. Responds 200 with { application, client }, 403, 404, or 409 if the application is already approved. |

## Security

- There is no login. The actor (name and role) comes from the request body, and the 'Acting as' picker in the UI chooses it. Role checks are not authentication, and any caller can claim any role.
- The server enforces the roles. Submitting needs ADVISOR and approving needs OPERATIONS (requireRole). The UI hides the controls as a convenience only.
- The actor is validated: a name of 1 to 80 characters and a role that is one of the known roles. Otherwise the answer is 400.
- On submit, the role is checked before the application is validated, so a wrong role gets 403 even with an invalid body.
- On approve, the application is looked up first (404), then the role is checked (403), then the status is checked (409).
- Unexpected server errors return a generic message, and the details are only logged on the server.

## Known issues

- TODO-VERIFY: No test covers a non-Advisor submitting an application (403), approving an unknown application ID (404), or the GET /api/applications/:id 404 case.
- No UI test covers the list page, its filters, the locked states for other roles, or the form's field errors for applications.
- The actor name written into history and 'submittedBy' is taken from the request body and cannot be verified.
- Nothing prevents duplicate applications for the same person, or a client with the same email as an existing client.
- The application's phone, date of birth, investment objective and risk tolerance are not copied to the client record. They stay on the application only.
- The approve response includes the new client, but the review page keeps only the application.
- The Applications list loads once per page visit and does not refresh on its own. The filter works only on the loaded rows.
- The ID helper in server/api.ts is called pad but does not pad. IDs are plain numbers such as APP-2.
- The 'In review' switch and the summary treat every non-SUBMITTED application as opened. This holds only while SUBMITTED and APPROVED are the only statuses.
- There is no way to reject, edit or withdraw an application.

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
