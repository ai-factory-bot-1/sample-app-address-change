import { US_STATES } from '../domain/address.ts';
import type { Address, FieldErrors } from '../domain/types.ts';
import { describedBy, Field, Select } from './Field.tsx';

export const EMPTY_ADDRESS: Address = { line1: '', city: '', state: '', postalCode: '' };

/**
 * Street, city, state and ZIP inputs. Used by the address-change form and the
 * account-opening form. `errorPath` is the prefix of this address in the API's field errors.
 */
export function AddressFields({
  idPrefix,
  value,
  onChange,
  errors,
  errorPath,
}: {
  idPrefix: string;
  value: Address;
  onChange: (next: Address) => void;
  errors: FieldErrors;
  errorPath: string;
}) {
  const set = (field: keyof Address) => (event: { target: { value: string } }) =>
    onChange({ ...value, [field]: event.target.value });
  const err = (field: keyof Address) => errors[`${errorPath}.${field}`];
  const id = (field: string) => `${idPrefix}-${field}`;

  return (
    <div className="stack">
      <Field id={id('line1')} label="Street address" error={err('line1')}>
        <input
          className="input"
          id={id('line1')}
          value={value.line1}
          onChange={set('line1')}
          autoComplete="street-address"
          {...describedBy(id('line1'), err('line1'))}
        />
      </Field>
      <div className="form-row form-row-address">
        <Field id={id('city')} label="City" error={err('city')}>
          <input
            className="input"
            id={id('city')}
            value={value.city}
            onChange={set('city')}
            {...describedBy(id('city'), err('city'))}
          />
        </Field>
        <Field id={id('state')} label="State" error={err('state')}>
          <Select
            id={id('state')}
            value={value.state}
            onChange={set('state')}
            {...describedBy(id('state'), err('state'))}
          >
            <option value="">Choose…</option>
            {US_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </Select>
        </Field>
        <Field id={id('postalCode')} label="ZIP code" error={err('postalCode')}>
          <input
            className="input"
            id={id('postalCode')}
            value={value.postalCode}
            onChange={set('postalCode')}
            inputMode="numeric"
            {...describedBy(id('postalCode'), err('postalCode'))}
          />
        </Field>
      </div>
    </div>
  );
}
