---
id: CAP-ROLES
title: Acting-as role selection
description: "There is no login. A picker in the top bar sets who the user acts as: Advisor, Supervising Principal or Operations. The choice sets which actions the screens offer. The browser remembers it, and the server checks the role on each protected action."
sources:
  - server/api.ts
  - src/components/Shell.tsx
  - src/domain/roles.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: 'The system shows an "Acting as" picker in the top bar with three choices: Advisor, Supervising Principal and Operations.'
    criteria:
      - given: The app is open on any page
        when: The user looks at the top bar
        then: A select labelled "Acting as" is shown, with the options Advisor, Supervising Principal and Operations.
      - given: The picker shows the current role
        when: The user chooses another option
        then: The picker shows the new role and the page switches to it without a reload.
    evidence:
      code:
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
        - path: src/session.tsx
          symbols:
            - useSession
            - ActorProvider
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The system starts as Advisor when no valid role is saved in the browser.
    criteria:
      - given: The browser has no saved role
        when: The app loads
        then: The role is Advisor and the picker shows Advisor.
      - given: The browser has a saved value that is not Advisor, Supervising Principal or Operations
        when: The app loads
        then: The role is Advisor.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - initialRole
            - ActorProvider
            - STORAGE_KEY
      tests:
        - path: src/App.test.tsx
          name: lets an advisor submit a new application
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The system remembers the chosen role in the browser and restores it on the next visit.
    criteria:
      - given: The user is acting as Operations
        when: The user picks Supervising Principal
        then: The value SUPERVISING_PRINCIPAL is saved in local storage under the key "advisor-workstation.role".
      - given: A valid role is saved in local storage
        when: The user reloads the app
        then: The app starts with that role and the picker shows it.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - initialRole
            - STORAGE_KEY
            - SessionContext
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: Each role maps to one fixed demo user, and the top bar shows that user's name and initials.
    criteria:
      - given: The role is Advisor
        when: The top bar renders
        then: It shows the user Alex Morgan with the initials mark "AM".
      - given: The role is Supervising Principal or Operations
        when: The top bar renders
        then: It shows Priya Shah or Sam Rivera, with the initials mark for that name.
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
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The system gives every screen the current user (name and role), so the screens offer or lock actions to match the role.
    criteria:
      - given: The user acts as Advisor and has requested a move to another state
        when: The user switches to Supervising Principal
        then: The approve action for the pending address change is offered, with no reload.
      - given: The user acts as Operations on a submitted application
        when: The page shows the application
        then: The "Approve and open account" button is offered.
      - given: The user is not in the role an action needs
        when: The screen shows that action
        then: It shows a locked message that tells the user to switch role in the top bar.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - SessionContext
            - ActorProvider
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The server rejects an action with 403 FORBIDDEN when the actor's role is not the one the action needs. The message reads "You need the <role> role to <action>."
    criteria:
      - given: An Advisor sends a request to approve an address change
        when: The server handles it
        then: It answers 403.
      - given: A Supervising Principal sends an address change
        when: The server handles it
        then: It answers 403 and does not check the address first.
      - given: An Advisor tries to approve an account application
        when: The domain function runs
        then: It throws "You need the Operations role to approve an account application."
      - given: A non-Advisor tries to propose an address change
        when: The domain function runs
        then: It throws "You need the Advisor role to propose an address change."
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
    provenance: inferred
  - id: CAP-ROLES-B07
    description: "The server validates the actor that comes with each write request: a name of 1 to 80 characters and one of the three known roles."
    criteria:
      - given: A POST body has no actor, or an actor with an unknown role or an empty name
        when: The server handles it
        then: It answers 400 VALIDATION with the message "Check the highlighted fields."
      - given: A POST body has a valid actor
        when: The server handles it
        then: It reads the actor and checks the role the action needs.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The browser fails fast if a component reads the session outside the role provider.
    criteria:
      - given: A component calls useSession with no ActorProvider above it
        when: It renders
        then: It throws the error "useSession must be used inside ActorProvider".
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - SessionContext
      tests: []
    provenance: inferred
---

# Acting-as role selection

There is no login. A picker in the top bar sets who the user acts as: Advisor, Supervising Principal or Operations. The choice sets which actions the screens offer. The browser remembers it, and the server checks the role on each protected action.

## Purpose

Demo users pick a role to try each part of the approval flows: advisors request, Supervising Principals and Operations approve. The role replaces a login.

## Behaviors

### CAP-ROLES-B01: The system shows an "Acting as" picker in the top bar with three choices: Advisor, Supervising Principal and Operations.

- **Given** The app is open on any page, **when** The user looks at the top bar, **then** A select labelled "Acting as" is shown, with the options Advisor, Supervising Principal and Operations..
- **Given** The picker shows the current role, **when** The user chooses another option, **then** The picker shows the new role and the page switches to it without a reload..

