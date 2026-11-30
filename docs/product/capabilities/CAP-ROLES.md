---
id: CAP-ROLES
title: Acting-as role switching
description: There is no login. The user picks Advisor, Supervising Principal or Operations in the top bar. The chosen role becomes the acting user for the app, and the role decides which actions are available.
sources:
  - src/components/Shell.tsx
  - src/domain/roles.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: 'The top bar shows an "Acting as" picker with the three roles: Advisor, Supervising Principal and Operations.'
    criteria:
      - given: The app is open on any page
        when: The user looks at the top bar
        then: A select labelled "Acting as" shows the current role, and its options are Advisor, Supervising Principal and Operations.
      - given: The app is open
        when: The user picks a different role in the select
        then: The select shows the new role.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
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
    description: Each role maps to one fixed demo user. The top bar shows that user's name and initials, and the user is sent as the actor on API writes.
    criteria:
      - given: The Advisor role is selected
        when: The top bar renders
        then: It shows the name Alex Morgan with the initials mark "AM".
      - given: The Supervising Principal role is selected
        when: The top bar renders
        then: It shows Priya Shah.
      - given: The Operations role is selected
        when: The top bar renders
        then: It shows Sam Rivera.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - SessionContext
            - useSession
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The app starts as Advisor. It remembers the chosen role in the browser across reloads, and falls back to Advisor when the stored value is not a known role.
    criteria:
      - given: No role is stored in the browser
        when: The app loads
        then: The acting role is Advisor.
      - given: The user picked Operations earlier
        when: The app is reloaded in the same browser
        then: The acting role is Operations.
      - given: The stored role value is not one of the demo roles
        when: The app loads
        then: The acting role is Advisor.
      - given: The user picks a role
        when: The pick is made
        then: The role is saved in local storage under the key "advisor-workstation.role".
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - STORAGE_KEY
            - initialRole
            - useSession
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: Changing the role takes effect at once, with no reload. Every page that reads the session uses the new acting user for what it shows and what it sends.
    criteria:
      - given: A client has an address change awaiting approval and the role is Advisor
        when: The user switches to Supervising Principal
        then: The "Approve address change" button replaces the locked message on the change card.
      - given: An application is awaiting approval and the role is Advisor
        when: The user switches to Operations
        then: The "Approve and open account" button appears.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
            - SessionContext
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
    description: The server rejects an action when the actor's role is not the required one. It answers 403 with a message naming the role needed.
    criteria:
      - given: An address change is pending
        when: An Advisor actor calls the approve endpoint
        then: The response is 403.
      - given: An actor who is not an Advisor proposes an address change
        when: The request is handled
        then: The error reads "You need the Advisor role to propose an address change."
      - given: An actor who is not a Supervising Principal approves an address change
        when: The request is handled
        then: The error reads "You need the Supervising Principal role to approve an address change."
      - given: An actor who is not Operations approves an application
        when: The request is handled
        then: The error reads "You need the Operations role to approve an account application."
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The server checks the actor's role before it validates the rest of the request. A wrong-role request with an invalid body gets 403, not 400.
    criteria:
      - given: The actor is a Supervising Principal and the proposed address is invalid
        when: The actor posts an address change
        then: The response is 403, not 400.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
      tests:
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
---

# Acting-as role switching

There is no login. The user picks Advisor, Supervising Principal or Operations in the top bar. The chosen role becomes the acting user for the app, and the role decides which actions are available.

## Purpose

Demo users and testers switch between the three roles to walk through flows that need different people, such as an advisor requesting a change and a Supervising Principal approving it. It replaces a login in this sample app.

## Behaviors

### CAP-ROLES-B01: The top bar shows an "Acting as" picker with the three roles: Advisor, Supervising Principal and Operations.

- **Given** The app is open on any page, **when** The user looks at the top bar, **then** A select labelled "Acting as" shows the current role, and its options are Advisor, Supervising Principal and Operations..
- **Given** The app is open, **when** The user picks a different role in the select, **then** The select shows the new role..

