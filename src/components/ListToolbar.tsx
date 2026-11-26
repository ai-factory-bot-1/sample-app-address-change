import { useRef, type RefObject } from 'react';
import { Icon } from './Icon.tsx';

/** True when every word of the search is found somewhere in the given values. */
export function matchesQuery(query: string, values: string[]): boolean {
  const haystack = values.join(' ').toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

/**
 * The bar above a list: a search box, an "All / waiting" switch and a count.
 * Filtering happens in the page, on the rows it has already loaded.
 */
export function ListToolbar({
  searchLabel,
  placeholder,
  query,
  onQuery,
  waitingLabel,
  waitingCount,
  onlyWaiting,
  onOnlyWaiting,
  summary,
  searchRef,
}: {
  /** Accessible name of the search box. Keep it clear of the form labels (City, State, …). */
  searchLabel: string;
  placeholder: string;
  query: string;
  onQuery: (next: string) => void;
  waitingLabel: string;
  waitingCount: number;
  onlyWaiting: boolean;
  onOnlyWaiting: (next: boolean) => void;
  summary: string;
  searchRef?: RefObject<HTMLInputElement | null>;
}) {
  const localSearchRef = useRef<HTMLInputElement>(null);
  const inputRef = searchRef ?? localSearchRef;

  return (
    <div className="toolbar">
      <div className="search-field">
        <Icon name="search" />
        <input
          ref={inputRef}
          className="input"
          type="text"
          aria-label={searchLabel}
          placeholder={placeholder}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        {query && (
          <button
            type="button"
            className="icon-btn search-clear"
            aria-label="Clear search"
            onClick={() => {
              onQuery('');
              inputRef.current?.focus();
            }}
          >
            ×
          </button>
        )}
      </div>
      <div className="segments" role="group" aria-label="Show">
        <button
          type="button"
          className="segment"
          aria-pressed={!onlyWaiting}
          onClick={() => onOnlyWaiting(false)}
        >
          All
        </button>
        <button
          type="button"
          className="segment"
          aria-pressed={onlyWaiting}
          onClick={() => onOnlyWaiting(true)}
        >
          {waitingLabel}
          {waitingCount > 0 && (
            <>
              {' '}
              <span className="segment-count">{waitingCount}</span>
            </>
          )}
        </button>
      </div>
      <span className="grow" />
      <span className="toolbar-count" aria-live="polite">
        {summary}
      </span>
    </div>
  );
}