Code: `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/session.tsx` (`useSession`, `ActorProvider`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The system starts as Advisor when no valid role is saved in the browser.

- **Given** The browser has no saved role, **when** The app loads, **then** The role is Advisor and the picker shows Advisor..
- **Given** The browser has a saved value that is not Advisor, Supervising Principal or Operations, **when** The app loads, **then** The role is Advisor..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"

### CAP-ROLES-B03: The system remembers the chosen role in the browser and restores it on the next visit.

- **Given** The user is acting as Operations, **when** The user picks Supervising Principal, **then** The value SUPERVISING_PRINCIPAL is saved in local storage under the key "advisor-workstation.role"..
- **Given** A valid role is saved in local storage, **when** The user reloads the app, **then** The app starts with that role and the picker shows it..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`, `SessionContext`)

Tests: none yet

### CAP-ROLES-B04: Each role maps to one fixed demo user, and the top bar shows that user's name and initials.

- **Given** The role is Advisor, **when** The top bar renders, **then** It shows the user Alex Morgan with the initials mark "AM"..
- **Given** The role is Supervising Principal or Operations, **when** The top bar renders, **then** It shows Priya Shah or Sam Rivera, with the initials mark for that name..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B05: The system gives every screen the current user (name and role), so the screens offer or lock actions to match the role.

- **Given** The user acts as Advisor and has requested a move to another state, **when** The user switches to Supervising Principal, **then** The approve action for the pending address change is offered, with no reload..
- **Given** The user acts as Operations on a submitted application, **when** The page shows the application, **then** The "Approve and open account" button is offered..
- **Given** The user is not in the role an action needs, **when** The screen shows that action, **then** It shows a locked message that tells the user to switch role in the top bar..

Code: `src/session.tsx` (`useSession`, `SessionContext`, `ActorProvider`), `src/components/Shell.tsx` (`Shell`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B06: The server rejects an action with 403 FORBIDDEN when the actor's role is not the one the action needs. The message reads "You need the <role> role to <action>."

- **Given** An Advisor sends a request to approve an address change, **when** The server handles it, **then** It answers 403..
- **Given** A Supervising Principal sends an address change, **when** The server handles it, **then** It answers 403 and does not check the address first..
- **Given** An Advisor tries to approve an account application, **when** The domain function runs, **then** It throws "You need the Operations role to approve an account application.".
- **Given** A non-Advisor tries to propose an address change, **when** The domain function runs, **then** It throws "You need the Advisor role to propose an address change.".

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`, `STATUS`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"

### CAP-ROLES-B07: The server validates the actor that comes with each write request: a name of 1 to 80 characters and one of the three known roles.

- **Given** A POST body has no actor, or an actor with an unknown role or an empty name, **when** The server handles it, **then** It answers 400 VALIDATION with the message "Check the highlighted fields.".
- **Given** A POST body has a valid actor, **when** The server handles it, **then** It reads the actor and checks the role the action needs..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: The browser fails fast if a component reads the session outside the role provider.

- **Given** A component calls useSession with no ActorProvider above it, **when** It renders, **then** It throws the error "useSession must be used inside ActorProvider"..

Code: `src/session.tsx` (`useSession`, `SessionContext`)

Tests: none yet

## Business rules

- There are exactly three roles: Advisor (ADVISOR), Supervising Principal (SUPERVISING_PRINCIPAL) and Operations (OPERATIONS).
- Each role has one demo user: Alex Morgan (Advisor), Priya Shah (Supervising Principal), Sam Rivera (Operations).
- The default role is Advisor.
- The role is stored in local storage under "advisor-workstation.role" and is read once, when the provider mounts.
- The role decides which actions a screen offers. The server enforces the role per action with requireRole.
- The role names shown to users come from ROLE_LABELS and also appear in error messages.

## Workflows

### Switch role and act

1. The user opens the app. The role is the saved one, or Advisor.
2. The user picks another role in the "Acting as" select in the top bar.
3. The session saves the role to local storage and the user chip shows the new name.
4. The screens show the actions that role may take and lock the others.
5. The user takes an action, and the browser sends the user's name and role in the request body as actor.
6. The server checks the role. It answers 403 if the role is wrong.

## API

None identified.

## Security

- There is no authentication. The browser sends the actor (name and role) in the POST body, and the server trusts it. The role picker is a demo control, not an access control.
- The server checks the role on every protected write. The Advisor role is needed to propose an address change and submit an application. The Supervising Principal role is needed to approve an address change. The Operations role is needed to approve an application.
- The server checks the role before it validates the input, so a wrong role gets 403 rather than 400.
- Reads (GET) need no actor and are open to every role.

## Known issues

- Anyone can send any actor in a request, so the server enforces roles only as a demo guard and cannot tell who the caller really is.
- initialRole uses the `in` operator on DEMO_USERS, so a saved value such as "toString" passes the check but is not a real role. TODO-VERIFY: whether this breaks the app.
- The audit history records the actor name from the request body, and the server does not check that the name matches the role's demo user.
- No test covers saving or restoring the role in local storage. src/test/setup.ts only clears local storage after each test.

## Sources

- `server/api.ts`
- `src/components/Shell.tsx`
- `src/domain/roles.ts`
- `src/session.tsx`
