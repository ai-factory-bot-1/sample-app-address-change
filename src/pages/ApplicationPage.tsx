import { useState } from 'react';
import { api } from '../api/client.ts';
import { useResource } from '../api/useResource.ts';
import { Avatar } from '../components/Avatar.tsx';
import { History } from '../components/History.tsx';
import { Notice } from '../components/Notice.tsx';
import { Locked, PageError, PageLoading } from '../components/PageState.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { Steps, type Step } from '../components/Steps.tsx';
import { useToast } from '../components/Toast.tsx';
import {
  canApproveApplication,
  isPendingApplication,
  ACCOUNT_TYPE_LABELS,
  OBJECTIVE_LABELS,
  RISK_LABELS,
} from '../domain/accountOpening.ts';
import { formatAddress } from '../domain/address.ts';
import type { AccountApplication } from '../domain/types.ts';
import { formatDate, formatDateTime } from '../format.ts';
import { Link } from '../router.tsx';
import { useSession } from '../session.tsx';

/** The steps an application goes through. The step waiting for a person is `current`. */
function applicationSteps(application: AccountApplication, canApprove: boolean): Step[] {
  const opened = application.status === 'APPROVED';
  const approval = application.history.filter((event) => event.action === 'Approved').at(-1);
  return [
    { label: 'Submitted', caption: formatDateTime(application.submittedAt), state: 'done' },
    {
      label: 'Operations review',
      caption: opened ? approval?.actor : canApprove ? 'Needs you' : 'Waiting for approval',
      state: opened ? 'done' : 'current',
    },
    {
      label: 'Account open',
      caption: opened ? approval && formatDateTime(approval.at) : 'After approval',
      state: opened ? 'done' : 'upcoming',
    },
  ];
}

/** One account application: what was submitted, and the Operations approval. */
export function ApplicationPage({ applicationId }: { applicationId: string }) {
  const { actor } = useSession();
  const { data, error, setData } = useResource(applicationId, api.getApplication);
  const [actionError, setActionError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  if (error) {
    return <PageError message={error} backTo="/applications" backLabel="Back to account opening" />;
  }
  if (!data) return <PageLoading label="Loading application…" />;

  const { application } = data;
  const { applicant } = application;
  const name = `${applicant.firstName} ${applicant.lastName}`;
  const canApprove = canApproveApplication(application, actor);

  const approve = async () => {
    setBusy(true);
    setActionError(undefined);
    try {
      const result = await api.approveApplication(application.id, actor);
      toast(`Application ${application.id} approved`);
      setData({ application: result.application });
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'Could not approve the application.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/applications">Account opening</Link> <span aria-hidden="true">/</span>{' '}
        <b>{name}</b>
      </nav>
      <header className="card profile">
        <div className="profile-main">
          <Avatar name={name} size="lg" />
          <div className="page-hd-text">
            <p className="label">Client onboarding</p>
            <h1 className="h1">{name}</h1>
          </div>
          <span className="grow" />
          <StatusBadge status={application.status} />
        </div>
        <dl className="facts">
          <div>
            <dt className="label">Application ID</dt>
            <dd className="code">{application.id}</dd>
          </div>
          <div>
            <dt className="label">Submitted by</dt>
            <dd>{application.submittedBy}</dd>
          </div>
          <div>
            <dt className="label">Submitted</dt>
            <dd>{formatDateTime(application.submittedAt)}</dd>
          </div>
          {application.accountNumber && (
            <div>
              <dt className="label">Account</dt>
              <dd className="code">{application.accountNumber}</dd>
            </div>
          )}
        </dl>
        <div className="profile-steps">
          <Steps steps={applicationSteps(application, canApprove)} />
        </div>
      </header>

      {application.status === 'APPROVED' && application.clientId && (
        <Notice tone="success">
          Account <span className="code">{application.accountNumber}</span> is open.{' '}
          <Link to={`/clients/${application.clientId}`}>View client {application.clientId}</Link>
        </Notice>
      )}

      <div className="layout layout-aside">
        <div className="stack-lg">
          <section className="card" aria-label="Applicant details">
            <header className="card-hd">
              <h2 className="h2">Applicant</h2>
            </header>
            <dl className="details">
              <dt>Name</dt>
              <dd>{name}</dd>
              <dt>Date of birth</dt>
              <dd>{formatDate(applicant.dateOfBirth)}</dd>
              <dt>Email</dt>
              <dd>{applicant.email}</dd>
              <dt>Phone</dt>
              <dd>{applicant.phone}</dd>
              <dt>Residential address</dt>
              <dd>{formatAddress(applicant.address)}</dd>
            </dl>
          </section>

          <section className="card" aria-label="Account details">
            <header className="card-hd">
              <h2 className="h2">Account</h2>
            </header>
            <dl className="details">
              <dt>Account type</dt>
              <dd>{ACCOUNT_TYPE_LABELS[application.accountType]}</dd>
              <dt>Investment objective</dt>
              <dd>{OBJECTIVE_LABELS[application.investmentObjective]}</dd>
              <dt>Risk tolerance</dt>
              <dd>{RISK_LABELS[application.riskTolerance]}</dd>
            </dl>
          </section>
        </div>

        <div className="stack-lg">
          {isPendingApplication(application) && (
            <section className="card card-bd needs-person" aria-label="Approval">
              <h2 className="h2">Open this account?</h2>
              <p>Approving opens the account and adds {name} to Clients.</p>
              {canApprove ? (
                <>
                  <button
                    className="btn btn-primary btn-block"
                    type="button"
                    disabled={busy}
                    aria-busy={busy}
                    onClick={() => void approve()}
                  >
                    Approve and open account
                  </button>
                  {actionError && <Notice tone="error">{actionError}</Notice>}
                </>
              ) : (
                <Locked>Waiting for Operations. Switch role in the top bar to approve.</Locked>
              )}
            </section>
          )}

          <section className="card card-bd">
            <History events={application.history} />
          </section>
        </div>
      </div>
    </div>
  );
}
