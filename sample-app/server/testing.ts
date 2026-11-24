import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createApi } from './api.ts';
import { JsonStore } from './store.ts';

/** For tests: an API over a fresh copy of seed/db.json in a temp folder. */
export function createTestApi(now = new Date('2026-11-23T15:00:00.000Z')) {
  const dir = mkdtempSync(join(tmpdir(), 'advisor-workstation-'));
  const store = new JsonStore(
    join(dir, 'db.json'),
    resolve(import.meta.dirname, '../seed/db.json'),
  );
  return { store, handle: createApi(store, () => now) };
}

/** For UI tests: routes the browser's fetch calls to an in-process API. */
export function fetchFor(handle: ReturnType<typeof createApi>): typeof fetch {
  return async (input, init) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = new URL(raw, 'http://localhost');
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    const result = await handle(init?.method ?? 'GET', url.pathname, body);
    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { 'content-type': 'application/json' },
    });
  };
}
