export interface SummaryItem {
  label: string;
  value: number;
  note: string;
  /** Set when the number counts things waiting for a person. Orange only shows above zero. */
  needsPerson?: boolean;
}

/** The strip of counts at the top of a list page: a label, a figure, then a short qualifier. */
export function Summary({ items }: { items: SummaryItem[] }) {
  return (
    <dl className="summary">
      {items.map((item) => (
        <div
          key={item.label}
          className={item.needsPerson && item.value > 0 ? 'stat needs-person' : 'stat'}
        >
          <dt className="label">{item.label}</dt>
          <dd className="figure">{item.value}</dd>
          <dd className="stat-note">{item.note}</dd>
        </div>
      ))}
    </dl>
  );
}
