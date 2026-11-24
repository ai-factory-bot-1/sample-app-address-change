import { useEffect, useRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import type { FieldErrors } from '../domain/types.ts';
import { Icon } from './Icon.tsx';

/** A labelled form control with an optional hint or error message under it. */
export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className={error ? 'field has-error' : 'field'}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

/** A native select with the app's chevron. Takes the same props as `<select>`. */
export function Select({
  className = 'input select',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="select-wrap">
      <select className={className} {...props}>
        {children}
      </select>
      <Icon name="chevron-down" />
    </span>
  );
}

/** Props that link a control to its error message (or its hint) for screen readers. */
export function describedBy(id: string, error: string | undefined, hasHint = false) {
  if (error) return { 'aria-invalid': true, 'aria-describedby': `${id}-error` };
  return hasHint ? { 'aria-describedby': `${id}-hint` } : {};
}

/** A labelled checkbox with an optional hint or error message under it. */
export function Checkbox({
  id,
  label,
  checked,
  onChange,
  error,
  hint,
}: {
  id: string;
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string | undefined;
  hint?: string;
}) {
  return (
    <div className={error ? 'checkbox-field has-error' : 'checkbox-field'}>
      <label className="checkbox" htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          className="checkbox-input"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          {...describedBy(id, error, Boolean(hint))}
        />
        <span className="checkbox-label">{label}</span>
      </label>
      {hint && !error && (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

/**
 * After a failed submit, moves focus to the first field with an error and brings it to the
 * middle of the screen. Put the ref on the form.
 */
export function useFocusFirstError(errors: FieldErrors) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    const field = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    field?.focus({ preventScroll: true });
    // Not every environment has scrollIntoView (the test DOM does not).
    field?.scrollIntoView?.({ block: 'center' });
  }, [errors]);
  return form;
}
