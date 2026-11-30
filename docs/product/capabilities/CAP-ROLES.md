---
id: CAP-ROLES
title: Acting as a role
description: There is no login. Users pick Advisor, Supervising Principal or Operations in the top bar, and the app remembers the choice. The chosen role and its demo user are sent with every write request. The domain and the API check that role.
sources:
  - server/api.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/Shell.tsx
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: The system shows an "Acting as" picker in the top bar. It lists Advisor, Supervising Principal and Operations, and shows the current role as selected.
    criteria:
      - given: The app is open
        when: The user looks at the top bar
        then: A select labelled "Acting as" shows the options Advisor, Supervising Principal and Operations
      - given: The user is acting as Advisor
        when: The user chooses Supervising Principal in the picker
        then: The picker shows Supervising Principal and the current actor becomes the Supervising Principal demo user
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
    description: The system starts a visit as Advisor, unless a valid role was saved earlier in the browser.
    criteria:
      - given: Nothing is saved under the role key in local storage
        when: The app loads
        then: The role is Advisor
      - given: Local storage holds a role key that matches a demo user
        when: The app loads
        then: The app starts in that role
      - given: Local storage holds a value that is not a demo user key
        when: The app loads
        then: The app starts as Advisor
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
    description: The system remembers the chosen role in the browser, so it is still selected after a reload.
    criteria:
      - given: The user is acting as Advisor
        when: The user picks Operations
        then: The value "OPERATIONS" is written to local storage under "advisor-workstation.role" and the app switches to Operations
      - given: The user picked Operations earlier
        when: The user reloads the page
        then: The picker shows Operations
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - STORAGE_KEY
            - initialRole
        - path: src/components/Shell.tsx
          symbols:
            - Shell
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B04
    description: Each role maps to one fixed demo user. The app sends that user as the actor with each action, and shows the name and initials in the top bar.
    criteria:
      - given: The role is Advisor
        when: The top bar renders
        then: The user chip shows the name Alex Morgan with the initials "AM"
      - given: The role is Supervising Principal or Operations
        when: The top bar renders
        then: The user chip shows Priya Shah ("PS") or Sam Rivera ("SR")
      - given: The user switches role
        when: A page reads the actor
        then: The page gets the demo user for that role, with a name and a role
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - useSession
            - SessionContext
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The avatar next to the user's name shows the first letter of the first name and of the last name in upper case. It is hidden from screen readers, because the name is written next to it.
    criteria:
      - given: A name with two or more words
        when: The avatar renders
        then: It shows the first letter of the first word and of the last word, in upper case
      - given: A one-word name
        when: The avatar renders
        then: It shows one letter
      - given: The avatar is rendered
        when: A screen reader reads the page
        then: The avatar is skipped (aria-hidden)
    evidence:
      code:
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The system lets only the Advisor role propose an address change or submit an account application. It lets only the Supervising Principal approve an address change, and only Operations approve an account application. Any other role gets a FORBIDDEN error.
    criteria:
      - given: The actor is not an Advisor
        when: They propose an address change
        then: The domain throws FORBIDDEN with "You need the Advisor role to propose an address change."
      - given: The actor is not a Supervising Principal
        when: They approve a pending address change
        then: The domain throws FORBIDDEN with "You need the Supervising Principal role to approve an address change."
      - given: The actor is not Operations
        when: They approve an account application
        then: The domain throws FORBIDDEN with "You need the Operations role to approve an account application."
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
      tests:
        - path: src/domain/address.test.ts
          name: only lets an Advisor propose a change
        - path: src/domain/address.test.ts
          name: only lets a Supervising Principal approve
        - path: src/domain/address.test.ts
          name: names the Supervising Principal as the approver of a pending move
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
  - id: CAP-ROLES-B07
    description: The API turns a role failure into HTTP 403 with code FORBIDDEN. It checks the role before it validates the rest of the body.
    criteria:
      - given: A pending address change exists
        when: An Advisor posts to approve it
        then: The API responds 403
      - given: The actor is a Supervising Principal
        when: They post an address change with an invalid address
        then: The API responds 403, not 400, because the role is checked first
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - errorResponse
            - readActor
        - path: src/domain/roles.ts
          symbols:
            - requireRole
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: server/api.test.ts
          name: checks the role before validating the address (403, not 400)
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The API rejects an actor in a request body that has no name, a name over 80 characters, or a role that is not one of the three roles. It responds with a VALIDATION error.
    criteria:
      - given: A POST body whose actor has an unknown role or an empty name
        when: The API reads the actor
        then: It responds 400 with code VALIDATION and a field error for the actor path
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B09
    description: The page code reads the current actor from a shared session. Using it outside the provider throws an error.
    criteria:
      - given: A component is rendered inside ActorProvider
        when: It calls useSession
        then: It gets the current actor and a setRole function
      - given: A component is rendered outside ActorProvider
        when: It calls useSession
        then: It throws "useSession must be used inside ActorProvider"
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - ActorProvider
            - SessionContext
            - Session
      tests: []
    provenance: inferred
