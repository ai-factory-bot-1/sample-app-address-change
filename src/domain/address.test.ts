import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  approverRole,
  approveAddressChange,
  canApproveAddressChange,
  changesState,
  denyAddressChange,
  proposeAddressChange,
} from './address.ts';
import { DEMO_USERS } from './roles.ts';
import type { Client } from './types.ts';

const client: Client = {
  id: 'C-1',
  name: 'Jordan Lee',
  email: 'jordan@example.com',
  accountNumber: 'WS-1',
  accountType: 'INDIVIDUAL',
  effectiveAddress: {
    line1: '41 Nassau Street',
    city: 'Princeton',
    state: 'NJ',
    postalCode: '08542',
  },
  openedAt: '2024-01-01T00:00:00.000Z',
};
const newYork = { line1: '200 Park Avenue', city: 'New York', state: 'NY', postalCode: '10166' };
const trenton = { line1: '1 State Street', city: 'Trenton', state: 'NJ', postalCode: '08608' };
const now = '2026-11-23T15:00:00.000Z';
const advisor = DEMO_USERS.ADVISOR;
const principal = DEMO_USERS.SUPERVISING_PRINCIPAL;

describe('address validation', () => {
  it('accepts a US address and upper-cases the state', () => {
    expect(addressSchema.parse({ ...newYork, state: 'ny' }).state).toBe('NY');
  });

  it('rejects an unknown state and a non 5-digit ZIP', () => {
    const result = addressSchema.safeParse({ ...newYork, state: 'XX', postalCode: '1016' });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.path.join('.'))).toEqual(['state', 'postalCode']);
  });

  it('compares states without case or spaces', () => {
    expect(changesState(client.effectiveAddress, { ...trenton, state: ' nj ' })).toBe(false);
    expect(changesState(client.effectiveAddress, newYork)).toBe(true);
  });
});

describe('proposeAddressChange', () => {
  it('makes a same-state address effective immediately', () => {
    const result = proposeAddressChange(client, trenton, false, {
      id: 'AC-1',
      actor: advisor,
      now,
    });
    expect(result.change.status).toBe('EFFECTIVE');
    expect(result.change.flaggedDocuments).toEqual([]);
    expect(result.client.effectiveAddress).toEqual(trenton);
  });

  it('holds a change of state for Supervising Principal approval and flags tax documents', () => {
    const result = proposeAddressChange(client, newYork, false, {
      id: 'AC-1',
      actor: advisor,
      now,
    });
    expect(result.change.status).toBe('PENDING_PRINCIPAL_APPROVAL');
    expect(result.change.flaggedDocuments).toHaveLength(2);
    expect(result.client.effectiveAddress).toEqual(client.effectiveAddress);
  });

  it('only lets an Advisor propose a change', () => {
    expect(() =>
      proposeAddressChange(client, trenton, false, { id: 'AC-1', actor: principal, now }),
    ).toThrow('You need the Advisor role to propose an address change.');
  });

  it('rejects a change to the address the client already has', () => {
    expect(() =>
      proposeAddressChange(client, { ...client.effectiveAddress, city: ' princeton ' }, false, {
        id: 'AC-1',
        actor: advisor,
        now,
      }),
    ).toThrow('This is already the client’s mailing address.');
  });

  it('refuses a second change while one is pending', () => {
    expect(() =>
      proposeAddressChange(client, trenton, true, { id: 'AC-2', actor: advisor, now }),
    ).toThrow(/already has an address change/);
  });
});

describe('approveAddressChange', () => {
  const pending = proposeAddressChange(client, newYork, false, { id: 'AC-1', actor: advisor, now });

  it('names the Supervising Principal as the approver of a pending move', () => {
    expect(approverRole(pending.change)).toBe('SUPERVISING_PRINCIPAL');
    expect(canApproveAddressChange(pending.change, principal)).toBe(true);
    expect(canApproveAddressChange(pending.change, advisor)).toBe(false);
  });

  const tax = DEMO_USERS.TAX_OPERATIONS;
  const waiting = approveAddressChange(pending.client, pending.change, { actor: principal, now });

  it('sends a principal approval to Tax Operations without changing the address', () => {
    expect(waiting.change.status).toBe('PENDING_TAX_REVIEW');
    expect(waiting.client.effectiveAddress).toEqual(client.effectiveAddress);
    expect(waiting.change.history.map((e) => e.action)).toEqual([
      'Address change requested',
      'Sent for approval',
      'Approved',
    ]);
  });

  it('makes the new address effective when Tax Operations approves', () => {
    const result = approveAddressChange(waiting.client, waiting.change, { actor: tax, now });
    expect(result.change.status).toBe('EFFECTIVE');
    expect(result.client.effectiveAddress).toEqual(newYork);
  });

  it('records a denial with its reason and never applies the change', () => {
    const result = denyAddressChange(waiting.client, waiting.change, {
      actor: tax,
      now,
      reason: 'Not verified',
    });
    expect(result.change.status).toBe('DENIED');
    expect(result.change.history.at(-1)).toMatchObject({
      action: 'Denied',
      detail: 'Not verified',
    });
    expect(result.client.effectiveAddress).toEqual(client.effectiveAddress);
    expect(() =>
      denyAddressChange(waiting.client, waiting.change, { actor: tax, now, reason: ' ' }),
    ).toThrow();
  });

  it('only lets the right role approve', () => {
    expect(() =>
      approveAddressChange(pending.client, pending.change, { actor: advisor, now }),
    ).toThrow('You need the Supervising Principal role to approve an address change.');
    expect(() =>
      approveAddressChange(waiting.client, waiting.change, { actor: principal, now }),
    ).toThrow('You need the Tax Operations role');
  });

  it('refuses the requester, even acting as Tax Operations', () => {
    expect(() =>
      approveAddressChange(waiting.client, waiting.change, {
        actor: { name: advisor.name, role: 'TAX_OPERATIONS' },
        now,
      }),
    ).toThrow(/requested/);
  });

  it('refuses a decision on a change that is not waiting', () => {
    const done = approveAddressChange(waiting.client, waiting.change, { actor: tax, now });
    expect(() => approveAddressChange(done.client, done.change, { actor: tax, now })).toThrow(
      /not waiting/,
    );
  });
});
