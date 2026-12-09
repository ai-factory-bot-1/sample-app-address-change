// Shapes of the HTTP API under /api. Used by the server (server/api.ts) and the browser client.
import type {
  AccountApplication,
  AddressChange,
  AddressChangeStatus,
  Client,
  ContactEvent,
  FieldErrors,
} from '../domain/types.ts';

export interface ClientSummary extends Client {
  /** Status of the address change waiting for approval, if there is one. */
  pendingChangeStatus?: AddressChangeStatus;
}

export interface ClientsResponse {
  clients: ClientSummary[];
}

/** One client with their address changes, newest first. */
export interface ClientView {
  client: Client;
  addressChanges: AddressChange[];
  /** Contact details history, newest first. */
  contactEvents: ContactEvent[];
}

export interface ApplicationsResponse {
  applications: AccountApplication[];
}

export interface ApplicationResponse {
  application: AccountApplication;
}

export interface ApproveApplicationResponse {
  application: AccountApplication;
  client: Client;
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: FieldErrors };
}
