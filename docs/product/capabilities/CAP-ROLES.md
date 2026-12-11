---
id: CAP-ROLES
title: "CAP-ROLES: Acting-as role selection"
description: Users choose a demo role in the top bar; the selected role controls which actions are available.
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
    description: The top bar shows an Acting as picker with Advisor, Supervising Principal and Operations.
    criteria:
      - given: The app is open
        when: The user opens the Acting as picker
        then: The picker offers Advisor, Supervising Principal and Operations.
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
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The app starts as Advisor when no role is saved or the saved value is not a property of the demo-user map.
    criteria:
      - given: The browser has no saved role, or its saved value is not a property of the demo-user map
        when: The app starts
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
      - given: The user selects one of the three roles
        when: The user reloads or revisits the app in the same browser with local storage intact
        then: Acting as shows the previously selected role.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - STORAGE_KEY
            - initialRole
            - ActorProvider
            - setRole
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: Changing the role updates the current session and role-dependent controls without a reload.
    criteria:
      - given: A role-dependent action is displayed on a page
        when: The user selects another role in Acting as
        then: The page immediately reflects the newly selected role and its available actions.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
            - setRole
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
            - AddressChangeCard
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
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
        then: It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with that user's initials.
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
    description: Only an Advisor can use the address-change form or start a new account application.
    criteria:
      - given: A client has no address change waiting for approval
        when: The user views the client as an Advisor
        then: The address-change form is available; for other roles the page says to switch to Advisor.
      - given: The user opens the new application page
        when: The selected role is not Advisor
        then: The form is replaced by a message that only an Advisor can start an application.
      - given: The user views the applications list
        when: The selected role is Advisor
        then: The Start new application link is available.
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
        - path: src/session.tsx
          symbols:
            - useSession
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
        when: The user selects Supervising Principal
        then: The change card offers Approve address change.
      - given: An address change is waiting for Supervising Principal approval
        when: The user selects Advisor or Operations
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
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B11
    description: Only Operations is offered approval of a submitted account application.
    criteria:
      - given: An application is waiting for approval
        when: The user selects Operations
        then: The application page offers Approve and open account.
      - given: An application is waiting for approval
        when: The user selects Advisor or Supervising Principal
        then: The page says it is waiting for Operations and directs the user to switch roles.
    evidence:
      code:
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - APPLICATION_APPROVER
            - isPendingApplication
            - canApproveApplication
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The API refuses a role-restricted action by the wrong role with a FORBIDDEN error naming the required role.
    criteria:
      - given: A valid actor has a role other than the role required to propose an address change or submit an application
        when: The actor sends the write request
        then: The API returns HTTP 403 with a FORBIDDEN error naming the required role.
      - given: An address change or application is waiting for approval
        when: A valid actor with the wrong role requests approval
        then: The API returns HTTP 403 with a FORBIDDEN error naming the required role.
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
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ROLES-B07
    description: The API validates the actor supplied with each role-restricted write request.
    criteria:
      - given: A write request has a missing actor, a blank or overlong actor name, or an unknown role
        when: The request is processed
        then: The API returns HTTP 400 with a VALIDATION error.
      - given: A write request has an actor name containing surrounding whitespace
        when: The actor is validated
        then: The name is trimmed and must contain between 1 and 80 characters.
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
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: A component cannot read the acting-as session outside its provider.
    criteria:
      - given: A component calls useSession outside ActorProvider
        when: The component renders
        then: useSession throws an error stating that it must be used inside ActorProvider.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - SessionContext
            - useSession
      tests: []
    provenance: inferred
---

# CAP-ROLES: Acting-as role selection

Users choose a demo role in the top bar; the selected role controls which actions are available.

## Purpose

Advisors, Supervising Principals and Operations staff use the role picker to work through the sample app without logging in.

## Behaviors

### CAP-ROLES-B01: The top bar shows an Acting as picker with Advisor, Supervising Principal and Operations.

- **Given** The app is open, **when** The user opens the Acting as picker, **then** The picker offers Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The app starts as Advisor when no role is saved or the saved value is not a property of the demo-user map.

- **Given** The browser has no saved role, or its saved value is not a property of the demo-user map, **when** The app starts, **then** Acting as shows Advisor..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later visit.

- **Given** The user selects one of the three roles, **when** The user reloads or revisits the app in the same browser with local storage intact, **then** Acting as shows the previously selected role..

