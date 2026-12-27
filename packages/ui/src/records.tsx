import type { ReactNode } from "react";

type Tone = "normal" | "ok" | "warning" | "critical";
export function StatusText({ tone, label }: { tone: Tone; label: string }) {
  return (
    <span className="kit-status" data-tone={tone}>
      {label}
    </span>
  );
}
export type RecordFact = { label: string; value: ReactNode };
export function RecordFacts({ items }: { items: readonly RecordFact[] }) {
  return (
    <dl className="kit-facts">
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
export function ActivityTimeline({
  items,
}: {
  items: readonly {
    id: string;
    time: string;
    title: string;
    description: string;
  }[];
}) {
  return items.length ? (
    <ol className="kit-timeline">
      {items.map((item) => (
        <li key={item.id}>
          <time>{item.time}</time>
          <div>
            <strong>{item.title}</strong>
            <p>{item.description}</p>
          </div>
        </li>
      ))}
    </ol>
  ) : (
    <p>暂无记录</p>
  );
}
export function UsageMeter({
  label,
  value,
  warningAt,
}: {
  label: string;
  value: number | null;
  warningAt: number;
}) {
  if (value === null || !Number.isFinite(value) || value < 0 || value > 100)
    return <span aria-label={label + " 未上报"}>—</span>;
  return (
    <span className="kit-meter" data-high={value >= warningAt}>
      <meter aria-label={label} value={value} min={0} max={100} />
      <span>
        {value}%{value >= warningAt && <span className="sr-only"> 高负载</span>}
      </span>
    </span>
  );
}
type Choice<T extends string> = {
  key: T;
  label: string;
  count: number;
  tone?: Tone;
};
type Filters<T extends string> = {
  label: string;
  items: Choice<T>[];
  value: T;
  onChange: (key: T) => void;
};
export function MetricFilter<T extends string>({
  label,
  items,
  value,
  onChange,
}: Filters<T>) {
  return (
    <div className="kit-metrics" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          aria-pressed={value === item.key}
          onClick={() => onChange(item.key)}
        >
          <StatusText tone={item.tone ?? "normal"} label={item.label} />
          <strong>{item.count}</strong>
        </button>
      ))}
    </div>
  );
}
export function FacetFilter<T extends string>({
  label,
  items,
  value,
  onChange,
}: Filters<T>) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  return (
    <div className="kit-facets" role="group" aria-label={label}>
      {items.map((item) => (
        <button
          type="button"
          key={item.key}
          aria-pressed={value === item.key}
          onClick={() => onChange(item.key)}
        >
          <span>{item.label}</span>
          <b>{item.count}</b>
          <span className="kit-rail" aria-hidden="true">
            <i
              style={{ width: (total ? (100 * item.count) / total : 0) + "%" }}
            />
          </span>
          <span>
            {total ? Math.round((100 * item.count) / total) + "%" : "—"}
          </span>
        </button>
      ))}
    </div>
  );
}
