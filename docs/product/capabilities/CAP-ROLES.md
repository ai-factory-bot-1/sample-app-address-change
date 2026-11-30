---
id: CAP-ROLES
title: Acting-as role selection
description: "The app has no login. A picker in the top bar sets who the user is acting as: Advisor, Supervising Principal or Operations. The role sets which actions the app allows and which name goes on the audit history. The browser remembers the choice."
sources:
  - server/api.ts
  - src/components/History.tsx
  - src/components/Shell.tsx
  - src/domain/roles.ts
  - src/session.tsx
behaviors:
  - id: CAP-ROLES-B01
    description: 'The system shows an "Acting as" selector in the top bar with the three roles: Advisor, Supervising Principal and Operations.'
    criteria:
      - given: The app is open on any page
        when: The user looks at the top bar
        then: A select labelled "Acting as" is shown. Its options are Advisor, Supervising Principal and Operations.
      - given: The app is open on any page
        when: The user opens the "Acting as" select
        then: The option labels come from the role label map, so they read exactly "Advisor", "Supervising Principal" and "Operations".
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
    description: The system starts as the Advisor when no valid role has been saved in the browser.
    criteria:
      - given: Nothing is saved in the browser's local storage for the role
        when: The app loads
        then: The acting role is Advisor and the select shows "Advisor".
      - given: The saved role value is not one of the three known roles
        when: The app loads
        then: The acting role is Advisor.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - initialRole
            - STORAGE_KEY
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B03
    description: The system switches the acting user at once when a role is picked, and shows that user's name and initials in the top bar.
    criteria:
      - given: The user is acting as Advisor
        when: They choose "Supervising Principal" in the "Acting as" select
        then: The acting user becomes Priya Shah. The top bar user chip shows that name and her initials. The page does not reload.
      - given: The user is on any page
        when: They choose "Operations"
        then: The acting user becomes Sam Rivera, and every component that reads the session sees the new role.
      - given: The user is acting as Supervising Principal or Operations
        when: They choose "Advisor"
        then: The acting user becomes Alex Morgan.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - SessionContext
            - useSession
            - Session
        - path: src/components/Shell.tsx
          symbols:
            - Shell
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
        - path: src/App.test.tsx
          name: lets Operations approve a submitted application and adds the client
    provenance: inferred
  - id: CAP-ROLES-B04
    description: The system remembers the chosen role in the browser and restores it the next time the app loads.
    criteria:
      - given: The user picks a role in the top bar
        when: The choice is made
        then: The role is written to local storage under the key "advisor-workstation.role".
      - given: A valid role was saved earlier
        when: The app is reloaded or opened again in the same browser
        then: The app starts with the saved role and the select shows it.
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - ActorProvider
            - initialRole
            - STORAGE_KEY
      tests: []
    provenance: inferred
  - id: CAP-ROLES-B05
    description: The system makes the current actor (name and role) available to every page. Pages use it to decide which actions they offer, and they send it with each change request.
    criteria:
      - given: A page is rendered inside the session provider
        when: The page reads the session
        then: It gets the current actor and a function that sets the role.
      - given: A component reads the session outside the provider
        when: It renders
        then: The app throws the error "useSession must be used inside ActorProvider".
    evidence:
      code:
        - path: src/session.tsx
          symbols:
            - useSession
            - SessionContext
            - ActorProvider
            - Session
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B06
    description: The system refuses an action when the actor's role is not the one the action requires, and the message names the missing role.
    criteria:
      - given: A Supervising Principal calls the propose-address-change route
        when: The request is handled
        then: The API returns 403 FORBIDDEN. The role check runs before the address is validated, so an invalid address does not return 400.
      - given: An Advisor tries to approve a pending address change
        when: The approval is handled
        then: The API returns 403. The domain message is "You need the Supervising Principal role to approve an address change."
      - given: An Advisor tries to approve an account application
        when: The approval is handled
        then: The domain error reads "You need the Operations role to approve an account application."
      - given: A non-Advisor tries to propose an address change
        when: The change is proposed
        then: The domain error reads "You need the Advisor role to propose an address change."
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
            - errorResponse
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
    description: The system records the acting user's name and role on the history entries of the actions they perform.
    criteria:
      - given: An Advisor acting as Alex Morgan submits an application
        when: The application is created
        then: It is stored with submittedBy "Alex Morgan". The history entry carries the actor name and role.
      - given: A history list contains entries written by the system
        when: The history is shown
        then: System entries show "System". Entries by people show "<name> · <role label>".
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols:
            - DEMO_USERS
            - ROLE_LABELS
        - path: src/components/History.tsx
          symbols:
            - History
      tests:
        - path: src/domain/accountOpening.test.ts
          name: submits for Operations review
    provenance: inferred
