---
id: CAP-ACCOUNT-OPENING
title: Account opening
description: An advisor submits a new-account application. Operations approves it, the account opens and the applicant becomes a client.
behaviors:
  - id: CAP-ACCOUNT-OPENING-B01
    description: The system validates a new-account application and reports every invalid field at once.
    criteria:
      - given: an advisor on the new application form
        when: they submit it with missing or invalid fields
        then: each invalid field shows its own message, using dotted paths such as applicant.address.postalCode, and nothing is saved
      - given: a complete application with a valid email, phone, US address, account type, investment objective and risk tolerance
        when: it is validated
        then: it is accepted
      - given: a phone number with no digits
        when: the application is validated
        then: the phone field shows "Enter a valid phone number"
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols: [applicationSchema, validateApplication, emailSchema, phoneSchema]
        - path: src/domain/validation.ts
          symbols: [toFieldErrors]
        - path: src/pages/NewApplicationPage.tsx
          symbols: [NewApplicationPage]
      tests:
        - path: src/domain/accountOpening.test.ts
          name: accepts a complete application
        - path: src/domain/accountOpening.test.ts
          name: reports each missing or invalid field
        - path: src/domain/accountOpening.test.ts
          name: rejects a phone number with no digits
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B02
    description: The system requires the applicant to be at least 18 years old, counting age in whole years.
    criteria:
      - given: an applicant who turns 18 tomorrow
        when: the application is validated
        then: the date of birth field shows "The applicant must be at least 18 years old"
      - given: an under-age applicant and other invalid fields
        when: the application is validated
        then: the age message is reported together with the other field errors
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols: [MINIMUM_AGE, ageOn, validateApplication]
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
  - id: CAP-ACCOUNT-OPENING-B03
    description: The system lets an Advisor submit an application, which then waits for Operations review.
    criteria:
      - given: a user acting as an Advisor with a valid application
        when: they select "Submit application"
        then: the application gets the next ID (APP-n), has status SUBMITTED, and its history shows "Application submitted"
      - given: a user acting as Operations
        when: they submit an application
        then: the API responds with 403 FORBIDDEN
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols: [submitApplication]
        - path: server/api.ts
          symbols: [createApi]
        - path: src/pages/NewApplicationPage.tsx
          symbols: [NewApplicationPage]
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B04
    description: The system lists applications newest first, marks those waiting for Operations, and filters them by name or ID.
    criteria:
      - given: one application is waiting for Operations
        when: anyone opens the account opening list
        then: that application is highlighted as needing a person and the subtitle says one application needs Operations approval
      - given: the account opening list is open
        when: the user selects "In review"
        then: only submitted applications are shown
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols: [ApplicationsPage]
        - path: server/api.ts
          symbols: [createApi]
      tests: []
    provenance: inferred
  - id: CAP-ACCOUNT-OPENING-B05
    description: The system opens the account and creates the client when Operations approves a submitted application.
    criteria:
      - given: a submitted application
        when: Operations selects "Approve and open account"
        then: the application has status APPROVED, a new client (C-n) and account number (WS-n) are created with the applicant's details, and the history shows "Approved"
      - given: an application that is already approved
        when: Operations tries to approve it again
        then: the API responds with 409 CONFLICT
      - given: a user who is not Operations
        when: they try to approve an application
        then: the request is refused with FORBIDDEN
    evidence:
      code:
        - path: src/domain/accountOpening.ts
          symbols:
            [approveApplication, canApproveApplication, isPendingApplication, APPLICATION_APPROVER]
        - path: src/pages/ApplicationPage.tsx
          symbols: [ApplicationPage, applicationSteps]
        - path: server/api.ts
          symbols: [createApi]
      tests:
        - path: src/domain/accountOpening.test.ts
          name: opens the account and creates the client when Operations approves
        - path: src/domain/accountOpening.test.ts
          name: refuses to approve an application twice
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: server/api.test.ts
          name: submits an application and opens the account on Operations approval
        - path: server/api.test.ts
          name: refuses to approve the same application twice (409)
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
---

# Account opening

An advisor submits a new-account application. Operations approves it, the account opens and the applicant becomes a client.

## CAP-ACCOUNT-OPENING-B01: The system validates a new-account application and reports every invalid field at once

- **Given** an advisor on the new application form **When** they submit it with missing or invalid fields **Then** each invalid field shows its own message, using dotted paths such as applicant.address.postalCode, and nothing is saved
- **Given** a complete application with a valid email, phone, US address, account type, investment objective and risk tolerance **When** it is validated **Then** it is accepted
- **Given** a phone number with no digits **When** the application is validated **Then** the phone field shows "Enter a valid phone number"

Evidence: `src/domain/accountOpening.ts` (`applicationSchema`, `validateApplication`, `emailSchema`, `phoneSchema`), `src/domain/validation.ts` (`toFieldErrors`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`). Tests: `src/domain/accountOpening.test.ts`. Provenance: inferred.

## CAP-ACCOUNT-OPENING-B02: The system requires the applicant to be at least 18 years old, counting age in whole years

- **Given** an applicant who turns 18 tomorrow **When** the application is validated **Then** the date of birth field shows "The applicant must be at least 18 years old"
- **Given** an under-age applicant and other invalid fields **When** the application is validated **Then** the age message is reported together with the other field errors

Evidence: `src/domain/accountOpening.ts` (`MINIMUM_AGE`, `ageOn`, `validateApplication`). Tests: `src/domain/accountOpening.test.ts`, `server/api.test.ts`. Provenance: inferred.

## CAP-ACCOUNT-OPENING-B03: The system lets an Advisor submit an application, which then waits for Operations review

- **Given** a user acting as an Advisor with a valid application **When** they select "Submit application" **Then** the application gets the next ID (APP-n), has status SUBMITTED, and its history shows "Application submitted"
- **Given** a user acting as Operations **When** they submit an application **Then** the API responds with 403 FORBIDDEN

Evidence: `src/domain/accountOpening.ts` (`submitApplication`), `server/api.ts` (`createApi`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`). Tests: `src/domain/accountOpening.test.ts`, `src/App.test.tsx`. Provenance: inferred.

## CAP-ACCOUNT-OPENING-B04: The system lists applications newest first, marks those waiting for Operations, and filters them by name or ID

- **Given** one application is waiting for Operations **When** anyone opens the account opening list **Then** that application is highlighted as needing a person and the subtitle says one application needs Operations approval
- **Given** the account opening list is open **When** the user selects "In review" **Then** only submitted applications are shown

Evidence: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `server/api.ts` (`createApi`). Tests: none. Provenance: inferred.

## CAP-ACCOUNT-OPENING-B05: The system opens the account and creates the client when Operations approves a submitted application

- **Given** a submitted application **When** Operations selects "Approve and open account" **Then** the application has status APPROVED, a new client (C-n) and account number (WS-n) are created with the applicant's details, and the history shows "Approved"
- **Given** an application that is already approved **When** Operations tries to approve it again **Then** the API responds with 409 CONFLICT
- **Given** a user who is not Operations **When** they try to approve an application **Then** the request is refused with FORBIDDEN

Evidence: `src/domain/accountOpening.ts` (`approveApplication`, `canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`, `applicationSteps`), `server/api.ts` (`createApi`). Tests: `src/domain/accountOpening.test.ts`, `server/api.test.ts`, `src/App.test.tsx`. Provenance: inferred.
