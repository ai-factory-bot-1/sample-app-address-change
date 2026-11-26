---
id: CAP-ROLES
title: Roles and acting as
description: There is no login. The user picks who they are acting as in the top bar, and the app checks that role before every action.
behaviors:
  - id: CAP-ROLES-B01
    description: The system lets the user choose to act as Advisor, Supervising Principal or Operations, and remembers the choice in this browser.
    criteria:
      - given: the app is open
        when: the user picks "Supervising Principal" in "Acting as"
        then: the app acts as the demo user Priya Shah with that role, and still does after a page reload
      - given: no role has been picked in this browser
        when: the app opens
        then: the user acts as the Advisor Alex Morgan
    evidence:
      code:
        - path: src/session.tsx
          symbols: [ActorProvider, useSession]
        - path: src/components/Shell.tsx
          symbols: [Shell]
        - path: src/domain/roles.ts
          symbols: [DEMO_USERS, ROLE_LABELS]
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-ROLES-B02
    description: The system refuses any action by a role that is not allowed to take it, with 403 and a message naming the role needed.
    criteria:
      - given: a user acting as an Advisor
        when: they try to take an action that needs another role
        then: the API responds with 403 FORBIDDEN and the message "You need the <role> role to <action>."
    evidence:
      code:
        - path: src/domain/roles.ts
          symbols: [requireRole]
        - path: server/api.ts
          symbols: [readActor, errorResponse]
      tests:
        - path: server/api.test.ts
          name: rejects an approval from the wrong role with 403
        - path: src/domain/accountOpening.test.ts
          name: only lets Operations approve
    provenance: inferred
---

# Roles and acting as

There is no login. The user picks who they are acting as in the top bar, and the app checks that role before every action.

## CAP-ROLES-B01: The system lets the user choose to act as Advisor, Supervising Principal or Operations, and remembers the choice in this browser

- **Given** the app is open **When** the user picks "Supervising Principal" in "Acting as" **Then** the app acts as the demo user Priya Shah with that role, and still does after a page reload
- **Given** no role has been picked in this browser **When** the app opens **Then** the user acts as the Advisor Alex Morgan

Evidence: `src/session.tsx` (`ActorProvider`, `useSession`), `src/components/Shell.tsx` (`Shell`), `src/domain/roles.ts` (`DEMO_USERS`, `ROLE_LABELS`). Tests: `src/App.test.tsx`. Provenance: inferred.

## CAP-ROLES-B02: The system refuses any action by a role that is not allowed to take it, with 403 and a message naming the role needed

- **Given** a user acting as an Advisor **When** they try to take an action that needs another role **Then** the API responds with 403 FORBIDDEN and the message "You need the <role> role to <action>."

Evidence: `src/domain/roles.ts` (`requireRole`), `server/api.ts` (`readActor`, `errorResponse`). Tests: `server/api.test.ts`, `src/domain/accountOpening.test.ts`. Provenance: inferred.
