# Docs index: ai-factory-bot-1/sample-app-address-change

Start here. One line per page; open the pages you need.

| Page | ID | Summary |
| --- | --- | --- |
| [Technical context](ai/context.md) | context | Stack, architecture, modules, conventions, data model |
| [Account opening](product/capabilities/CAP-ACCOUNT.md) | CAP-ACCOUNT | An advisor submits a new-account application. The server checks its fields and that the applicant is at least 18. Operations reviews and approves it, which opens the account and adds the applicant as a client. Users can list, filter and open applications. |
| [Address changes](product/capabilities/CAP-ADDRESS.md) | CAP-ADDRESS | An advisor proposes a new mailing address for a client. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Every step is recorded in the change's history. |
| [Client list and profile](product/capabilities/CAP-CLIENTS.md) | CAP-CLIENTS | Users browse all clients, filter the list, see which clients have an address change waiting for approval, and open a client profile with the client's details and current mailing address. |
| [Acting-as role selection](product/capabilities/CAP-ROLES.md) | CAP-ROLES | There is no login. A picker in the top bar sets who the user acts as: Advisor, Supervising Principal or Operations. The browser remembers the choice, the screens offer or lock actions to match it, and the server checks the role on each protected write. |
| [Global search](product/capabilities/CAP-SEARCH.md) | CAP-SEARCH | A search palette that opens from the top bar or with Cmd/Ctrl+K. It searches clients, applications and app pages, supports keyboard navigation, and opens the record or page the user picks. |
