import { useId, useState, type ReactNode } from "react";
import {
  Search,
  SlidersHorizontal,
  Columns3,
  Download,
  X,
  Bookmark,
  RotateCcw,
} from "lucide-react";
import { exportCsv, type DataModel } from "./data-table";

export type QueryField = {
  id: string;
  label: string;
} & (
  | { options: readonly string[] }
  | { type: "date"; minField?: string; maxField?: string }
);
export type Query = Record<string, string>;
type Props<T> = {
  model: DataModel<T>;
  title: string;
  searchLabel: string;
  placeholder?: string;
  fields: QueryField[];
  query: Query;
  onChange: (query: Query) => void;
  actions?: ReactNode;
  viewKey?: string;
};
export function QueryBar<T>({
  model,
  title,
  searchLabel,
  placeholder,
  fields,
  query,
  onChange,
  actions,
  viewKey,
}: Props<T>) {
  const [panel, setPanel] = useState("");
  const [dateError, report] = useState("");
  const [notice, notify] = useState("");
  const id = useId();
  const { table } = model;
  const active = fields.filter((f) => query[f.id]);
  const tools = [
    ["filters", "筛选", SlidersHorizontal],
    ["columns", "显示列", Columns3],
    ["export", "导出 CSV", Download],
    ["view", "常用视图", Bookmark],
  ] as const;
  const key = "afk:view:v1:" + viewKey;
  function change(q: Query) {
    report("");
    model.first();
    onChange(q);
  }
  function save() {
    try {
      const { sorting, columnVisibility } = table.getState();
      const filters = Object.fromEntries(
        active.map((f) => [f.id, query[f.id]]),
      );
      localStorage.setItem(
        key,
        JSON.stringify({
          filters,
          sorting,
          columnVisibility,
          size: model.size,
        }),
      );
      notify("已保存为此浏览器的常用视图");
    } catch {
      notify("浏览器无法保存视图");
    }
  }
  function restore() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        notify("尚未保存视图");
        return;
      }
      const { filters, columnVisibility, sorting, size } = JSON.parse(raw);
      const next: Query = {};
      for (const f of fields) {
        const v = filters[f.id];
        if (typeof v !== "string") continue;
        if (
          "options" in f
            ? f.options.includes(v)
            : /^\d{4}-\d{2}-\d{2}$/.test(v) &&
              (!f.minField ||
                !filters[f.minField] ||
                v >= filters[f.minField]) &&
              (!f.maxField || !filters[f.maxField] || v <= filters[f.maxField])
        )
          next[f.id] = v;
      }
      const sort = sorting[0];
      table.setColumnVisibility(
        Object.fromEntries(
          table
            .getAllLeafColumns()
            .filter((c) => c.getCanHide() && columnVisibility[c.id] === false)
            .map((c) => [c.id, false]),
        ),
      );
      table.setSorting(
        sort &&
          columnVisibility[sort.id] !== false &&
          table
            .getAllLeafColumns()
            .some((c) => c.id === sort.id && c.getCanSort())
          ? [{ id: sort.id, desc: sort.desc === true }]
          : [],
      );
      model.setSize([5, 10, 20, 50].includes(size) ? size : 0);
      change(next);
      notify("已应用常用视图");
    } catch {
      notify("无法读取视图，请重新保存");
    }
  }
  return (
    <div
      className="qb"
      onKeyDown={(e) => {
        if (e.key === "Escape" && panel) {
          e.stopPropagation();
          e.currentTarget
            .querySelector<HTMLButtonElement>("[aria-expanded=true]")
            ?.focus();
          setPanel("");
        }
      }}
    >
      <div className="qb-main">
        <h3>{title}</h3>
        <label className="qb-search">
          <Search size={16} />
          <input
            aria-label={searchLabel}
            placeholder={placeholder ?? searchLabel}
            type="search"
            value={query.search ?? ""}
            onChange={(e) => change({ ...query, search: e.target.value })}
          />
        </label>
        <div className="qb-tools">
          {actions}
          {tools.map(([name, label, Icon]) =>
            (name === "view" && !viewKey) ||
            (name === "filters" && !fields.length) ? null : (
              <button
                type="button"
                className="qb-tool"
                key={name}
                title={label}
                aria-label={label}
                aria-expanded={panel === name}
                aria-controls={id}
                onClick={() => {
                  notify("");
                  setPanel(panel === name ? "" : name);
                }}
              >
                <Icon size={16} />
                {name === "filters" && <span>筛选</span>}
              </button>
            ),
          )}
        </div>
      </div>
      <div id={id} hidden={!panel} className="qb-panel">
        {panel === "filters" &&
          fields.map((f) => (
            <label key={f.id}>
              {f.label}
              {"options" in f ? (
                <select
                  aria-label={f.label}
                  value={query[f.id] ?? ""}
                  onChange={(e) => change({ ...query, [f.id]: e.target.value })}
                >
                  <option value="">全部</option>
                  {f.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="date"
                  min={f.minField ? query[f.minField] : undefined}
                  max={f.maxField ? query[f.maxField] : undefined}
                  value={query[f.id] ?? ""}
                  onChange={(e) => {
                    if (e.target.validity.valid)
                      change({ ...query, [f.id]: e.target.value });
                    else report(f.label + "超出可选日期范围，未应用更改");
                  }}
                />
              )}
            </label>
          ))}
        {panel === "columns" && (
          <>
            <span>桌面列</span>
            {table.getAllLeafColumns().map((c) => (
              <label key={c.id}>
                <input
                  type="checkbox"
                  checked={c.getIsVisible()}
                  disabled={!c.getCanHide()}
                  onChange={() => {
                    if (c.getIsSorted()) table.setSorting([]);
                    c.toggleVisibility();
                  }}
                />
                {String(c.columnDef.header)}
              </label>
            ))}
            <button type="button" onClick={() => table.resetColumnVisibility()}>
              恢复默认列
            </button>
          </>
        )}
        {panel === "export" && (
          <>
            <span>仅导出已勾选的列</span>
            <button
              type="button"
              disabled={!model.results.length}
              onClick={() => exportCsv(table, "page", title)}
            >
              导出本页（{table.getRowModel().rows.length}）
            </button>
            <button
              type="button"
              disabled={!model.results.length}
              onClick={() => exportCsv(table, "all", title)}
            >
              全部匹配（{model.results.length}）
            </button>
          </>
        )}
        {panel === "view" && (
          <>
            <span>本机保存筛选、排序、列和分页大小，不保存搜索词</span>
            <button type="button" onClick={save}>
              保存当前视图
            </button>
            <button type="button" onClick={restore}>
              应用视图
            </button>
            <span role="status">{notice}</span>
          </>
        )}
      </div>
      {dateError && <span role="alert">{dateError}</span>}
      {(active.length > 0 || query.search) && (
        <div className="qb-active">
          {active.map((f) => (
            <button
              type="button"
              key={f.id}
              onClick={() => change({ ...query, [f.id]: "" })}
            >
              {f.label} · {query[f.id]}
              <X size={14} />
            </button>
          ))}
          <button type="button" onClick={() => change({})}>
            <RotateCcw size={14} />
            清空条件
          </button>
        </div>
      )}
    </div>
  );
}
