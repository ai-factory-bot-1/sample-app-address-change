import type { AccountApplicationStatus, AddressChangeStatus } from '../domain/types.ts';

type Status = AddressChangeStatus | AccountApplicationStatus;

// Orange (flag) means a person has to act. Green (ok) means done.
const BADGES: Record<Status, { label: string; tone: 'flag' | 'ok' }> = {
  PENDING_PRINCIPAL_APPROVAL: { label: 'Awaiting approval', tone: 'flag' },
  PENDING_TAX_OPS_APPROVAL: { label: 'Tax Operations approval needed', tone: 'flag' },
  CANCELLED: { label: 'Cancelled', tone: 'ok' },
  EFFECTIVE: { label: 'Effective', tone: 'ok' },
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
