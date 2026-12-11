---
id: CAP-ROLES
title: Acting-as role selection
description: There is no login. Users pick Advisor, Supervising Principal, Tax Operations or Operations in the top bar. The browser remembers the choice, and the chosen role determines which actions the app allows.
sources:
  - server/api.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: The top bar offers an 'Acting as' picker with four roles.
    criteria:
      - given: The app is open on any page
        when: The user looks at the top bar
        then: A select labelled 'Acting as' offers Advisor, Supervising Principal, Tax Operations and Operations.
      - given: The current role is Advisor
        when: The user opens the select
        then: Advisor is selected.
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
        - path: src/domain/types.ts
          symbols:
            - Role
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The system starts as Advisor when no valid role has been saved in the browser.
    criteria:
      - given: Nothing is saved in the browser's local storage under the role key
        when: The app loads
        then: The acting role is Advisor and the acting user is Alex Morgan.
      - given: The saved value is not one of the demo roles
        when: The app loads
        then: The acting role is Advisor.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - initialRole
            - STORAGE_KEY
            - ActorProvider
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The system saves the chosen role in the browser's local storage and restores it on the next visit.
    criteria:
      - given: The user is acting as Advisor
        when: The user selects Operations in the "Acting as" picker
        then: The role Operations is written to local storage under the key "advisor-workstation.role".
      - given: A valid role is saved in local storage
        when: The user opens the app again
        then: The app starts with the saved role selected.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - STORAGE_KEY
            - initialRole
            - setRole
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: The system applies a role change at once, without a reload, and every page reads the new role from the session.
    criteria:
      - given: A client has an address change waiting for approval and the user is acting as Advisor
        when: The user selects Supervising Principal in the picker
        then: The approve button for that change appears on the page without a reload.
      - given: An application is waiting for approval and the user is acting as Advisor
        when: The user selects Operations
        then: The "Approve and open account" button replaces the "Waiting for Operations" note.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - SessionContext
            - useSession
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The top bar shows the acting user's name and initials, with one fixed demo user per role.
    criteria:
      - given: The role is Advisor
        when: The top bar is shown
        then: It shows Alex Morgan and initials 'AM'.
      - given: The role is Supervising Principal or Operations
        when: The top bar is shown
        then: It shows Priya Shah ('PS') or Sam Rivera ('SR'), respectively.
      - given: The role is Tax Operations
        when: The top bar is shown
        then: It shows Jordan Blake and initials 'JB'.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/session.tsx
          symbols:
            - ActorProvider
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The server enforces action roles independently of the UI and names the required role in forbidden errors.
    criteria:
      - given: A change waits for Supervising Principal approval
        when: An Advisor approves it
        then: The API returns 403 naming the Supervising Principal.
      - given: A change waits for Tax Operations approval
        when: A different role approves or refuses it
        then: The API returns 403 naming Tax Operations.
      - given: Tax Operations is acting
        when: It proposes an address change, submits an application or approves an application
        then: The server returns 403 naming the role required for that action.
      - given: A Supervising Principal proposes an invalid address
        when: The API handles the request
        then: It returns 403 naming Advisor before validating the address.
      - given: A submitted application
        when: An Advisor attempts approval
        then: The error names Operations as the required role.
      - given: A change waits for the principal
        when: Tax Operations attempts approval
        then: The server returns 409 because the principal must approve first.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - errorResponse
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
            - refuseAddressChange
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - approveApplication
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: server/api.test.ts
          name: validates, authorises and applies a refusal
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ROLES-B07
    description: The system validates the actor's name and role on write requests.
    criteria:
      - given: A POST body has no actor, an empty name, a name over 80 characters, or a role outside the four known roles
        when: The API reads the actor
        then: It returns 400 VALIDATION with 'Check the highlighted fields.' and saves nothing.
      - given: A POST actor has a name of 1 to 80 characters and a known role, including TAX_OPERATIONS
        when: The API reads the actor
        then: The actor is accepted and the action's authorization rules apply.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
            - createApi
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The system throws an error if a component reads the session outside the session provider.
    criteria:
      - given: A component calls the session hook without an ActorProvider above it
        when: The component renders
        then: It throws the error "useSession must be used inside ActorProvider".
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - SessionContext
            - ActorProvider
      tests: []
    provenance: inferred
---

# Acting-as role selection

There is no login. Users pick Advisor, Supervising Principal, Tax Operations or Operations in the top bar. The browser remembers the choice, and the chosen role determines which actions the app allows.

## Purpose

Demo users switch the role they act as to exercise the application and address-change approval flows without a login system.

## Behaviors

### CAP-ROLES-B01: The top bar offers an 'Acting as' picker with four roles.