---

# Acting-as role selection

The app has no login. A picker in the top bar sets who the user is acting as: Advisor, Supervising Principal or Operations. The role sets which actions the app allows and which name goes on the audit history. The browser remembers the choice.

## Purpose

Lets demo users, advisors and back-office staff switch between the three roles to try each step of the address-change and account-opening flows. The role is also the actor that the API and the domain rules check before they allow an action.

## Behaviors

### CAP-ROLES-B01: The system shows an "Acting as" selector in the top bar with the three roles: Advisor, Supervising Principal and Operations.

- **Given** The app is open on any page, **when** The user looks at the top bar, **then** A select labelled "Acting as" is shown. Its options are Advisor, Supervising Principal and Operations..
- **Given** The app is open on any page, **when** The user opens the "Acting as" select, **then** The option labels come from the role label map, so they read exactly "Advisor", "Supervising Principal" and "Operations"..

Code: `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`ROLE_LABELS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B02: The system starts as the Advisor when no valid role has been saved in the browser.

- **Given** Nothing is saved in the browser's local storage for the role, **when** The app loads, **then** The acting role is Advisor and the select shows "Advisor"..
- **Given** The saved role value is not one of the three known roles, **when** The app loads, **then** The acting role is Advisor..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: none yet

### CAP-ROLES-B03: The system switches the acting user at once when a role is picked, and shows that user's name and initials in the top bar.

- **Given** The user is acting as Advisor, **when** They choose "Supervising Principal" in the "Acting as" select, **then** The acting user becomes Priya Shah. The top bar user chip shows that name and her initials. The page does not reload..
- **Given** The user is on any page, **when** They choose "Operations", **then** The acting user becomes Sam Rivera, and every component that reads the session sees the new role..
- **Given** The user is acting as Supervising Principal or Operations, **when** They choose "Advisor", **then** The acting user becomes Alex Morgan..

