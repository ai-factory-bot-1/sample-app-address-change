// Data model shared by the UI (src/) and the API (server/).

/** Who is using the app. The demo has no login: the role is picked in the top bar. */
export type Role = 'ADVISOR' | 'SUPERVISING_PRINCIPAL' | 'OPERATIONS';

export interface Actor {
  name: string;
  role: Role;
}

export interface Address {
  line1: string;
  city: string;
  /** Two-letter US state code, upper case. */
  state: string;
  /** Five-digit US ZIP code. */
  postalCode: string;
}

/** One line in a record's history. Append-only. */
export interface AuditEvent {
  at: string;
  actor: string;
  role: Role | 'SYSTEM';
  action: string;
  detail: string;
}

export type AccountType = 'INDIVIDUAL' | 'TRADITIONAL_IRA' | 'ROTH_IRA';
export type InvestmentObjective = 'CAPITAL_PRESERVATION' | 'INCOME' | 'GROWTH' | 'SPECULATION';
export type RiskTolerance = 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';

export interface Client {
  id: string;
  name: string;
  email: string;
  accountNumber: string;
  accountType: AccountType;
  effectiveAddress: Address;
  openedAt: string;
  /** Ten-digit phone number formatted (201) 555 0123. Absent when none is on record. */
  phone?: string;
  /** How the client prefers to be reached. Absent when not set. */
  preferredContact?: PreferredContact;
}

export type PreferredContact = 'EMAIL' | 'PHONE' | 'POST';

/** One append-only entry in a client's contact details history. */
export type ContactEvent = {
  id?: string;
  clientId: string;
  at: string;
  actor: string;
  role: Role;
} & (
  | { kind: 'PHONE'; from: string | null; to: string | null }
  | { kind: 'PREFERRED'; from: PreferredContact | null; to: PreferredContact | null }
  | { kind: 'NOTE'; text: string }
);

export type AddressChangeStatus = 'PENDING_PRINCIPAL_APPROVAL' | 'EFFECTIVE';

export interface AddressChange {
  id: string;
  clientId: string;
  previousAddress: Address;
  proposedAddress: Address;
  /** True when the two-letter state code changes. */
  changesState: boolean;
  /** Tax documents that may be affected by a change of state. Shown to the reviewer. */
  flaggedDocuments: string[];
  status: AddressChangeStatus;
  requestedBy: string;
  requestedAt: string;
  history: AuditEvent[];
}

export interface Applicant {
  firstName: string;
  lastName: string;
  /** ISO date, YYYY-MM-DD. */
  dateOfBirth: string;
  email: string;
  phone: string;
  address: Address;
}

/** What the advisor enters on the new-account form. */
export interface AccountApplicationInput {
  applicant: Applicant;
  accountType: AccountType;
  investmentObjective: InvestmentObjective;
  riskTolerance: RiskTolerance;
}

/** The new-account form before validation: its selects may still be empty. */
export type AccountApplicationDraft = {
  [K in keyof AccountApplicationInput]: AccountApplicationInput[K] extends string
    ? AccountApplicationInput[K] | ''
    : AccountApplicationInput[K];
};

export type AccountApplicationStatus = 'SUBMITTED' | 'APPROVED';

export interface AccountApplication extends AccountApplicationInput {
  id: string;
  status: AccountApplicationStatus;
  submittedBy: string;
  submittedAt: string;
  /** Set when Operations approves and the account is opened. */
  clientId?: string;
  accountNumber?: string;
  history: AuditEvent[];
}

/** Everything the app stores (one JSON file, see server/store.ts). */
export interface Db {
  clients: Client[];
  addressChanges: AddressChange[];
  applications: AccountApplication[];
  /** Contact details history, oldest first. Missing in older data files. */
  contactEvents?: ContactEvent[];
  /** Last number used for each kind of ID, so IDs are predictable in demos and tests. */
  counters: { client: number; addressChange: number; application: number; account: number };
}

/** Field-level messages keyed by path, e.g. `applicant.address.postalCode`. */
export type FieldErrors = Record<string, string>;
