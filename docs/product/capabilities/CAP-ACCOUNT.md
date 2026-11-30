---
id: CAP-ACCOUNT
title: Account opening
description: An advisor submits a new-account application. The system validates it, including a minimum applicant age of 18. Operations reviews and approves it, which opens the account and creates the client. Users can list, filter and open applications.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/api/contract.ts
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
    description: An advisor submits a new-account application. The system saves it as SUBMITTED with the next APP-n ID, confirms with a toast, and opens the application's page.
    criteria:
      - given: I am acting as Advisor and I have filled in every field of the form on /applications/new correctly
        when: I click "Submit application"
        then: The application is saved with status SUBMITTED (shown as "Awaiting approval"). The browser goes to /applications/APP-2 for the first new application after the seed, and the applicant's name is the page heading.
      - given: An application was just submitted
        when: I look at its history
        then: It has one entry, "Application submitted", with the account type label and the applicant's name, and the submitting advisor's name and role.
      - given: A submit is in progress
        when: I look at the submit button
        then: The button is disabled and marked busy.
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
        - path: server/api.ts
          symbols:
            - createApi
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
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
  - id: CAP-ACCOUNT-B02
    description: The system validates the application and returns one message per invalid field. The form shows each message next to its field and moves focus to the first field with an error. Nothing is saved when any field is invalid.
    criteria:
      - given: An application has an invalid email, an empty ZIP code and no account type
        when: It is submitted
        then: The response is 400 VALIDATION with field errors for applicant.email, applicant.address.postalCode and accountType, in that order, and nothing is stored.
      - given: The form is submitted with errors
        when: The response arrives
        then: Each message appears under its field, the fields are marked invalid, a general error notice is shown, and focus moves to the first invalid field.
      - given: Account type, investment objective or risk tolerance is left on "Choose…"
        when: I submit
        then: The server reports "Choose an account type", "Choose an investment objective" or "Choose a risk tolerance" for the empty select.
      - given: A required first or last name is empty, or the date of birth is not a valid date
        when: I submit
        then: The messages are "Enter the first name", "Enter the last name" and "Enter the date of birth".
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - applicationSchema
            - validateApplication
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
      tests:
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
    provenance: inferred
  - id: CAP-ACCOUNT-B03
    description: The system rejects an applicant under 18. Age is counted in whole years on the server's date, and the error is reported together with any other field errors.
    criteria:
      - given: An applicant's date of birth makes them 17 on the server's current date
        when: The application is submitted
        then: The response is 400 and applicant.dateOfBirth says "The applicant must be at least 18 years old".
      - given: An applicant turns 18 on the current date
        when: The age is calculated
        then: The age is 18 and the date of birth is accepted. The day before the 18th birthday gives 17.
      - given: An applicant is under 18 and another field is also invalid
        when: The application is submitted
        then: Both the date-of-birth error and the other field error are returned in the same response.
      - given: I am filling in the form
        when: I look at the Date of birth field
        then: A hint says the applicant must be at least 18 years old.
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
  - id: CAP-ACCOUNT-B04
    description: The system validates the applicant's contact details and residential address. Email must be a valid address, the phone number needs at least 7 digits, and the address needs a street, a city, a US state and a 5-digit ZIP code. The state is upper-cased.
    criteria:
      - given: A phone number contains no digits, such as "-------"
        when: The application is submitted
        then: applicant.phone is "Enter a valid phone number".
      - given: An email is not a valid address
        when: The application is submitted
        then: applicant.email is "Enter a valid email address".
      - given: The address has an unknown state or a ZIP code that is not 5 digits
        when: The application is submitted
        then: The errors are "Choose a US state" and "Enter a 5-digit ZIP code" under applicant.address.state and applicant.address.postalCode.
      - given: The address state is given in lower case, such as "ny"
        when: The address is validated
        then: The state is stored as "NY".
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - emailSchema
            - phoneSchema
            - applicationSchema
        - path: src/domain/address.ts
          symbols:
            - addressSchema
            - US_STATES
        - path: src/components/AddressFields.tsx
          symbols:
            - AddressFields
            - EMPTY_ADDRESS
      tests:
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
        - path: src/domain/address.test.ts
          name: accepts a US address and upper-cases the state
        - path: src/domain/address.test.ts
          name: rejects an unknown state and a non 5-digit ZIP
    provenance: inferred
  - id: CAP-ACCOUNT-B05
    description: Only an Advisor can submit an application. For other roles the form page shows a locked message, and the API answers 403 before it checks the other fields.
    criteria:
      - given: I am acting as Supervising Principal or Operations
        when: I open /applications/new
        then: I see "Only an Advisor can start an application", "Switch to Advisor in the top bar." and a "Back to account opening" link. There is no form.
      - given: A POST to /api/applications has a non-Advisor actor
        when: The server handles it
        then: The response is 403 FORBIDDEN with "You need the Advisor role to submit an account application." and nothing is saved.
      - given: I am acting as Advisor
        when: I open the Account opening list
        then: I see a "Start new application" button that goes to /applications/new. Other roles do not see it on the page header.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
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
            - readActor
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B06
    description: Operations approves a submitted application. The system opens the account, creates a client from the applicant with the next client ID and account number, and marks the application APPROVED.
    criteria:
      - given: I am acting as Operations and application APP-1 is waiting for approval
        when: I click "Approve and open account"
        then: The application status becomes APPROVED ("Account opened"), a toast says "Application APP-1 approved", and a notice shows the account number with a "View client C-1005" link.
      - given: An application for Grace Hopper is approved as the first approval after the seed
        when: The server handles the approval
        then: The response has clientId C-1005, accountNumber WS-400105, and a client named "Grace Hopper". GET /api/clients/C-1005 then returns 200.
      - given: An application is approved
        when: The client is created
        then: The client takes the applicant's name, email and address, uses the application's account type, and has openedAt set to the approval time. The address becomes the effective mailing address.
      - given: An application was approved
        when: I open the new client's page
        then: The effective address matches the application's residential address.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - APPLICATION_APPROVER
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
            - ApplicationResponse
        - path: src/domain/types.ts
          symbols:
            - AccountApplication
            - Client
            - Db
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
    provenance: inferred
  - id: CAP-ACCOUNT-B07
    description: The system limits approval to Operations and to applications still waiting. A repeat approval is refused with a conflict, an approval by another role is refused as forbidden, and an unknown application ID returns not found.
    criteria:
      - given: An application is already APPROVED
        when: Operations approves it again
        then: The response is 409 CONFLICT with "This application is not waiting for approval." and no second client is created.
      - given: An actor who is not Operations tries to approve
        when: The approval is requested
        then: The response is 403 with "You need the Operations role to approve an account application."
      - given: An application ID does not exist
        when: Someone approves or opens it
        then: The response is 404 "Application not found." and the page shows an error notice with a "Back to account opening" button.
      - given: The approval fails on the server
        when: I click the approve button
        then: An error notice with the server message appears under the button and the button is enabled again.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - approveApplication
            - isPendingApplication
            - canApproveApplication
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
        - path: src/components/PageState.tsx
          symbols:
            - PageError
      tests:
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ACCOUNT-B08
    description: The application page shows the approval panel only while the application is waiting. Operations sees the approve button, and other roles see a locked note.
    criteria:
      - given: An application is SUBMITTED and I am acting as Operations
        when: I open its page
        then: I see the card "Open this account?" with the button "Approve and open account", and the "Operations review" step says "Needs you".
      - given: An application is SUBMITTED and I am acting as Advisor or Supervising Principal
        when: I open its page
        then: I see "Waiting for Operations. Switch role in the top bar to approve." instead of the button, and the review step says "Waiting for approval".
      - given: An application is APPROVED
        when: I open its page
        then: The approval card is not shown, and all three steps (Submitted, Operations review, Account open) are done.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
            - applicationSteps
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
        - path: src/components/PageState.tsx
          symbols:
            - Locked
        - path: src/components/Steps.tsx
          symbols:
            - Steps
            - Step
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B09
    description: "The application page shows what was submitted: applicant details, account choices, status badge, progress steps and the history of the application."
    criteria:
      - given: An application exists
        when: I open /applications/:id
        then: I see the applicant's name as the heading, the application ID, who submitted it and when, a status badge, an Applicant card (name, date of birth, email, phone, residential address) and an Account card (account type, investment objective, risk tolerance, shown as labels).
      - given: An application is APPROVED
        when: I open its page
        then: The facts show the account number and a success notice "Account … is open." links to the client. The history lists "Approved" with the text "Account <number> opened for client <id>.".
      - given: An application is waiting
        when: I open its page
        then: The badge reads "Awaiting approval", and the page text says Operations still has to approve.
      - given: The page is loading
        when: The application has not arrived yet
        then: A loading placeholder labelled "Loading application…" is shown.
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
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/Notice.tsx
          symbols:
            - Notice
        - path: src/components/PageState.tsx
          symbols:
            - PageLoading
            - PageError
        - path: src/domain/accountOpening.ts
          symbols:
            - ACCOUNT_TYPE_LABELS
            - OBJECTIVE_LABELS
            - RISK_LABELS
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ACCOUNT-B10
    description: The Account opening list shows all applications, newest first, with a summary of totals, applications in Operations review and opened accounts. The header text says how many are waiting.
    criteria:
      - given: Two applications exist and one is SUBMITTED
        when: I open /applications
        then: The summary shows Applications 2, In Operations review 1 and Opened 1. The subtitle says "1 application needs Operations approval." and the table lists them newest first.
      - given: No application is waiting
        when: I open the list
        then: The subtitle reads "No applications are waiting for approval." and the review count stays at zero without the attention style.
      - given: An application is waiting and I am acting as Operations
        when: I look at the "In Operations review" figure
        then: The note reads "Waiting for you". For other roles it reads "With Operations".
      - given: There are no applications
        when: I open the list
        then: I see "No applications yet" with an inbox icon. An Advisor also sees a "Start new application" button.
      - given: The list is loading or fails to load
        when: I open the page
        then: A loading placeholder is shown, or an error notice with the server message.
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
        - path: src/components/PageState.tsx
          symbols:
            - EmptyState
            - ListLoading
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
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
    description: Users can narrow the applications list. They can search by applicant name, ID, email or account type, and they can switch to show only applications in review. The search runs on the rows already loaded.
    criteria:
      - given: The list is shown
        when: I type words into "Filter applications"
        then: Only rows that contain every word in the name, application ID, email or account type label remain, case-insensitively, and the count reads "N of M applications".
      - given: The list is shown
        when: I press "In review"
        then: Only SUBMITTED applications remain. The button shows the number waiting, and "All" brings every row back.
      - given: My filter matches nothing
        when: The list is filtered
        then: I see "No applications match", or "Nothing in review" when only the switch is on. A "Show all applications" button clears both filters and focuses the search box.
      - given: The search box has text
        when: I click the "Clear search" (×) button
        then: The search text is emptied and the box gets focus.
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
    description: A user opens an application from the list by clicking its name link or anywhere on the row. Rows waiting for a person are marked.
    criteria:
      - given: The list is shown
        when: I click an empty part of a row
        then: The browser goes to /applications/<id>.
      - given: The list is shown
        when: I click the name link, or hold Cmd/Ctrl/Shift/Alt, use a non-primary mouse button, or have text selected
        then: The row click handler does nothing extra. The link or browser handles the click.
      - given: An application is SUBMITTED
        when: I look at its row
        then: The row has the needs-person style and an "Awaiting approval" badge. Approved rows show "Account opened".
    evidence:
      code:
        - path: src/components/openRow.ts
          symbols:
            - openRow
            - INTERACTIVE
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
        - path: src/components/StatusBadge.tsx
          symbols:
            - StatusBadge
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-B13
    description: The API returns the list of applications newest first, or a single application by ID. Unknown routes and IDs return a JSON error.
    criteria:
      - given: Applications exist
        when: A client calls GET /api/applications
        then: The response is 200 with { applications } in reverse creation order.
      - given: An application ID exists
        when: A client calls GET /api/applications/:id
        then: The response is 200 with { application }. An unknown ID returns 404 NOT_FOUND.
      - given: Any API error occurs
        when: The response is built
        then: 'The body is { error: { code, message, fields? } } with status 400, 403, 404 or 409 by error code. An unexpected failure returns 500 INTERNAL "Something went wrong. Try again."'
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
            - ApiResponse
        - path: src/api/contract.ts
          symbols:
            - ApplicationsResponse
            - ApplicationResponse
            - ApiErrorBody
        - path: src/api/client.ts
          symbols:
            - api
            - ApiError
            - request
      tests:
        - path: server/api.test.ts
          name: creates the data file once when the first requests arrive together
    provenance: inferred
  - id: CAP-ACCOUNT-B14
    description: Each submission and approval appends an audit entry to the application's history, and earlier entries are never changed. The history is shown oldest first.
    criteria:
      - given: An application is submitted and then approved
        when: I view its history
        then: I see "Application submitted" followed by "Approved". Each entry shows the date and time, the detail text, the actor's name and role.
      - given: A history entry was made by the system
        when: It is displayed
        then: The actor line shows "System" without a role.
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - approveApplication
        - path: src/components/History.tsx
          symbols:
            - History
        - path: src/domain/types.ts
          symbols:
            - AuditEvent
            - AccountApplication
      tests: []
    provenance: inferred
