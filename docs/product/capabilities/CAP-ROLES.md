---
id: CAP-ROLES
title: Acting-as role selection
description: Users select a demo role in the top bar. The selected role is remembered in the browser and controls which actions are available.
sources:
  - server/api.ts
  - src/components/Avatar.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/types.ts
  - src/domain/validation.ts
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
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
        - path: src/domain/types.ts
          symbols:
            - Role
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The app starts as Advisor when there is no saved role or the saved role is not recognized.
    criteria:
      - given: The browser has no saved acting-as role
        when: The user opens the app
        then: Advisor is selected.
      - given: The browser has a saved role value that is not a property of the demo-user mapping
        when: The user opens the app
        then: Advisor is selected.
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
      - given: The user selects Operations or Supervising Principal
        when: The user reloads or returns to the app in the same browser with local storage intact
        then: The previously selected role is selected.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - initialRole
            - STORAGE_KEY
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: A role selection takes effect immediately without reloading the page.
    criteria:
      - given: A submitted application is open while acting as Advisor
        when: The user selects Operations
        then: The application displays the approval action without a page reload.
      - given: A pending address change is open while acting as Advisor
        when: The user selects Supervising Principal
        then: The change displays the approval action without a page reload.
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
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The top bar shows the fixed demo user's name and initials for the selected role.
    criteria:
      - given: The user selects Advisor
        when: The top bar updates
        then: It shows Alex Morgan and the initials AM.
      - given: The user selects Supervising Principal
        when: The top bar updates
        then: It shows Priya Shah and the initials PS.
      - given: The user selects Operations
        when: The top bar updates
        then: It shows Sam Rivera and the initials SR.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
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
    description: Only an Advisor can access the new application form and its start action.
    criteria:
      - given: The user is acting as Advisor on the account opening list
        when: The page is displayed
        then: It offers Start new application.
      - given: The user is acting as Supervising Principal or Operations
        when: The user opens the new application page
        then: The form is replaced with a message that only an Advisor can start an application.
      - given: The client list is empty
        when: An Advisor views it
        then: The empty state offers Start new application; other roles do not see that action.
    evidence:
      code:
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/session.tsx
          symbols:
            - useSession
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ROLES-B10
    description: Only an Advisor sees the address-change form, and it is locked while a change is pending.
    criteria:
      - given: A client has no pending address change
        when: An Advisor opens the client
        then: The address-change form is available.
      - given: A user is acting as Supervising Principal or Operations
        when: The user opens a client
        then: The address-change section says only an Advisor can change the address.
      - given: A client has a pending address change
        when: An Advisor opens the client
        then: The address-change section is locked until the pending change is approved.
    evidence:
      code:
        - path: src/pages/ClientPage.tsx
          symbols:
            - ClientPage
            - AddressChangeForm
        - path: src/domain/address.ts
          symbols:
            - isPending
        - path: src/session.tsx
          symbols:
            - useSession
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B11
    description: Only the required approver sees the approval action for a pending record.
    criteria:
      - given: An address change is waiting for Supervising Principal approval
        when: The user views it as Supervising Principal
        then: Approve address change is available.
      - given: An address change is waiting for Supervising Principal approval
        when: The user views it as Advisor or Operations
        then: The card says it is waiting for a Supervising Principal and offers no approval button.
      - given: An application is waiting for Operations review
        when: The user views it as Operations
        then: Approve and open account is available.
      - given: An application is waiting for Operations review
        when: The user views it as Advisor or Supervising Principal
        then: The page says it is waiting for Operations and offers no approval button.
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
        - path: src/pages/ApplicationPage.tsx
          symbols:
            - ApplicationPage
        - path: src/domain/accountOpening.ts
          symbols:
            - canApproveApplication
            - isPendingApplication
            - APPLICATION_APPROVER
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B12
    description: Approval summaries identify work waiting for the selected approver.
    criteria:
      - given: At least one address change is pending
        when: The user views the client list as Supervising Principal
        then: The approval summary says Waiting for you; other roles see With the Supervising Principal.
      - given: At least one application is in review
        when: The user views the application list as Operations
        then: The review summary says Waiting for you; other roles see With Operations.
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
    description: The API rejects an action by the wrong role with a FORBIDDEN error naming the required role.
    criteria:
      - given: A valid actor has a role other than Advisor
        when: The actor submits an address change or account application
        then: The API returns 403 with a FORBIDDEN error naming Advisor.
      - given: An address change is pending and the actor is not a Supervising Principal
        when: The actor requests approval
        then: The API returns 403 with a FORBIDDEN error naming Supervising Principal.
      - given: An application exists and the actor is not Operations
        when: The actor requests approval
        then: The API returns 403 with a FORBIDDEN error naming Operations.
      - given: A valid non-Advisor actor submits an invalid proposed address
        when: The API processes the request
        then: It rejects the role with 403 before validating the address.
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
      - given: A write request supplies an actor with a blank name, a name longer than 80 characters after trimming, or an unknown role
        when: The API processes the request
        then: It returns a 400 VALIDATION error.
      - given: A write request omits the actor
        when: The API processes the request
        then: It returns a 400 VALIDATION error.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
            - createApi
            - STATUS
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: A component cannot read the acting-as session outside its provider.
    criteria:
      - given: A component is rendered outside ActorProvider
        when: It calls useSession
        then: The call throws an error stating that useSession must be used inside ActorProvider.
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

