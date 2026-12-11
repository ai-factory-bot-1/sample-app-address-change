---
id: CAP-ROLES
title: Acting-as role selection
description: Users select a demo role in the top bar. The selection is remembered in the browser and controls which actions are available.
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
    description: The top bar offers an Acting as picker with Advisor, Supervising Principal and Operations.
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
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The system starts as Advisor when no role is saved or the saved value is not a recognized role.
    criteria:
      - given: The browser has no saved role or has an unrecognized role value
        when: The user opens the app
        then: The Acting as picker shows Advisor.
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
      - given: The user selects a role in the Acting as picker
        when: The user reloads or returns using the same browser storage
        then: The picker restores that role.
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
    description: A role change updates the current session and role-dependent controls without a page reload.
    criteria:
      - given: An application is waiting for Operations approval and the user is acting as Advisor
        when: The user switches to Operations
        then: The application page offers Approve and open account without requiring a reload.
      - given: An address change is waiting for Supervising Principal approval
        when: The user switches to Supervising Principal
        then: The pending change offers Approve address change without requiring a reload.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeCard
      tests:
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The top bar displays the fixed demo user's name and initials for the selected role.
    criteria:
      - given: The user selects Advisor, Supervising Principal or Operations
        when: The top bar updates
        then: It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with the corresponding initials.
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
    description: Only an Advisor is offered controls to start an application or submit an address change.
    criteria:
      - given: The user is acting as Advisor
        when: They visit account opening or a client without a pending address change
        then: They can start an application or use the address-change form.
      - given: The user is acting as Supervising Principal or Operations
        when: They visit the new-application page or a client's address-change section
        then: The page explains that the action requires an Advisor and asks them to switch roles.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ROLES-B10
    description: Approval controls are offered only to the role responsible for the pending item.
    criteria:
      - given: An address change is waiting for approval
        when: The user views it as Supervising Principal
        then: The user is offered Approve address change; other roles see that they must switch roles.
      - given: An application is waiting for approval
        when: The user views it as Operations
        then: The user is offered Approve and open account; other roles see that they must switch roles.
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
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - APPLICATION_APPROVER
            - canApproveApplication
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B11
    description: Waiting-work summaries and progress identify when the selected role is responsible for the next action.
    criteria:
      - given: Address changes are waiting for approval
        when: The user views the client list as Supervising Principal
        then: The approval summary says the changes are waiting for them; other roles see that they are with the Supervising Principal.
      - given: Applications are waiting for approval
        when: The user views the application list as Operations
        then: The review summary says they are waiting for them; other roles see that they are with Operations.
      - given: A record is waiting for approval
        when: The responsible role views its progress
        then: The approval step says Needs you.
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ClientPage.tsx
          symbols:
            - changeSteps
            - AddressChangeCard
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - applicationSteps
            - ApplicationPage
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The system rejects a role-restricted action from the wrong role with a FORBIDDEN error naming the required role.
    criteria:
      - given: A valid actor has a role other than Advisor
        when: They submit an address change or account application through the API
        then: The API returns 403 FORBIDDEN with a message naming Advisor as the required role.
      - given: A pending address change or application exists
        when: An actor with the wrong role attempts to approve it
        then: The API returns 403 FORBIDDEN with a message naming the required approval role.
      - given: An actor without the Advisor role submits an invalid address change
        when: The API handles the request
        then: The role check returns 403 before address validation.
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
    description: The API validates the actor's name and role on write requests.
    criteria:
      - given: A request attempts a role-restricted write
        when: Its actor name is missing, blank after trimming, or longer than 80 characters, or its role is not recognized
        then: The API rejects the request with a 400 VALIDATION error.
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
        - path: src/domain/errors.ts
          symbols:
            - DomainError
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The session hook reports an error when a component uses it outside the session provider.
    criteria:
      - given: A component is rendered without an ActorProvider ancestor
        when: The component calls useSession
        then: The hook throws an error stating that useSession must be used inside ActorProvider.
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

# Acting-as role selection

Users select a demo role in the top bar. The selection is remembered in the browser and controls which actions are available.

## Purpose

Advisors, Supervising Principals and Operations staff use the role picker to work as a demo user without logging in. The selected role determines which role-restricted actions they can perform.

## Behaviors

### CAP-ROLES-B01: The top bar offers an Acting as picker with Advisor, Supervising Principal and Operations.

- **Given** The app is open, **when** The user opens the Acting as picker, **then** The picker offers Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B02: The system starts as Advisor when no role is saved or the saved value is not a recognized role.

- **Given** The browser has no saved role or has an unrecognized role value, **when** The user opens the app, **then** The Acting as picker shows Advisor..

