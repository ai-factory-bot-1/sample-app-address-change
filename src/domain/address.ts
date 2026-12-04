import { z } from 'zod';
import { DomainError } from './errors.ts';
import { requireRole } from './roles.ts';
import type { Actor, Address, AddressChange, AddressChangeStatus, Client, Role } from './types.ts';

// prettier-ignore
export const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA',
  'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM',
  'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA',
  'WV', 'WI', 'WY',
] as const;

/** Documents flagged for the Supervising Principal when a client moves to another state. */
export const STATE_CHANGE_DOCUMENTS = [
  'State tax residency certification',
  'State withholding election form',
];

export const addressSchema = z.object({
  line1: z
    .string()
    .trim()
    .min(1, 'Enter the street address')
    .max(100, 'Use 100 characters or fewer'),
  city: z.string().trim().min(1, 'Enter the city').max(60, 'Use 60 characters or fewer'),
  state: z
    .string()
    .trim()
    .toUpperCase()
    .refine((s) => (US_STATES as readonly string[]).includes(s), 'Choose a US state'),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Enter a 5-digit ZIP code'),
});

/** Roles that approve an out-of-state address change, in order. */
export const APPROVAL_ORDER: Role[] = ['SUPERVISING_PRINCIPAL', 'TAX_OPERATIONS'];

/** Who has to approve an address change in each waiting status. */
const APPROVER_FOR_STATUS: Partial<Record<AddressChangeStatus, Role>> = {
  PENDING_PRINCIPAL_APPROVAL: 'SUPERVISING_PRINCIPAL',
  PENDING_TAX_OPERATIONS_APPROVAL: 'TAX_OPERATIONS',
};

/** True while an address change still needs someone to approve it. */
export function isPending(change: AddressChange): boolean {
  return change.status !== 'EFFECTIVE';
}

/** The role that must approve this change next, or undefined when nothing is waiting. */
export function approverRole(change: Pick<AddressChange, 'status'>): Role | undefined {
  return APPROVER_FOR_STATUS[change.status];
}

/** Index into APPROVAL_ORDER of the stage waiting for approval, or -1 when none. */
export function approvalStage(change: Pick<AddressChange, 'status'>): number {
  const role = approverRole(change);
  return role ? APPROVAL_ORDER.indexOf(role) : -1;
}

/** True when the change is waiting on its final approval stage. */
export function isFinalApprovalStage(change: Pick<AddressChange, 'status'>): boolean {
  return approvalStage(change) === APPROVAL_ORDER.length - 1;
}

/** True when `actor` is the one who can approve this change now. */
export function canApproveAddressChange(
  change: Pick<AddressChange, 'status'>,
  actor: Actor,
): boolean {
  return approverRole(change) === actor.role;
}

/** True when two addresses are the same once case and spacing are ignored. */
export function sameAddress(a: Address, b: Address): boolean {
  const norm = (address: Address) =>
    [address.line1, address.city, address.state, address.postalCode]
      .map((part) => part.trim().replace(/\s+/g, ' ').toUpperCase())
      .join('|');
  return norm(a) === norm(b);
}

export function formatAddress(address: Address): string {
  return `${address.line1}, ${address.city}, ${address.state} ${address.postalCode}`;
}

export function changesState(current: Address, proposed: Address): boolean {
  return current.state.trim().toUpperCase() !== proposed.state.trim().toUpperCase();
}

/**
 * An advisor proposes a new mailing address for a client.
 * - Same state: the new address is effective immediately.
 * - Different state: the change waits for Supervising Principal approval, then Tax
 *   Operations approval, and the state tax documents are flagged for the reviewers.
 */
export function proposeAddressChange(
  client: Client,
  proposedAddress: Address,
  hasPendingChange: boolean,
  options: { id: string; actor: Actor; now: string },
): { client: Client; change: AddressChange } {
  const { id, actor, now } = options;
  requireRole(actor, 'ADVISOR', 'propose an address change');
  if (hasPendingChange) {
    throw new DomainError(
      'CONFLICT',
      'This client already has an address change waiting for approval.',
    );
  }
  if (sameAddress(client.effectiveAddress, proposedAddress)) {
    throw new DomainError('VALIDATION', 'This is already the client’s mailing address.');
  }

  const stateChange = changesState(client.effectiveAddress, proposedAddress);
  const requested = {
    at: now,
    actor: actor.name,
    role: actor.role,
    action: 'Address change requested',
    detail: `${formatAddress(client.effectiveAddress)} → ${formatAddress(proposedAddress)}`,
  };
  const base = {
    id,
    clientId: client.id,
    previousAddress: client.effectiveAddress,
    proposedAddress,
    requestedBy: actor.name,
    requestedAt: now,
  };

  if (!stateChange) {
    return {
      client: { ...client, effectiveAddress: proposedAddress },
      change: {
        ...base,
        changesState: false,
        flaggedDocuments: [],
        status: 'EFFECTIVE',
        history: [
          requested,
          {
            at: now,
            actor: 'System',
            role: 'SYSTEM',
            action: 'Address effective',
            detail: 'Same-state change. The new address is effective immediately.',
          },
        ],
      },
    };
  }

  return {
    client,
    change: {
      ...base,
      changesState: true,
      flaggedDocuments: [...STATE_CHANGE_DOCUMENTS],
      status: 'PENDING_PRINCIPAL_APPROVAL',
      history: [
        requested,
        {
          at: now,
          actor: 'System',
          role: 'SYSTEM',
          action: 'Sent for approval',
          detail: `State changes from ${client.effectiveAddress.state} to ${proposedAddress.state}. Supervising Principal approval, then Tax Operations approval, required.`,
        },
      ],
    },
  };
}

/**
 * The current approver approves a pending state change. The Supervising Principal approves
 * first; Tax Operations (a different person) approves second, and only then does the new
 * address become effective.
 */
export function approveAddressChange(
  client: Client,
  change: AddressChange,
  options: { actor: Actor; now: string },
): { client: Client; change: AddressChange } {
  const { actor, now } = options;
  const approver = approverRole(change);
  if (!approver) {
    throw new DomainError('CONFLICT', 'This address change is not waiting for approval.');
  }
  requireRole(actor, approver, 'approve an address change');
  if (change.clientId !== client.id) {
    throw new DomainError('CONFLICT', 'This address change belongs to another client.');
  }
  if (change.status === 'PENDING_PRINCIPAL_APPROVAL') {
    return {
      client,
      change: {
        ...change,
        status: 'PENDING_TAX_OPERATIONS_APPROVAL',
        history: [
          ...change.history,
          {
            at: now,
            actor: actor.name,
            role: actor.role,
            action: 'Approved',
            detail: 'Supervising Principal approved the change. Tax Operations approval is next.',
          },
        ],
      },
    };
  }
  const first = change.history.find(
    (e) => e.action === 'Approved' && e.role === 'SUPERVISING_PRINCIPAL',
  );
  if (first && first.actor.trim().toLowerCase() === actor.name.trim().toLowerCase()) {
    throw new DomainError(
      'FORBIDDEN',
      'Tax Operations approval must come from a different person than the Supervising Principal approval.',
    );
  }
  return {
    client: { ...client, effectiveAddress: change.proposedAddress },
    change: {
      ...change,
      status: 'EFFECTIVE',
      history: [
        ...change.history,
        {
          at: now,
          actor: actor.name,
          role: actor.role,
          action: 'Approved',
          detail: 'Tax Operations approved the change.',
        },
        {
          at: now,
          actor: 'System',
          role: 'SYSTEM',
          action: 'Address effective',
          detail: 'The new address is effective.',
        },
      ],
    },
  };
}
