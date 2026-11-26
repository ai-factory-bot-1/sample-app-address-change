import { ROLE_LABELS } from '../domain/roles.ts';
import type { AuditEvent } from '../domain/types.ts';
import { formatDateTime } from '../format.ts';

/** The audit trail of a record, oldest first. */
export function History({ events, label = 'History' }: { events: AuditEvent[]; label?: string }) {
  return (
    <section className="history" aria-label={label}>
      <h3 className="label">{label}</h3>
      <ol className="timeline">
        {events.map((event, index) => (
          <li key={index}>
            <div className="timeline-hd">
              <b>{event.action}</b>
              <time className="meta" dateTime={event.at}>
                {formatDateTime(event.at)}
              </time>
            </div>
            <p className="body-sm">{event.detail}</p>
            <p className="meta">
              {event.role === 'SYSTEM' ? 'System' : `${event.actor} · ${ROLE_LABELS[event.role]}`}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
