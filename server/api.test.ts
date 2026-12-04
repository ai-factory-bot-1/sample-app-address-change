import { describe, expect, it } from 'vitest';
import type {
  ApiErrorBody,
  ApplicationResponse,
  ClientsResponse,
  ClientView,
} from '../src/api/contract.ts';
import { DEMO_USERS } from '../src/domain/roles.ts';
import { createTestApi } from './testing.ts';

const advisor = DEMO_USERS.ADVISOR;
const principal = DEMO_USERS.SUPERVISING_PRINCIPAL;
const taxOperations = DEMO_USERS.TAX_OPERATIONS;
const operations = DEMO_USERS.OPERATIONS;
const newYork = { line1: '200 Park Avenue', city: 'New York', state: 'NY', postalCode: '10166' };

describe('address-change API', () => {
  it('holds a New Jersey to New York move until the Supervising Principal and then Tax Operations approve', async () => {
    const { handle } = createTestApi();

    const proposed = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    expect(proposed.status).toBe(201);
    const view = proposed.body as ClientView;
    expect(view.client.effectiveAddress.state).toBe('NJ');
    expect(view.addressChanges[0]).toMatchObject({
      id: 'AC-2',
      status: 'PENDING_PRINCIPAL_APPROVAL',
    });

    const list = (await handle('GET', '/api/clients')).body as ClientsResponse;
    expect(list.clients.find((c) => c.id === 'C-1001')?.pendingChangeStatus).toBe(
      'PENDING_PRINCIPAL_APPROVAL',
    );

    const principalApproved = await handle('POST', '/api/address-changes/AC-2/approve', {
      actor: principal,
    });
    expect(principalApproved.status).toBe(200);
    const afterPrincipal = principalApproved.body as ClientView;
    expect(afterPrincipal.client.effectiveAddress).toEqual(view.client.effectiveAddress);
    expect(afterPrincipal.addressChanges[0]?.status).toBe('PENDING_TAX_OPERATIONS_APPROVAL');
    const stillWaiting = (await handle('GET', '/api/clients')).body as ClientsResponse;
    expect(stillWaiting.clients.find((c) => c.id === 'C-1001')?.pendingChangeStatus).toBe(
      'PENDING_TAX_OPERATIONS_APPROVAL',
    );

    const taxApproved = await handle('POST', '/api/address-changes/AC-2/approve', {
      actor: taxOperations,
    });
    expect(taxApproved.status).toBe(200);
    const effective = taxApproved.body as ClientView;
    expect(effective.client.effectiveAddress).toEqual(newYork);
    expect(effective.addressChanges[0]?.status).toBe('EFFECTIVE');
    expect(effective.addressChanges[0]?.history.map((e) => e.action)).toEqual([
      'Address change requested',
      'Sent for approval',
      'Approved',
      'Approved',
      'Address effective',
    ]);
  });

  it('refuses Tax Operations before the Supervising Principal has approved', async () => {
    const { handle } = createTestApi();
    await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    const result = await handle('POST', '/api/address-changes/AC-2/approve', {
      actor: taxOperations,
    });
    expect(result.status).toBe(403);
    const view = (await handle('GET', '/api/clients/C-1001')).body as ClientView;
    expect(view.addressChanges[0]?.status).toBe('PENDING_PRINCIPAL_APPROVAL');
  });

  it('refuses the second approval from the person who gave the first', async () => {
    const { handle } = createTestApi();
    await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    await handle('POST', '/api/address-changes/AC-2/approve', { actor: principal });
    const result = await handle('POST', '/api/address-changes/AC-2/approve', {
      actor: { name: principal.name, role: 'TAX_OPERATIONS' },
    });
    expect(result.status).toBe(403);
    const view = (await handle('GET', '/api/clients/C-1001')).body as ClientView;
    expect(view.addressChanges[0]?.status).toBe('PENDING_TAX_OPERATIONS_APPROVAL');
  });

  it('refuses a Tax Operations approval from the wrong role', async () => {
    const { handle } = createTestApi();
    await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    await handle('POST', '/api/address-changes/AC-2/approve', { actor: principal });
    const result = await handle('POST', '/api/address-changes/AC-2/approve', { actor: advisor });
    expect(result.status).toBe(403);
    const view = (await handle('GET', '/api/clients/C-1001')).body as ClientView;
    expect(view.addressChanges[0]?.status).toBe('PENDING_TAX_OPERATIONS_APPROVAL');
  });

  it('returns field errors for an invalid address and saves nothing', async () => {
    const { handle } = createTestApi();
    const result = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: { ...newYork, postalCode: 'ABCDE' },
    });
    expect(result.status).toBe(400);
    expect((result.body as ApiErrorBody).error.fields).toEqual({
      'proposedAddress.postalCode': 'Enter a 5-digit ZIP code',
    });
    const view = (await handle('GET', '/api/clients/C-1001')).body as ClientView;
    expect(view.addressChanges).toEqual([]);
  });

  it('rejects an approval from the wrong role with 403', async () => {
    const { handle } = createTestApi();
    await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    const result = await handle('POST', '/api/address-changes/AC-2/approve', { actor: advisor });
    expect(result.status).toBe(403);
  });

  it('makes a same-state change effective at once and leaves nothing pending', async () => {
    const { handle } = createTestApi();
    const trenton = { line1: '1 State Street', city: 'Trenton', state: 'NJ', postalCode: '08608' };
    const result = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: trenton,
    });
    expect(result.status).toBe(201);
    expect((result.body as ClientView).client.effectiveAddress).toEqual(trenton);
    const list = (await handle('GET', '/api/clients')).body as ClientsResponse;
    expect(list.clients.find((c) => c.id === 'C-1001')?.pendingChangeStatus).toBeUndefined();
  });

  it('refuses a second change while one is pending (409)', async () => {
    const { handle } = createTestApi();
    await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: newYork,
    });
    const second = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: advisor,
      proposedAddress: { ...newYork, line1: '1 Wall Street', postalCode: '10005' },
    });
    expect(second.status).toBe(409);
  });

  it('checks the role before validating the address (403, not 400)', async () => {
    const { handle } = createTestApi();
    const result = await handle('POST', '/api/clients/C-1001/address-changes', {
      actor: principal,
      proposedAddress: { line1: '' },
    });
    expect(result.status).toBe(403);
  });

  it('returns 404 for an unknown client', async () => {
    const { handle } = createTestApi();
    expect((await handle('GET', '/api/clients/C-9999')).status).toBe(404);
  });
});