Code: `src/session.tsx` (`initialRole`, `STORAGE_KEY`, `ActorProvider`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later visit.

- **Given** The user selects a role in the Acting as picker, **when** The user reloads or returns using the same browser storage, **then** The picker restores that role..

Code: `src/session.tsx` (`STORAGE_KEY`, `initialRole`, `ActorProvider`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: A role change updates the current session and role-dependent controls without a page reload.

- **Given** An application is waiting for Operations approval and the user is acting as Advisor, **when** The user switches to Operations, **then** The application page offers Approve and open account without requiring a reload..
- **Given** An address change is waiting for Supervising Principal approval, **when** The user switches to Supervising Principal, **then** The pending change offers Approve address change without requiring a reload..

Code: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/ClientPage.tsx` (`AddressChangeCard`)

Tests: `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B05: The top bar displays the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, Supervising Principal or Operations, **when** The top bar updates, **then** It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with the corresponding initials..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B09: Only an Advisor is offered controls to start an application or submit an address change.

- **Given** The user is acting as Advisor, **when** They visit account opening or a client without a pending address change, **then** They can start an application or use the address-change form..
- **Given** The user is acting as Supervising Principal or Operations, **when** They visit the new-application page or a client's address-change section, **then** The page explains that the action requires an Advisor and asks them to switch roles..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ClientPage.tsx` (`AddressChangeForm`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ROLES-B10: Approval controls are offered only to the role responsible for the pending item.

- **Given** An address change is waiting for approval, **when** The user views it as Supervising Principal, **then** The user is offered Approve address change; other roles see that they must switch roles..
- **Given** An application is waiting for approval, **when** The user views it as Operations, **then** The user is offered Approve and open account; other roles see that they must switch roles..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `canApproveApplication`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B11: Waiting-work summaries and progress identify when the selected role is responsible for the next action.

- **Given** Address changes are waiting for approval, **when** The user views the client list as Supervising Principal, **then** The approval summary says the changes are waiting for them; other roles see that they are with the Supervising Principal..
- **Given** Applications are waiting for approval, **when** The user views the application list as Operations, **then** The review summary says they are waiting for them; other roles see that they are with Operations..
- **Given** A record is waiting for approval, **when** The responsible role views its progress, **then** The approval step says Needs you..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ClientPage.tsx` (`changeSteps`, `AddressChangeCard`), `src/pages/ApplicationPage.tsx` (`applicationSteps`, `ApplicationPage`)

Tests: none yet

### CAP-ROLES-B06: The system rejects a role-restricted action from the wrong role with a FORBIDDEN error naming the required role.

- **Given** A valid actor has a role other than Advisor, **when** They submit an address change or account application through the API, **then** The API returns 403 FORBIDDEN with a message naming Advisor as the required role..
- **Given** A pending address change or application exists, **when** An actor with the wrong role attempts to approve it, **then** The API returns 403 FORBIDDEN with a message naming the required approval role..
- **Given** An actor without the Advisor role submits an invalid address change, **when** The API handles the request, **then** The role check returns 403 before address validation..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B07: The API validates the actor's name and role on write requests.

- **Given** A request attempts a role-restricted write, **when** Its actor name is missing, blank after trimming, or longer than 80 characters, or its role is not recognized, **then** The API rejects the request with a 400 VALIDATION error..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`)

Tests: none yet

### CAP-ROLES-B08: The session hook reports an error when a component uses it outside the session provider.

- **Given** A component is rendered without an ActorProvider ancestor, **when** The component calls useSession, **then** The hook throws an error stating that useSession must be used inside ActorProvider..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`)

Tests: none yet

## Business rules

- Advisor submits account applications and proposes address changes.
- Supervising Principal approves pending address changes; Operations approves submitted account applications.
- The selected role maps to one fixed demo user: Alex Morgan for Advisor, Priya Shah for Supervising Principal and Sam Rivera for Operations.
- Role eligibility does not override record-state rules: approval controls require a pending item, and the address-change form is unavailable while a change is pending.
- Write requests require an actor with a trimmed, nonempty name of at most 80 characters and a recognized role.

## Workflows

### Select an acting role

1. Open the Acting as picker in the top bar.
2. Select Advisor, Supervising Principal or Operations.
3. See the corresponding demo user and role-dependent controls update.
4. Return later in the same browser to restore the saved selection.

### Switch roles for a restricted action

1. Open an action or pending item.
2. If the current role cannot act, read the role guidance and select the required role in the top bar.
3. Use the available action if the record is in the required state.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Requires an actor with the Advisor role to propose an address change. |
| POST | `/api/address-changes/:id/approve` | Requires the role responsible for the pending address change, currently Supervising Principal. |
| POST | `/api/applications` | Requires an actor with the Advisor role to submit an application. |
| POST | `/api/applications/:id/approve` | Requires an actor with the Operations role to approve an application. |

## Security

- There is no login. The browser sends an actor name and role in each write request.
- The server validates the actor shape and checks the supplied role, but does not authenticate the actor or verify that the name matches a demo user.
- Hiding or locking controls in the UI is supplemented by server-side role checks.

## Known issues

- Role selection is a demo mechanism, not an authentication or authorization boundary: a caller can supply any valid role and name to the API.
- The saved-role check uses the in operator on DEMO_USERS, so inherited property names such as toString can be treated as valid saved roles and can cause the session to receive an invalid actor.
- There are no direct tests for role persistence, default selection, actor-shape validation, or useSession outside its provider.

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
