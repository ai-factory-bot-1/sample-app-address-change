---
id: CAP-CLIENTS
title: Clients
description: Advisors and back-office staff see the firm's clients, find one, and open a client's page with their account details and address change history.
behaviors:
  - id: CAP-CLIENTS-B01
    description: The system lists all clients and marks each client whose address change is waiting for approval.
    criteria:
      - given: a client with an address change waiting for Supervising Principal approval
        when: anyone opens the client list
        then: that client's row shows the "Awaiting approval" status and is highlighted as needing a person
      - given: at least one address change is waiting for approval
        when: anyone opens the client list
        then: the subtitle says how many address changes need approval
    evidence:
      code:
        - path: server/api.ts
          symbols: [createApi]
        - path: src/pages/ClientsPage.tsx
          symbols: [ClientsPage]
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B02
    description: The system filters the client list by name, ID or city, and can show only clients with a change to approve.
    criteria:
      - given: the client list is open
        when: the user types part of a client's name, ID or city in "Filter clients"
        then: only matching clients are shown
      - given: the client list is open
        when: the user selects "To approve"
        then: only clients with an address change waiting for approval are shown
      - given: no client matches the filter
        when: the list is filtered
        then: the page shows "No clients match"
    evidence:
      code:
        - path: src/pages/ClientsPage.tsx
          symbols: [ClientsPage]
        - path: src/components/ListToolbar.tsx
          symbols: [ListToolbar]
      tests: []
    provenance: inferred
  - id: CAP-CLIENTS-B03
    description: The system shows a client's page with their effective mailing address, account details and address changes, newest first.
    criteria:
      - given: a client with a mailing address in Princeton, NJ 08542
        when: the user opens that client's page
        then: the current address card shows that address
      - given: a client with several address changes
        when: the user opens that client's page
        then: the address changes are listed newest first, each with its history
    evidence:
      code:
        - path: server/api.ts
          symbols: [clientView]
        - path: src/pages/ClientPage.tsx
          symbols: [ClientPage]
        - path: src/components/History.tsx
          symbols: [History]
      tests:
        - path: src/App.test.tsx
          name: sends a move to another state for approval, then applies it once approved
    provenance: inferred
  - id: CAP-CLIENTS-B04
    description: The system returns "not found" for a client ID that does not exist.
    criteria:
      - given: no client has the ID C-9999
        when: the client C-9999 is requested from the API
        then: the API responds with 404 and code NOT_FOUND
    evidence:
      code:
        - path: server/api.ts
          symbols: [clientView]
      tests:
        - path: server/api.test.ts
          name: returns 404 for an unknown client
    provenance: inferred
---

# Clients

Advisors and back-office staff see the firm's clients, find one, and open a client's page with their account details and address change history.

## CAP-CLIENTS-B01: The system lists all clients and marks each client whose address change is waiting for approval

- **Given** a client with an address change waiting for Supervising Principal approval **When** anyone opens the client list **Then** that client's row shows the "Awaiting approval" status and is highlighted as needing a person
- **Given** at least one address change is waiting for approval **When** anyone opens the client list **Then** the subtitle says how many address changes need approval

Evidence: `server/api.ts` (`createApi`), `src/pages/ClientsPage.tsx` (`ClientsPage`). Tests: none. Provenance: inferred.

## CAP-CLIENTS-B02: The system filters the client list by name, ID or city, and can show only clients with a change to approve

- **Given** the client list is open **When** the user types part of a client's name, ID or city in "Filter clients" **Then** only matching clients are shown
- **Given** the client list is open **When** the user selects "To approve" **Then** only clients with an address change waiting for approval are shown
- **Given** no client matches the filter **When** the list is filtered **Then** the page shows "No clients match"

Evidence: `src/pages/ClientsPage.tsx` (`ClientsPage`), `src/components/ListToolbar.tsx` (`ListToolbar`). Tests: none. Provenance: inferred.

## CAP-CLIENTS-B03: The system shows a client's page with their effective mailing address, account details and address changes, newest first

- **Given** a client with a mailing address in Princeton, NJ 08542 **When** the user opens that client's page **Then** the current address card shows that address
- **Given** a client with several address changes **When** the user opens that client's page **Then** the address changes are listed newest first, each with its history

Evidence: `server/api.ts` (`clientView`), `src/pages/ClientPage.tsx` (`ClientPage`), `src/components/History.tsx` (`History`). Tests: `src/App.test.tsx` ("sends a move to another state for approval, then applies it once approved"). Provenance: inferred.

## CAP-CLIENTS-B04: The system returns "not found" for a client ID that does not exist

- **Given** no client has the ID C-9999 **When** the client C-9999 is requested from the API **Then** the API responds with 404 and code NOT_FOUND

Evidence: `server/api.ts` (`clientView`). Tests: `server/api.test.ts` ("returns 404 for an unknown client"). Provenance: inferred.