Code: `src/session.tsx` (`STORAGE_KEY`, `initialRole`, `ActorProvider`, `setRole`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: Changing the role updates the current session and role-dependent controls without a reload.

- **Given** A role-dependent action is displayed on a page, **when** The user selects another role in Acting as, **then** The page immediately reflects the newly selected role and its available actions..

Code: `src/session.tsx` (`ActorProvider`, `useSession`, `setRole`), `src/components/Shell.tsx` (`Shell`), `src/pages/ClientPage.tsx` (`AddressChangeForm`, `AddressChangeCard`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, Supervising Principal or Operations, **when** The top bar updates, **then** It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with that user's initials..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B09: Only an Advisor can use the address-change form or start a new account application.

- **Given** A client has no address change waiting for approval, **when** The user views the client as an Advisor, **then** The address-change form is available; for other roles the page says to switch to Advisor..
- **Given** The user opens the new application page, **when** The selected role is not Advisor, **then** The form is replaced by a message that only an Advisor can start an application..
- **Given** The user views the applications list, **when** The selected role is Advisor, **then** The Start new application link is available..

Code: `src/pages/ClientPage.tsx` (`AddressChangeForm`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/session.tsx` (`useSession`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B10: Only the Supervising Principal is offered approval of a pending address change.

- **Given** An address change is waiting for Supervising Principal approval, **when** The user selects Supervising Principal, **then** The change card offers Approve address change..
- **Given** An address change is waiting for Supervising Principal approval, **when** The user selects Advisor or Operations, **then** The change card says it is waiting for a Supervising Principal and directs the user to switch roles..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B11: Only Operations is offered approval of a submitted account application.

- **Given** An application is waiting for approval, **when** The user selects Operations, **then** The application page offers Approve and open account..
- **Given** An application is waiting for approval, **when** The user selects Advisor or Supervising Principal, **then** The page says it is waiting for Operations and directs the user to switch roles..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B06: The API refuses a role-restricted action by the wrong role with a FORBIDDEN error naming the required role.

- **Given** A valid actor has a role other than the role required to propose an address change or submit an application, **when** The actor sends the write request, **then** The API returns HTTP 403 with a FORBIDDEN error naming the required role..
- **Given** An address change or application is waiting for approval, **when** A valid actor with the wrong role requests approval, **then** The API returns HTTP 403 with a FORBIDDEN error naming the required role..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B07: The API validates the actor supplied with each role-restricted write request.

- **Given** A write request has a missing actor, a blank or overlong actor name, or an unknown role, **when** The request is processed, **then** The API returns HTTP 400 with a VALIDATION error..
- **Given** A write request has an actor name containing surrounding whitespace, **when** The actor is validated, **then** The name is trimmed and must contain between 1 and 80 characters..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: A component cannot read the acting-as session outside its provider.

- **Given** A component calls useSession outside ActorProvider, **when** The component renders, **then** useSession throws an error stating that it must be used inside ActorProvider..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`)

Tests: none yet

## Business rules

- The selectable roles are Advisor, Supervising Principal and Operations, mapped respectively to Alex Morgan, Priya Shah and Sam Rivera.
- Advisor is the default when no role is stored or the stored value is not a property of the demo-user map.
- Advisor proposes address changes and submits applications; Supervising Principal approves pending address changes; Operations approves submitted applications.
- Approval controls also depend on the record being in a state that can be approved.
- Each role-restricted write request must contain an actor with a trimmed, nonempty name of at most 80 characters and a known role.

## Workflows

### Select an acting role

1. Open the Acting as picker in the top bar.
2. Select Advisor, Supervising Principal or Operations.
3. The displayed demo user and available actions update immediately.
4. The browser saves the role for a later visit.

### Switch roles to perform an action

1. Open the relevant client or application page.
2. If the action is locked for the current role, select the required role in the top bar.
3. Use the action when the record is in an eligible state.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Validates the supplied actor and requires the Advisor role. |
| POST | `/api/address-changes/:id/approve` | Validates the supplied actor and requires the role assigned to approve the pending change. |
| POST | `/api/applications` | Validates the supplied actor and requires the Advisor role. |
| POST | `/api/applications/:id/approve` | Validates the supplied actor and requires the Operations role. |

## Security

- There is no login or authenticated identity. The API accepts the actor name and role supplied in the request, so role checks do not prevent a caller from claiming another role.
- The browser's role picker controls the displayed actions, but the API independently validates the actor and enforces the required role.
- Role checking for an address-change approval occurs after confirming that the change is waiting for approval; an already-effective change returns a conflict instead.

## Known issues

- The saved-role check uses the in operator on the demo-user object. An inherited property name can be treated as a valid saved role even though it is not a demo role, leaving the session with an invalid actor.
- There are no direct tests for role persistence, invalid stored roles, actor schema validation or useSession outside its provider.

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
