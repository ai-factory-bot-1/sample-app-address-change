import { DomainError } from './errors.ts';
import type { Actor, Role } from './types.ts';

export const ROLE_LABELS: Record<Role, string> = {
  ADVISOR: 'Advisor',
  SUPERVISING_PRINCIPAL: 'Supervising Principal',
  OPERATIONS: 'Operations',
  TAX_OPERATIONS: 'Tax Operations',
};

/** Demo users, one per role. */
export const DEMO_USERS: Record<Role, Actor> = {
  ADVISOR: { name: 'Alex Morgan', role: 'ADVISOR' },
  SUPERVISING_PRINCIPAL: { name: 'Priya Shah', role: 'SUPERVISING_PRINCIPAL' },
  OPERATIONS: { name: 'Sam Rivera', role: 'OPERATIONS' },
  TAX_OPERATIONS: { name: 'Taylor Brooks', role: 'TAX_OPERATIONS' },
};

export function requireRole(actor: Actor, role: Role, action: string): void {
  if (actor.role !== role) {
    throw new DomainError('FORBIDDEN', `You need the ${ROLE_LABELS[role]} role to ${action}.`);
  }
}
