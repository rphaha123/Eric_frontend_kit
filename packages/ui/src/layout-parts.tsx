import { type ReactNode } from "react";
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const colors = [
  "var(--blue)",
  "var(--jade)",
  "var(--gold)",
  "var(--violet)",
  "var(--rose)",
];
export const num = (n: number) => n.toLocaleString("zh-CN");
export function Bar({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="lx-bar">
      <h3>{title}</h3>
      {children}
    </div>
  );
}
export function Switch({
  items,
  value,
  set,
}: {
  items: string[];
  value: number;
  set: (n: number) => void;
}) {
  return (
    <div className="lx-switch">
      {items.map((s, i) => (
        <button key={s} aria-pressed={i === value} onClick={() => set(i)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function Measure({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="lx-measure">
      {label}
      <b>{value}</b>
    </div>
  );
}
export function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="lx-facts">
      {items.map(([l, v]) => (
        <div key={l}>
          <dt>{l}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

// 密集网格只有一个 Tab 停靠点，方向键按实际列数移动。
export function cellKeys(
  index: number,
  active: number,
  select: (i: number) => void,
) {
  return {
    tabIndex: active === index ? 0 : -1,
    "data-cell": index,
    onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>) => {
      const el = event.currentTarget,
        grid = el.closest("[data-grid]")!;
      const cells = Array.from(
        grid.querySelectorAll<HTMLButtonElement>("[data-cell]"),
      );
      const columns = cells.findIndex(
        (c) => c.offsetTop !== cells[0].offsetTop,
      );
      const delta: Record<string, number> = {
        ArrowUp: -columns,
        ArrowDown: columns,
        ArrowLeft: -1,
        ArrowRight: 1,
      };
      if (!(event.key in delta)) return;
      event.preventDefault();
      const next = index + delta[event.key];
      if (cells[next]) {
        select(next);
        cells[next].focus();
      }
    },
  };
}
