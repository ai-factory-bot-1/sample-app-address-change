import { describe, expect, it } from 'vitest';
import {
  ageOn,
  approveApplication,
  submitApplication,
  validateApplication,
} from './accountOpening.ts';
import { DomainError } from './errors.ts';
import { DEMO_USERS } from './roles.ts';

const now = new Date('2026-11-23T15:00:00.000Z');
const input = {
  applicant: {
    firstName: 'Ethan',
    lastName: 'Brooks',
    dateOfBirth: '1988-04-17',
    email: 'ethan@example.com',
    phone: '(212) 555-0148',
    address: { line1: '350 West 42nd Street', city: 'New York', state: 'NY', postalCode: '10036' },
  },
  accountType: 'INDIVIDUAL',
  investmentObjective: 'GROWTH',
  riskTolerance: 'MODERATE',
};

function fieldErrors(run: () => unknown) {
  try {
    run();
  } catch (error) {
    if (error instanceof DomainError) return error.fields;
  }
  throw new Error('expected a validation error');
}

describe('validateApplication', () => {
  it('accepts a complete application', () => {
    expect(validateApplication(input, now).applicant.lastName).toBe('Brooks');
  });

  it('reports each missing or invalid field', () => {
    const errors = fieldErrors(() =>
      validateApplication(
        {
          ...input,
          applicant: {
            ...input.applicant,
            email: 'not-an-email',
            address: { ...input.applicant.address, postalCode: '' },
          },
          accountType: '',
        },
        now,
      ),
    );
    expect(Object.keys(errors ?? {})).toEqual([
      'applicant.email',
      'applicant.address.postalCode',
      'accountType',
    ]);
  });

  it('requires the applicant to be at least 18', () => {
    const errors = fieldErrors(() =>
      validateApplication(
        { ...input, applicant: { ...input.applicant, dateOfBirth: '2008-11-24' } },
        now,
      ),
    );
    expect(errors?.['applicant.dateOfBirth']).toMatch(/at least 18/);
  });

  it('reports an under-age applicant together with other field errors', () => {
    const errors = fieldErrors(() =>
      validateApplication(
        { ...input, applicant: { ...input.applicant, dateOfBirth: '2010-01-01' }, accountType: '' },
        now,
      ),
    );
    expect(errors?.['applicant.dateOfBirth']).toMatch(/at least 18/);
    expect(errors?.accountType).toBe('Choose an account type');
  });

  it('rejects a phone number with no digits', () => {
    const errors = fieldErrors(() =>
      validateApplication({ ...input, applicant: { ...input.applicant, phone: '-------' } }, now),
    );
    expect(errors?.['applicant.phone']).toBe('Enter a valid phone number');
  });

  it('counts age in whole years', () => {
    expect(ageOn('2008-11-23', now)).toBe(18);
    expect(ageOn('2008-11-24', now)).toBe(17);
  });
});

describe('submit and approve', () => {
  const valid = validateApplication(input, now);
  const submitted = submitApplication(valid, {
    id: 'APP-2',
    actor: DEMO_USERS.ADVISOR,
    now: now.toISOString(),
  });

  it('submits for Operations review', () => {
    expect(submitted.status).toBe('SUBMITTED');
    expect(submitted.submittedBy).toBe('Alex Morgan');
  });

  it('opens the account and creates the client when Operations approves', () => {
    const result = approveApplication(submitted, {
      actor: DEMO_USERS.OPERATIONS,
      now: now.toISOString(),
      clientId: 'C-1005',
      accountNumber: 'WS-400105',
    });
    expect(result.application.status).toBe('APPROVED');
    expect(result.client).toMatchObject({
      id: 'C-1005',
      name: 'Ethan Brooks',
      accountNumber: 'WS-400105',
    });
    expect(result.client.effectiveAddress).toEqual(input.applicant.address);
  });

  it('refuses to approve an application twice', () => {
    const options = {
      actor: DEMO_USERS.OPERATIONS,
      now: now.toISOString(),
      clientId: 'C-1005',
      accountNumber: 'WS-400105',
    };
    const { application } = approveApplication(submitted, options);
    expect(() => approveApplication(application, options)).toThrow('not waiting for approval');
  });

  it('only lets Operations approve', () => {
    expect(() =>
      approveApplication(submitted, {
        actor: DEMO_USERS.ADVISOR,
        now: now.toISOString(),
        clientId: 'C-1005',
        accountNumber: 'WS-400105',
      }),
    ).toThrow('You need the Operations role to approve an account application.');
  });
});
