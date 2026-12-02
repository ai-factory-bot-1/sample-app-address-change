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
import { formatDateTime } from '../format.ts';
import { Link } from '../router.tsx';
import { useSession } from '../session.tsx';

const loadApplications = () => api.listApplications();

export function ApplicationsPage() {
  const { actor } = useSession();
  const { data, error } = useResource('applications', loadApplications);

  const applications = data?.applications ?? [];
  const waiting = applications.filter((a) => a.status === 'SUBMITTED').length;

  // The search and the "In review" switch only narrow the rows already loaded.
  const [query, setQuery] = useState('');
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const shown = applications.filter(
    (application) =>
      (!onlyWaiting || application.status === 'SUBMITTED') &&
      matchesQuery(query, [
        application.applicant.firstName,
        application.applicant.lastName,
        application.id,
        application.applicant.email,
        ACCOUNT_TYPE_LABELS[application.accountType],
      ]),
  );
  const filtered = shown.length !== applications.length;

  const start = actor.role === 'ADVISOR' && (
    <Link to="/applications/new" className="btn btn-primary btn-green">
      <Icon name="plus" />
      Start new application
    </Link>
  );

  return (
    <div className="page">
      <header className="page-hd">
        <div className="page-hd-text">
          <p className="label">Client onboarding</p>
          <h1 className="h1">Account opening</h1>
          <p className="subtitle">
            {!data
              ? 'Applications that advisors submit, and where each one stands.'
              : waiting > 0
                ? `${waiting} ${waiting === 1 ? 'application needs' : 'applications need'} Operations approval. The account opens once it is approved.`
                : 'No applications are waiting for approval.'}
          </p>
        </div>
        {start}
      </header>

      {error && <Notice tone="error">{error}</Notice>}
      {!data && !error && <ListLoading label="Loading applications" />}
      {data && (
        <>
          <Summary
            items={[
              { label: 'Applications', value: applications.length, note: 'Submitted by advisors' },
              {
                label: 'In Operations review',
                value: waiting,
                note:
                  waiting === 0
                    ? 'Nothing is waiting'
                    : actor.role === 'OPERATIONS'
                      ? 'Waiting for you'
                      : 'With Operations',
                needsPerson: true,
              },
              {
                label: 'Opened',
                value: applications.length - waiting,
                note: 'Applicants who are now clients',
              },
            ]}
          />

          {applications.length === 0 ? (
            <EmptyState icon="inbox" title="No applications yet" action={start}>
              An application shows up here as soon as an advisor submits it.
            </EmptyState>
          ) : (
            <div className="card table-card">
              <ListToolbar
                searchLabel="Filter applications"
                placeholder="Search by name or ID"
                query={query}
                onQuery={setQuery}
                waitingLabel="In review"
                waitingCount={waiting}
                onlyWaiting={onlyWaiting}
                onOnlyWaiting={setOnlyWaiting}
                searchRef={searchRef}
                summary={
                  filtered
                    ? `${shown.length} of ${applications.length} applications`
                    : `${applications.length} ${applications.length === 1 ? 'application' : 'applications'}`
                }
              />
              {shown.length === 0 && (
                <EmptyState
                  icon="search"
                  title={onlyWaiting && !query ? 'Nothing in review' : 'No applications match'}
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
                      Show all applications
                    </button>
                  }
                >
                  {onlyWaiting && !query
                    ? 'No application is waiting for Operations.'
                    : 'Try an applicant name or an application ID.'}
                </EmptyState>
              )}
              <div className="table-scroll" hidden={shown.length === 0}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Applicant</th>
                      <th>Application ID</th>
                      <th>Account type</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th aria-hidden="true" />
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((application) => (
                      <tr
                        key={application.id}
                        className={
                          application.status === 'SUBMITTED' ? 'is-link needs-person' : 'is-link'
                        }
                        onClick={openRow(`/applications/${application.id}`)}
                      >
                        <td>
                          <div className="person">
                            <Avatar
                              name={`${application.applicant.firstName} ${application.applicant.lastName}`}
                            />
                            <div className="person-text">
                              <Link to={`/applications/${application.id}`} className="cell-title">
                                {application.applicant.firstName} {application.applicant.lastName}
                              </Link>
                              <span className="cell-sub">{application.applicant.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="code">{application.id}</td>
                        <td>{ACCOUNT_TYPE_LABELS[application.accountType]}</td>
                        <td>
                          {formatDateTime(application.submittedAt)}
                          <span className="cell-sub">by {application.submittedBy}</span>
                        </td>
                        <td>
                          <StatusBadge status={application.status} />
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