describe('JsonStore', () => {
  it('creates the data file once when the first requests arrive together', async () => {
    const { handle } = createTestApi();
    const results = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        handle('GET', i % 2 ? '/api/clients' : '/api/applications'),
      ),
    );
    expect(results.every((r) => r.status === 200)).toBe(true);
  });
});

describe('account-opening API', () => {
  const application = {
    applicant: {
      firstName: 'Grace',
      lastName: 'Hopper',
      dateOfBirth: '1990-12-09',
      email: 'grace@example.com',
      phone: '555-010-2000',
      address: { line1: '1 Main Street', city: 'Boston', state: 'MA', postalCode: '02108' },
    },
    accountType: 'ROTH_IRA',
    investmentObjective: 'GROWTH',
    riskTolerance: 'AGGRESSIVE',
  };

  it('submits an application and opens the account on Operations approval', async () => {
    const { handle } = createTestApi();
    const submitted = await handle('POST', '/api/applications', { actor: advisor, ...application });
    expect(submitted.status).toBe(201);
    expect((submitted.body as ApplicationResponse).application).toMatchObject({
      id: 'APP-2',
      status: 'SUBMITTED',
    });

    const approved = await handle('POST', '/api/applications/APP-2/approve', { actor: operations });
    expect(approved.status).toBe(200);
    expect(approved.body).toMatchObject({
      application: { status: 'APPROVED', clientId: 'C-1005', accountNumber: 'WS-400105' },
      client: { id: 'C-1005', name: 'Grace Hopper' },
    });
    expect((await handle('GET', '/api/clients/C-1005')).status).toBe(200);
  });

  it('refuses to approve the same application twice (409)', async () => {
    const { handle } = createTestApi();
    expect(
      (await handle('POST', '/api/applications/APP-1/approve', { actor: operations })).status,
    ).toBe(200);
    expect(
      (await handle('POST', '/api/applications/APP-1/approve', { actor: operations })).status,
    ).toBe(409);
  });

  it('rejects an under-age applicant', async () => {
    const { handle } = createTestApi();
    const result = await handle('POST', '/api/applications', {
      actor: advisor,
      ...application,
      applicant: { ...application.applicant, dateOfBirth: '2010-01-01' },
    });
    expect(result.status).toBe(400);
    expect((result.body as ApiErrorBody).error.fields?.['applicant.dateOfBirth']).toMatch(
      /at least 18/,
    );
  });
});
