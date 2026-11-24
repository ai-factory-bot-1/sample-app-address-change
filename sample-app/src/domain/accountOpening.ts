import { z } from 'zod';
import { addressSchema } from './address.ts';
import { DomainError } from './errors.ts';
import { requireRole } from './roles.ts';
import type {
  AccountApplication,
  AccountApplicationInput,
  AccountType,
  Actor,
  Client,
  FieldErrors,
  InvestmentObjective,
  RiskTolerance,
  Role,
} from './types.ts';
import { toFieldErrors } from './validation.ts';

export const MINIMUM_AGE = 18;

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  INDIVIDUAL: 'Individual brokerage',
  TRADITIONAL_IRA: 'Traditional IRA',
  ROTH_IRA: 'Roth IRA',
};

export const OBJECTIVE_LABELS: Record<InvestmentObjective, string> = {
  CAPITAL_PRESERVATION: 'Capital preservation',
  INCOME: 'Income',
  GROWTH: 'Growth',
  SPECULATION: 'Speculation',
};

export const RISK_LABELS: Record<RiskTolerance, string> = {
  CONSERVATIVE: 'Conservative',
  MODERATE: 'Moderate',
  AGGRESSIVE: 'Aggressive',
};

const keys = <T extends string>(labels: Record<T, string>) => Object.keys(labels) as [T, ...T[]];

/** Who approves account applications. */
export const APPLICATION_APPROVER: Role = 'OPERATIONS';

export function isPendingApplication(application: AccountApplication): boolean {
  return application.status === 'SUBMITTED';
}

export function canApproveApplication(application: AccountApplication, actor: Actor): boolean {
  return isPendingApplication(application) && actor.role === APPLICATION_APPROVER;
}

export const emailSchema = z.string().trim().pipe(z.email('Enter a valid email address'));

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^[0-9+()\-\s]{7,20}$/, 'Enter a valid phone number')
  .refine((phone) => phone.replace(/\D/g, '').length >= 7, 'Enter a valid phone number');

export const applicationSchema = z.object({
  applicant: z.object({
    firstName: z.string().trim().min(1, 'Enter the first name').max(50),
    lastName: z.string().trim().min(1, 'Enter the last name').max(50),
    dateOfBirth: z.iso.date('Enter the date of birth'),
    email: emailSchema,
    phone: phoneSchema,
    address: addressSchema,
  }),
  accountType: z.enum(keys(ACCOUNT_TYPE_LABELS), 'Choose an account type'),
  investmentObjective: z.enum(keys(OBJECTIVE_LABELS), 'Choose an investment objective'),
  riskTolerance: z.enum(keys(RISK_LABELS), 'Choose a risk tolerance'),
});

/** Whole years between an ISO date of birth and `now`. */
export function ageOn(dateOfBirth: string, now: Date): number {
  const [y, m, d] = dateOfBirth.split('-').map(Number) as [number, number, number];
  let age = now.getUTCFullYear() - y;
  const beforeBirthday =
    now.getUTCMonth() + 1 < m || (now.getUTCMonth() + 1 === m && now.getUTCDate() < d);
  if (beforeBirthday) age -= 1;
  return age;
}

/** Checks the form input. Throws a VALIDATION DomainError with one message per field. */
export function validateApplication(input: unknown, now: Date): AccountApplicationInput {
  const parsed = applicationSchema.safeParse(input);
  const fields: FieldErrors = parsed.success ? {} : toFieldErrors(parsed.error);
  // Check the age even when other fields are wrong, so every problem is reported at once.
  const dateOfBirth = (input as { applicant?: { dateOfBirth?: unknown } } | null)?.applicant
    ?.dateOfBirth;
  if (
    !fields['applicant.dateOfBirth'] &&
    typeof dateOfBirth === 'string' &&
    z.iso.date().safeParse(dateOfBirth).success &&
    ageOn(dateOfBirth, now) < MINIMUM_AGE
  ) {
    fields['applicant.dateOfBirth'] = `The applicant must be at least ${MINIMUM_AGE} years old`;
  }
  if (!parsed.success || Object.keys(fields).length > 0) {
    throw new DomainError('VALIDATION', 'Check the highlighted fields.', fields);
  }
  return parsed.data;
}

/** An advisor submits a new-account application for Operations to review. */
export function submitApplication(
  input: AccountApplicationInput,
  options: { id: string; actor: Actor; now: string },
): AccountApplication {
  const { id, actor, now } = options;
  requireRole(actor, 'ADVISOR', 'submit an account application');
  return {
    ...input,
    id,
    status: 'SUBMITTED',
    submittedBy: actor.name,
    submittedAt: now,
    history: [
      {
        at: now,
        actor: actor.name,
        role: actor.role,
        action: 'Application submitted',
        detail: `${ACCOUNT_TYPE_LABELS[input.accountType]} for ${input.applicant.firstName} ${input.applicant.lastName}.`,
      },
    ],
  };
}

/** Operations approves a submitted application. The account is opened and the applicant becomes a client. */
export function approveApplication(
  application: AccountApplication,
  options: { actor: Actor; now: string; clientId: string; accountNumber: string },
): { application: AccountApplication; client: Client } {
  const { actor, now, clientId, accountNumber } = options;
  requireRole(actor, APPLICATION_APPROVER, 'approve an account application');
  if (!isPendingApplication(application)) {
    throw new DomainError('CONFLICT', 'This application is not waiting for approval.');
  }
  const { applicant } = application;
  const client: Client = {
    id: clientId,
    name: `${applicant.firstName} ${applicant.lastName}`,
    email: applicant.email,
    accountNumber,
    accountType: application.accountType,
    effectiveAddress: applicant.address,
    openedAt: now,
  };
  return {
    client,
    application: {
      ...application,
      status: 'APPROVED',
      clientId,
      accountNumber,
      history: [
        ...application.history,
        {
          at: now,
          actor: actor.name,
          role: actor.role,
          action: 'Approved',
          detail: `Account ${accountNumber} opened for client ${clientId}.`,
        },
      ],
    },
  };
}
