import { describe, expect, it } from 'vitest';
import type { ClientView } from '../src/api/contract.ts';
import { DEMO_USERS } from '../src/domain/roles.ts';
import { createTestApi } from './testing.ts';

const advisor = DEMO_USERS.ADVISOR;
const principal = DEMO_USERS.SUPERVISING_PRINCIPAL;

describe('client contact details API', () => {
  it('refuses non-advisors with 403 before validating input', async () => {
    const { handle } = createTestApi();
    for (const [path, body] of [
      ['phone', { phone: 'x' }],
      ['preferred-contact', { preferredContact: 'FAX' }],
      ['notes', { text: '' }],
    ] as const) {
      const r = await handle('POST', `/api/clients/C-1001/${path}`, { actor: principal, ...body });
      expect(r.status).toBe(403);
    }
  });

  it('validates, changes and records the phone number', async () => {
    const { handle } = createTestApi();
    const post = (path: string, body: object) =>
      handle('POST', `/api/clients/C-1001/${path}`, { actor: advisor, ...body });
    expect((await post('phone', { phone: '12345' })).status).toBe(400);
    const same = await post('phone', { phone: '201 555 0123' });
    expect(same.status).toBe(400);
    const ok = await post('phone', { phone: '2015559999' });
    const view = ok.body as ClientView;
    expect(view.client.phone).toBe('(201) 555 9999');
    expect(view.contactEvents[0]).toMatchObject({
      kind: 'PHONE',
      from: '(201) 555 0123',
      to: '(201) 555 9999',
      actor: advisor.name,
    });
  });

  it('clears a phone preference when the number is removed', async () => {
    const { handle } = createTestApi();
    const r = await handle('POST', '/api/clients/C-1002/phone/remove', { actor: advisor });
    const view = r.body as ClientView;
    expect(view.client.phone).toBeUndefined();
    expect(view.client.preferredContact).toBeUndefined();
    expect(view.contactEvents).toHaveLength(2);
  });

  it('offers phone only with a number, and records notes', async () => {
    const { handle } = createTestApi();
    const bad = await handle('POST', '/api/clients/C-1004/preferred-contact', {
      actor: advisor,
      preferredContact: 'PHONE',
    });
    expect(bad.status).toBe(400);
    const note = await handle('POST', '/api/clients/C-1004/notes', {
      actor: advisor,
      text: ' Hi ',
    });
    expect((note.body as ClientView).contactEvents[0]).toMatchObject({ kind: 'NOTE', text: 'Hi' });
    expect(
      (await handle('POST', '/api/clients/C-1004/notes', { actor: advisor, text: ' ' })).status,
    ).toBe(400);
  });
});
