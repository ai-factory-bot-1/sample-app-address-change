import { Icon } from './Icon.tsx';

export interface Step {
  label: string;
  /** A short line under the label: who, when, or what the step is waiting for. */
  caption?: string | undefined;
  /** `current` is the step waiting for a person, so it is the only one drawn in orange. */
  state: 'done' | 'current' | 'upcoming';
}

/** Where a record is in its approval flow, e.g. Requested → Supervising Principal approval → Tax Operations approval → In effect. */
export function Steps({ steps, label = 'Progress' }: { steps: Step[]; label?: string }) {
  return (
    <ol className="steps" aria-label={label}>
      {steps.map((step) => (
        <li
          key={step.label}
          className={`step is-${step.state}`}
          aria-current={step.state === 'current' ? 'step' : undefined}
        >
          <span className="step-mark" aria-hidden="true">
            {step.state === 'done' && <Icon name="check" size={12} />}
          </span>
          <span className="step-text">
            <span className="step-label">{step.label}</span>
            {step.caption && <span className="step-caption">{step.caption}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
