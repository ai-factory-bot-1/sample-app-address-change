---
id: CAP-ROLES
title: Acting-as role selection
description: Users select a demo role in the top bar. The selection identifies the acting user and controls role-specific actions.
sources:
  - server/api.ts
  - src/components/Avatar.tsx
  - src/components/Shell.tsx
  - src/domain/accountOpening.ts
  - src/domain/address.ts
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
      - given: A user opens any app page
        when: The user views the top bar
        then: The Acting as picker offers Advisor, Supervising Principal and Operations.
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
    description: The app starts as Advisor when no role is saved or the saved value is not recognized.
    criteria:
      - given: The browser has no saved role, or has an unrecognized value such as UNKNOWN
        when: The app starts
        then: The Acting as picker shows Advisor.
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
    description: The browser saves the selected role and restores it on a later app visit.
    criteria:
      - given: The app is open
        when: The user selects Operations and reloads the app
        then: The picker shows Operations after the reload.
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
    description: A role change takes effect immediately without reloading the page.
    criteria:
      - given: An address change is waiting for Supervising Principal approval
        when: The user switches from Advisor to Supervising Principal
        then: The approval action becomes available on the current page without a reload.
      - given: An application is waiting for Operations approval
        when: The user switches to Operations
        then: The approval action becomes available on the current page without a reload.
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
        then: It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with their initials.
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
    description: Only an Advisor can start an application or propose an address change.
    criteria:
      - given: The selected role is Supervising Principal or Operations
        when: The user opens the new application page or a client's address-change form
        then: The page explains that an Advisor is required instead of offering the form.
      - given: A valid actor has a role other than Advisor
        when: The actor submits an application or proposes an address change through the API
        then: The API returns a FORBIDDEN error.
    evidence:
      code:
        - path: src/pages/NewApplicationPage.tsx
          symbols:
            - NewApplicationPage
        - path: src/pages/ApplicationsPage.tsx
          symbols:
            - ApplicationsPage
        - path: src/pages/ClientsPage.tsx
          symbols:
            - ClientsPage
        - path: src/pages/ClientPage.tsx
          symbols:
            - AddressChangeForm
        - path: server/api.ts
          symbols:
            - createApi
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ROLES-B10
    description: Only a Supervising Principal can approve an address change waiting for principal approval.
    criteria:
      - given: An address change is waiting for Supervising Principal approval
        when: The selected role is Supervising Principal
        then: The user can select Approve address change.
      - given: An address change is waiting for Supervising Principal approval
        when: The selected role is Advisor or Operations
        then: The page shows that it is waiting for a Supervising Principal instead of offering the approval button.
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
            - approveAddressChange
            - APPROVER_FOR_STATUS
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B11
    description: Only Operations can approve an application waiting for review.
    criteria:
      - given: An application is waiting for Operations review
        when: The selected role is Operations
        then: The user can select Approve and open account.
      - given: An application is waiting for Operations review
        when: The selected role is Advisor or Supervising Principal
        then: The page shows that it is waiting for Operations instead of offering the approval button.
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
            - approveApplication
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: server/api.ts
          symbols:
            - createApi
      tests:
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The API rejects an action attempted by the wrong role with a FORBIDDEN error naming the required role.
    criteria:
      - given: A valid actor has the wrong role for an action and the action reaches its role check
        when: The actor submits the action
        then: The API returns HTTP 403 with code FORBIDDEN and a message naming the required role.
      - given: A valid non-Advisor actor sends an address-change request with invalid address fields
        when: The API processes the request
        then: It returns FORBIDDEN before validating the address.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: server/api.ts
          symbols:
            - createApi
            - errorResponse
            - STATUS
        - path: src/domain/address.ts
          symbols:
            - proposeAddressChange
            - approveAddressChange
        - path: src/domain/accountOpening.ts
          symbols:
            - submitApplication
            - approveApplication
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ROLES-B07
    description: Write requests require an actor with a nonblank name and a known role.
    criteria:
      - given: A write request has a missing actor, a blank or over-80-character actor name, or an unknown role
        when: The API validates the request
        then: It returns HTTP 400 with code VALIDATION.
      - given: An actor name contains leading or trailing spaces
        when: The API accepts the write request
        then: The actor name is trimmed before it is used.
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
    description: A component cannot read the acting session outside its provider.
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

Users select a demo role in the top bar. The selection identifies the acting user and controls role-specific actions.

## Purpose

Advisors, Supervising Principals and Operations staff use the role picker to act as the corresponding demo user without logging in.

## Behaviors

### CAP-ROLES-B01: The top bar offers an Acting as picker with Advisor, Supervising Principal and Operations.

- **Given** A user opens any app page, **when** The user views the top bar, **then** The Acting as picker offers Advisor, Supervising Principal and Operations..

Code: `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/domain/types.ts` (`Role`)

Tests: none yet

### CAP-ROLES-B02: The app starts as Advisor when no role is saved or the saved value is not recognized.

- **Given** The browser has no saved role, or has an unrecognized value such as UNKNOWN, **when** The app starts, **then** The Acting as picker shows Advisor..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The browser saves the selected role and restores it on a later app visit.

- **Given** The app is open, **when** The user selects Operations and reloads the app, **then** The picker shows Operations after the reload..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: A role change takes effect immediately without reloading the page.

- **Given** An address change is waiting for Supervising Principal approval, **when** The user switches from Advisor to Supervising Principal, **then** The approval action becomes available on the current page without a reload..
- **Given** An application is waiting for Operations approval, **when** The user switches to Operations, **then** The approval action becomes available on the current page without a reload..

