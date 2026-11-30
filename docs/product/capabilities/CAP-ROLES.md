---
id: CAP-ROLES
title: Acting-as role selection
description: "There is no login. A picker in the top bar sets who the user acts as: Advisor, Supervising Principal or Operations. The browser remembers the choice, the screens offer or lock actions to match it, and the server checks the role on each protected write."
sources:
  - server/api.ts
  - src/components/Avatar.tsx
  - src/components/Field.tsx
  - src/components/Shell.tsx
  - src/domain/errors.ts
  - src/domain/roles.ts
  - src/domain/validation.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: 'The system shows an "Acting as" picker in the top bar with three choices: Advisor, Supervising Principal and Operations.'
    criteria:
      - given: Any page is open
        when: The user looks at the top bar
        then: A select labelled "Acting as" is shown. Its options are Advisor, Supervising Principal and Operations, in that order, and the current role is selected.
      - given: The picker is shown
        when: The user chooses another option
        then: The current role changes straight away and the screens re-render for the new role.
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
            - ActorProvider
            - useSession
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The system starts as Advisor when no valid role is saved in the browser.
    criteria:
      - given: Nothing is saved under the role key in the browser's local storage
        when: The app loads
        then: The picker shows Advisor and the current user is Alex Morgan (Advisor).
      - given: The saved value is not a known role key
        when: The app loads
        then: The app starts as Advisor.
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
        - path: src/App.test.tsx
          name: shows field errors from the server
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The system remembers the chosen role in the browser and restores it on the next visit.
    criteria:
      - given: The user picks Operations in the top bar
        when: The choice is made
        then: The role is written to local storage under the key "advisor-workstation.role".
      - given: A valid role is saved in local storage
        when: The user reloads or returns to the app
        then: The app starts as the saved role.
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
    description: Each role maps to one fixed demo user, and the top bar shows that user's name and initials.
    criteria:
      - given: The role is Advisor
        when: The top bar renders
        then: It shows the user Alex Morgan with the initials "AM".
      - given: The role is Supervising Principal or Operations
        when: The top bar renders
        then: It shows Priya Shah ("PS") or Sam Rivera ("SR").
      - given: The user chip is shown
        when: A screen reader reads the page
        then: The initials mark is hidden from it and the name is read as text.
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
        - path: src/components/Avatar.tsx
          symbols:
            - Avatar
            - initials
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/session.tsx
          symbols:
            - ActorProvider
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The system gives every screen the current user (name and role), so the screens offer or lock actions to match the role.
    criteria:
      - given: The role is Advisor on a client page with no pending change
        when: The page renders
        then: The address-change form is offered.
      - given: A change is waiting and the role is Supervising Principal
        when: The user opens the client page
        then: The change card shows the "Approve address change" button.
      - given: An application is waiting and the role is Operations
        when: The user opens the application page
        then: The "Approve and open account" button is shown.
      - given: The role is not the approver
        when: The user opens the same pages
        then: The approve actions are replaced by a locked note that says to switch role in the top bar.
      - given: The role is changed in the picker
        when: The user stays on the same page
        then: The offered or locked actions update without a reload.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - SessionContext
            - ActorProvider
            - useSession
            - Session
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
      - given: An address change is pending
        when: An Advisor posts to approve it
        then: The response is 403 and nothing changes.
      - given: The actor is a Supervising Principal
        when: They post an address change with an invalid body
        then: The response is 403, not 400, because the role is checked before the address is validated.
      - given: The actor is not Operations
        when: They approve an account application
        then: The domain throws "You need the Operations role to approve an account application."
      - given: The actor is not an Advisor
        when: They propose an address change
        then: The domain throws "You need the Advisor role to propose an address change."
      - given: The actor is not a Supervising Principal
        when: They approve an address change
        then: The domain throws "You need the Supervising Principal role to approve an address change."
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - requireRole
            - ROLE_LABELS
        - path: src/domain/errors.ts
          symbols:
            - DomainError
            - DomainErrorCode
        - path: server/api.ts
          symbols:
            - createApi
            - STATUS
            - errorResponse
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
      - given: A write request has no actor, an empty or blank name, or a name over 80 characters
        when: The server reads the actor
        then: It answers 400 VALIDATION with the message "Check the highlighted fields." and per-field messages.
      - given: A write request has an actor with an unknown role
        when: The server reads the actor
        then: It answers 400 VALIDATION.
      - given: The actor name has leading or trailing spaces
        when: The server reads the actor
        then: The name is trimmed before it is used.
    evidence:
      code:
        - path: server/api.ts
          symbols:
            - actorSchema
            - actorBodySchema
            - readActor
            - parse
            - createApi
        - path: src/domain/validation.ts
          symbols:
            - toFieldErrors
        - path: src/domain/roles.ts
          symbols:
            - ROLE_LABELS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B08
    description: The browser fails fast if a component reads the session outside the role provider.
    criteria:
      - given: A component calls useSession outside ActorProvider
        when: It renders
        then: 'An error is thrown: "useSession must be used inside ActorProvider".'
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

