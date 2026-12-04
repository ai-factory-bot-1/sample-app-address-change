import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  approverRole,
  approveAddressChange,
  canApproveAddressChange,
  changesState,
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
const tax = DEMO_USERS.TAX_OPERATIONS;
const operations = DEMO_USERS.OPERATIONS;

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

  it('names the Supervising Principal as the first approver of a pending move', () => {
    expect(approverRole(pending.change)).toBe('SUPERVISING_PRINCIPAL');
    expect(canApproveAddressChange(pending.change, principal)).toBe(true);
    expect(canApproveAddressChange(pending.change, tax)).toBe(false);
    expect(canApproveAddressChange(pending.change, advisor)).toBe(false);
  });

  it('only lets a Supervising Principal give the first approval', () => {
    expect(() =>
      approveAddressChange(pending.client, pending.change, { actor: advisor, now }),
    ).toThrow('You need the Supervising Principal role to approve an address change.');
    expect(() => approveAddressChange(pending.client, pending.change, { actor: tax, now })).toThrow(
      'You need the Supervising Principal role to approve an address change.',
    );
  });

  it('keeps the change waiting for Tax Operations after the Supervising Principal approves', () => {
    const first = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    expect(first.change.status).toBe('PENDING_TAX_OPERATIONS_APPROVAL');
    expect(first.client.effectiveAddress).toEqual(client.effectiveAddress);
    expect(first.change.history.map((e) => e.action)).toEqual([
      'Address change requested',
      'Sent for approval',
      'Approved',
    ]);
    expect(first.change.history.at(-1)).toMatchObject({
      at: now,
      actor: principal.name,
      role: 'SUPERVISING_PRINCIPAL',
    });
    expect(first.change.history.slice(0, 2)).toEqual(pending.change.history);
    expect(approverRole(first.change)).toBe('TAX_OPERATIONS');
    expect(canApproveAddressChange(first.change, tax)).toBe(true);
  });

  it('makes the new address effective when Tax Operations gives the second approval', () => {
    const first = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    const later = '2026-11-24T09:00:00.000Z';
    const second = approveAddressChange(first.client, first.change, { actor: tax, now: later });
    expect(second.change.status).toBe('EFFECTIVE');
    expect(second.client.effectiveAddress).toEqual(newYork);
    expect(second.change.history.map((e) => e.action)).toEqual([
      'Address change requested',
      'Sent for approval',
      'Approved',
      'Approved',
      'Address effective',
    ]);
    expect(second.change.history[3]).toMatchObject({
      at: later,
      actor: tax.name,
      role: 'TAX_OPERATIONS',
    });
  });

  it('refuses the second approval from the same person as the first', () => {
    const first = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    const samePerson = { ...tax, name: principal.name };
    expect(() =>
      approveAddressChange(first.client, first.change, { actor: samePerson, now }),
    ).toThrow('The same person cannot give both approvals.');
    expect(first.change.status).toBe('PENDING_TAX_OPERATIONS_APPROVAL');
  });

  it('refuses a second approval from another role', () => {
    const first = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    expect(() =>
      approveAddressChange(first.client, first.change, { actor: operations, now }),
    ).toThrow('You need the Tax Operations role to approve an address change.');
  });

  it('refuses to approve a change twice', () => {
    const first = approveAddressChange(pending.client, pending.change, {
      actor: principal,
      now,
    });
    const approved = approveAddressChange(first.client, first.change, { actor: tax, now });
    expect(() =>
      approveAddressChange(approved.client, approved.change, { actor: tax, now }),
    ).toThrow(/not waiting/);
  });
});