Code: `src/session.tsx` (`ActorProvider`, `SessionContext`, `useSession`, `Session`), `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`DEMO_USERS`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"; `src/App.test.tsx`: "lets Operations approve a submitted application and adds the client"

### CAP-ROLES-B04: The system remembers the chosen role in the browser and restores it the next time the app loads.

- **Given** The user picks a role in the top bar, **when** The choice is made, **then** The role is written to local storage under the key "advisor-workstation.role"..
- **Given** A valid role was saved earlier, **when** The app is reloaded or opened again in the same browser, **then** The app starts with the saved role and the select shows it..

Code: `src/session.tsx` (`ActorProvider`, `initialRole`, `STORAGE_KEY`)

Tests: none yet

### CAP-ROLES-B05: The system makes the current actor (name and role) available to every page. Pages use it to decide which actions they offer, and they send it with each change request.

- **Given** A page is rendered inside the session provider, **when** The page reads the session, **then** It gets the current actor and a function that sets the role..
- **Given** A component reads the session outside the provider, **when** It renders, **then** The app throws the error "useSession must be used inside ActorProvider"..

Code: `src/session.tsx` (`useSession`, `SessionContext`, `ActorProvider`, `Session`)

Tests: `src/App.test.tsx`: "sends a move to another state for approval, then applies it once approved"

### CAP-ROLES-B06: The system refuses an action when the actor's role is not the one the action requires, and the message names the missing role.

- **Given** A Supervising Principal calls the propose-address-change route, **when** The request is handled, **then** The API returns 403 FORBIDDEN. The role check runs before the address is validated, so an invalid address does not return 400..
- **Given** An Advisor tries to approve a pending address change, **when** The approval is handled, **then** The API returns 403. The domain message is "You need the Supervising Principal role to approve an address change.".
- **Given** An Advisor tries to approve an account application, **when** The approval is handled, **then** The domain error reads "You need the Operations role to approve an account application.".
- **Given** A non-Advisor tries to propose an address change, **when** The change is proposed, **then** The domain error reads "You need the Advisor role to propose an address change.".

Code: `src/domain/roles.ts` (`requireRole`, `ROLE_LABELS`), `server/api.ts` (`createApi`, `STATUS`, `errorResponse`)

Tests: `server/api.test.ts`: "rejects an approval from the wrong role with 403"; `server/api.test.ts`: "checks the role before validating the address (403, not 400)"; `src/domain/address.test.ts`: "only lets an Advisor propose a change"; `src/domain/address.test.ts`: "only lets a Supervising Principal approve"; `src/domain/accountOpening.test.ts`: "only lets Operations approve"

### CAP-ROLES-B07: The system records the acting user's name and role on the history entries of the actions they perform.

- **Given** An Advisor acting as Alex Morgan submits an application, **when** The application is created, **then** It is stored with submittedBy "Alex Morgan". The history entry carries the actor name and role..
- **Given** A history list contains entries written by the system, **when** The history is shown, **then** System entries show "System". Entries by people show "<name> · <role label>"..

Code: `src/domain/roles.ts` (`DEMO_USERS`, `ROLE_LABELS`), `src/components/History.tsx` (`History`)

Tests: `src/domain/accountOpening.test.ts`: "submits for Operations review"

## Business rules

- There are exactly three roles: ADVISOR ("Advisor"), SUPERVISING_PRINCIPAL ("Supervising Principal") and OPERATIONS ("Operations").
- Each role has one fixed demo user: Alex Morgan (Advisor), Priya Shah (Supervising Principal) and Sam Rivera (Operations).
- The default role is Advisor.
- Only the role is stored in the browser, under the key "advisor-workstation.role". The actor name always comes from the demo-user table.
- requireRole allows an action only when the actor's role is exactly the required one. There is no role hierarchy. Failure raises a FORBIDDEN domain error with the text "You need the <role label> role to <action>."
- Pages ask the domain functions which role may act and do not compare roles themselves, except for a few direct Advisor checks in the pages.

## Workflows

### Switch role to act on a waiting item

1. The user opens the app. It starts as Advisor unless a role was saved earlier.
2. The user chooses another role in the "Acting as" select in the top bar.
3. The session updates the actor and saves the role to local storage.
4. The top bar shows the new user's name and initials.
5. Pages re-render with the new actor, and actions the role may not take are shown as locked.
6. The user performs the action. The browser client sends the actor with the request, and the server checks the role again.

## API

None identified.

## Security

- There is no authentication. The role is a demo setting that anyone can change in the top bar. It is not a security boundary.
- The API takes the actor ({ name, role }) from the JSON body. It validates the shape: name 1 to 80 characters after trimming, role one of the three known roles. It does not verify who the caller is.
- The server checks the role with requireRole before it changes any data. The UI controls are only a convenience, and a 403 comes back if a wrong role gets through.
- For proposing an address change, the role is checked before the address payload is validated.

## Known issues

- TODO-VERIFY: The browser reads and writes local storage without error handling. It is not confirmed what happens when storage is unavailable.
- The actor in each request is supplied by the client and trusted by the server, so any caller can claim any role. This is acceptable for a demo only.
- The stored role is not synced between open tabs. Each tab reads it on load only.
- The role-based locking of buttons and forms is written in the page files of other capabilities, and not in the three files of this capability.

## Sources

- `server/api.ts`
- `src/components/History.tsx`
- `src/components/Shell.tsx`
- `src/domain/roles.ts`
- `src/session.tsx`