---

# Acting as a role

There is no login. Users pick Advisor, Supervising Principal or Operations in the top bar, and the app remembers the choice. The chosen role and its demo user are sent with every write request. The domain and the API check that role.

## Purpose

Lets a demo user, product owner or tester switch between the three staff roles without signing in. Each role can do different things: advisors request changes, the Supervising Principal approves address changes, and Operations approves account applications.

## Behaviors

### CAP-ROLES-B01: The system shows an "Acting as" picker in the top bar. It lists Advisor, Supervising Principal and Operations, and shows the current role as selected.

- **Given** The app is open, **when** The user looks at the top bar, **then** A select labelled "Acting as" shows the options Advisor, Supervising Principal and Operations.
- **Given** The user is acting as Advisor, **when** The user chooses Supervising Principal in the picker, **then** The picker shows Supervising Principal and the current actor becomes the Supervising Principal demo user.

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/session.tsx` (`useSession`, `ActorProvider`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The system starts a visit as Advisor, unless a valid role was saved earlier in the browser.

- **Given** Nothing is saved under the role key in local storage, **when** The app loads, **then** The role is Advisor.
- **Given** Local storage holds a role key that matches a demo user, **when** The app loads, **then** The app starts in that role.
- **Given** Local storage holds a value that is not a demo user key, **when** The app loads, **then** The app starts as Advisor.

Code: `src/session.tsx` (`initialRole`, `STORAGE_KEY`, `ActorProvider`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The system remembers the chosen role in the browser, so it is still selected after a reload.

- **Given** The user is acting as Advisor, **when** The user picks Operations, **then** The value "OPERATIONS" is written to local storage under "advisor-workstation.role" and the app switches to Operations.
- **Given** The user picked Operations earlier, **when** The user reloads the page, **then** The picker shows Operations.

Code: `src/session.tsx` (`ActorProvider`, `STORAGE_KEY`, `initialRole`), `src/components/Shell.tsx` (`Shell`)

Tests: none yet

### CAP-ROLES-B04: Each role maps to one fixed demo user. The app sends that user as the actor with each action, and shows the name and initials in the top bar.

- **Given** The role is Advisor, **when** The top bar renders, **then** The user chip shows the name Alex Morgan with the initials "AM".
- **Given** The role is Supervising Principal or Operations, **when** The top bar renders, **then** The user chip shows Priya Shah ("PS") or Sam Rivera ("SR").
- **Given** The user switches role, **when** A page reads the actor, **then** The page gets the demo user for that role, with a name and a role.

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/session.tsx` (`ActorProvider`, `useSession`, `SessionContext`), `src/components/Shell.tsx` (`Shell`), `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B05: The avatar next to the user's name shows the first letter of the first name and of the last name in upper case. It is hidden from screen readers, because the name is written next to it.

- **Given** A name with two or more words, **when** The avatar renders, **then** It shows the first letter of the first word and of the last word, in upper case.
- **Given** A one-word name, **when** The avatar renders, **then** It shows one letter.
- **Given** The avatar is rendered, **when** A screen reader reads the page, **then** The avatar is skipped (aria-hidden).

Code: `src/components/Avatar.tsx` (`Avatar`, `initials`)

Tests: none yet

### CAP-ROLES-B06: The system lets only the Advisor role propose an address change or submit an account application. It lets only the Supervising Principal approve an address change, and only Operations approve an account application. Any other role gets a FORBIDDEN error.

- **Given** The actor is not an Advisor, **when** They propose an address change, **then** The domain throws FORBIDDEN with "You need the Advisor role to propose an address change.".
- **Given** The actor is not a Supervising Principal, **when** They approve a pending address change, **then** The domain throws FORBIDDEN with "You need the Supervising Principal role to approve an address change.".
- **Given** The actor is not Operations, **when** They approve an account application, **then** The domain throws FORBIDDEN with "You need the Operations role to approve an account application.".

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`)

