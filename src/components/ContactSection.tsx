import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api/client.ts';
import type { ClientView } from '../api/contract.ts';
import {
  availablePreferredContacts,
  NOTE_MAX_LENGTH,
  PREFERRED_CONTACT_LABELS,
} from '../domain/contact.ts';
import { ROLE_LABELS } from '../domain/roles.ts';
import type { ContactEvent, FieldErrors, PreferredContact } from '../domain/types.ts';
import { formatDateTime } from '../format.ts';
import { useSession } from '../session.tsx';
import { describedBy, Field, Select } from './Field.tsx';
import { Notice } from './Notice.tsx';
import { EmptyState, Locked } from './PageState.tsx';
import { useToast } from './Toast.tsx';

type Pending = 'phone' | 'remove' | 'note';

/** Phone, preferred contact and notes forms, plus the contact details history. */
export function ContactSection({
  view,
  onChanged,
}: {
  view: ClientView;
  onChanged: (view: ClientView, message: string) => void;
}) {
  const { actor } = useSession();
  const { client } = view;
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [preferred, setPreferred] = useState<PreferredContact | ''>(client.preferredContact ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [confirming, setConfirming] = useState<Pending>();
  const [busy, setBusy] = useState(false);
  const isAdvisor = actor.role === 'ADVISOR';
  useEffect(() => {
    setPreferred(client.preferredContact ?? '');
  }, [client.preferredContact]);
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    dialogRef.current?.querySelector('button')?.focus();
  }, [confirming]);

  const run = async (
    call: () => Promise<ClientView>,
    done: (v: ClientView) => string,
    after?: () => void,
  ) => {
    setBusy(true);
    setErrors({});
    setError(undefined);
    try {
      const next = await call();
      const text = done(next);
      toast(text);
      after?.();
      onChanged(next, text);
    } catch (cause) {
      if (cause instanceof ApiError) setErrors(cause.fields);
      setError(cause instanceof Error ? cause.message : 'Could not save the change.');
    } finally {
      setBusy(false);
      setConfirming(undefined);
    }
  };

  const check = (kind: Pending) => {
    setError(undefined);
    if (kind === 'note' && !note.trim()) {
      setErrors({ text: 'Enter a note' });
      return;
    }
    if (kind === 'phone') {
      const digits = phone.replace(/\D/g, '');
      if (!/^[0-9+()\-.\s]*$/.test(phone) || digits.length !== 10) {
        setErrors({ phone: 'Enter a ten-digit phone number with area code' });
        return;
      }
      if (client.phone && client.phone.replace(/\D/g, '') === digits) {
        setErrors({ phone: "That is already the client's phone number" });
        return;
      }
    }
    setErrors({});
    setConfirming(kind);
  };

  if (!isAdvisor) {
    return (
      <>
        <section className="card card-bd" aria-label="Phone number">
          <h2 className="h2">Phone number</h2>
          <Locked>
            Only an Advisor can change a client's contact details. Switch to Advisor in the top bar.
          </Locked>
        </section>
        <ContactHistory events={view.contactEvents} />
      </>
    );
  }

  const confirmBox = (title: string, body: string[], onYes: () => void, yes: string) => (
    <div ref={dialogRef} className="card-section approval" role="alertdialog" aria-label={title}>
      <p className="approval-title">{title}</p>
      {body.map((line) => (
        <p className="body-sm" key={line}>
          {line}
        </p>
      ))}
      <div className="form-actions">
        <button className="btn btn-primary" type="button" disabled={busy} onClick={onYes}>
          {yes}
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          onClick={() => setConfirming(undefined)}
        >
          Cancel
        </button>
      </div>
    </div>
  );

  return (
    <>
      <section className="card" aria-label="Phone number">
        <header className="card-hd">
          <h2 className="h2">Phone number</h2>
          <p className="card-hd-sub">
            {client.phone ? `On record: ${client.phone}` : 'No phone number on record.'}
          </p>
        </header>
        <form
          className="card-bd"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            check('phone');
          }}
        >
          {error && !confirming && <Notice tone="error">{error}</Notice>}
          <Field id="client-phone-input" label="Phone number" error={errors.phone}>
            <input
              id="client-phone-input"
              className="input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              {...describedBy('client-phone-input', errors.phone)}
            />
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {client.phone ? 'Change phone number' : 'Add phone number'}
            </button>
            {client.phone && (
              <button
                className="btn btn-secondary"
                type="button"
                disabled={busy}
                onClick={() => setConfirming('remove')}
              >
                Remove phone number
              </button>
            )}
          </div>
        </form>
        {confirming === 'phone' &&
          confirmBox(
            'Confirm phone number change',
            [
              `Change from ${client.phone ?? 'no phone number'} to ${phone.trim()}.`,
              'The old number cannot be recovered afterwards.',
            ],
            () =>
              void run(
                () => api.changePhone(client.id, actor, phone),
                () => 'Phone number saved.',
                () => setPhone(''),
              ),
            'Confirm change',
          )}
        {confirming === 'remove' &&
          confirmBox(
            'Remove phone number?',
            [
              `Remove ${client.phone}.`,
              'The client will have no phone number afterwards. This cannot be undone.',
            ],
            () =>
              void run(
                () => api.removePhone(client.id, actor),
                () =>
                  client.preferredContact === 'PHONE'
                    ? 'Phone number removed. The preferred way to be reached was phone, so it is now not set.'
                    : 'Phone number removed.',
              ),
            'Confirm removal',
          )}
      </section>

      <section className="card" aria-label="Preferred contact">
        <header className="card-hd">
          <h2 className="h2">Preferred way to be reached</h2>
          <p className="card-hd-sub">Email uses the email on the client record ({client.email}).</p>
        </header>
        <form
          className="card-bd"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (!preferred) {
              setErrors({ preferredContact: 'Choose how to reach the client' });
              return;
            }
            void run(
              () => api.changePreferredContact(client.id, actor, preferred),
              () => 'Preferred way to be reached saved.',
            );
          }}
        >
          <Field id="preferred-contact" label="Preferred contact" error={errors.preferredContact}>
            <Select
              id="preferred-contact"
              value={preferred}
              onChange={(e) => setPreferred(e.target.value as PreferredContact | '')}
              {...describedBy('preferred-contact', errors.preferredContact)}
            >
              <option value="">Not set</option>
              {availablePreferredContacts(client).map((value) => (
                <option key={value} value={value}>
                  {PREFERRED_CONTACT_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Save preferred contact
            </button>
          </div>
        </form>
      </section>

      <section className="card" aria-label="Add a note">
        <header className="card-hd">
          <h2 className="h2">Add a note</h2>
        </header>
        <form
          className="card-bd"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            check('note');
          }}
        >
          <Field id="client-note" label="Note" error={errors.text}>
            <textarea
              id="client-note"
              className="input"
              rows={3}
              maxLength={NOTE_MAX_LENGTH}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              {...describedBy('client-note', errors.text)}
            />
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              Add note
            </button>
          </div>
        </form>
        {confirming === 'note' &&
          confirmBox(
            'Add this note?',
            ['A note cannot be edited or removed once added.'],
            () =>
              void run(
                () => api.addNote(client.id, actor, note),
                () => 'Note added.',
                () => setNote(''),
              ),
            'Confirm note',
          )}
      </section>
      <ContactHistory events={view.contactEvents} />
    </>
  );
}