---

# Account opening

An advisor submits a new-account application. The system validates it, including a minimum applicant age of 18. Operations reviews and approves it, which opens the account and creates the client. Users can list, filter and open applications.

## Purpose

Advisors use it to onboard a new client with the client present. Operations uses it to review submitted applications and open the accounts. Everyone can see where each application stands.

## Behaviors

### CAP-ACCOUNT-B01: An advisor submits a new-account application. The system saves it as SUBMITTED with the next APP-n ID, confirms with a toast, and opens the application's page.

- **Given** I am acting as Advisor and I have filled in every field of the form on /applications/new correctly, **when** I click "Submit application", **then** The application is saved with status SUBMITTED (shown as "Awaiting approval"). The browser goes to /applications/APP-2 for the first new application after the seed, and the applicant's name is the page heading..
- **Given** An application was just submitted, **when** I look at its history, **then** It has one entry, "Application submitted", with the account type label and the applicant's name, and the submitting advisor's name and role..
- **Given** A submit is in progress, **when** I look at the submit button, **then** The button is disabled and marked busy..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`, `EMPTY_APPLICANT`), `src/domain/accountOpening.ts` (`submitApplication`, `ACCOUNT_TYPE_LABELS`), `server/api.ts` (`createApi`), `src/api/client.ts` (`api`, `request`), `src/components/Toast.tsx` (`ToastProvider`, `useToast`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"; `src/domain/accountOpening.test.ts`: "submits for Operations review"

### CAP-ACCOUNT-B02: The system validates the application and returns one message per invalid field. The form shows each message next to its field and moves focus to the first field with an error. Nothing is saved when any field is invalid.

- **Given** An application has an invalid email, an empty ZIP code and no account type, **when** It is submitted, **then** The response is 400 VALIDATION with field errors for applicant.email, applicant.address.postalCode and accountType, in that order, and nothing is stored..
- **Given** The form is submitted with errors, **when** The response arrives, **then** Each message appears under its field, the fields are marked invalid, a general error notice is shown, and focus moves to the first invalid field..
- **Given** Account type, investment objective or risk tolerance is left on "Choose…", **when** I submit, **then** The server reports "Choose an account type", "Choose an investment objective" or "Choose a risk tolerance" for the empty select..
- **Given** A required first or last name is empty, or the date of birth is not a valid date, **when** I submit, **then** The messages are "Enter the first name", "Enter the last name" and "Enter the date of birth"..

Code: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `phoneSchema`, `OBJECTIVE_LABELS`, `RISK_LABELS`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `src/components/Field.tsx` (`Field`, `Select`, `describedBy`, `useFocusFirstError`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/api/client.ts` (`ApiError`)

