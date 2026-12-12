import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { api } from '../api/client.ts';
import { ACCOUNT_TYPE_LABELS } from '../domain/accountOpening.ts';
import { formatAddress } from '../domain/address.ts';
import { navigate } from '../router.tsx';
import { Avatar } from './Avatar.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { matchesQuery } from './ListToolbar.tsx';

interface Result {
  to: string;
  group: 'Go to' | 'Clients' | 'Applications';
  /** Pages show an icon; clients and applicants show their initials. */
  icon?: IconName;
  title: string;
  sub: string;
  code?: string;
  /** Shows the orange dot: this record is waiting for someone. */
  needsPerson?: boolean;
  /** Everything the search looks at. */
  text: string[];
}

const PAGES: Result[] = [
  { to: '/clients', group: 'Go to', icon: 'users', title: 'Clients', sub: 'All clients', text: [] },
  {
    to: '/applications',
    group: 'Go to',
    icon: 'file-plus',
    title: 'Account opening',
    sub: 'All applications',
    text: ['applications'],
  },
  {
    to: '/applications/new',
    group: 'Go to',
    icon: 'plus',
    title: 'New account application',
    sub: 'Start an application with a client',
    text: ['start', 'open'],
  },
];

/** Loads every client and application, as rows the palette can search. */
async function loadRecords(): Promise<Result[]> {
  const [{ clients }, { applications }] = await Promise.all([
    api.listClients(),
    api.listApplications(),
  ]);
  return [
    ...clients.map((client): Result => {
      const address = formatAddress(client.effectiveAddress);
      return {
        to: `/clients/${client.id}`,
        group: 'Clients',
        title: client.name,
        sub: address,
        code: client.id,
        needsPerson: Boolean(client.pendingChangeStatus),
        text: [client.id, client.accountNumber, client.email, address],
      };
    }),
    ...applications.map((application): Result => {
      const { applicant } = application;
      const type = ACCOUNT_TYPE_LABELS[application.accountType];
      return {
        to: `/applications/${application.id}`,
        group: 'Applications',
        title: `${applicant.firstName} ${applicant.lastName}`,
        sub: `${type} application`,
        code: application.id,
        needsPerson: application.status === 'SUBMITTED',
        text: [application.id, applicant.email, type, application.accountNumber ?? ''],
      };
    }),
  ];
}

/**
 * Search that jumps to a client, an application or a page. Opened from the top bar or with
 * Cmd/Ctrl+K (see Shell.tsx). The records are loaded each time it opens, so they are current.
 */
export function SearchPalette({ onClose }: { onClose: (reason?: 'dismiss' | 'navigate') => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [onlyWaiting, setOnlyWaiting] = useState(false);
  const [records, setRecords] = useState<Result[]>();
  const [loadError, setLoadError] = useState<string>();
  const lastPointer = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let current = true;
    loadRecords().then(
      (loaded) => {
        if (!current) return;
        setRecords(loaded);
        setLoadError(undefined);
      },
      (cause: unknown) => {
        if (!current) return;
        setLoadError(
          cause instanceof Error && cause.message
            ? cause.message
            : 'Could not load clients and applications.',
        );
      },
    );
    return () => {
      current = false;
    };
  }, []);

  const results = [...PAGES, ...(records ?? [])].filter(
    (result) =>
      (!onlyWaiting || result.needsPerson) &&
      matchesQuery(query, [result.title, result.sub, ...result.text]),
  );
  const activeIndex = results.length > 0 ? Math.min(active, results.length - 1) : -1;
  const activeResult = activeIndex >= 0 ? results[activeIndex] : undefined;

  // Keeps the highlighted row in view when the arrow keys move past the edge of the list.
  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(`palette-result-${activeIndex}`)?.scrollIntoView?.({
      block: 'nearest',
    });
  }, [activeIndex]);

  const groups: {
    name: Result['group'];
    id: string;
    items: { result: Result; index: number }[];
  }[] = [];
  results.forEach((result, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === result.group) {
      last.items.push({ result, index });
    } else {
      groups.push({
        name: result.group,
        id: `palette-group-${result.group.toLowerCase().replace(/\s+/g, '-')}`,
        items: [{ result, index }],
      });
    }
  });

  const open = (result: Result | undefined) => {
    if (!result) return;
    navigate(result.to);
    onClose('navigate');
  };

  const onOptionMouseMove = (index: number, event: MouseEvent<HTMLDivElement>) => {
    const prev = lastPointer.current;
    if (prev && prev.x === event.clientX && prev.y === event.clientY) return;
    lastPointer.current = { x: event.clientX, y: event.clientY };
    setActive(index);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (results.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => (index + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      open(activeResult);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      onClose('dismiss');
    } else if (event.key === 'Tab') {
      const box = event.currentTarget.querySelectorAll<HTMLElement>('input, button');
      const first = box[0];
      const last = box[box.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
  };

  return (
    <div
      className="scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose('dismiss');
      }}
    >
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onKeyDown={onKeyDown}
        onMouseDown={(event) => {
          // Clicking a row or the footer must not take focus (and the keyboard) off the search box.
          if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
        }}
      >
        <div className="palette-input">
          <Icon name="search" size={18} />
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-label="Search clients and applications"
            aria-expanded={results.length > 0}
            aria-controls="palette-results"
            aria-activedescendant={activeResult ? `palette-result-${activeIndex}` : undefined}
            placeholder="Search by name, ID or city"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
          />
          <button
            type="button"
            className="btn btn-secondary"
            aria-pressed={onlyWaiting}
            onClick={() => {
              setOnlyWaiting((on) => !on);
              setActive(0);
            }}
          >
            Waiting for someone
          </button>
          <kbd className="kbd">esc</kbd>
        </div>
        {loadError && results.length > 0 && (
          <p className="palette-error-bar" role="alert">
            Could not load clients and applications. Showing pages only.
          </p>
        )}
        <div
          className="palette-list"
          id="palette-results"
          role="listbox"
          aria-label="Results"
          hidden={results.length === 0}
        >
          {groups.map((group) => (
            <div key={group.name} role="group" aria-labelledby={group.id}>
              <div id={group.id} className="label palette-group" role="presentation">
                {group.name}
              </div>
              {group.items.map(({ result, index }) => (
                <div
                  key={result.to}
                  className="palette-item"
                  id={`palette-result-${index}`}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseMove={(event) => onOptionMouseMove(index, event)}
                  onClick={() => open(result)}
                >
                  {result.icon ? (
                    <span className="icon-tile">
                      <Icon name={result.icon} />
                    </span>
                  ) : (
                    <Avatar name={result.title} size="sm" />
                  )}
                  <span className="palette-text">
                    <span className="palette-title">{result.title}</span>
                    <span className="palette-sub">{result.sub}</span>
                  </span>
                  {result.needsPerson && <i className="dot" aria-hidden="true" />}
                  {result.code && <span className="code">{result.code}</span>}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div aria-live="polite">
          {results.length === 0 && (
            <p className={loadError ? 'palette-empty palette-error' : 'palette-empty'}>
              {loadError
                ? 'Could not load clients and applications.'
                : records
                  ? `Nothing matches “${query}”.`
                  : 'Loading…'}
            </p>
          )}
        </div>
        <div className="palette-foot">
          <span>
            <kbd className="kbd">↑</kbd>
            <kbd className="kbd">↓</kbd> to move
          </span>
          <span>
            <kbd className="kbd">↵</kbd> to open
          </span>
          <span className="grow" />
          <span>
            <i className="dot palette-dot" aria-hidden="true" /> Waiting for someone
          </span>
        </div>
      </div>
    </div>
  );
}