function describeEvent(e: ContactEvent): { title: string; detail: string } {
  if (e.kind === 'NOTE') return { title: 'Note added', detail: e.text };
  if (e.kind === 'PHONE') {
    if (e.to === null)
      return {
        title: 'Phone number removed',
        detail: `Was ${e.from}. No phone number is on record now.`,
      };
    return {
      title: e.from ? 'Phone number changed' : 'Phone number added',
      detail: `From ${e.from ?? 'no number'} to ${e.to}`,
    };
  }
  const label = (v: PreferredContact | null) => (v ? PREFERRED_CONTACT_LABELS[v] : 'not set');
  return {
    title: 'Preferred contact changed',
    detail: `From ${label(e.from)} to ${label(e.to)}`,
  };
}

/** Contact details history and notes, newest first. Read-only for every role. */
function ContactHistory({ events }: { events: ContactEvent[] }) {
  const notes = events.filter((e) => e.kind === 'NOTE');
  return (
    <>
      <section className="stack" aria-label="Notes">
        <h2 className="h2">Notes</h2>
        {notes.length === 0 && <p className="body-sm">No notes yet.</p>}
        <ul className="doc-list">
          {notes.map((n, i) => (
            <li key={i}>
              <span>
                {n.kind === 'NOTE' && n.text}
                <span className="meta">
                  {' '}
                  · {n.actor} · {formatDateTime(n.at)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="history" aria-label="Contact details history">
        <h2 className="h2">Contact details history</h2>
        {events.length === 0 ? (
          <EmptyState icon="inbox" title="Nothing has changed yet">
            Nothing has changed in this client's contact details.
          </EmptyState>
        ) : (
          <ol className="timeline">
            {events.map((e, i) => {
              const { title, detail } = describeEvent(e);
              return (
                <li key={i}>
                  <div className="timeline-hd">
                    <b>{title}</b>
                    <time className="meta" dateTime={e.at}>
                      {formatDateTime(e.at)}
                    </time>
                  </div>
                  <p className="body-sm">{detail}</p>
                  <p className="meta">
                    {e.actor} · {ROLE_LABELS[e.role]}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </>
  );
}