Tests: `src/domain/accountOpening.test.ts`: "reports each missing or invalid field"; `src/domain/accountOpening.test.ts`: "accepts a complete application"

### CAP-ACCOUNT-B03: The system rejects an applicant under 18. Age is counted in whole years on the server's date, and the error is reported together with any other field errors.

- **Given** An applicant's date of birth makes them 17 on the server's current date, **when** The application is submitted, **then** The response is 400 and applicant.dateOfBirth says "The applicant must be at least 18 years old"..
- **Given** An applicant turns 18 on the current date, **when** The age is calculated, **then** The age is 18 and the date of birth is accepted. The day before the 18th birthday gives 17..
- **Given** An applicant is under 18 and another field is also invalid, **when** The application is submitted, **then** Both the date-of-birth error and the other field error are returned in the same response..
- **Given** I am filling in the form, **when** I look at the Date of birth field, **then** A hint says the applicant must be at least 18 years old..

Code: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "requires the applicant to be at least 18"; `src/domain/accountOpening.test.ts`: "reports an under-age applicant together with other field errors"; `src/domain/accountOpening.test.ts`: "counts age in whole years"; `server/api.test.ts`: "rejects an under-age applicant"

### CAP-ACCOUNT-B04: The system validates the applicant's contact details and residential address. Email must be a valid address, the phone number needs at least 7 digits, and the address needs a street, a city, a US state and a 5-digit ZIP code. The state is upper-cased.

