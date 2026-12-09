import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { api, ApiError } from '../api/client.ts';
import type { ClientView } from '../api/contract.ts';
import { useResource } from '../api/useResource.ts';
import { AddressFields, EMPTY_ADDRESS } from '../components/AddressFields.tsx';
import { Avatar } from '../components/Avatar.tsx';
import { describedBy, Field, useFocusFirstError } from '../components/Field.tsx';
import { History } from '../components/History.tsx';
import { Icon } from '../components/Icon.tsx';
import { Notice } from '../components/Notice.tsx';
import { EmptyState, Locked, PageError, PageLoading } from '../components/PageState.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { Steps, type Step } from '../components/Steps.tsx';
import { useToast } from '../components/Toast.tsx';
import { ACCOUNT_TYPE_LABELS, emailSchema } from '../domain/accountOpening.ts';
import {
  approverRole,
  canApproveAddressChange,
  changesState,
  formatAddress,
  isPending,
} from '../domain/address.ts';
import { ROLE_LABELS } from '../domain/roles.ts';
import type { Address, AddressChange, FieldErrors } from '../domain/types.ts';
import { formatDate, formatDateTime } from '../format.ts';
import { Link } from '../router.tsx';
import { useSession } from '../session.tsx';

/** Client profile: current mailing address, the address-change form, and past changes. */
export function ClientPage({ clientId }: { clientId: string }) {
  const { data, error, setData } = useResource(clientId, api.getClient);
  const [message, setMessage] = useState<string>();

  const onChanged = (view: ClientView, text: string) => {
    setData(view);
    setMessage(text);
    // The outcome (the notice and the address now in effect) is at the top of the page.
    window.scrollTo(0, 0);
  };
  const latest = data?.addressChanges[0];
  const latestPending = latest ? isPending(latest) : false;

  if (error) return <PageError message={error} backTo="/clients" backLabel="Back to clients" />;
  if (!data) return <PageLoading label="Loading client…" />;

  const { client, addressChanges, emailChanges } = data;
  const pending = addressChanges.find(isPending);

  return (
    <div className="page">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/clients">Clients</Link> <span aria-hidden="true">/</span> <b>{client.name}</b>
      </nav>
      <header className="card profile">
        <div className="profile-main">
          <Avatar name={client.name} size="lg" />
          <div className="page-hd-text">
            <p className="label">Client servicing</p>
            <h1 className="h1">{client.name}</h1>
          </div>
        </div>
        <dl className="facts">
          <div>
            <dt className="label">Client ID</dt>
            <dd className="code">{client.id}</dd>
          </div>
          <div>
            <dt className="label">Account</dt>
            <dd className="code">{client.accountNumber}</dd>
          </div>
          <div>
            <dt className="label">Account type</dt>
            <dd>{ACCOUNT_TYPE_LABELS[client.accountType]}</dd>
          </div>
          <div>
            <dt className="label">Email</dt>
            <dd>{client.email || 'No email address'}</dd>
          </div>
          <div>
            <dt className="label">Client since</dt>
            <dd>{formatDate(client.openedAt)}</dd>
          </div>
        </dl>
      </header>

      {message && <Notice tone={latestPending ? 'info' : 'success'}>{message}</Notice>}

      <div className="layout">
        <div className="stack-lg">
          <section className="card" aria-label="Mailing address">
            <div className="card-bd address-card">
              <span className="icon-tile">
                <Icon name="map-pin" size={18} />
              </span>
              <div className="address-text">
                <p className="label">Mailing address</p>
                <p className="address" data-testid="effective-address">
                  {formatAddress(client.effectiveAddress)}
                </p>
              </div>
            </div>
            {pending && (
              <p className="card-foot pending-note">
                <i className="dot" aria-hidden="true" />
                <span>
                  Change <span className="code">{pending.id}</span> is waiting for approval. This
                  address stays in effect until then.
                </span>
              </p>
            )}
          </section>
          <EmailSection client={client} emailChanges={emailChanges} onChanged={onChanged} />
          <AddressChangeForm
            clientId={client.id}
            current={client.effectiveAddress}
            pending={pending}
            onChanged={onChanged}
          />
        </div>
        <section className="stack" aria-label="Address changes">
          <div className="section-hd">
            <h2 className="h2">Address changes</h2>
            {addressChanges.length > 0 && <span className="count">{addressChanges.length}</span>}
          </div>
          {addressChanges.length === 0 && (
            <EmptyState icon="inbox" title="No address changes yet">
              When this client's address changes, the request and its approval history show up here.
            </EmptyState>
          )}
          {addressChanges.map((change) => (
            <AddressChangeCard key={change.id} change={change} onChanged={onChanged} />
          ))}
        </section>
      </div>
    </div>
  );
}

