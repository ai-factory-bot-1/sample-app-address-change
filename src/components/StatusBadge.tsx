import type { AccountApplicationStatus, AddressChangeStatus } from '../domain/types.ts';

type Status = AddressChangeStatus | AccountApplicationStatus;

// Orange (flag) means a person has to act. Green (ok) means done.
const BADGES: Record<Status, { label: string; tone: 'flag' | 'ok' }> = {
  PENDING_PRINCIPAL_APPROVAL: { label: 'Awaiting approval', tone: 'flag' },
  PENDING_TAX_REVIEW: { label: 'Awaiting tax review', tone: 'flag' },
  EFFECTIVE: { label: 'Effective', tone: 'ok' },
  DENIED: { label: 'Denied', tone: 'ok' },
  SUBMITTED: { label: 'Awaiting approval', tone: 'flag' },
  APPROVED: { label: 'Account opened', tone: 'ok' },
};

export function StatusBadge({ status }: { status: Status }) {
  const badge = BADGES[status];
  return (
    <span className={`badge badge-${badge.tone}`}>
      <i className="dot" aria-hidden="true" />
      {badge.label}
    </span>
  );
}