- **Given** A phone number contains no digits, such as "-------", **when** The application is submitted, **then** applicant.phone is "Enter a valid phone number"..
- **Given** An email is not a valid address, **when** The application is submitted, **then** applicant.email is "Enter a valid email address"..
- **Given** The address has an unknown state or a ZIP code that is not 5 digits, **when** The application is submitted, **then** The errors are "Choose a US state" and "Enter a 5-digit ZIP code" under applicant.address.state and applicant.address.postalCode..
- **Given** The address state is given in lower case, such as "ny", **when** The address is validated, **then** The state is stored as "NY"..

Code: `src/domain/accountOpening.ts` (`emailSchema`, `phoneSchema`, `applicationSchema`), `src/domain/address.ts` (`addressSchema`, `US_STATES`), `src/components/AddressFields.tsx` (`AddressFields`, `EMPTY_ADDRESS`)

Tests: `src/domain/accountOpening.test.ts`: "rejects a phone number with no digits"; `src/domain/address.test.ts`: "accepts a US address and upper-cases the state"; `src/domain/address.test.ts`: "rejects an unknown state and a non 5-digit ZIP"

### CAP-ACCOUNT-B05: Only an Advisor can submit an application. For other roles the form page shows a locked message, and the API answers 403 before it checks the other fields.