Code: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/pages/ClientPage.tsx` (`AddressChangeCard`), `src/pages/ApplicationPage.tsx` (`ApplicationPage`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The top bar shows the fixed demo user's name and initials for the selected role.

- **Given** The user selects Advisor, Supervising Principal or Operations, **when** The top bar updates, **then** It shows Alex Morgan, Priya Shah or Sam Rivera respectively, with their initials..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B09: Only an Advisor can start an application or propose an address change.

- **Given** The selected role is Supervising Principal or Operations, **when** The user opens the new application page or a client's address-change form, **then** The page explains that an Advisor is required instead of offering the form..
- **Given** A valid actor has a role other than Advisor, **when** The actor submits an application or proposes an address change through the API, **then** The API returns a FORBIDDEN error..

Code: `src/pages/NewApplicationPage.tsx` (`NewApplicationPage`), `src/pages/ApplicationsPage.tsx` (`ApplicationsPage`), `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/pages/ClientPage.tsx` (`AddressChangeForm`), `server/api.ts` (`createApi`), `src/domain/roles.ts` (`requireRole`), `src/domain/address.ts` (`proposeAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B10: Only a Supervising Principal can approve an address change waiting for principal approval.

- **Given** An address change is waiting for Supervising Principal approval, **when** The selected role is Supervising Principal, **then** The user can select Approve address change..
- **Given** An address change is waiting for Supervising Principal approval, **when** The selected role is Advisor or Operations, **then** The page shows that it is waiting for a Supervising Principal instead of offering the approval button..

Code: `src/pages/ClientPage.tsx` (`AddressChangeCard`, `approverLabel`), `src/domain/address.ts` (`approverRole`, `canApproveAddressChange`, `approveAddressChange`, `APPROVER_FOR_STATUS`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`)

Tests: `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B11: Only Operations can approve an application waiting for review.

- **Given** An application is waiting for Operations review, **when** The selected role is Operations, **then** The user can select Approve and open account..
- **Given** An application is waiting for Operations review, **when** The selected role is Advisor or Supervising Principal, **then** The page shows that it is waiting for Operations instead of offering the approval button..

Code: `src/pages/ApplicationPage.tsx` (`ApplicationPage`), `src/domain/accountOpening.ts` (`APPLICATION_APPROVER`, `isPendingApplication`, `canApproveApplication`, `approveApplication`), `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`createApi`)

Tests: `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B06: The API rejects an action attempted by the wrong role with a FORBIDDEN error naming the required role.

- **Given** A valid actor has the wrong role for an action and the action reaches its role check, **when** The actor submits the action, **then** The API returns HTTP 403 with code FORBIDDEN and a message naming the required role..
- **Given** A valid non-Advisor actor sends an address-change request with invalid address fields, **when** The API processes the request, **then** It returns FORBIDDEN before validating the address..

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`, `errorResponse`, `STATUS`), `src/domain/address.ts` (`proposeAddressChange`, `approveAddressChange`), `src/domain/accountOpening.ts` (`submitApplication`, `approveApplication`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B07: Write requests require an actor with a nonblank name and a known role.

- **Given** A write request has a missing actor, a blank or over-80-character actor name, or an unknown role, **when** The API validates the request, **then** It returns HTTP 400 with code VALIDATION..
- **Given** An actor name contains leading or trailing spaces, **when** The API accepts the write request, **then** The actor name is trimmed before it is used..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: A component cannot read the acting session outside its provider.

- **Given** A component is rendered outside ActorProvider, **when** It calls useSession, **then** The call throws an error stating that useSession must be used inside ActorProvider..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`)

Tests: none yet

## Business rules

- Advisor, Supervising Principal and Operations map respectively to Alex Morgan, Priya Shah and Sam Rivera.
- Advisor is the default when no recognized role is saved.
- Only an Advisor can submit an account application or propose an address change.
- A pending state-change address request requires Supervising Principal approval; a submitted application requires Operations approval.
- Role checks do not replace checks on the record's current status.

## Workflows

### Choose an acting role

1. Open the Acting as picker in the top bar.
2. Select Advisor, Supervising Principal or Operations.
3. The displayed demo user and available actions update immediately.
4. The browser saves the selected role for a later visit.

### Perform a role-restricted action

1. Open the relevant application or client page.
2. Select the role required for the action.
3. Submit the available action; the API checks the actor and required role.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Requires an actor with the Advisor role to propose an address change. |
| POST | `/api/address-changes/:id/approve` | Requires the role assigned to approve the pending address change, currently Supervising Principal. |
| POST | `/api/applications` | Requires an actor with the Advisor role to submit an application. |
| POST | `/api/applications/:id/approve` | Requires an actor with the Operations role to approve an application. |

## Security

- There is no login or authenticated identity; users select a demo role in the browser.
- Write requests supply their own actor name and role. The API validates their shape and checks the role, but does not authenticate the actor or verify that the name matches a demo user.
- Wrong-role actions that reach a role check return HTTP 403 with a FORBIDDEN error.

## Known issues

- The API trusts the actor supplied by the caller, so a caller can claim any recognized role and any valid actor name.
- The saved-role check uses the in operator on DEMO_USERS. An inherited property name such as toString is treated as recognized even though it is not a role, rather than falling back to Advisor.

## Sources

- `server/api.ts`
- `src/components/Avatar.tsx`
- `src/components/Shell.tsx`
- `src/domain/accountOpening.ts`
- `src/domain/address.ts`
- `src/domain/roles.ts`
- `src/domain/types.ts`
- `src/pages/ApplicationPage.tsx`
- `src/pages/ApplicationsPage.tsx`
- `src/pages/ClientPage.tsx`
- `src/pages/ClientsPage.tsx`
- `src/pages/NewApplicationPage.tsx`
- `src/session.tsx`