function AddressChangeForm({
  clientId,
  current,
  pending,
  onChanged,
}: {
  clientId: string;
  current: Address;
  pending: AddressChange | undefined;
  onChanged: (view: ClientView, message: string) => void;
}) {
  const { actor } = useSession();
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const form = useFocusFirstError(errors);
  const toast = useToast();

  if (actor.role !== 'ADVISOR') {
    return (
      <section className="card card-bd" aria-label="Change mailing address">
        <h2 className="h2">Change mailing address</h2>
        <Locked>
          Only an Advisor can change a client's address. Switch to Advisor in the top bar.
        </Locked>
      </section>
    );
  }
  if (pending) {
    return (
      <section className="card card-bd" aria-label="Change mailing address">
        <h2 className="h2">Change mailing address</h2>
        <Locked>
          Address change <span className="code">{pending.id}</span> is waiting for approval. You can
          request another change once it is approved.
        </Locked>
      </section>
    );
  }

  const submit = async () => {
    setBusy(true);
    setErrors({});
    setError(undefined);
    try {
      const view = await api.proposeAddressChange(clientId, actor, address);
      const latest = view.addressChanges[0];
      setAddress(EMPTY_ADDRESS);
      toast(latest?.status === 'EFFECTIVE' ? 'Address updated' : `Change ${latest?.id} submitted`);
      onChanged(
        view,
        latest?.status === 'EFFECTIVE'
          ? 'The new address is effective.'
          : `The state changes, so a ${latest ? approverLabel(latest) : 'reviewer'} must approve this change. The current address stays effective until then.`,
      );
    } catch (cause) {
      if (cause instanceof ApiError) setErrors(cause.fields);
      setError(cause instanceof Error ? cause.message : 'Could not submit the change.');
    } finally {
      setBusy(false);
    }
  };

  // Tells the advisor what will happen before they submit. The rule itself is in domain/address.ts.
  const route = !address.state
    ? 'A move to another state needs Supervising Principal approval.'
    : changesState(current, address)
      ? `Moves from ${current.state} to ${address.state}. This change waits for approval before it takes effect.`
      : `Stays in ${current.state}. This change takes effect as soon as you submit.`;

  return (
    <section className="card" aria-label="Change mailing address">
      <header className="card-hd">
        <h2 className="h2">Change mailing address</h2>
        <p className="card-hd-sub">Enter the client's new mailing address.</p>
      </header>
      <form
        ref={form}
        className="card-bd"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {error && <Notice tone="error">{error}</Notice>}
        <AddressFields
          idPrefix="new-address"
          value={address}
          onChange={setAddress}
          errors={errors}
          errorPath="proposedAddress"
        />
        <p className="route-hint" aria-live="polite">
          <Icon name="info" />
          <span>{route}</span>
        </p>
        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
            Submit address change
          </button>
        </div>
      </form>
    </section>
  );
}

/** The name of the role that must approve this change next. */
function approverLabel(change: AddressChange): string {
  const role = approverRole(change);
  return role ? ROLE_LABELS[role] : 'reviewer';
}

/**
 * The steps an address change goes through. A same-state change has no approval step.
 * The step waiting for a person is `current`.
 */
