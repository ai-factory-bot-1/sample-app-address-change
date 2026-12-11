---
id: CAP-ROLES
title: Acting-as role selection
description: Users select a demo role, which determines the acting identity and available actions.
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
  - src/pages/ApplicationPage.tsx
  - src/pages/ApplicationsPage.tsx
  - src/pages/ClientPage.tsx
  - src/pages/ClientsPage.tsx
  - src/pages/NewApplicationPage.tsx
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: The top bar offers an Acting as picker with three roles.
    criteria:
      - given: The app is open
        when: The user opens the Acting as picker
        then: The available choices are Advisor, Supervising Principal and Operations.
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
    description: The app defaults to Advisor when no role or an unrecognized role is saved.
    criteria:
      - given: Local storage has no saved acting role
        when: The user opens the app
        then: Advisor is selected.
      - given: Local storage contains an unrecognized role that is not an inherited object property
        when: The user opens the app
        then: Advisor is selected.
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
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The browser saves the selected role and restores it on a later visit.
    criteria:
      - given: The user selects Operations or Supervising Principal
        when: The user reloads or later reopens the app in the same browser with local storage intact
        then: The saved role is selected.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - STORAGE_KEY
            - initialRole
            - ActorProvider
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: A role selection takes effect immediately without reloading the page.
    criteria:
      - given: A pending address change is open while acting as Advisor
        when: The user selects Supervising Principal
        then: The approval action becomes available without a page reload.
      - given: A submitted application is open while acting as Advisor
        when: The user selects Operations
        then: The approval action becomes available without a page reload.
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
        when: The top bar updates
        then: It shows Alex Morgan and AM, Priya Shah and PS, or Sam Rivera and SR, respectively.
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
  - id: CAP-ROLES-B09
    description: The selected role controls the address-change actions shown on a client page.
    criteria:
      - given: A client has no pending address change
        when: The user acts as Advisor
        then: The address-change form is available.
      - given: A client page is open
        when: The user acts as Supervising Principal or Operations
        then: The address-change form is replaced by a message that only an Advisor can change the address.
      - given: An address change is waiting for approval
        when: The user acts as Supervising Principal
        then: The approval button is available; other roles see a waiting message instead.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - AddressChangeCard
        - path: src/domain/address.ts
          symbols:
            - approverRole
            - canApproveAddressChange
            - isPending
        - path: src/session.tsx
          symbols:
            - useSession
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B10
    description: The selected role controls the application actions shown in the app.
    criteria:
      - given: The user is on the account opening list
        when: The user acts as Advisor
        then: The Start new application link is available; it is not shown for the other roles.
      - given: The user opens the new application page
        when: The user acts as Supervising Principal or Operations
        then: The form is replaced by a message that only an Advisor can start an application.
      - given: A submitted application is open
        when: The user acts as Operations
        then: The approval button is available; other roles see a waiting message instead.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
        - path: src/session.tsx
          symbols:
            - useSession
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B11
    description: List-page guidance identifies work waiting for the selected approver.
    criteria:
      - given: At least one address change is waiting for approval
        when: The user views the client list as Supervising Principal
        then: The approval summary says the work is waiting for the user; other roles see that it is with the Supervising Principal.
      - given: At least one application is waiting for approval
        when: The user views the account opening list as Operations
        then: The review summary says the work is waiting for the user; other roles see that it is with Operations.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/session.tsx
          symbols:
            - useSession
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The API rejects an action attempted with the wrong role and names the required role.
    criteria:
      - given: A write request has a valid actor with a role other than the one required for the action
        when: The request reaches the role check for an eligible action
        then: The API returns HTTP 403 with code FORBIDDEN and a message naming the required role.
      - given: A valid non-Advisor actor submits an invalid address change or application
        when: The API processes the request
        then: The role check rejects it before the address or application fields are validated.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - approveApplication
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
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
      - given: A write request has a missing actor, a blank name, a name longer than 80 characters, or an unknown role
        when: The API reads the actor
        then: It returns a validation error with HTTP 400.
      - given: A write request supplies a valid actor name with surrounding spaces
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
            - createApi
            - errorResponse
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: A component cannot read the acting session outside its provider.
    criteria:
      - given: A component calls useSession without an enclosing ActorProvider
        when: The component renders
        then: The call throws an error stating that useSession must be used inside ActorProvider.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - ActorProvider
            - SessionContext
      tests: []
    provenance: inferred
---

# Acting-as role selection

Users select a demo role, which determines the acting identity and available actions.

## Purpose

Advisors, Supervising Principals and Operations staff use the role picker to act as a demo user without logging in. The selected role controls which actions are available and authorized.

## Behaviors

### CAP-ROLES-B01: The top bar offers an Acting as picker with three roles.

- **Given** The app is open, **when** The user opens the Acting as picker, **then** The available choices are Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B02: The app defaults to Advisor when no role or an unrecognized role is saved.

