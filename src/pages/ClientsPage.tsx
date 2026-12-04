import { useRef, useState } from 'react';
import { api } from '../api/client.ts';
import { useResource } from '../api/useResource.ts';
import { Avatar } from '../components/Avatar.tsx';
import { Icon } from '../components/Icon.tsx';
import { ListToolbar, matchesQuery } from '../components/ListToolbar.tsx';
import { Notice } from '../components/Notice.tsx';
import { openRow } from '../components/openRow.ts';
import { EmptyState, ListLoading } from '../components/PageState.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { Summary } from '../components/Summary.tsx';
import { ACCOUNT_TYPE_LABELS } from '../domain/accountOpening.ts';
import { approverRoleForStatus, formatAddress } from '../domain/address.ts';
import { ROLE_LABELS } from '../domain/roles.ts';
import type { Role } from '../domain/types.ts';
import { Link } from '../router.tsx';
import { useSession } from '../session.tsx';

const loadClients = () => api.listClients();

export function ClientsPage() {
  const { actor } = useSession();
  const { data, error } = useResource('clients', loadClients);

  const clients = data?.clients ?? [];
  const pendingClients = clients.filter((c) => c.pendingChangeStatus);
  const pending = pendingClients.length;
  const states = new Set(clients.map((c) => c.effectiveAddress.state)).size;
  const neededRoles = [
    ...new Set(
      pendingClients.flatMap((c) => {
        const role = c.pendingChangeStatus && approverRoleForStatus(c.pendingChangeStatus);
        return role ? [role] : [];
      }),
    ),
  ];
  const waitingForYou = neededRoles.length > 0 && neededRoles.every((role) => role === actor.role);
  const withRole = (role: Role) =>
    role === 'SUPERVISING_PRINCIPAL' ? `the ${ROLE_LABELS[role]}` : ROLE_LABELS[role];
  const approverNote =
    neededRoles.length === 1
      ? `With ${withRole(neededRoles[0]!)}`
      : `With ${neededRoles.map(withRole).join(' and ')}`;

  // The search and the "To approve" switch only narrow the rows already loaded.
  const [query, setQuery] = useState('');
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const shown = clients.filter(
    (client) =>
      (!onlyWaiting || client.pendingChangeStatus) &&
      matchesQuery(query, [
        client.name,
        client.id,
        client.accountNumber,
        client.email,
        formatAddress(client.effectiveAddress),
      ]),
  );
  const filtered = shown.length !== clients.length;

  return (
    <div className="page">
      <header className="page-hd">
        <div className="page-hd-text">
          <p className="label">Client servicing</p>
          <h1 className="h1">Clients</h1>
          <p className="subtitle">
            {pending > 0
              ? `${pending} address ${pending === 1 ? 'change needs' : 'changes need'} approval. The current address stays in effect until then.`
              : 'Open a client to view or change their mailing address.'}
          </p>
        </div>
      </header>

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <ListLoading label="Loading clients" />}
      {data && (
        <>
          <Summary
            items={[
              {
                label: 'Clients',
                value: clients.length,
                note: `In ${states} ${states === 1 ? 'state' : 'states'}`,
              },
              {
                label: 'Address changes to approve',
                value: pending,
                note:
                  pending === 0
                    ? 'Nothing is waiting'
                    : waitingForYou
                      ? 'Waiting for you'
                      : approverNote,
                needsPerson: true,
              },
              {
                label: 'No open changes',
                value: clients.length - pending,
                note: 'Address on record is current',
              },
            ]}
          />

          {clients.length === 0 ? (
            <EmptyState
              icon="users"
              title="No clients yet"
              action={
                actor.role === 'ADVISOR' ? (
                  <Link to="/applications/new" className="btn btn-primary">
                    <Icon name="plus" />
                    Start new application
                  </Link>
                ) : undefined
              }
            >
              A client shows up here once Operations approves their account application.
            </EmptyState>
          ) : (
            <div className="card table-card">
              <ListToolbar
                searchLabel="Filter clients"
                placeholder="Search by name, ID or city"
                query={query}
                onQuery={setQuery}
                waitingLabel="To approve"
                waitingCount={pending}
                onlyWaiting={onlyWaiting}
                onOnlyWaiting={setOnlyWaiting}
                searchRef={searchRef}
                summary={
                  filtered
                    ? `${shown.length} of ${clients.length} clients`
                    : `${clients.length} ${clients.length === 1 ? 'client' : 'clients'}`
                }
              />
              {shown.length === 0 && (
                <EmptyState
                  icon="search"
                  title={onlyWaiting && !query ? 'Nothing to approve' : 'No clients match'}
                  action={
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setQuery('');
                        setOnlyWaiting(false);
                        searchRef.current?.focus();
                      }}
                    >
                      Show all clients
                    </button>
                  }
                >
                  {onlyWaiting && !query
                    ? 'No address change is waiting for approval.'
                    : 'Try a name, a client ID or a city.'}
                </EmptyState>
              )}
              <div className="table-scroll" hidden={shown.length === 0}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Client ID</th>
                      <th>Account</th>
                      <th>Mailing address</th>
                      <th>Address change</th>
                      <th aria-hidden="true" />
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((client) => (
                      <tr
                        key={client.id}
                        className={client.pendingChangeStatus ? 'is-link needs-person' : 'is-link'}
                        onClick={openRow(`/clients/${client.id}`)}
                      >
                        <td>
                          <div className="person">
                            <Avatar name={client.name} />
                            <div className="person-text">
                              <Link to={`/clients/${client.id}`} className="cell-title">
                                {client.name}
                              </Link>
                              <span className="cell-sub">{client.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="code">{client.id}</td>
                        <td>
                          <span className="code">{client.accountNumber}</span>
                          <span className="cell-sub">
                            {ACCOUNT_TYPE_LABELS[client.accountType]}
                          </span>
                        </td>
                        <td>
                          {client.effectiveAddress.line1}
                          <span className="cell-sub">
                            {client.effectiveAddress.city}, {client.effectiveAddress.state}{' '}
                            {client.effectiveAddress.postalCode}
                          </span>
                        </td>
                        <td>
                          {client.pendingChangeStatus ? (
                            <StatusBadge status={client.pendingChangeStatus} />
                          ) : (
                            <span className="cell-sub">None open</span>
                          )}
                        </td>
                        <td className="cell-go" aria-hidden="true">
                          <Icon name="chevron-right" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
