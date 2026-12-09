import type {
  AccountApplicationDraft,
  Actor,
  Address,
  FieldErrors,
  PreferredContact,
} from '../domain/types.ts';
import type {
  ApiErrorBody,
  ApplicationResponse,
  ApplicationsResponse,
  ApproveApplicationResponse,
  ClientsResponse,
  ClientView,
} from './contract.ts';

/** A failed API call. `fields` holds per-field messages for forms. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });
  const json = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    const error = (json as ApiErrorBody | null)?.error;
    throw new ApiError(
      error?.message ?? `Request failed (${response.status})`,
      response.status,
      error?.fields,
    );
  }
  return json as T;
}

const id = encodeURIComponent;

export const api = {
  listClients: () => request<ClientsResponse>('/api/clients'),
  getClient: (clientId: string) => request<ClientView>(`/api/clients/${id(clientId)}`),
  proposeAddressChange: (clientId: string, actor: Actor, proposedAddress: Address) =>
    request<ClientView>(`/api/clients/${id(clientId)}/address-changes`, { actor, proposedAddress }),
  approveAddressChange: (changeId: string, actor: Actor) =>
    request<ClientView>(`/api/address-changes/${id(changeId)}/approve`, { actor }),

  changePhone: (clientId: string, actor: Actor, phone: string) =>
    request<ClientView>(`/api/clients/${id(clientId)}/phone`, { actor, phone }),
  removePhone: (clientId: string, actor: Actor) =>
    request<ClientView>(`/api/clients/${id(clientId)}/phone/remove`, { actor }),
  changePreferredContact: (clientId: string, actor: Actor, preferredContact: PreferredContact) =>
    request<ClientView>(`/api/clients/${id(clientId)}/preferred-contact`, {
      actor,
      preferredContact,
    }),
  addNote: (clientId: string, actor: Actor, text: string) =>
    request<ClientView>(`/api/clients/${id(clientId)}/notes`, { actor, text }),

  listApplications: () => request<ApplicationsResponse>('/api/applications'),
  getApplication: (applicationId: string) =>
    request<ApplicationResponse>(`/api/applications/${id(applicationId)}`),
  submitApplication: (actor: Actor, input: AccountApplicationDraft) =>
    request<ApplicationResponse>('/api/applications', { actor, ...input }),
  approveApplication: (applicationId: string, actor: Actor) =>
    request<ApproveApplicationResponse>(`/api/applications/${id(applicationId)}/approve`, {
      actor,
    }),
};
