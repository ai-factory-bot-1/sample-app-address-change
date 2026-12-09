import { z } from 'zod';
import { DomainError } from './errors.ts';
import type { Actor, Client, ContactEvent, PreferredContact } from './types.ts';

export const PREFERRED_CONTACT_LABELS: Record<PreferredContact, string> = {
  EMAIL: 'Email',
  PHONE: 'Phone',
  POST: 'Post',
};

export const NOTE_MAX_LENGTH = 500;

export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

/** Formats ten digits as (201) 555 0123. */
export function formatPhone(phone: string): string {
  const d = phoneDigits(phone);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)} ${d.slice(6)}` : phone;
}

export const phoneChangeSchema = z
  .string()
  .trim()
  .regex(/^[0-9+()\-.\s]*$/, 'Enter a ten-digit phone number with area code')
  .refine((p) => phoneDigits(p).length === 10, 'Enter a ten-digit phone number with area code');

export const noteSchema = z.string().trim().min(1, 'Enter a note').max(NOTE_MAX_LENGTH);

export const preferredContactSchema = z.enum(
  ['EMAIL', 'PHONE', 'POST'],
  'Choose how to reach the client',
);

/** Preferred ways offered for this client. Phone only with a number on record. */
export function availablePreferredContacts(client: Client): PreferredContact[] {
  return client.phone ? ['EMAIL', 'PHONE', 'POST'] : ['EMAIL', 'POST'];
}

interface Ctx {
  actor: Actor;
  now: string;
}

type Body = ContactEvent extends infer E
  ? E extends unknown
    ? Omit<E, 'at' | 'actor' | 'role' | 'clientId'>
    : never
  : never;

function event(ctx: Ctx, clientId: string, e: Body) {
  return {
    clientId,
    at: ctx.now,
    actor: ctx.actor.name,
    role: ctx.actor.role,
    ...e,
  };
}

/** Sets the phone number. The input must already be validated by phoneChangeSchema. */
export function changePhone(client: Client, input: string, ctx: Ctx) {
  const phone = formatPhone(input.trim());
  if (client.phone && phoneDigits(client.phone) === phoneDigits(phone)) {
    throw new DomainError('VALIDATION', 'Check the highlighted fields.', {
      phone: "That is already the client's phone number",
    });
  }
  const next: Client = { ...client, phone };
  const events = [event(ctx, client.id, { kind: 'PHONE', from: client.phone ?? null, to: phone })];
  if (!client.phone && client.preferredContact === 'PHONE') delete next.preferredContact;
  return { client: next, events };
}

export function removePhone(client: Client, ctx: Ctx) {
  if (!client.phone) throw new DomainError('CONFLICT', 'This client has no phone number.');
  const next: Client = { ...client };
  delete next.phone;
  const events = [event(ctx, client.id, { kind: 'PHONE', from: client.phone, to: null })];
  if (client.preferredContact === 'PHONE') {
    delete next.preferredContact;
    events.push(event(ctx, client.id, { kind: 'PREFERRED', from: 'PHONE', to: null }));
  }
  return { client: next, events, clearedPreferred: client.preferredContact === 'PHONE' };
}

export function changePreferred(client: Client, value: PreferredContact, ctx: Ctx) {
  if (value === 'PHONE' && !client.phone) {
    throw new DomainError('VALIDATION', 'Check the highlighted fields.', {
      preferredContact: 'Add a phone number first',
    });
  }
  if (client.preferredContact === value) {
    throw new DomainError('VALIDATION', 'Check the highlighted fields.', {
      preferredContact: 'Already the preferred way to reach the client',
    });
  }
  const events = [
    event(ctx, client.id, { kind: 'PREFERRED', from: client.preferredContact ?? null, to: value }),
  ];
  return { client: { ...client, preferredContact: value }, events };
}

export function addNote(client: Client, text: string, ctx: Ctx) {
  return { events: [event(ctx, client.id, { kind: 'NOTE', text: text.trim() })] };
}