- **Given** Local storage has no saved acting role, **when** The user opens the app, **then** Advisor is selected..
- **Given** Local storage contains an unrecognized role that is not an inherited object property, **when** The user opens the app, **then** Advisor is selected..

Code: `src/session.tsx` (`initialRole`, `STORAGE_KEY`, `ActorProvider`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later visit.

- **Given** The user selects Operations or Supervising Principal, **when** The user reloads or later reopens the app in the same browser with local storage intact, **then** The saved role is selected..

Code: `src/session.tsx` (`STORAGE_KEY`, `initialRole`, `ActorProvider`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: A role selection takes effect immediately without reloading the page.

- **Given** A pending address change is open while acting as Advisor, **when** The user selects Supervising Principal, **then** The approval action becomes available without a page reload..
- **Given** A submitted application is open while acting as Advisor, **when** The user selects Operations, **then** The approval action becomes available without a page reload..

Code: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/pages/ClientPage.tsx` (`AddressChangeCard`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, Supervising Principal or Operations, **when** The top bar updates, **then** It shows Alex Morgan and AM, Priya Shah and PS, or Sam Rivera and SR, respectively..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B09: The selected role controls the address-change actions shown on a client page.

- **Given** A client has no pending address change, **when** The user acts as Advisor, **then** The address-change form is available..
- **Given** A client page is open, **when** The user acts as Supervising Principal or Operations, **then** The address-change form is replaced by a message that only an Advisor can change the address..
- **Given** An address change is waiting for approval, **when** The user acts as Supervising Principal, **then** The approval button is available; other roles see a waiting message instead..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `isPending`), `src/session.tsx` (`useSession`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B10: The selected role controls the application actions shown in the app.

- **Given** The user is on the account opening list, **when** The user acts as Advisor, **then** The Start new application link is available; it is not shown for the other roles..
- **Given** The user opens the new application page, **when** The user acts as Supervising Principal or Operations, **then** The form is replaced by a message that only an Advisor can start an application..
- **Given** A submitted application is open, **when** The user acts as Operations, **then** The approval button is available; other roles see a waiting message instead..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`), `src/session.tsx` (`useSession`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B11: List-page guidance identifies work waiting for the selected approver.

- **Given** At least one address change is waiting for approval, **when** The user views the client list as Supervising Principal, **then** The approval summary says the work is waiting for the user; other roles see that it is with the Supervising Principal..
- **Given** At least one application is waiting for approval, **when** The user views the account opening list as Operations, **then** The review summary says the work is waiting for the user; other roles see that it is with Operations..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ROLES-B06: The API rejects an action attempted with the wrong role and names the required role.

- **Given** A write request has a valid actor with a role other than the one required for the action, **when** The request reaches the role check for an eligible action, **then** The API returns HTTP 403 with code FORBIDDEN and a message naming the required role..
- **Given** A valid non-Advisor actor submits an invalid address change or application, **when** The API processes the request, **then** The role check rejects it before the address or application fields are validated..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B07: The API validates the actor supplied with each write request.

- **Given** A write request has a missing actor, a blank name, a name longer than 80 characters, or an unknown role, **when** The API reads the actor, **then** It returns a validation error with HTTP 400..
- **Given** A write request supplies a valid actor name with surrounding spaces, **when** The API reads the actor, **then** It trims the name before using it..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`, `errorResponse`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: A component cannot read the acting session outside its provider.

- **Given** A component calls useSession without an enclosing ActorProvider, **when** The component renders, **then** The call throws an error stating that useSession must be used inside ActorProvider..

Code: `src/session.tsx` (`useSession`, `ActorProvider`, `SessionContext`)

Tests: none yet

## Business rules

- The available roles are Advisor, Supervising Principal and Operations, each mapped to one fixed demo user.
- Advisor submits address changes and account applications. Supervising Principal approves pending address changes. Operations approves submitted applications.
- Role selection is stored in browser local storage; there is no role-selection endpoint.
- A valid write-request actor has a trimmed name of 1 to 80 characters and a known role.
- An address change that is not waiting for approval returns a conflict before its approval role is checked.

## Workflows

### Choose an acting role

1. Open the Acting as picker in the top bar.
2. Choose Advisor, Supervising Principal or Operations.
3. The top bar and role-dependent actions update immediately.
4. The browser saves the role for later visits.

### Act on a pending item

1. Open a client with a pending address change or a submitted application.
2. Choose Supervising Principal for the address change or Operations for the application.
3. Use the available approval action; the API checks the supplied actor's role.

## API

None identified.

## Security

- There is no login or authenticated identity; users select a demo role in the browser.
- The API trusts the actor name and role supplied in each write request. A caller can claim any known role, so these role checks are not authentication.
- Server-side role checks return FORBIDDEN for a valid actor with the wrong role when the action reaches the role check.

## Known issues

- The saved-role check uses the in operator on DEMO_USERS. A local-storage value matching an inherited object property can be accepted as a role instead of falling back to Advisor, leaving the session without a valid demo actor.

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
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
- `src/session.tsx`
