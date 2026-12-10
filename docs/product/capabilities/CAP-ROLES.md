---
id: CAP-ROLES
title: "CAP-ROLES: Acting-as role selection"
description: Users choose a demo role without logging in. The browser remembers the selection, and the role controls which actions are available.
sources:
  - server/api.ts
  - src/api/client.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/Icon.tsx
  - src/components/PageState.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/pages/ApplicationPage.tsx
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/pages/NewApplicationPage.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: The top bar offers an Acting as selector with Advisor, Supervising Principal and Operations.
    criteria:
      - given: The application is open
        when: The user opens the Acting as selector
        then: The selector offers Advisor, Supervising Principal and Operations.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/Field.tsx
          symbols:
            - Select
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The application starts as Advisor when no role is saved or the saved value is an unrecognized non-inherited key.
    criteria:
      - given: Local storage has no saved acting role, or contains an unrecognized value that is not an inherited property name
        when: The application starts
        then: Acting as shows Advisor.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - initialRole
            - ActorProvider
            - STORAGE_KEY
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The browser saves the selected role and restores it on a later visit.
    criteria:
      - given: The application is open and local storage is available
        when: The user selects Operations and later reloads the application
        then: Acting as shows Operations after the reload.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - initialRole
            - STORAGE_KEY
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: A role selection updates the current session without a page reload.
    criteria:
      - given: An address change is waiting for Supervising Principal approval and the user is acting as Advisor
        when: The user selects Supervising Principal
        then: The approval action becomes available without reloading the page.
      - given: An application is waiting for Operations approval
        when: The user selects Operations
        then: The approval action becomes available without reloading the page.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The top bar shows the fixed demo user's name and initials for the selected role.
    criteria:
      - given: The user selects Advisor, Supervising Principal or Operations
        when: The top bar displays the selected user
        then: It shows Alex Morgan (AM), Priya Shah (PS) or Sam Rivera (SR), respectively.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/session.tsx
          symbols:
            - ActorProvider
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The API rejects an otherwise applicable action from the wrong role with a FORBIDDEN error naming the required role.
    criteria:
      - given: A valid actor with a role other than Advisor sends an address-change proposal or application submission
        when: The API checks the actor's role
        then: It returns HTTP 403 with code FORBIDDEN and a message naming Advisor as the required role.
      - given: An address change is waiting for approval and a valid actor other than a Supervising Principal requests approval
        when: The API checks the actor's role
        then: It returns HTTP 403 with code FORBIDDEN and a message naming Supervising Principal as the required role.
      - given: An application exists and a valid actor other than Operations requests approval
        when: The API checks the actor's role
        then: It returns HTTP 403 with code FORBIDDEN and a message naming Operations as the required role.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
            - approverRole
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - approveApplication
            - APPLICATION_APPROVER
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ROLES-B07
    description: The API validates the actor supplied with each write request.
    criteria:
      - given: A write request omits the actor, supplies a blank or over-80-character trimmed name, or supplies an unknown role
        when: The API reads the actor
        then: It rejects the request with HTTP 400 and code VALIDATION.
      - given: A write request supplies a known role and a name with surrounding whitespace
        when: The API reads the actor
        then: It trims the name before using it.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
            - errorResponse
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The session hook reports an error if it is used outside its provider.
    criteria:
      - given: A component is rendered outside ActorProvider
        when: It calls useSession
        then: The hook throws an error stating that useSession must be used inside ActorProvider.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - ActorProvider
            - SessionContext
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B09
    description: Only an Advisor can access the address-change form and start a new account application.
    criteria:
      - given: The user is acting as Supervising Principal or Operations
        when: They open a client or the new-application page
        then: The address-change form or application form is replaced by a message directing them to switch to Advisor.
      - given: The user is acting as Advisor and the client has no pending address change
        when: They open that client or the new-application page
        then: The corresponding form is available.
      - given: The applications list is open
        when: The acting role is Advisor rather than Supervising Principal or Operations
        then: The Start new application link is shown.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/components/PageState.tsx
          symbols:
            - Locked
            - EmptyState
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B10
    description: Only the Supervising Principal is offered approval of a pending address change.
    criteria:
      - given: An address change is waiting for Supervising Principal approval
        when: The user acts as Supervising Principal
        then: The change card offers Approve address change.
      - given: The same change is waiting
        when: The user acts as Advisor or Operations
        then: The change card says it is waiting for a Supervising Principal and directs the user to switch roles.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
            - approverLabel
        - path: src/domain/address.ts
          symbols:
            - approverRole
            - canApproveAddressChange
            - APPROVER_FOR_STATUS
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B11
    description: Only Operations is offered approval of a submitted account application.
    criteria:
      - given: An application is awaiting approval
        when: The user acts as Operations
        then: The application page offers Approve and open account.
      - given: The application is awaiting approval
        when: The user acts as Advisor or Supervising Principal
        then: The page says it is waiting for Operations and directs the user to switch roles.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
            - APPLICATION_APPROVER
        - path: src/components/PageState.tsx
          symbols:
            - Locked
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
---

# CAP-ROLES: Acting-as role selection

Users choose a demo role without logging in. The browser remembers the selection, and the role controls which actions are available.

## Purpose

Advisors, Supervising Principals and Operations staff use the role selector to work as a fixed demo user and access actions assigned to that role.

## Behaviors

### CAP-ROLES-B01: The top bar offers an Acting as selector with Advisor, Supervising Principal and Operations.

- **Given** The application is open, **when** The user opens the Acting as selector, **then** The selector offers Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B02: The application starts as Advisor when no role is saved or the saved value is an unrecognized non-inherited key.

- **Given** Local storage has no saved acting role, or contains an unrecognized value that is not an inherited property name, **when** The application starts, **then** Acting as shows Advisor..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later visit.

