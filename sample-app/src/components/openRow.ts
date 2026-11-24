import type { MouseEvent } from 'react';
import { navigate } from '../router.tsx';

const INTERACTIVE = 'a, button, input, select, textarea, label';

/**
 * Lets a click anywhere on a table row open its record. The row still has a real link (the
 * name) for keyboards and screen readers, and clicks on interactive controls are left to them.
 */
export function openRow(to: string) {
  return (event: MouseEvent<HTMLTableRowElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return;
    }
    if (event.target instanceof Element && event.target.closest(INTERACTIVE)) return;
    if (window.getSelection()?.toString()) return;
    navigate(to);
  };
}
