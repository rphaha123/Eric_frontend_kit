import { HelpTip } from "./help-tip";
import { useId, useState, useRef, useEffect, type ReactNode } from "react";
import {
  Ellipsis,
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
  help?: string;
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
  help,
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
  const rangeEnd = (f: QueryField) =>
    "maxField" in f && f.maxField && query[f.maxField] ? f.maxField : undefined;
  const tools = [
    ["columns", "显示列", Columns3],
    ["export", "导出 CSV", Download],
    ["view", "常用视图", Bookmark],
  ] as const;
  const more = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (panel === "more") {
      function dismiss(event: Event) {
        if (!more.current?.contains(event.target as Node)) setPanel("");
      }
      document.addEventListener("pointerdown", dismiss);
      document.addEventListener("focusin", dismiss);
      return () => {
        document.removeEventListener("pointerdown", dismiss);
        document.removeEventListener("focusin", dismiss);
      };
    }
    if (panel && panel !== "filters") details.current?.focus();
  }, [panel]);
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
          freeze: model.freeze,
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
      const { filters, columnVisibility, sorting, size, freeze } =
        JSON.parse(raw);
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
      const restored = { ...model.defaults };
      for (const edge of ["header", "left", "right"] as const) {
        if (typeof freeze?.[edge] === "boolean") restored[edge] = freeze[edge];
      }
      model.setFreeze(restored);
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
        <h3 className="kit-with-help">
          {title}
          {help && <HelpTip label={title} text={help} />}
        </h3>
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
          {fields.length > 0 && (
            <button
              type="button"
              className="qb-tool"
              aria-label="筛选"
              title="筛选"
              aria-expanded={panel === "filters"}
              aria-controls={id}
              onClick={() => setPanel(panel === "filters" ? "" : "filters")}
            >
              <SlidersHorizontal size={16} />
              <span>筛选</span>
            </button>
          )}
          <div className="qb-more" ref={more}>
            <button
              type="button"
              className="qb-tool"
              title="更多操作"
              aria-label="更多操作"
              aria-expanded={!!panel && panel !== "filters"}
              aria-controls={panel === "more" ? id + "-tools" : id}
              onClick={() =>
                setPanel(panel && panel !== "filters" ? "" : "more")
              }
            >
              <Ellipsis size={18} />
            </button>
            {panel === "more" && (
              <div
                id={id + "-tools"}
                className="qb-options"
                role="group"
                aria-label="表格操作"
              >
                {tools.map(([name, label, Icon]) =>
                  name === "view" && !viewKey ? null : (
                    <button
                      type="button"
                      key={name}
                      onClick={() => {
                        notify("");
                        setPanel(name);
                      }}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div
        id={id}
        ref={details}
        tabIndex={-1}
        hidden={!panel || panel === "more"}
        className="qb-panel"
      >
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
            <div className="qb-freeze" role="group" aria-label="冻结设置">
              <span>冻结</span>
              {(
                [
                  ["header", "表头"],
                  ["left", "首列"],
                  ["right", model.rowActions ? "操作列" : "末列"],
                ] as const
              ).map(([edge, label]) => (
                <label key={edge}>
                  <input
                    type="checkbox"
                    checked={model.freeze[edge]}
                    onChange={() =>
                      model.setFreeze((prev) => ({
                        ...prev,
                        [edge]: !prev[edge],
                      }))
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                table.resetColumnVisibility();
                model.setFreeze(model.defaults);
              }}
            >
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
          {active.map((f) => {
            if (
              "minField" in f &&
              f.minField &&
              active.some(
                (other) => other.id === f.minField && rangeEnd(other) === f.id,
              )
            )
              return null;
            const endId = rangeEnd(f);
            const end = endId ? query[endId] : "";
            return (
              <button
                type="button"
                key={f.id}
                onClick={() =>
                  change({
                    ...query,
                    [f.id]: "",
                    ...(endId ? { [endId]: "" } : {}),
                  })
                }
              >
                {endId ? "日期" : f.label} · {query[f.id]}
                {end && end !== query[f.id] ? " 至 " + end : ""}
                <X size={14} />
              </button>
            );
          })}
          <button type="button" onClick={() => change({})}>
            <RotateCcw size={14} />
            清空条件
          </button>
        </div>
      )}
    </div>
  );
}