Code: `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: Each role maps to one fixed demo user. The top bar shows that user's name and initials, and the user is sent as the actor on API writes.

- **Given** The Advisor role is selected, **when** The top bar renders, **then** It shows the name Alex Morgan with the initials mark "AM"..
- **Given** The Supervising Principal role is selected, **when** The top bar renders, **then** It shows Priya Shah..
- **Given** The Operations role is selected, **when** The top bar renders, **then** It shows Sam Rivera..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B03: The app starts as Advisor. It remembers the chosen role in the browser across reloads, and falls back to Advisor when the stored value is not a known role.

- **Given** No role is stored in the browser, **when** The app loads, **then** The acting role is Advisor..
- **Given** The user picked Operations earlier, **when** The app is reloaded in the same browser, **then** The acting role is Operations..
- **Given** The stored role value is not one of the demo roles, **when** The app loads, **then** The acting role is Advisor..
- **Given** The user picks a role, **when** The pick is made, **then** The role is saved in local storage under the key "advisor-workstation.role"..

Code: `src/session.tsx` (`ActorProvider`, `STORAGE_KEY`, `initialRole`, `useSession`)

Tests: none yet

### CAP-ROLES-B04: Changing the role takes effect at once, with no reload. Every page that reads the session uses the new acting user for what it shows and what it sends.

- **Given** A client has an address change awaiting approval and the role is Advisor, **when** The user switches to Supervising Principal, **then** The "Approve address change" button replaces the locked message on the change card..
- **Given** An application is awaiting approval and the role is Advisor, **when** The user switches to Operations, **then** The "Approve and open account" button appears..

Code: `src/session.tsx` (`ActorProvider`, `useSession`, `SessionContext`), `src/components/Shell.tsx` (`Shell`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B05: The server rejects an action when the actor's role is not the required one. It answers 403 with a message naming the role needed.

- **Given** An address change is pending, **when** An Advisor actor calls the approve endpoint, **then** The response is 403..
- **Given** An actor who is not an Advisor proposes an address change, **when** The request is handled, **then** The error reads "You need the Advisor role to propose an address change.".
- **Given** An actor who is not a Supervising Principal approves an address change, **when** The request is handled, **then** The error reads "You need the Supervising Principal role to approve an address change.".
- **Given** An actor who is not Operations approves an application, **when** The request is handled, **then** The error reads "You need the Operations role to approve an account application.".

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B06: The server checks the actor's role before it validates the rest of the request. A wrong-role request with an invalid body gets 403, not 400.

- **Given** The actor is a Supervising Principal and the proposed address is invalid, **when** The actor posts an address change, **then** The response is 403, not 400..

Code: `src/domain/roles.ts` (`requireRole`)

Tests: `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

## Business rules

- There are exactly three roles: ADVISOR (Advisor), SUPERVISING_PRINCIPAL (Supervising Principal) and OPERATIONS (Operations).
- Each role has one demo user: Alex Morgan (Advisor), Priya Shah (Supervising Principal), Sam Rivera (Operations).
- The default role is Advisor.
- The role is stored in the browser's local storage, not on the server.
- A single role is required for each guarded action: the Advisor proposes address changes and submits applications, the Supervising Principal approves address changes, and Operations approves applications.
- Role checks are made with requireRole in the domain layer. The UI hides or locks actions for other roles, but the server enforces the rule.

## Workflows

### Switch the acting role

1. The user opens any page.
2. The user chooses a role in the "Acting as" select in the top bar.
3. The session saves the role to local storage and updates the acting user.
4. The top bar shows the new user's name and initials.
5. Pages re-render with the actions available to that role.

## API

None identified.

## Security

- There is no authentication. The role is picked by the user, and anyone can act as any role.
- The server trusts the actor (name and role) sent in the POST body. It only checks that the name is 1–80 characters and the role is one of the three known roles. It does not check that the name matches the role.
- Role enforcement happens on the server through requireRole, so hiding buttons in the UI is not the only guard.
- The role check runs before field validation, so a wrong-role caller gets no field-level feedback.

## Known issues

- The role is a client-side choice and can be forged in API calls. This is by design for the demo and is not suitable for production.
- initialRole uses the `in` operator on DEMO_USERS, so inherited property names such as "toString" stored in local storage would pass the check. TODO-VERIFY: whether this causes a failure in practice.
- Local storage access is not wrapped in error handling. TODO-VERIFY: behavior when storage is blocked.
- The role is not synced between open tabs. Another tab picks up a change only after a reload.

## Sources

- `src/components/Shell.tsx`
- `src/domain/roles.ts`
- `src/session.tsx`
