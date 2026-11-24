import type { ReactNode } from 'react';
import { Link } from '../router.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { Notice } from './Notice.tsx';

// Placeholders are static: no shimmer or pulse. They sit where the real cards will appear.
function Placeholder({ className }: { className: string }) {
  return (
    <div className={`skeleton ${className}`}>
      <span className="skeleton-line is-short" />
      <span className="skeleton-line" />
      <span className="skeleton-line is-long" />
    </div>
  );
}

/** Shown under a list page's header while the list loads. */
export function ListLoading({ label }: { label: string }) {
  return (
    <div className="stack-lg" role="status" aria-label={label}>
      <Placeholder className="skeleton-summary" />
      <Placeholder className="skeleton-table" />
    </div>
  );
}

/** Shown while a record page (a client, an application) loads. */
export function PageLoading({ label }: { label: string }) {
  return (
    <div className="page" role="status" aria-label={label}>
      <p className="crumb">{label}</p>
      <Placeholder className="skeleton-profile" />
      <div className="layout">
        <Placeholder className="skeleton-panel" />
        <Placeholder className="skeleton-panel" />
      </div>
    </div>
  );
}

/** Shown when a record page cannot load, e.g. the ID in the URL does not exist. */
export function PageError({
  message,
  backTo,
  backLabel,
}: {
  message: string;
  backTo: string;
  backLabel: string;
}) {
  return (
    <div className="page page-narrow">
      <Notice tone="error">{message}</Notice>
      <div className="form-actions">
        <Link to={backTo} className="btn btn-secondary">
          {backLabel}
        </Link>
      </div>
    </div>
  );
}

/** A quiet placeholder for a list with nothing in it, or a page that has nothing to show. */
export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon: IconName;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <span className="icon-tile">
        <Icon name={icon} size={18} />
      </span>
      <p className="empty-title">{title}</p>
      <p className="empty-text">{children}</p>
      {action}
    </div>
  );
}

/** A one-line note with a padlock: the action exists, but not for the current role or state. */
export function Locked({ children }: { children: ReactNode }) {
  return (
    <p className="locked">
      <Icon name="lock" />
      <span>{children}</span>
    </p>
  );
}