Tests: `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/address.test.ts`: "names the Supervising Principal as the approver of a pending move"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B07: The API turns a role failure into HTTP 403 with code FORBIDDEN. It checks the role before it validates the rest of the body.

- **Given** A pending address change exists, **when** An Advisor posts to approve it, **then** The API responds 403.
- **Given** The actor is a Supervising Principal, **when** They post an address change with an invalid address, **then** The API responds 403, not 400, because the role is checked first.

Code: `server/api.ts` (`createApi`, `STATUS`, `errorResponse`, `readActor`), `src/domain/roles.ts` (`requireRole`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"

### CAP-ROLES-B08: The API rejects an actor in a request body that has no name, a name over 80 characters, or a role that is not one of the three roles. It responds with a VALIDATION error.

- **Given** A POST body whose actor has an unknown role or an empty name, **when** The API reads the actor, **then** It responds 400 with code VALIDATION and a field error for the actor path.

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`)

Tests: none yet

### CAP-ROLES-B09: The page code reads the current actor from a shared session. Using it outside the provider throws an error.

- **Given** A component is rendered inside ActorProvider, **when** It calls useSession, **then** It gets the current actor and a setRole function.
- **Given** A component is rendered outside ActorProvider, **when** It calls useSession, **then** It throws "useSession must be used inside ActorProvider".

Code: `src/session.tsx` (`useSession`, `ActorProvider`, `SessionContext`, `Session`)

Tests: none yet

## Business rules

- Three roles exist: ADVISOR ("Advisor"), SUPERVISING_PRINCIPAL ("Supervising Principal") and OPERATIONS ("Operations").
- Each role has exactly one demo user: Alex Morgan (Advisor), Priya Shah (Supervising Principal), Sam Rivera (Operations).
- The default role is Advisor.
- Only an Advisor can propose an address change and submit an account application.
- Only a Supervising Principal can approve a pending address change. Only Operations can approve a submitted application.
- The role check message is "You need the <Role label> role to <action>."
- The role is checked before the request body is validated.
- The role choice is stored in local storage under "advisor-workstation.role". Test setup clears local storage after every test.

## Workflows

### Switch role to perform an action

1. The user opens the app. It starts as Advisor, or as the saved role.
2. The user picks another role in the "Acting as" select in the top bar.
3. The app saves the role in local storage and updates the name and initials in the top bar.
4. Pages read the new actor from the session and send it in the body of their write requests.
5. The server checks the role and either performs the action or responds 403.

## API

None identified.

## Security

- There is no authentication. The role is chosen in the browser and sent in the request body as "actor". The server trusts that value, so the role check is a demo guard, not real access control.
- The server re-checks the role on each write (requireRole), so hiding or disabling controls in the UI is not the only guard.
- The role is stored in local storage as plain text. Any user of the browser can change it.

## Known issues

- initialRole checks `stored in DEMO_USERS`. A stored value such as "constructor" would pass that check and break the actor lookup. Only a hand-edited local storage value would do this. TODO-VERIFY: whether this crashes at runtime.
- No test covers saving the role to local storage, restoring it, or falling back to Advisor.
- No test covers the Avatar initials or the user chip in the top bar.
- There is no server-side identity. The actor name in a request can be any string up to 80 characters, and it is written into the audit history.

## Sources

- `server/api.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/Shell.tsx`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/session.tsx`
