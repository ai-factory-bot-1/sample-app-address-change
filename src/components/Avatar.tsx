/** The first letters of the first and last name, e.g. "JL" for Jordan Lee. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/**
 * A round initials mark next to a person's name. It is decoration (the name is always written
 * next to it), so it is hidden from screen readers. `tone="user"` is the person using the app.
 */
export function Avatar({
  name,
  size = 'md',
  tone = 'client',
}: {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'client' | 'user';
}) {
  return (
    <span className={`avatar avatar-${size} avatar-${tone}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