- **Given** The app is open on any page, **when** The user looks at the top bar, **then** A select labelled 'Acting as' offers Advisor, Supervising Principal, Tax Operations and Operations..
- **Given** The current role is Advisor, **when** The user opens the select, **then** Advisor is selected..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/types.ts` (`Role`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The system starts as Advisor when no valid role has been saved in the browser.

- **Given** Nothing is saved in the browser's local storage under the role key, **when** The app loads, **then** The acting role is Advisor and the acting user is Alex Morgan..
- **Given** The saved value is not one of the demo roles, **when** The app loads, **then** The acting role is Advisor..

Code: `src/session.tsx` (`initialRole`, `STORAGE_KEY`, `ActorProvider`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ROLES-B03: The system saves the chosen role in the browser's local storage and restores it on the next visit.

- **Given** The user is acting as Advisor, **when** The user selects Operations in the "Acting as" picker, **then** The role Operations is written to local storage under the key "advisor-workstation.role"..
- **Given** A valid role is saved in local storage, **when** The user opens the app again, **then** The app starts with the saved role selected..

Code: `src/session.tsx` (`ActorProvider`, `STORAGE_KEY`, `initialRole`, `setRole`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: The system applies a role change at once, without a reload, and every page reads the new role from the session.

- **Given** A client has an address change waiting for approval and the user is acting as Advisor, **when** The user selects Supervising Principal in the picker, **then** The approve button for that change appears on the page without a reload..
- **Given** An application is waiting for approval and the user is acting as Advisor, **when** The user selects Operations, **then** The "Approve and open account" button replaces the "Waiting for Operations" note..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`), `src/components/Shell.tsx` (`Shell`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the acting user's name and initials, with one fixed demo user per role.

- **Given** The role is Advisor, **when** The top bar is shown, **then** It shows Alex Morgan and initials 'AM'..
- **Given** The role is Supervising Principal or Operations, **when** The top bar is shown, **then** It shows Priya Shah ('PS') or Sam Rivera ('SR'), respectively..
- **Given** The role is Tax Operations, **when** The top bar is shown, **then** It shows Jordan Blake and initials 'JB'..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/session.tsx` (`ActorProvider`)

Tests: none yet

### CAP-ROLES-B06: The server enforces action roles independently of the UI and names the required role in forbidden errors.

- **Given** A change waits for Supervising Principal approval, **when** An Advisor approves it, **then** The API returns 403 naming the Supervising Principal..
- **Given** A change waits for Tax Operations approval, **when** A different role approves or refuses it, **then** The API returns 403 naming Tax Operations..
- **Given** Tax Operations is acting, **when** It proposes an address change, submits an application or approves an application, **then** The server returns 403 naming the role required for that action..
- **Given** A Supervising Principal proposes an invalid address, **when** The API handles the request, **then** It returns 403 naming Advisor before validating the address..
- **Given** A submitted application, **when** An Advisor attempts approval, **then** The error names Operations as the required role..
- **Given** A change waits for the principal, **when** Tax Operations attempts approval, **then** The server returns 409 because the principal must approve first..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`, `refuseAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `server/api.test.ts`: "validates, authorises and applies a refusal"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B07: The system validates the actor's name and role on write requests.

- **Given** A POST body has no actor, an empty name, a name over 80 characters, or a role outside the four known roles, **when** The API reads the actor, **then** It returns 400 VALIDATION with 'Check the highlighted fields.' and saves nothing..
- **Given** A POST actor has a name of 1 to 80 characters and a known role, including TAX_OPERATIONS, **when** The API reads the actor, **then** The actor is accepted and the action's authorization rules apply..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/validation.ts` (`toFieldErrors`)

Tests: none yet

### CAP-ROLES-B08: The system throws an error if a component reads the session outside the session provider.

- **Given** A component calls the session hook without an ActorProvider above it, **when** The component renders, **then** It throws the error "useSession must be used inside ActorProvider"..

Code: `src/session.tsx` (`useSession`, `SessionContext`, `ActorProvider`)

Tests: none yet

## Business rules

- There are four roles: ADVISOR, SUPERVISING_PRINCIPAL, TAX_OPERATIONS and OPERATIONS.
- The fixed demo users are Alex Morgan (Advisor), Priya Shah (Supervising Principal), Jordan Blake (Tax Operations) and Sam Rivera (Operations).
- The default role is Advisor.
- Advisor proposes address changes and submits applications. Supervising Principal approves the first stage of a state change; Tax Operations approves or refuses the second. Operations approves applications.
- Role checks precede address and application input validation on proposal and submission. Refusal checks the role before validating its reason. Approval checks the change's stage as well as the role.
- History entries can also have the role SYSTEM. SYSTEM is not selectable in the picker.

## Workflows

### Switch the acting role

1. The user opens the 'Acting as' select in the top bar.
2. The user chooses Advisor, Supervising Principal, Tax Operations or Operations.
3. The session saves the role in local storage and updates the acting user.
4. The top bar shows the new user's name and initials.
5. Open pages show or hide actions to match the new role.

### Start the app

1. The app loads the saved role from local storage.
2. If the saved role is missing or not a demo role, the app uses Advisor.
3. The session gives the acting user to all pages.

## API

None identified.

## Security

- There is no login or authentication. Anyone can pick any role in the top bar.
- The browser sends the actor { name, role } in the body of each POST request. The server trusts it and only checks its shape and the role needed for the action.
- The role is kept in the browser's local storage, which the user can edit.
- Pages hide or lock actions by role, but the server also enforces the role with requireRole (403 FORBIDDEN).

## Known issues

- TODO-VERIFY: initialRole uses 'stored in DEMO_USERS', so a saved value such as 'toString' might pass the check even though it is not a demo role.
- The server does not check the role against an identity. Any client can claim any role and name in the request body.
- Reading and writing local storage is not wrapped in error handling. TODO-VERIFY: what happens if storage is blocked.
- No test covers saving or restoring the role, the default role or the missing-provider error. Role switching is covered through screen-flow tests.
- Tax Operations approval before the principal returns 409 rather than a forbidden error naming the principal.

## Sources

- `server/api.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/session.tsx`
