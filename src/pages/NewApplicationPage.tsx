import { useState } from 'react';
import { api, ApiError } from '../api/client.ts';
import { AddressFields, EMPTY_ADDRESS } from '../components/AddressFields.tsx';
import { describedBy, Field, Select, useFocusFirstError } from '../components/Field.tsx';
import { Notice } from '../components/Notice.tsx';
import { EmptyState } from '../components/PageState.tsx';
import { useToast } from '../components/Toast.tsx';
import {
  ACCOUNT_TYPE_LABELS,
  MINIMUM_AGE,
  OBJECTIVE_LABELS,
  RISK_LABELS,
} from '../domain/accountOpening.ts';
import type {
  AccountApplicationDraft,
  AccountType,
  Applicant,
  FieldErrors,
  InvestmentObjective,
  RiskTolerance,
} from '../domain/types.ts';
import { Link, navigate } from '../router.tsx';
import { useSession } from '../session.tsx';

const EMPTY_APPLICANT: Applicant = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  email: '',
  phone: '',
  address: EMPTY_ADDRESS,
};

/** New-account application form, filled in by an advisor with the client. */
export function NewApplicationPage() {
  const { actor } = useSession();
  const [applicant, setApplicant] = useState<Applicant>(EMPTY_APPLICANT);
  const [accountType, setAccountType] = useState<AccountType | ''>('');
  const [objective, setObjective] = useState<InvestmentObjective | ''>('');
  const [risk, setRisk] = useState<RiskTolerance | ''>('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const form = useFocusFirstError(errors);
  const toast = useToast();

  if (actor.role !== 'ADVISOR') {
    return (
      <div className="page page-narrow">
        <nav className="crumb" aria-label="Breadcrumb">
          <Link to="/applications">Account opening</Link> <span aria-hidden="true">/</span>{' '}
          <b>New application</b>
        </nav>
        <header className="page-hd">
          <div className="page-hd-text">
            <p className="label">Client onboarding</p>
            <h1 className="h1">New account application</h1>
          </div>
        </header>
        <EmptyState
          icon="lock"
          title="Only an Advisor can start an application"
          action={
            <Link to="/applications" className="btn btn-secondary">
              Back to account opening
            </Link>
          }
        >
          Switch to Advisor in the top bar.
        </EmptyState>
      </div>
    );
  }

  const setField =
    (field: Exclude<keyof Applicant, 'address'>) => (event: { target: { value: string } }) =>
      setApplicant((current) => ({ ...current, [field]: event.target.value }));
  const err = (path: string) => errors[path];

  const submit = async () => {
    setBusy(true);
    setErrors({});
    setError(undefined);
    try {
      // Empty selects are sent as-is so the server reports them as missing fields.
      const draft: AccountApplicationDraft = {
        applicant,
        accountType,
        investmentObjective: objective,
        riskTolerance: risk,
      };
      const { application } = await api.submitApplication(actor, draft);
      toast(`Application ${application.id} submitted`);
      navigate(`/applications/${application.id}`);
    } catch (cause) {
      if (cause instanceof ApiError) setErrors(cause.fields);
      setError(cause instanceof Error ? cause.message : 'Could not submit the application.');
      setBusy(false);
    }
  };

  const text = (
    field: Exclude<keyof Applicant, 'address'>,
    label: string,
    type = 'text',
    hint?: string,
  ) => {
    const id = `applicant-${field}`;
    const error = err(`applicant.${field}`);
    return (
      <Field id={id} label={label} error={error} {...(hint && { hint })}>
        <input
          className="input"
          id={id}
          type={type}
          value={applicant[field]}
          onChange={setField(field)}
          {...describedBy(id, error, Boolean(hint))}
        />
      </Field>
    );
  };

  return (
    <div className="page page-narrow">
      <nav className="crumb" aria-label="Breadcrumb">
        <Link to="/applications">Account opening</Link> <span aria-hidden="true">/</span>{' '}
        <b>New application</b>
      </nav>
      <header className="page-hd">
        <div className="page-hd-text">
          <p className="label">Client onboarding</p>
          <h1 className="h1">New account application</h1>
          <p className="subtitle">
            Fill this in with the client. Operations reviews it before the account opens.
          </p>
        </div>
      </header>
      {error && <Notice tone="error">{error}</Notice>}

      <form
        ref={form}
        className="stack-lg"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <section className="card form-section" aria-label="Applicant">
          <div className="form-section-intro">
            <h2 className="h2">Applicant</h2>
            <p>The applicant's legal name, date of birth and contact details.</p>
          </div>
          <div className="stack">
            <div className="form-row">
              {text('firstName', 'First name')}
              {text('lastName', 'Last name')}
            </div>
            <div className="form-row">
              {text(
                'dateOfBirth',
                'Date of birth',
                'date',
                `The applicant must be at least ${MINIMUM_AGE} years old.`,
              )}
              {text('phone', 'Phone', 'tel', 'Include the area code.')}
            </div>
            {text('email', 'Email', 'email')}
          </div>
        </section>

        <section className="card form-section" aria-label="Residential address">
          <div className="form-section-intro">
            <h2 className="h2">Residential address</h2>
            <p>Where the applicant lives. It becomes the mailing address on the new account.</p>
          </div>
          <AddressFields
            idPrefix="applicant-address"
            value={applicant.address}
            onChange={(address) => setApplicant((current) => ({ ...current, address }))}
            errors={errors}
            errorPath="applicant.address"
          />
        </section>

        <section className="card form-section" aria-label="Account">
          <div className="form-section-intro">
            <h2 className="h2">Account</h2>
            <p>The account to open and how the applicant wants to invest.</p>
          </div>
          <div className="form-row">
            <Field id="account-type" label="Account type" error={err('accountType')}>
              <Select
                id="account-type"
                value={accountType}
                onChange={(event) => setAccountType(event.target.value as AccountType)}
                {...describedBy('account-type', err('accountType'))}
              >
                <option value="">Choose…</option>
                {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              id="investment-objective"
              label="Investment objective"
              error={err('investmentObjective')}
            >
              <Select
                id="investment-objective"
                value={objective}
                onChange={(event) => setObjective(event.target.value as InvestmentObjective)}
                {...describedBy('investment-objective', err('investmentObjective'))}
              >
                <option value="">Choose…</option>
                {Object.entries(OBJECTIVE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="risk-tolerance" label="Risk tolerance" error={err('riskTolerance')}>
              <Select
                id="risk-tolerance"
                value={risk}
                onChange={(event) => setRisk(event.target.value as RiskTolerance)}
                {...describedBy('risk-tolerance', err('riskTolerance'))}
              >
                <option value="">Choose…</option>
                {Object.entries(RISK_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </section>

        <div className="form-actions">
          <button className="btn btn-primary" type="submit" disabled={busy} aria-busy={busy}>
            Submit application
          </button>
          <Link to="/applications" className="btn btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
