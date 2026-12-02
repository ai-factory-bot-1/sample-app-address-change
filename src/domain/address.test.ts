import { describe, expect, it } from 'vitest';
import {
  addressSchema,
  approvedRoles,
  approverRole,
  approveAddressChange,
  canApproveAddressChange,
  changesState,
  isPending,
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

  it('keeps the address unchanged when the Supervising Principal approves', () => {
    const result = approveAddressChange(pending.client, pending.change, { actor: principal, now });
    expect(result.change.status).toBe('PENDING_TAX_APPROVAL');
    expect(result.client.effectiveAddress).toEqual(client.effectiveAddress);
  });

  it('only lets a Supervising Principal approve', () => {
    expect(() =>
      approveAddressChange(pending.client, pending.change, { actor: advisor, now }),
    ).toThrow('You need the Supervising Principal role to approve an address change.');
  });

  it('refuses to approve a change twice', () => {
    const first = approveAddressChange(pending.client, pending.change, { actor: principal, now });
    const approved = approveAddressChange(first.client, first.change, {
      actor: DEMO_USERS.TAX_OPERATIONS,
      now,
    });
    expect(() =>
      approveAddressChange(approved.client, approved.change, { actor: principal, now }),
    ).toThrow(/not waiting/);
  });
});

describe('Tax Operations approval', () => {
  const tax = DEMO_USERS.TAX_OPERATIONS;
  const pending = proposeAddressChange(client, newYork, false, { id: 'AC-1', actor: advisor, now });
  const afterPrincipal = approveAddressChange(pending.client, pending.change, {
    actor: principal,
    now,
  });

  it('keeps the move pending for Tax Operations after the Principal approves', () => {
    expect(afterPrincipal.change.status).toBe('PENDING_TAX_APPROVAL');
    expect(afterPrincipal.client.effectiveAddress).toEqual(client.effectiveAddress);
    expect(approverRole(afterPrincipal.change)).toBe('TAX_OPERATIONS');
    expect(approvedRoles(afterPrincipal.change)).toEqual(['SUPERVISING_PRINCIPAL']);
  });

  it('refuses Tax Operations before the Principal and others afterwards', () => {
    expect(() => approveAddressChange(pending.client, pending.change, { actor: tax, now })).toThrow(
      /Supervising Principal role/,
    );
    for (const actor of [advisor, principal, DEMO_USERS.OPERATIONS]) {
      expect(() =>
        approveAddressChange(afterPrincipal.client, afterPrincipal.change, { actor, now }),
      ).toThrow(/Tax Operations role/);
    }
  });

  it('makes the address effective and records the approval', () => {
    const result = approveAddressChange(afterPrincipal.client, afterPrincipal.change, {
      actor: tax,
      now,
    });
    expect(result.change.status).toBe('EFFECTIVE');
    expect(result.client.effectiveAddress).toEqual(newYork);
    expect(result.change.history.map((e) => e.action)).toContain('Tax approved');
    expect(approvedRoles(result.change)).toEqual(['SUPERVISING_PRINCIPAL', 'TAX_OPERATIONS']);
  });

  it('still counts as pending and blocks another proposal', () => {
    expect(isPending(afterPrincipal.change)).toBe(true);
    expect(() =>
      proposeAddressChange(client, trenton, true, { id: 'AC-2', actor: advisor, now }),
    ).toThrow(/already has an address change/);
  });
});