function changeSteps(change: AddressChange, canApprove: boolean): Step[] {
  const waiting = isPending(change);
  const approval = change.history.filter((event) => event.action === 'Approved').at(-1);
  const last = change.history[change.history.length - 1];
  const steps: Step[] = [
    { label: 'Requested', caption: formatDateTime(change.requestedAt), state: 'done' },
  ];
  if (change.changesState) {
    steps.push({
      label: 'Principal approval',
      caption: waiting ? (canApprove ? 'Needs you' : 'Waiting for approval') : approval?.actor,
      state: waiting ? 'current' : 'done',
    });
  }
  steps.push({
    label: 'In effect',
    caption: waiting
      ? 'After approval'
      : change.changesState && last
        ? formatDateTime(last.at)
        : 'No approval needed',
    state: waiting ? 'upcoming' : 'done',
  });
  return steps;
}

function AddressChangeCard({
  change,
  onChanged,
}: {
  change: AddressChange;
  onChanged: (view: ClientView, message: string) => void;
}) {
  const { actor } = useSession();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const waiting = isPending(change);
  const canApprove = canApproveAddressChange(change, actor);
  const toast = useToast();

  const approve = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const view = await api.approveAddressChange(change.id, actor);
      const updated = view.addressChanges.find((c) => c.id === change.id);
      toast(`Change ${change.id} approved`);
      onChanged(
        view,
        updated && isPending(updated)
          ? `Approved. The change now waits for a ${approverLabel(updated)}.`
          : 'Approved. The new address is effective.',
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not approve the change.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article
      className={waiting ? 'card needs-person' : 'card'}
      aria-label={`Address change ${change.id}`}
    >
      <header className="card-hd card-hd-split">
        <div>
          <div className="change-title">
            <span className="id-chip">{change.id}</span>
            <h3 className="h3">
              {change.changesState ? 'Move to another state' : 'Same-state change'}
            </h3>
          </div>
          <p className="meta">
            Requested by {change.requestedBy} · {formatDateTime(change.requestedAt)}
          </p>
        </div>
        <StatusBadge status={change.status} />
      </header>

      <div className="card-section">
        <Steps steps={changeSteps(change, canApprove)} />
      </div>

      <div className="card-section">
        <dl className="diff">
          <div className="diff-row diff-was">
            <dt className="label">Was</dt>
            <dd>{formatAddress(change.previousAddress)}</dd>
          </div>
          <div className="diff-row diff-new">
            <dt className="label">New</dt>
            <dd>{formatAddress(change.proposedAddress)}</dd>
          </div>
        </dl>

        {change.flaggedDocuments.length > 0 && (
          <div className="docs">
            <p className="label">Tax documents that may be affected</p>
            <ul className="doc-list">
              {change.flaggedDocuments.map((doc) => (
                <li key={doc}>
                  <Icon name="file-text" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {waiting && (
        <div className="card-section approval">
          {canApprove ? (
            <div className="approval-ask">
              <div>
                <p className="approval-title">Approve this change?</p>
                <p className="body-sm">The new address takes effect as soon as you approve.</p>
              </div>
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy}
                aria-busy={busy}
                onClick={() => void approve()}
              >
                Approve address change
              </button>
              {error && <Notice tone="error">{error}</Notice>}
            </div>
          ) : (
            <Locked>
              Waiting for a {approverLabel(change)}. Switch role in the top bar to approve.
            </Locked>
          )}
        </div>
      )}

      <div className="card-section">
        <History events={change.history} />
      </div>
    </article>
  );
}

function EmailSection({
  client,
  emailChanges,
  onChanged,
}: {
  client: ClientView['client'];
  emailChanges: ClientView['emailChanges'];
  onChanged: (view: ClientView, message: string) => void;
}) {
  const { actor } = useSession();
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState<'change' | 'remove'>();
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const validEmail = (value: string) => emailSchema.safeParse(value).success;
  const errors = useMemo<FieldErrors>(() => {
    const result: FieldErrors = {};
    if (fieldError) result['email'] = fieldError;
    return result;
  }, [fieldError]);
  const form = useFocusFirstError(errors);
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (confirm) dialog.current?.focus();
  }, [confirm]);
  const onDialogKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') setConfirm(undefined);
  };

  const run = async (value: string | null) => {
    setBusy(true);
    setError(undefined);
    try {
      const view = await api.changeEmail(client.id, actor, value);
      setEmail('');
      setConfirm(undefined);
      toast(value === null ? 'Email removed' : 'Email updated');
      onChanged(
        view,
        value === null ? 'The email address was removed.' : 'The new email address is effective.',
      );
    } catch (cause) {
      setConfirm(undefined);
      if (cause instanceof ApiError && cause.fields['email']) setFieldError(cause.fields['email']);
      else setError(cause instanceof Error ? cause.message : 'Could not save the email.');
    } finally {
      setBusy(false);
    }
  };

  const trimmed = email.trim();
  return (
    <>
      <section className="card card-bd" aria-label="Email address">
        <h2 className="h2">Email address</h2>
        {actor.role !== 'ADVISOR' ? (
          <Locked>
            Only an Advisor can change a client's email. Switch to Advisor in the top bar.
          </Locked>
        ) : (
          <form
            noValidate
            ref={form}
            onSubmit={(event) => {
              event.preventDefault();
              setError(undefined);
              if (!validEmail(trimmed)) {
                setFieldError('Enter a valid email address');
                return;
              }
              setFieldError(undefined);
              setConfirm('change');
            }}
          >
            {error && <Notice tone="error">{error}</Notice>}
            <Field id="client-email" label="Email address" error={fieldError}>
              <input
                id="client-email"
                className="input"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setFieldError(undefined);
                }}
                {...describedBy('client-email', fieldError)}
              />
            </Field>
            {confirm === 'change' && (
              <div
                className="approval-ask"
                role="alertdialog"
                aria-label="Confirm email change"
                tabIndex={-1}
                ref={dialog}
                onKeyDown={onDialogKey}
              >
                <p className="approval-title">
                  Change email to {trimmed}? The change takes effect at once.
                </p>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={() => void run(trimmed)}
                >
                  Confirm email change
                </button>
                <button className="btn" type="button" onClick={() => setConfirm(undefined)}>
                  Cancel
                </button>
              </div>
            )}
            {confirm === 'remove' && (
              <div
                className="approval-ask"
                role="alertdialog"
                aria-label="Confirm email removal"
                tabIndex={-1}
                ref={dialog}
                onKeyDown={onDialogKey}
              >
                <p className="approval-title">
                  Remove the email address? The client will be left with no email address.
                </p>
                <button
                  className="btn btn-primary"
                  type="button"
                  disabled={busy}
                  onClick={() => void run(null)}
                >
                  Confirm email removal
                </button>
                <button className="btn" type="button" onClick={() => setConfirm(undefined)}>
                  Cancel
                </button>
              </div>
            )}
            {!confirm && (
              <div className="form-actions">
                <button className="btn btn-primary" type="submit">
                  Change email
                </button>
                {client.email && (
                  <button className="btn" type="button" onClick={() => setConfirm('remove')}>
                    Remove email
                  </button>
                )}
              </div>
            )}
          </form>
        )}
      </section>
      <section className="card card-bd" aria-label="Email history">
        <h2 className="h2">Email history</h2>
        {emailChanges.length === 0 ? (
          <p className="body-sm">No email changes yet.</p>
        ) : (
          <ol className="timeline">
            {emailChanges.map((change) => (
              <li key={change.changedAt}>
                <div className="timeline-hd">
                  <b>{change.newValue ? 'Email changed' : 'Email removed'}</b>
                  <time className="meta" dateTime={change.changedAt}>
                    {formatDateTime(change.changedAt)}
                  </time>
                </div>
                <p className="body-sm">
                  Old: {change.oldValue || 'No email address'} · New:{' '}
                  {change.newValue || 'No email address'}
                </p>
                <p className="meta">
                  {change.changedBy} · {ROLE_LABELS[change.role]}
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
