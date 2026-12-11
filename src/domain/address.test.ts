import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  approverRole,
  approveAddressChange,
  canApproveAddressChange,
  changesState,
  refuseAddressChange,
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

  it('makes the new address effective when the Supervising Principal approves', () => {
    const first = approveAddressChange(pending.client, pending.change, { actor: principal, now });
    const result = approveAddressChange(first.client, first.change, {
      actor: { name: 'Jordan Blake', role: 'TAX_OPERATIONS' },
      now,
    });
    expect(result.change.status).toBe('EFFECTIVE');
    expect(result.client.effectiveAddress).toEqual(newYork);
    expect(result.change.history.map((e) => e.action)).toEqual([
      'Address change requested',
      'Sent for approval',
      'Approved',
      'Approved',
      'Address effective',
    ]);
  });

  it('only lets a Supervising Principal approve', () => {
    expect(() =>
      approveAddressChange(pending.client, pending.change, { actor: advisor, now }),
    ).toThrow('You need the Supervising Principal role to approve an address change.');
  });

  it('refuses to approve a change twice', () => {
    const approved = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    expect(() =>
      approveAddressChange(approved.client, approved.change, { actor: principal, now }),
    ).toThrow('You need the Tax Operations role to approve an address change.');
  });
});

describe('two-stage approval', () => {
  const principal = { name: 'P', role: 'SUPERVISING_PRINCIPAL' as const };
  const tax = { name: 'J', role: 'TAX_OPERATIONS' as const };
  const client = {
    id: 'C-1',
    name: 'X',
    email: 'x@y.z',
    accountNumber: 'A',
    accountType: 'INDIVIDUAL' as const,
    effectiveAddress: { line1: '1 A St', city: 'Austin', state: 'TX', postalCode: '73301' },
    openedAt: '2020-01-01',
  };
  const proposed = { line1: '2 B St', city: 'Miami', state: 'FL', postalCode: '33101' };
  const start = () =>
    proposeAddressChange(client, proposed, false, {
      id: 'AC-1',
      actor: { name: 'A', role: 'ADVISOR' },
      now: 't0',
    });

  it('needs principal then tax operations', () => {
    const first = approveAddressChange(client, start().change, { actor: principal, now: 't1' });
    expect(first.change.status).toBe('PENDING_TAX_APPROVAL');
    expect(first.client.effectiveAddress).toEqual(client.effectiveAddress);
    const second = approveAddressChange(first.client, first.change, { actor: tax, now: 't2' });
    expect(second.change.status).toBe('EFFECTIVE');
    expect(second.client.effectiveAddress).toEqual(proposed);
  });

  it('refuses out-of-order approval and requires a reason to refuse', () => {
    const { change } = start();
    expect(() => approveAddressChange(client, change, { actor: tax, now: 't' })).toThrow();
    const waiting = approveAddressChange(client, change, { actor: principal, now: 't' }).change;
    expect(() => refuseAddressChange(waiting, ' ', { actor: tax, now: 't' })).toThrow();
    expect(() => refuseAddressChange(waiting, 'no', { actor: principal, now: 't' })).toThrow();
    const refused = refuseAddressChange(waiting, 'no', { actor: tax, now: 't' });
    expect(refused.status).toBe('REFUSED');
    expect(refused.history.at(-1)).toMatchObject({
      actor: tax.name,
      role: 'TAX_OPERATIONS',
      action: 'Refused',
      detail: 'no',
    });
  });
});
