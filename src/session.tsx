import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEMO_USERS } from './domain/roles.ts';
import type { Actor, Role } from './domain/types.ts';

// The demo has no login. The "Acting as" picker in the top bar sets the current user.

const STORAGE_KEY = 'advisor-workstation.role';

interface Session {
  actor: Actor;
  setRole: (role: Role) => void;
}

const SessionContext = createContext<Session | undefined>(undefined);

function initialRole(): Role {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored && stored in DEMO_USERS ? (stored as Role) : 'ADVISOR';
}

export function ActorProvider({ children }: { children: ReactNode }) {
  const [role, setRoleState] = useState<Role>(initialRole);
  // Keep in step with a role stored from outside this component (another tab or script).
  useEffect(() => {
    const timer = window.setInterval(() => {
      const stored = initialRole();
      setRoleState((current) => (current === stored ? current : stored));
    }, 100);
    return () => window.clearInterval(timer);
  }, []);
  const setRole = (next: Role) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    setRoleState(next);
  };
  return <SessionContext value={{ actor: DEMO_USERS[role], setRole }}>{children}</SessionContext>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside ActorProvider');
  return session;
}
