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

/** Who has to approve an address change in each waiting status. */
const APPROVER_FOR_STATUS: Partial<Record<AddressChangeStatus, Role>> = {
  PENDING_PRINCIPAL_APPROVAL: 'SUPERVISING_PRINCIPAL',
  PENDING_TAX_REVIEW: 'TAX_OPERATIONS',
};

/** True while an address change still needs someone to approve it. */
export function isPending(change: AddressChange): boolean {
  return change.status === 'PENDING_PRINCIPAL_APPROVAL' || change.status === 'PENDING_TAX_REVIEW';
}

/** The role that must approve this change next, or undefined when nothing is waiting. */
export function approverRole(change: AddressChange): Role | undefined {
  return APPROVER_FOR_STATUS[change.status];
}

/** True when the change has been approved by the Supervising Principal and waits for Tax Operations. */
export function isAwaitingTaxReview(change: { status?: AddressChangeStatus }): boolean {
  return change.status === 'PENDING_TAX_REVIEW';
}

/** True when `actor` is the one who can approve this change now. */
export function canApproveAddressChange(change: AddressChange, actor: Actor): boolean {
  return approverRole(change) === actor.role && actor.name !== change.requestedBy;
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
 * - Different state: the change waits for Supervising Principal approval, and the
 *   state tax documents are flagged for the reviewer.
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
          detail: `State changes from ${client.effectiveAddress.state} to ${proposedAddress.state}. Supervising Principal approval, then Tax Operations review, required.`,
        },
      ],
    },
  };
}

function checkDecision(
  client: Client,
  change: AddressChange,
  actor: Actor,
  verb: string,
  required?: Role,
) {
  const approver = approverRole(change);
  // Tax decisions are refused for every other role whatever the state of the change.
  requireRole(actor, required ?? approver ?? 'TAX_OPERATIONS', `${verb} an address change`);
  if (!approver || (required && !isAwaitingTaxReview(change))) {
    throw new DomainError(
      'CONFLICT',
      required
        ? 'This address change is not waiting for tax review.'
        : 'This address change is not waiting for approval.',
    );
  }
  if (change.clientId !== client.id) {
    throw new DomainError('CONFLICT', 'This address change belongs to another client.');
  }
  if (actor.name === change.requestedBy) {
    throw new DomainError(
      'FORBIDDEN',
      `You requested this address change, so you cannot ${verb} it. Someone else has to decide.`,
    );
  }
  return approver;
}

/**
 * A Supervising Principal approval sends the change to Tax Operations.
 * A Tax Operations approval makes the new address effective.
 */
export function approveAddressChange(
  client: Client,
  change: AddressChange,
  options: { actor: Actor; now: string },
): { client: Client; change: AddressChange } {
  const { actor, now } = options;
  const approver = checkDecision(client, change, actor, 'approve');
  if (approver === 'SUPERVISING_PRINCIPAL') {
    return {
      client,
      change: {
        ...change,
        status: 'PENDING_TAX_REVIEW',
        history: [
          ...change.history,
          {
            at: now,
            actor: actor.name,
            role: actor.role,
            action: 'Approved',
            detail: 'Supervising Principal approved the change. It now waits for Tax Operations.',
          },
        ],
      },
    };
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
          action: 'Tax review approved',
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

/** Tax Operations denies a change waiting for tax review. The address is never changed. */
export function denyAddressChange(
  client: Client,
  change: AddressChange,
  options: { actor: Actor; now: string; reason: string },
): { client: Client; change: AddressChange } {
  const { actor, now } = options;
  const reason = options.reason.trim();
  checkDecision(client, change, actor, 'deny', 'TAX_OPERATIONS');
  if (!reason) {
    throw new DomainError('VALIDATION', 'Enter a reason for denying the change.', {
      reason: 'Enter a reason for denying the change.',
    });
  }
  return {
    client,
    change: {
      ...change,
      status: 'DENIED',
      history: [
        ...change.history,
        {
          at: now,
          actor: actor.name,
          role: actor.role,
          action: 'Denied',
          detail: reason,
        },
      ],
    },
  };
}

/** True when an approved move has taken effect and the change-of-address notice is outstanding. */
export function noticeOutstanding(change: AddressChange): boolean {
  return change.changesState && change.status === 'EFFECTIVE';
}

/** The role that decides a pending change with this status, or undefined when none is pending. */
export function approverForStatus(status: AddressChangeStatus | undefined): Role | undefined {
  return status ? APPROVER_FOR_STATUS[status] : undefined;
}
