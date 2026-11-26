export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

/**
 * A date for display. Date-only values (YYYY-MM-DD, e.g. a date of birth) are shown as
 * written; full timestamps are shown in the viewer's time zone, like formatDateTime.
 */
export function formatDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    });
  }
  return new Date(value).toLocaleDateString('en-US', { dateStyle: 'medium' });
}