- **Given** I am acting as Supervising Principal or Operations, **when** I open /applications/new, **then** I see "Only an Advisor can start an application", "Switch to Advisor in the top bar." and a "Back to account opening" link. There is no form..
- **Given** A POST to /api/applications has a non-Advisor actor, **when** The server handles it, **then** The response is 403 FORBIDDEN with "You need the Advisor role to submit an account application." and nothing is saved..
- **Given** I am acting as Advisor, **when** I open the Account opening list, **then** I see a "Start new application" button that goes to /applications/new. Other roles do not see it on the page header..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/domain/accountOpening.ts` (`submitApplication`), `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`, `readActor`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B06: Operations approves a submitted application. The system opens the account, creates a client from the applicant with the next client ID and account number, and marks the application APPROVED.

- **Given** I am acting as Operations and application APP-1 is waiting for approval, **when** I click "Approve and open account", **then** The application status becomes APPROVED ("Account opened"), a toast says "Application APP-1 approved", and a notice shows the account number with a "View client C-1005" link..
- **Given** An application for Grace Hopper is approved as the first approval after the seed, **when** The server handles the approval, **then** The response has clientId C-1005, accountNumber WS-400105, and a client named "Grace Hopper". GET /api/clients/C-1005 then returns 200..
- **Given** An application is approved, **when** The client is created, **then** The client takes the applicant's name, email and address, uses the application's account type, and has openedAt set to the approval time. The address becomes the effective mailing address..
- **Given** An application was approved, **when** I open the new client's page, **then** The effective address matches the application's residential address..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/api/client.ts` (`api`), `src/api/contract.ts` (`ApproveApplicationResponse`, `ApplicationResponse`), `src/domain/types.ts` (`AccountApplication`, `Client`, `Db`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/domain/accountOpening.test.ts`: "opens the account and creates the client when Operations approves"; `server/api.test.ts`: "submits an application and opens the account on Operations approval"

### CAP-ACCOUNT-B07: The system limits approval to Operations and to applications still waiting. A repeat approval is refused with a conflict, an approval by another role is refused as forbidden, and an unknown application ID returns not found.

- **Given** An application is already APPROVED, **when** Operations approves it again, **then** The response is 409 CONFLICT with "This application is not waiting for approval." and no second client is created..
- **Given** An actor who is not Operations tries to approve, **when** The approval is requested, **then** The response is 403 with "You need the Operations role to approve an account application.".
- **Given** An application ID does not exist, **when** Someone approves or opens it, **then** The response is 404 "Application not found." and the page shows an error notice with a "Back to account opening" button..
- **Given** The approval fails on the server, **when** I click the approve button, **then** An error notice with the server message appears under the button and the button is enabled again..

Code: `src/domain/accountOpening.ts` (`approveApplication`, `isPendingApplication`, `canApproveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/components/PageState.tsx` (`PageError`)

Tests: `server/api.test.ts`: "refuses to approve the same application twice (409)"; `src/domain/accountOpening.test.ts`: "refuses to approve an application twice"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ACCOUNT-B08: The application page shows the approval panel only while the application is waiting. Operations sees the approve button, and other roles see a locked note.

- **Given** An application is SUBMITTED and I am acting as Operations, **when** I open its page, **then** I see the card "Open this account?" with the button "Approve and open account", and the "Operations review" step says "Needs you"..
- **Given** An application is SUBMITTED and I am acting as Advisor or Supervising Principal, **when** I open its page, **then** I see "Waiting for Operations. Switch role in the top bar to approve." instead of the button, and the review step says "Waiting for approval"..
- **Given** An application is APPROVED, **when** I open its page, **then** The approval card is not shown, and all three steps (Submitted, Operations review, Account open) are done..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`), `src/components/PageState.tsx` (`Locked`), `src/components/Steps.tsx` (`Steps`, `Step`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B09: The application page shows what was submitted: applicant details, account choices, status badge, progress steps and the history of the application.

- **Given** An application exists, **when** I open /applications/:id, **then** I see the applicant's name as the heading, the application ID, who submitted it and when, a status badge, an Applicant card (name, date of birth, email, phone, residential address) and an Account card (account type, investment objective, risk tolerance, shown as labels)..
- **Given** An application is APPROVED, **when** I open its page, **then** The facts show the account number and a success notice "Account … is open." links to the client. The history lists "Approved" with the text "Account <number> opened for client <id>."..
- **Given** An application is waiting, **when** I open its page, **then** The badge reads "Awaiting approval", and the page text says Operations still has to approve..
- **Given** The page is loading, **when** The application has not arrived yet, **then** A loading placeholder labelled "Loading application…" is shown..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `src/components/History.tsx` (`History`), `src/components/StatusBadge.tsx` (`StatusBadge`, `BADGES`), `src/components/Steps.tsx` (`Steps`), `src/components/Avatar.tsx` (`Avatar`), `src/components/Notice.tsx` (`Notice`), `src/components/PageState.tsx` (`PageLoading`, `PageError`), `src/domain/accountOpening.ts` (`ACCOUNT_TYPE_LABELS`, `OBJECTIVE_LABELS`, `RISK_LABELS`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ACCOUNT-B10: The Account opening list shows all applications, newest first, with a summary of totals, applications in Operations review and opened accounts. The header text says how many are waiting.

- **Given** Two applications exist and one is SUBMITTED, **when** I open /applications, **then** The summary shows Applications 2, In Operations review 1 and Opened 1. The subtitle says "1 application needs Operations approval." and the table lists them newest first..
- **Given** No application is waiting, **when** I open the list, **then** The subtitle reads "No applications are waiting for approval." and the review count stays at zero without the attention style..
- **Given** An application is waiting and I am acting as Operations, **when** I look at the "In Operations review" figure, **then** The note reads "Waiting for you". For other roles it reads "With Operations"..
- **Given** There are no applications, **when** I open the list, **then** I see "No applications yet" with an inbox icon. An Advisor also sees a "Start new application" button..
- **Given** The list is loading or fails to load, **when** I open the page, **then** A loading placeholder is shown, or an error notice with the server message..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`, `loadApplications`), `src/components/Summary.tsx` (`Summary`, `SummaryItem`), `src/components/PageState.tsx` (`EmptyState`, `ListLoading`), `src/components/StatusBadge.tsx` (`StatusBadge`), `server/api.ts` (`createApi`), `src/api/contract.ts` (`ApplicationsResponse`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B11: Users can narrow the applications list. They can search by applicant name, ID, email or account type, and they can switch to show only applications in review. The search runs on the rows already loaded.

- **Given** The list is shown, **when** I type words into "Filter applications", **then** Only rows that contain every word in the name, application ID, email or account type label remain, case-insensitively, and the count reads "N of M applications"..
- **Given** The list is shown, **when** I press "In review", **then** Only SUBMITTED applications remain. The button shows the number waiting, and "All" brings every row back..
- **Given** My filter matches nothing, **when** The list is filtered, **then** I see "No applications match", or "Nothing in review" when only the switch is on. A "Show all applications" button clears both filters and focuses the search box..
- **Given** The search box has text, **when** I click the "Clear search" (×) button, **then** The search text is emptied and the box gets focus..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`, `matchesQuery`), `src/components/PageState.tsx` (`EmptyState`)

Tests: none yet

### CAP-ACCOUNT-B12: A user opens an application from the list by clicking its name link or anywhere on the row. Rows waiting for a person are marked.

- **Given** The list is shown, **when** I click an empty part of a row, **then** The browser goes to /applications/<id>..
- **Given** The list is shown, **when** I click the name link, or hold Cmd/Ctrl/Shift/Alt, use a non-primary mouse button, or have text selected, **then** The row click handler does nothing extra. The link or browser handles the click..
- **Given** An application is SUBMITTED, **when** I look at its row, **then** The row has the needs-person style and an "Awaiting approval" badge. Approved rows show "Account opened"..

Code: `src/components/openRow.ts` (`openRow`, `INTERACTIVE`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/components/Avatar.tsx` (`Avatar`), `src/components/StatusBadge.tsx` (`StatusBadge`)

Tests: none yet

### CAP-ACCOUNT-B13: The API returns the list of applications newest first, or a single application by ID. Unknown routes and IDs return a JSON error.

- **Given** Applications exist, **when** A client calls GET /api/applications, **then** The response is 200 with { applications } in reverse creation order..
- **Given** An application ID exists, **when** A client calls GET /api/applications/:id, **then** The response is 200 with { application }. An unknown ID returns 404 NOT_FOUND..
- **Given** Any API error occurs, **when** The response is built, **then** The body is { error: { code, message, fields? } } with status 400, 403, 404 or 409 by error code. An unexpected failure returns 500 INTERNAL "Something went wrong. Try again.".

Code: `server/api.ts` (`createApi`, `errorResponse`, `STATUS`, `ApiResponse`), `src/api/contract.ts` (`ApplicationsResponse`, `ApplicationResponse`, `ApiErrorBody`), `src/api/client.ts` (`api`, `ApiError`, `request`)

Tests: `server/api.test.ts`: "creates the data file once when the first requests arrive together"

### CAP-ACCOUNT-B14: Each submission and approval appends an audit entry to the application's history, and earlier entries are never changed. The history is shown oldest first.

- **Given** An application is submitted and then approved, **when** I view its history, **then** I see "Application submitted" followed by "Approved". Each entry shows the date and time, the detail text, the actor's name and role..
- **Given** A history entry was made by the system, **when** It is displayed, **then** The actor line shows "System" without a role..

Code: `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`), `src/components/History.tsx` (`History`), `src/domain/types.ts` (`AuditEvent`, `AccountApplication`)

Tests: none yet

## Business rules

- An applicant must be at least 18 years old (MINIMUM_AGE). Age is counted in whole years using the server date in UTC.
- Only the Advisor role can submit an application. Only the Operations role can approve one (APPLICATION_APPROVER).
- An application is SUBMITTED until approved, then APPROVED. An application can be approved only once.
- Approval creates one client per application. The client takes the applicant's name, email, address and account type.
- IDs come from counters in the data file: APP-n for applications, C-n for clients, WS-n for account numbers (the seed continues at C-1005 and WS-400105).
- Account types are Individual brokerage, Traditional IRA and Roth IRA. Investment objectives are Capital preservation, Income, Growth and Speculation. Risk tolerances are Conservative, Moderate and Aggressive.
- First and last names are required and have a maximum of 50 characters. The phone number has 7 to 20 characters from digits, +, (, ), - and spaces, and needs at least 7 digits.
- Where several field errors share a path, only the first message is kept.
- History entries are only appended, never edited or removed.
- The applicant's residential address becomes the client's mailing address when the account opens.

## Workflows

### Submit and approve an account application

1. An Advisor opens /applications/new, fills in the applicant, residential address and account sections, and clicks "Submit application".
2. The server checks the role, then validates the input, including age 18+, and saves the application as SUBMITTED with a new APP-n ID.
3. The browser shows a toast and opens /applications/APP-n, where the status is "Awaiting approval".
4. Operations switches to the Operations role, opens the application (from the list or the page) and clicks "Approve and open account".
5. The server checks the role and that the application is still SUBMITTED, creates the client and account number, and marks the application APPROVED.
6. The page shows "Account opened", the account number, and a link to view the new client.

### Find an application

1. A user opens Account opening in the sidebar.
2. The user reads the summary counts and the subtitle.
3. The user types in "Filter applications" or presses "In review" to narrow the rows.
4. The user clicks a row or the applicant's name to open /applications/:id.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/applications` | Lists all applications, newest first, as { applications }. |
| GET | `/api/applications/:id` | Returns one application as { application }, or 404 if it does not exist. |
| POST | `/api/applications` | Body { actor, applicant, accountType, investmentObjective, riskTolerance }. Advisor only. Validates the input and returns 201 with { application } in status SUBMITTED. Returns 400 with per-field errors, or 403 for another role. |
| POST | `/api/applications/:id/approve` | Body { actor }. Operations only. Opens the account and creates the client. Returns 200 with { application, client }. Returns 403 for another role, 404 for an unknown ID, and 409 if it is not waiting for approval. |

## Security

- There is no login. The caller sends actor { name, role } in the request body, and the server trusts it. Role checks are a business rule, not authentication, and anyone can claim any role.
- The server checks the role with requireRole before it validates the application, so a non-Advisor gets 403 and not 400.
- The actor in the body is validated: the name must be 1–80 characters after trimming, and the role must be one of ADVISOR, SUPERVISING_PRINCIPAL or OPERATIONS. Otherwise the response is 400 VALIDATION.
- All application input is validated on the server with Zod. The form sends empty selects as-is so the server reports them.
- Error messages from domain errors are shown to the user. Unexpected errors return a generic message and are logged on the server.
- The UI hides or locks actions the current role cannot perform. The server enforces them independently.

## Known issues

- TODO-VERIFY: the seed application APP-1 (README and tests show Ethan Brooks, waiting for Operations) could not be confirmed because seed/db.json was not readable here.
- The check that stops a second approval and the creation of the client happen in one store write. No code in this capability stops two applications for the same person from becoming two clients, because there is no duplicate check.
- The new-application form does not clear its fields or reset the busy state after a successful submit. It relies on the page change to the application detail.
- The date-of-birth input is a native date field, so the typed format depends on the browser. The server only accepts ISO YYYY-MM-DD.
- Reviewers see no way to reject an application. Approval is the only action, and the status model has only SUBMITTED and APPROVED.
- The age check uses the server's UTC date, which can differ by a day from the advisor's local date.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/api/contract.ts`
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
