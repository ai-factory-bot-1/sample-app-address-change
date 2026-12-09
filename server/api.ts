import { z } from 'zod';
import type {
  ApiErrorBody,
  ApplicationResponse,
  ApplicationsResponse,
  ApproveApplicationResponse,
  ClientsResponse,
  ClientView,
} from '../src/api/contract.ts';
import {
  approveApplication,
  submitApplication,
  validateApplication,
} from '../src/domain/accountOpening.ts';
import {
  addressSchema,
  approveAddressChange,
  isPending,
  proposeAddressChange,
} from '../src/domain/address.ts';
import {
  addNote,
  changePhone,
  changePreferred,
  noteSchema,
  phoneChangeSchema,
  preferredContactSchema,
  removePhone,
} from '../src/domain/contact.ts';
import { DomainError } from '../src/domain/errors.ts';
import { requireRole, ROLE_LABELS } from '../src/domain/roles.ts';
import type { Actor, Client, ContactEvent, Db, Role } from '../src/domain/types.ts';
import { toFieldErrors } from '../src/domain/validation.ts';
import type { JsonStore } from './store.ts';

export interface ApiResponse {
  status: number;
  body: unknown;
}

const actorSchema = z.object({
  name: z.string().trim().min(1).max(80),
  role: z.enum(Object.keys(ROLE_LABELS) as [Role, ...Role[]]),
});

const proposeBodySchema = z.object({ actor: actorSchema, proposedAddress: addressSchema });
const actorBodySchema = z.object({ actor: actorSchema });

function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new DomainError(
      'VALIDATION',
      'Check the highlighted fields.',
      toFieldErrors(result.error),
    );
  }
  return result.data;
}

function readActor(body: unknown): Actor {
  return parse(actorBodySchema, body).actor;
}

const STATUS: Record<DomainError['code'], number> = {
  VALIDATION: 400,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
};

function errorResponse(error: unknown): ApiResponse {
  if (error instanceof DomainError) {
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        ...(error.fields && { fields: error.fields }),
      },
    };
    return { status: STATUS[error.code], body };
  }
  console.error(error);
  return {
    status: 500,
    body: { error: { code: 'INTERNAL', message: 'Something went wrong. Try again.' } },
  };
}

function clientView(db: Db, clientId: string): ClientView {
  const client = db.clients.find((c) => c.id === clientId);
  if (!client) throw new DomainError('NOT_FOUND', 'Client not found.');
  const addressChanges = db.addressChanges.filter((c) => c.clientId === clientId).reverse();
  const contactEvents = (db.contactEvents ?? []).filter((e) => e.clientId === clientId).reverse();
  return { client, addressChanges, contactEvents };
}

const pad = (n: number) => String(n);

/**
 * The HTTP API as a plain function: (method, path, JSON body) -> (status, JSON body).
 * server/apiPlugin.ts mounts it on the Vite dev and preview servers.
 */
