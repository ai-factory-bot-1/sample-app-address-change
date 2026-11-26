import type { ReactNode } from 'react';
import { Icon, SuccessMark } from './Icon.tsx';

/** A short message at the top of a page or card: an error, or a confirmation. */
export function Notice({
  tone,
  children,
}: {
  tone: 'error' | 'success' | 'info';
  children: ReactNode;
}) {
  return (
    <p className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      {tone === 'success' ? (
        <SuccessMark />
      ) : (
        <Icon name={tone === 'error' ? 'alert' : 'info'} size={18} />
      )}
      <span>{children}</span>
    </p>
  );
}
