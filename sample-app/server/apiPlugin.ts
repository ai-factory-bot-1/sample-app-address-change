import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { createApi } from './api.ts';
import { JsonStore } from './store.ts';

const MAX_BODY_BYTES = 100_000;
const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);

class BodyTooLargeError extends Error {}

async function readJson(req: IncomingMessage): Promise<unknown> {
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new BodyTooLargeError();
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? (JSON.parse(text) as unknown) : undefined;
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', 'no-store');
  res.end(JSON.stringify(body));
}

/** Serves the app's API under /api on the Vite dev server and on `vite preview`. */
export function apiPlugin(options: { dataFile: string }): Plugin {
  let handle: ReturnType<typeof createApi> | undefined;

  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (!url.pathname.startsWith('/api/') || !handle) return next();
    const api = handle;
    void (async () => {
      const method = req.method ?? 'GET';
      let body: unknown;
      if (METHODS_WITH_BODY.has(method)) {
        if (!req.headers['content-type']?.includes('application/json')) {
          return send(res, 415, { error: { code: 'UNSUPPORTED', message: 'Send JSON.' } });
        }
        try {
          body = await readJson(req);
        } catch (error) {
          if (error instanceof BodyTooLargeError) {
            return send(res, 413, {
              error: { code: 'TOO_LARGE', message: 'The request is too large.' },
            });
          }
          return send(res, 400, { error: { code: 'VALIDATION', message: 'Invalid JSON body.' } });
        }
      }
      const result = await api(method, url.pathname, body);
      send(res, result.status, result.body);
    })();
  };

  return {
    name: 'sample-app-api',
    configResolved(config) {
      const store = new JsonStore(
        resolve(config.root, options.dataFile),
        resolve(config.root, 'seed/db.json'),
      );
      handle = createApi(store);
    },
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