export function createApi(store: JsonStore, clock: () => Date = () => new Date()) {
  const contactMutation = (
    clientId: string,
    apply: (
      client: Client,
      ctx: { actor: Actor; now: string },
    ) => { client?: Client; events: ContactEvent[] },
    actor: Actor,
  ) =>
    store.mutate((db) => {
      const index = db.clients.findIndex((c) => c.id === clientId);
      const client = db.clients[index];
      if (!client) throw new DomainError('NOT_FOUND', 'Client not found.');
      const result = apply(client, { actor, now: clock().toISOString() });
      if (result.client) db.clients[index] = result.client;
      db.contactEvents ??= [];
      db.contactEvents.push(...result.events);
      return clientView(db, clientId);
    });

  const routes: Array<{
    method: string;
    pattern: RegExp;
    run: (params: string[], body: unknown) => Promise<ApiResponse>;
  }> = [
    {
      method: 'GET',
      pattern: /^\/api\/health$/,
      run: () => Promise.resolve({ status: 200, body: { ok: true } }),
    },
    {
      method: 'GET',
      pattern: /^\/api\/clients$/,
      run: async () => {
        const db = await store.read();
        const pending = new Map(
          db.addressChanges.filter(isPending).map((c) => [c.clientId, c.status]),
        );
        const body: ClientsResponse = {
          clients: db.clients.map((c) => {
            const status = pending.get(c.id);
            return status ? { ...c, pendingChangeStatus: status } : c;
          }),
        };
        return { status: 200, body };
      },
    },
    {
      method: 'GET',
      pattern: /^\/api\/clients\/([\w-]+)$/,
      run: async ([id]) => ({ status: 200, body: clientView(await store.read(), id!) }),
    },
    {
      method: 'POST',
      pattern: /^\/api\/clients\/([\w-]+)\/address-changes$/,
      run: async ([clientId], raw) => {
        const actor = readActor(raw);
        requireRole(actor, 'ADVISOR', 'propose an address change');
        const { proposedAddress } = parse(proposeBodySchema, raw);
        const view = await store.mutate((db) => {
          const index = db.clients.findIndex((c) => c.id === clientId);
          const client = db.clients[index];
          if (!client) throw new DomainError('NOT_FOUND', 'Client not found.');
          const hasPending = db.addressChanges.some(
            (c) => c.clientId === client.id && isPending(c),
          );
          db.counters.addressChange += 1;
          const result = proposeAddressChange(client, proposedAddress, hasPending, {
            id: `AC-${pad(db.counters.addressChange)}`,
            actor,
            now: clock().toISOString(),
          });
          db.clients[index] = result.client;
          db.addressChanges.push(result.change);
          return clientView(db, client.id);
        });
        return { status: 201, body: view };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/clients\/([\w-]+)\/phone$/,
      run: async ([clientId], raw) => {
        const actor = readActor(raw);
        requireRole(actor, 'ADVISOR', "change a client's phone number");
        const { phone } = parse(z.object({ phone: phoneChangeSchema }), raw);
        return {
          status: 200,
          body: await contactMutation(clientId!, (c, ctx) => changePhone(c, phone, ctx), actor),
        };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/clients\/([\w-]+)\/phone\/remove$/,
      run: async ([clientId], raw) => {
        const actor = readActor(raw);
        requireRole(actor, 'ADVISOR', "remove a client's phone number");
        return { status: 200, body: await contactMutation(clientId!, removePhone, actor) };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/clients\/([\w-]+)\/preferred-contact$/,
      run: async ([clientId], raw) => {
        const actor = readActor(raw);
        requireRole(actor, 'ADVISOR', 'change how a client prefers to be reached');
        const { preferredContact } = parse(
          z.object({ preferredContact: preferredContactSchema }),
          raw,
        );
        return {
          status: 200,
          body: await contactMutation(
            clientId!,
            (c, ctx) => changePreferred(c, preferredContact, ctx),
            actor,
          ),
        };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/clients\/([\w-]+)\/notes$/,
      run: async ([clientId], raw) => {
        const actor = readActor(raw);
        requireRole(actor, 'ADVISOR', 'add a note');
        const { text } = parse(z.object({ text: noteSchema }), raw);
        return {
          status: 201,
          body: await contactMutation(clientId!, (c, ctx) => addNote(c, text, ctx), actor),
        };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/address-changes\/([\w-]+)\/approve$/,
      run: async ([changeId], raw) => {
        const actor = readActor(raw);
        const view = await store.mutate((db) => {
          const changeIndex = db.addressChanges.findIndex((c) => c.id === changeId);
          const change = db.addressChanges[changeIndex];
          if (!change) throw new DomainError('NOT_FOUND', 'Address change not found.');
          const clientIndex = db.clients.findIndex((c) => c.id === change.clientId);
          const client = db.clients[clientIndex];
          if (!client) throw new DomainError('NOT_FOUND', 'Client not found.');
          const result = approveAddressChange(client, change, {
            actor,
            now: clock().toISOString(),
          });
          db.clients[clientIndex] = result.client;
          db.addressChanges[changeIndex] = result.change;
          return clientView(db, client.id);
        });
        return { status: 200, body: view };
      },
    },
    {
      method: 'GET',
      pattern: /^\/api\/applications$/,
      run: async () => {
        const db = await store.read();
        const body: ApplicationsResponse = { applications: [...db.applications].reverse() };
        return { status: 200, body };
      },
    },
    {
      method: 'GET',
      pattern: /^\/api\/applications\/([\w-]+)$/,
      run: async ([id]) => {
        const application = (await store.read()).applications.find((a) => a.id === id);
        if (!application) throw new DomainError('NOT_FOUND', 'Application not found.');
        const body: ApplicationResponse = { application };
        return { status: 200, body };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/applications$/,
      run: async (_params, raw) => {
        const { actor: rawActor, ...input } = (raw ?? {}) as Record<string, unknown>;
        const actor = readActor({ actor: rawActor });
        requireRole(actor, 'ADVISOR', 'submit an account application');
        const now = clock();
        const valid = validateApplication(input, now);
        const application = await store.mutate((db) => {
          db.counters.application += 1;
          const created = submitApplication(valid, {
            id: `APP-${pad(db.counters.application)}`,
            actor,
            now: now.toISOString(),
          });
          db.applications.push(created);
          return created;
        });
        const body: ApplicationResponse = { application };
        return { status: 201, body };
      },
    },
    {
      method: 'POST',
      pattern: /^\/api\/applications\/([\w-]+)\/approve$/,
      run: async ([id], raw) => {
        const actor = readActor(raw);
        const body = await store.mutate((db): ApproveApplicationResponse => {
          const index = db.applications.findIndex((a) => a.id === id);
          const application = db.applications[index];
          if (!application) throw new DomainError('NOT_FOUND', 'Application not found.');
          const result = approveApplication(application, {
            actor,
            now: clock().toISOString(),
            clientId: `C-${pad(db.counters.client + 1)}`,
            accountNumber: `WS-${pad(db.counters.account + 1)}`,
          });
          db.counters.client += 1;
          db.counters.account += 1;
          db.applications[index] = result.application;
          db.clients.push(result.client);
          return result;
        });
        return { status: 200, body };
      },
    },
  ];

  return async function handle(method: string, path: string, body?: unknown): Promise<ApiResponse> {
    try {
      for (const route of routes) {
        const match = route.method === method ? route.pattern.exec(path) : null;
        if (match) return await route.run(match.slice(1), body);
      }
      return { status: 404, body: { error: { code: 'NOT_FOUND', message: 'No such API route.' } } };
    } catch (error) {
      return errorResponse(error);
    }
  };
}