Users select a demo role in the top bar. The selected role is remembered in the browser and controls which actions are available.

## Purpose

Advisors, Supervising Principals and Operations staff use the role picker to act as a demo user without logging in. The selected role determines which submission and approval actions they can perform.

## Behaviors

### CAP-ROLES-B01: The top bar offers an Acting as picker with Advisor, Supervising Principal and Operations.

- **Given** The app is open, **when** The user opens the Acting as picker, **then** The picker offers Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/types.ts` (`Role`)

Tests: none yet

### CAP-ROLES-B02: The app starts as Advisor when there is no saved role or the saved role is not recognized.

- **Given** The browser has no saved acting-as role, **when** The user opens the app, **then** Advisor is selected..
- **Given** The browser has a saved role value that is not a property of the demo-user mapping, **when** The user opens the app, **then** Advisor is selected..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later visit.

- **Given** The user selects Operations or Supervising Principal, **when** The user reloads or returns to the app in the same browser with local storage intact, **then** The previously selected role is selected..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: A role selection takes effect immediately without reloading the page.

- **Given** A submitted application is open while acting as Advisor, **when** The user selects Operations, **then** The application displays the approval action without a page reload..
- **Given** A pending address change is open while acting as Advisor, **when** The user selects Supervising Principal, **then** The change displays the approval action without a page reload..

Code: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/pages/ClientPage.tsx` (`AddressChangeCard`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, **when** The top bar updates, **then** It shows Alex Morgan and the initials AM..
- **Given** The user selects Supervising Principal, **when** The top bar updates, **then** It shows Priya Shah and the initials PS..
- **Given** The user selects Operations, **when** The top bar updates, **then** It shows Sam Rivera and the initials SR..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B09: Only an Advisor can access the new application form and its start action.

- **Given** The user is acting as Advisor on the account opening list, **when** The page is displayed, **then** It offers Start new application..
- **Given** The user is acting as Supervising Principal or Operations, **when** The user opens the new application page, **then** The form is replaced with a message that only an Advisor can start an application..
- **Given** The client list is empty, **when** An Advisor views it, **then** The empty state offers Start new application; other roles do not see that action..

Code: `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/session.tsx` (`useSession`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ROLES-B10: Only an Advisor sees the address-change form, and it is locked while a change is pending.

- **Given** A client has no pending address change, **when** An Advisor opens the client, **then** The address-change form is available..
- **Given** A user is acting as Supervising Principal or Operations, **when** The user opens a client, **then** The address-change section says only an Advisor can change the address..
- **Given** A client has a pending address change, **when** An Advisor opens the client, **then** The address-change section is locked until the pending change is approved..

Code: `src/pages/ClientPage.tsx` (`ClientPage`, `AddressChangeForm`), `src/domain/address.ts` (`isPending`), `src/session.tsx` (`useSession`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B11: Only the required approver sees the approval action for a pending record.

- **Given** An address change is waiting for Supervising Principal approval, **when** The user views it as Supervising Principal, **then** Approve address change is available..
- **Given** An address change is waiting for Supervising Principal approval, **when** The user views it as Advisor or Operations, **then** The card says it is waiting for a Supervising Principal and offers no approval button..
- **Given** An application is waiting for Operations review, **when** The user views it as Operations, **then** Approve and open account is available..
- **Given** An application is waiting for Operations review, **when** The user views it as Advisor or Supervising Principal, **then** The page says it is waiting for Operations and offers no approval button..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `APPROVER_FOR_STATUS`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`canApproveApplication`, `isPendingApplication`, `APPLICATION_APPROVER`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B12: Approval summaries identify work waiting for the selected approver.

- **Given** At least one address change is pending, **when** The user views the client list as Supervising Principal, **then** The approval summary says Waiting for you; other roles see With the Supervising Principal..
- **Given** At least one application is in review, **when** The user views the application list as Operations, **then** The review summary says Waiting for you; other roles see With Operations..

Code: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/session.tsx` (`useSession`)

Tests: none yet

### CAP-ROLES-B06: The API rejects an action by the wrong role with a FORBIDDEN error naming the required role.

- **Given** A valid actor has a role other than Advisor, **when** The actor submits an address change or account application, **then** The API returns 403 with a FORBIDDEN error naming Advisor..
- **Given** An address change is pending and the actor is not a Supervising Principal, **when** The actor requests approval, **then** The API returns 403 with a FORBIDDEN error naming Supervising Principal..
- **Given** An application exists and the actor is not Operations, **when** The actor requests approval, **then** The API returns 403 with a FORBIDDEN error naming Operations..
- **Given** A valid non-Advisor actor submits an invalid proposed address, **when** The API processes the request, **then** It rejects the role with 403 before validating the address..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`, `approverRole`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`, `APPLICATION_APPROVER`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/errors.ts` (`DomainError`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B07: The API validates the actor supplied with each write request.

- **Given** A write request supplies an actor with a blank name, a name longer than 80 characters after trimming, or an unknown role, **when** The API processes the request, **then** It returns a 400 VALIDATION error..
- **Given** A write request omits the actor, **when** The API processes the request, **then** It returns a 400 VALIDATION error..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`, `STATUS`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/validation.ts` (`toFieldErrors`)

Tests: none yet

### CAP-ROLES-B08: A component cannot read the acting-as session outside its provider.

- **Given** A component is rendered outside ActorProvider, **when** It calls useSession, **then** The call throws an error stating that useSession must be used inside ActorProvider..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`)

Tests: none yet

## Business rules

- The selectable roles are Advisor, Supervising Principal and Operations.
- The demo actor for Advisor is Alex Morgan, for Supervising Principal is Priya Shah, and for Operations is Sam Rivera.
- Only an Advisor may submit an application or propose an address change.
- A pending state-change address request requires Supervising Principal approval.
- A submitted account application requires Operations approval.
- The role is stored in browser local storage and defaults to Advisor when no recognized value is saved.
- A write request must include an actor with a trimmed, nonempty name of at most 80 characters and a known role.

## Workflows

### Select an acting role

1. Open the Acting as picker in the top bar.
2. Select Advisor, Supervising Principal or Operations.
3. The top bar updates the demo user's name and the current page updates its available actions.
4. The browser saves the role for the next visit.

### Act in the required role

1. Open a client or application.
2. If the relevant action is locked, select the role named in the page.
3. Use the available submission or approval action.
4. The API validates the supplied actor and enforces the action's role requirement.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Requires an actor with the Advisor role to propose an address change. |
| POST | `/api/address-changes/:id/approve` | Requires the role assigned to approve the pending address change, currently Supervising Principal. |
| POST | `/api/applications` | Requires an actor with the Advisor role to submit an application. |
| POST | `/api/applications/:id/approve` | Requires an actor with the Operations role to approve an application. |

## Security

- There is no login or authenticated session; users choose their demo role in the browser.
- The API validates and checks the actor supplied in each write request, but does not authenticate the actor or verify that the name belongs to the supplied role.
- Wrong-role requests return 403 FORBIDDEN when the applicable role check is reached. Missing or invalid actors return 400 VALIDATION.

## Known issues

- The API trusts the caller-supplied actor, so role checks are not an authentication boundary.
- Saved-role validation uses the JavaScript in operator against DEMO_USERS; an inherited property name can be treated as a recognized role even though it is not a demo role.

## Sources

- `server/api.ts`
- `src/components/Avatar.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/domain/validation.ts`
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
- `src/session.tsx`
