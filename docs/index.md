# Docs index: ai-factory-bot-1/sample-app-address-change

Start here. One line per page; open the pages you need.

| Page | ID | Summary |
| --- | --- | --- |
| [Technical context](ai/context.md) | context | Stack, architecture, modules, conventions, data model |
| [Account opening submission and approval](product/capabilities/CAP-ACCOUNT-OPENING.md) | CAP-ACCOUNT-OPENING | An advisor submits a new-account application and the system validates it, including a minimum applicant age of 18. Operations then approves it, which opens the account and creates the client. |
| [Address changes](product/capabilities/CAP-ADDRESS.md) | CAP-ADDRESS | An advisor changes a client's mailing address. A same-state change is effective at once. A move to another state flags two tax documents and waits for Supervising Principal approval. Each change keeps its own history. |
| [Application list](product/capabilities/CAP-APPLICATIONS.md) | CAP-APPLICATIONS | The Account opening page at /applications. It lists every account application, newest first, with summary counts, a search box, an "In review" filter and a link to each application. Advisors also get a button to start a new application. |
| [Client list](product/capabilities/CAP-CLIENTS.md) | CAP-CLIENTS | The Clients page lists every client with their mailing address and any address change waiting for approval. Users can search the list, show only clients with a change to approve, and open a client. |
| [Acting as a role](product/capabilities/CAP-ROLES.md) | CAP-ROLES | There is no login. Users pick Advisor, Supervising Principal or Operations in the top bar, and the app remembers the choice. The chosen role and its demo user are sent with every write request. The domain and the API check that role. |
| [Global search](product/capabilities/CAP-SEARCH.md) | CAP-SEARCH | A search palette that opens from the top bar or with Cmd/Ctrl+K. It jumps to a page, client or application by name, ID, email, account number, address or city. It works with the keyboard or the mouse. |