- **Given** The application is open and local storage is available, **when** The user selects Operations and later reloads the application, **then** Acting as shows Operations after the reload..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`)

Tests: none yet

### CAP-ROLES-B04: A role selection updates the current session without a page reload.

- **Given** An address change is waiting for Supervising Principal approval and the user is acting as Advisor, **when** The user selects Supervising Principal, **then** The approval action becomes available without reloading the page..
- **Given** An application is waiting for Operations approval, **when** The user selects Operations, **then** The approval action becomes available without reloading the page..

Code: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/pages/ClientPage.tsx` (`AddressChangeCard`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, Supervising Principal or Operations, **when** The top bar displays the selected user, **then** It shows Alex Morgan (AM), Priya Shah (PS) or Sam Rivera (SR), respectively..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B06: The API rejects an otherwise applicable action from the wrong role with a FORBIDDEN error naming the required role.

- **Given** A valid actor with a role other than Advisor sends an address-change proposal or application submission, **when** The API checks the actor's role, **then** It returns HTTP 403 with code FORBIDDEN and a message naming Advisor as the required role..
- **Given** An address change is waiting for approval and a valid actor other than a Supervising Principal requests approval, **when** The API checks the actor's role, **then** It returns HTTP 403 with code FORBIDDEN and a message naming Supervising Principal as the required role..
- **Given** An application exists and a valid actor other than Operations requests approval, **when** The API checks the actor's role, **then** It returns HTTP 403 with code FORBIDDEN and a message naming Operations as the required role..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`, `approverRole`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B07: The API validates the actor supplied with each write request.

- **Given** A write request omits the actor, supplies a blank or over-80-character trimmed name, or supplies an unknown role, **when** The API reads the actor, **then** It rejects the request with HTTP 400 and code VALIDATION..
- **Given** A write request supplies a known role and a name with surrounding whitespace, **when** The API reads the actor, **then** It trims the name before using it..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `errorResponse`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: The session hook reports an error if it is used outside its provider.

- **Given** A component is rendered outside ActorProvider, **when** It calls useSession, **then** The hook throws an error stating that useSession must be used inside ActorProvider..

Code: `src/session.tsx` (`useSession`, `ActorProvider`, `SessionContext`)

Tests: none yet

### CAP-ROLES-B09: Only an Advisor can access the address-change form and start a new account application.

- **Given** The user is acting as Supervising Principal or Operations, **when** They open a client or the new-application page, **then** The address-change form or application form is replaced by a message directing them to switch to Advisor..
- **Given** The user is acting as Advisor and the client has no pending address change, **when** They open that client or the new-application page, **then** The corresponding form is available..
- **Given** The applications list is open, **when** The acting role is Advisor rather than Supervising Principal or Operations, **then** The Start new application link is shown..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/PageState.tsx` (`Locked`, `EmptyState`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B10: Only the Supervising Principal is offered approval of a pending address change.

- **Given** An address change is waiting for Supervising Principal approval, **when** The user acts as Supervising Principal, **then** The change card offers Approve address change..
- **Given** The same change is waiting, **when** The user acts as Advisor or Operations, **then** The change card says it is waiting for a Supervising Principal and directs the user to switch roles..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B11: Only Operations is offered approval of a submitted account application.

- **Given** An application is awaiting approval, **when** The user acts as Operations, **then** The application page offers Approve and open account..
- **Given** The application is awaiting approval, **when** The user acts as Advisor or Supervising Principal, **then** The page says it is waiting for Operations and directs the user to switch roles..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`), `src/components/PageState.tsx` (`Locked`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

## Business rules

- Advisor is the default role and is the only role permitted to propose an address change or submit an account application.
- Supervising Principal approves an address change that is waiting for principal approval.
- Operations approves a submitted account application.
- The interface maps each role to one fixed demo user: Alex Morgan, Priya Shah or Sam Rivera.
- Write requests carry an actor with a trimmed, nonempty name of at most 80 characters and a known role.
- Role checks do not replace record and workflow checks: for example, an address change that is not waiting for approval returns a conflict before its approver role is checked.

## Workflows

### Select an acting role

1. Open the Acting as selector in the top bar.
2. Choose Advisor, Supervising Principal or Operations.
3. The top bar shows the corresponding demo user and the current page updates its available actions.
4. The browser stores the role for a later visit.

### Use an action assigned to another role

1. Open the relevant client or application.
2. If the action is locked, use the top-bar selector to switch to the required role.
3. Use the action when the record is in an eligible state.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Accepts an actor and proposed address; requires Advisor. Actor and role validation are shared with the address-change workflow. |
| POST | `/api/address-changes/:id/approve` | Accepts an actor; a pending principal approval requires Supervising Principal. |
| POST | `/api/applications` | Accepts an actor and application input; requires Advisor. |
| POST | `/api/applications/:id/approve` | Accepts an actor; requires Operations. |

## Security

- There is no login or authentication. The user selects a demo role in the browser.
- The API validates the actor and enforces role requirements for write actions, independently of whether the interface displays an action.
- The API trusts the actor name and role supplied in the request; it does not verify that the caller is the named demo user.
- Role restrictions do not restrict the client and application GET endpoints.

## Known issues

- The role selector is a demo control, not an authorization boundary: callers can send any valid role and name in a write request.
- The saved-role check uses the JavaScript in operator on DEMO_USERS. A stored value matching an inherited property name can be treated as a valid role instead of falling back to Advisor.
- No supplied tests directly cover role persistence, the default-role fallback, actor schema validation or useSession outside its provider.

## Sources

- `server/api.ts`
- `src/api/client.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/Icon.tsx`
- `src/components/PageState.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
- `src/session.tsx`
