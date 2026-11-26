import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { ROLE_LABELS } from '../domain/roles.ts';
import type { Role } from '../domain/types.ts';
import { Link } from '../router.tsx';
import { useSession } from '../session.tsx';
import { Avatar } from './Avatar.tsx';
import { Select } from './Field.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { SearchPalette } from './SearchPalette.tsx';

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/clients', label: 'Clients', icon: 'users' },
  { to: '/applications', label: 'Account opening', icon: 'file-plus' },
];

// The sidebar is an icon rail on narrow screens, and wherever you collapse it yourself.
const NARROW = '(max-width: 1320px)';
const SIDEBAR_KEY = 'advisor-workstation.sidebar';

function subscribeNarrow(onChange: () => void) {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}
const isNarrow = () => window.matchMedia?.(NARROW).matches ?? false;

const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

/** App frame: top bar with search and the role picker, sidebar navigation, page content. */
export function Shell({
  path,
  animated = false,
  children,
}: {
  path: string;
  /** Plays the page-enter animation. Off for the first page of a visit. */
  animated?: boolean;
  children: ReactNode;
}) {
  const { actor, setRole } = useSession();
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow);
  const [collapsed, setCollapsed] = useState(
    () => window.localStorage.getItem(SIDEBAR_KEY) === 'collapsed',
  );
  const [searching, setSearching] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const openSearch = useCallback((trigger?: HTMLElement | null) => {
    const active = document.activeElement;
    returnFocusTo.current =
      trigger ?? (active instanceof HTMLElement && active !== document.body ? active : null);
    setSearching(true);
  }, []);

  const closeSearch = useCallback((reason: 'dismiss' | 'navigate' = 'dismiss') => {
    setSearching(false);
    if (reason === 'navigate') {
      returnFocusTo.current = null;
      mainRef.current?.focus({ preventScroll: true });
      return;
    }
    const target = returnFocusTo.current;
    returnFocusTo.current = null;
    if (target?.isConnected) {
      target.focus();
    } else {
      searchButton.current?.focus();
    }
  }, []);

  // Cmd+K (macOS) or Ctrl+K opens and closes the search palette from anywhere.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (searching) {
          closeSearch('dismiss');
        } else {
          openSearch();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searching, openSearch, closeSearch]);

  const toggleSidebar = () => {
    window.localStorage.setItem(SIDEBAR_KEY, collapsed ? 'open' : 'collapsed');
    setCollapsed(!collapsed);
  };

  return (
    <div className={collapsed || narrow ? 'app is-collapsed' : 'app'}>
      <header className="topbar">
        <div className="brand">
          <span className="wordmark">synpulse</span>
          <span className="brand-rule" aria-hidden="true" />
          <span className="product">Advisor Workstation</span>
          <span className="env-chip">Sample data</span>
        </div>
        <button
          ref={searchButton}
          type="button"
          className="search-trigger"
          aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K"
          onClick={() => openSearch(searchButton.current)}
        >
          <Icon name="search" />
          <span className="grow">Search</span>
          <kbd className="kbd">{SHORTCUT}</kbd>
        </button>
        <div className="role-picker">
          <label className="role-picker-label" htmlFor="acting-as">
            Acting as
          </label>
          <Select
            id="acting-as"
            className="select role-select"
            value={actor.role}
            onChange={(event) => setRole(event.target.value as Role)}
          >
            {(Object.keys(ROLE_LABELS) as Role[]).map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </Select>
        </div>
        <div className="user-chip">
          <Avatar name={actor.name} size="sm" tone="user" />
          <span className="user-name">{actor.name}</span>
        </div>
      </header>
      <nav className="sidebar" aria-label="Main">
        <div className="sidebar-inner">
          {!narrow && (
            <div className="nav-top">
              <p className="label nav-heading">Workspace</p>
              <button
                type="button"
                className="icon-btn"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
                onClick={toggleSidebar}
              >
                <Icon name="panel-left" />
              </button>
            </div>
          )}
          {NAV.map((item) => {
            const active =
              path === item.to ||
              path.startsWith(`${item.to}/`) ||
              (path === '/' && item.to === '/clients');
            return (
              <Link
                key={item.to}
                to={item.to}
                className={active ? 'nav-item is-active' : 'nav-item'}
                aria-current={active ? 'page' : undefined}
                title={item.label}
              >
                <Icon name={item.icon} size={18} />
                <span className="nav-label">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <main ref={mainRef} tabIndex={-1} className={animated ? 'main is-animated' : 'main'}>
        {children}
      </main>
      {searching && <SearchPalette onClose={closeSearch} />}
    </div>
  );
}