There is no login. A picker in the top bar sets who the user acts as: Advisor, Supervising Principal or Operations. The browser remembers the choice, the screens offer or lock actions to match it, and the server checks the role on each protected write.

## Purpose

Demo users (advisors, supervising principals, operations staff) switch role to try each step of the address-change and account-opening flows. The server enforces the role on each write, so a screen that offers an action the role may not take still gets a rejection.

## Behaviors

### CAP-ROLES-B01: The system shows an "Acting as" picker in the top bar with three choices: Advisor, Supervising Principal and Operations.

- **Given** Any page is open, **when** The user looks at the top bar, **then** A select labelled "Acting as" is shown. Its options are Advisor, Supervising Principal and Operations, in that order, and the current role is selected..
- **Given** The picker is shown, **when** The user chooses another option, **then** The current role changes straight away and the screens re-render for the new role..

Code: `src/components/Shell.tsx` (`Shell`), `src/components/Field.tsx` (`Select`), `src/domain/roles.ts` (`ROLE_LABELS`), `src/session.tsx` (`ActorProvider`, `useSession`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The system starts as Advisor when no valid role is saved in the browser.

- **Given** Nothing is saved under the role key in the browser's local storage, **when** The app loads, **then** The picker shows Advisor and the current user is Alex Morgan (Advisor)..
- **Given** The saved value is not a known role key, **when** The app loads, **then** The app starts as Advisor..

Code: `src/session.tsx` (`initialRole`, `ActorProvider`, `STORAGE_KEY`)

Tests: `src/App.test.tsx`: "lets an advisor submit a new application"; `src/App.test.tsx`: "shows field errors from the server"

### CAP-ROLES-B03: The system remembers the chosen role in the browser and restores it on the next visit.

- **Given** The user picks Operations in the top bar, **when** The choice is made, **then** The role is written to local storage under the key "advisor-workstation.role"..
- **Given** A valid role is saved in local storage, **when** The user reloads or returns to the app, **then** The app starts as the saved role..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`)

Tests: none yet

### CAP-ROLES-B04: Each role maps to one fixed demo user, and the top bar shows that user's name and initials.

- **Given** The role is Advisor, **when** The top bar renders, **then** It shows the user Alex Morgan with the initials "AM"..
- **Given** The role is Supervising Principal or Operations, **when** The top bar renders, **then** It shows Priya Shah ("PS") or Sam Rivera ("SR")..
- **Given** The user chip is shown, **when** A screen reader reads the page, **then** The initials mark is hidden from it and the name is read as text..

Code: `src/domain/roles.ts` (`DEMO_USERS`), `src/components/Avatar.tsx` (`Avatar`, `initials`), `src/components/Shell.tsx` (`Shell`), `src/session.tsx` (`ActorProvider`)

Tests: none yet

### CAP-ROLES-B05: The system gives every screen the current user (name and role), so the screens offer or lock actions to match the role.

- **Given** The role is Advisor on a client page with no pending change, **when** The page renders, **then** The address-change form is offered..
- **Given** A change is waiting and the role is Supervising Principal, **when** The user opens the client page, **then** The change card shows the "Approve address change" button..
- **Given** An application is waiting and the role is Operations, **when** The user opens the application page, **then** The "Approve and open account" button is shown..
- **Given** The role is not the approver, **when** The user opens the same pages, **then** The approve actions are replaced by a locked note that says to switch role in the top bar..
- **Given** The role is changed in the picker, **when** The user stays on the same page, **then** The offered or locked actions update without a reload..

Code: `src/session.tsx` (`SessionContext`, `ActorProvider`, `useSession`, `Session`), `src/components/Shell.tsx` (`Shell`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B06: The server rejects an action with 403 FORBIDDEN when the actor's role is not the one the action needs. The message reads "You need the <role> role to <action>."

- **Given** An address change is pending, **when** An Advisor posts to approve it, **then** The response is 403 and nothing changes..
- **Given** The actor is a Supervising Principal, **when** They post an address change with an invalid body, **then** The response is 403, not 400, because the role is checked before the address is validated..
- **Given** The actor is not Operations, **when** They approve an account application, **then** The domain throws "You need the Operations role to approve an account application.".
- **Given** The actor is not an Advisor, **when** They propose an address change, **then** The domain throws "You need the Advisor role to propose an address change.".
- **Given** The actor is not a Supervising Principal, **when** They approve an address change, **then** The domain throws "You need the Supervising Principal role to approve an address change.".

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `src/domain/errors.ts` (`DomainError`, `DomainErrorCode`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"

### CAP-ROLES-B07: The server validates the actor that comes with each write request: a name of 1 to 80 characters and one of the three known roles.

- **Given** A write request has no actor, an empty or blank name, or a name over 80 characters, **when** The server reads the actor, **then** It answers 400 VALIDATION with the message "Check the highlighted fields." and per-field messages..
- **Given** A write request has an actor with an unknown role, **when** The server reads the actor, **then** It answers 400 VALIDATION..
- **Given** The actor name has leading or trailing spaces, **when** The server reads the actor, **then** The name is trimmed before it is used..

Code: `server/api.ts` (`actorSchema`, `actorBodySchema`, `readActor`, `parse`, `createApi`), `src/domain/validation.ts` (`toFieldErrors`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: none yet

### CAP-ROLES-B08: The browser fails fast if a component reads the session outside the role provider.

- **Given** A component calls useSession outside ActorProvider, **when** It renders, **then** An error is thrown: "useSession must be used inside ActorProvider"..

Code: `src/session.tsx` (`useSession`, `SessionContext`)

Tests: none yet

## Business rules

- There are exactly three roles: Advisor, Supervising Principal and Operations. Each has one fixed demo user: Alex Morgan, Priya Shah and Sam Rivera.
- The default role is Advisor.
- Role checks use exact equality between the actor's role and the one role the action needs. There is no role hierarchy.
- The 403 message is built as "You need the <role label> role to <action>."
- Proposing an address change and submitting an account application need Advisor. Approving an address change needs Supervising Principal. Approving an account application needs Operations.
- The API maps domain error codes to HTTP status: VALIDATION 400, FORBIDDEN 403, NOT_FOUND 404, CONFLICT 409. Any other error gives 500 INTERNAL with a generic message.
- Pages ask the domain who may act and do not compare roles themselves. The one exception is a direct role check in the address form, which locks it unless the role is Advisor.
- Read endpoints (GET) do not check the role.

## Workflows

### Switch role and act

1. The user opens the app. It starts as the saved role, or as Advisor if none is saved.
2. The user picks another role in the "Acting as" select in the top bar.
3. The role is saved in the browser and the user chip shows that demo user's name and initials.
4. Screens re-render: actions for that role are offered, others show a locked note.
5. The user takes an action. The browser sends the demo user as `actor` in the POST body.
6. The server checks the actor's role. If it is wrong, it answers 403 and the screen shows the message.

## API

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/clients/:id/address-changes` | Needs `actor` in the body. Requires the Advisor role, checked before the address is validated. |
| POST | `/api/address-changes/:id/approve` | Needs `actor` in the body. Requires the Supervising Principal role. A wrong role gets 403. |
| POST | `/api/applications` | Needs `actor` in the body. Requires the Advisor role, checked before the application is validated. |
| POST | `/api/applications/:id/approve` | Needs `actor` in the body. Requires the Operations role. A wrong role gets 403. |

## Security

- There is no authentication. The actor (name and role) is sent by the browser in the request body and the server trusts it. Anyone who can call the API can claim any role.
- Role is enforced on the server for the four write endpoints through requireRole or the domain functions. Hiding or locking buttons in the screens is a convenience only.
- The actor is validated with Zod: a trimmed name of 1 to 80 characters and a known role.
- The role is kept in the browser's local storage, which the user can edit.
- Error responses for non-domain errors return a generic message and log the details on the server.

## Known issues

- TODO-VERIFY: initialRole checks the saved value with `stored in DEMO_USERS`, which also matches inherited object keys such as "constructor". A saved value like that would give an undefined user. Not confirmed by a test.
- The actor name sent by the browser is not checked against the role. A request can pair any name with any role, and the name is written into the history entries.
- No test covers remembering the role in local storage, the default role, the actor validation, or the useSession error.
- The approve-address-change route reads the actor and loads the change before the role is checked, so an unknown change ID gives 404 even for the wrong role.

## Sources

- `server/api.ts`
- `src/components/Avatar.tsx`
- `src/components/Field.tsx`
- `src/components/Shell.tsx`
- `src/domain/errors.ts`
- `src/domain/roles.ts`
- `src/domain/validation.ts`
- `src/session.tsx`
