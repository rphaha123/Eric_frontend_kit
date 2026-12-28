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

import { Button } from "./button";
import { Plus, ChevronDown } from "lucide-react";
import {
  reversed,
  validDate,
  type Query,
  type QueryField,
} from "./column-filters";
export type { Query, QueryField } from "./column-filters";
type Props<T> = {
  model: DataModel<T>;
  title: string;
  help?: string;
  searchLabel: string;
  placeholder?: string;
  fields: QueryField[];
  query: Query;
  onChange: (query: Query) => void;
  onCreate?: (trigger: HTMLButtonElement) => void;
  primaryActions?: ReactNode;
  quickFilters?: ReactNode;
  actions?: ReactNode;
  onColumns?: () => void;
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
  primaryActions,
  quickFilters,
  actions,
  onCreate,
  onColumns,
  viewKey,
}: Props<T>) {
  const [panel, setPanel] = useState("");
  const [expanded, expand] = useState(false);
  const groups = fields.filter(
    (f) =>
      !(
        "minField" in f &&
        f.minField &&
        fields.some(
          (other) =>
            other.id === f.minField &&
            "maxField" in other &&
            other.maxField === f.id,
        )
      ),
  );
  const invalid = fields.some((f) => reversed(f, query));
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
            : f.type === "text" ||
              (f.type === "date"
                ? validDate(v)
                : v.trim() && Number.isFinite(Number(v)))
        )
          next[f.id] = v;
      }
      if (fields.some((f) => reversed(f, next))) {
        notify("视图中的范围无效，请重新保存");
        return;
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
      <div className="qb-main" role="group" aria-label={title}>
        {(onCreate || primaryActions) && (
          <div className="qb-primary">
            {onCreate && (
              <Button
                type="button"
                onClick={(event) => {
                  setPanel("");
                  onCreate(event.currentTarget);
                }}
              >
                <Plus />
                新增
              </Button>
            )}
            {primaryActions}
          </div>
        )}
        {quickFilters}
        <label className="qb-search">
          <Search size={16} />
          <input
            aria-label={searchLabel}
            placeholder={placeholder ?? searchLabel}
            type="search"
            value={query.search ?? ""}
            onChange={(e) => change({ ...query, search: e.target.value })}
          />
          <span aria-hidden="true">{searchLabel}</span>
        </label>
        <div className="qb-tools">
          {help && <HelpTip label={title} text={help} />}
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
                {actions}
                {tools.map(([name, label, Icon]) =>
                  name === "view" && !viewKey ? null : (
                    <button
                      type="button"
                      key={name}
                      onClick={() => {
                        notify("");
                        if (name === "columns") onColumns?.();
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
        {panel === "filters" && (
          <>
            <div className="qb-filters">
              {groups.slice(0, expanded ? undefined : 6).map((f) => {
                const end =
                  "maxField" in f
                    ? fields.find((other) => other.id === f.maxField)
                    : undefined;
                const rangeError = reversed(f, query);
                const control = (field: QueryField) => {
                  const props = {
                    "aria-label": field.label,
                    value: query[field.id] ?? "",
                    onChange: (
                      e: React.ChangeEvent<
                        HTMLInputElement | HTMLSelectElement
                      >,
                    ) => change({ ...query, [field.id]: e.target.value }),
                  };
                  return "options" in field ? (
                    <select {...props}>
                      <option value="">全部</option>
                      {field.options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      type={field.type}
                      step={field.type === "number" ? "any" : undefined}
                      aria-invalid={rangeError || undefined}
                      placeholder={
                        field.type === "text"
                          ? "包含关键词"
                          : "minField" in field
                            ? "上限"
                            : "下限"
                      }
                    />
                  );
                };
                return (
                  <div key={f.id} className="qb-field">
                    {end ? (
                      <fieldset>
                        <legend>{("group" in f && f.group) || f.label}</legend>
                        <div className="qb-range">
                          {control(f)}
                          <span>至</span>
                          {control(end)}
                        </div>
                      </fieldset>
                    ) : (
                      <label>
                        {f.label}
                        {control(f)}
                      </label>
                    )}
                    {rangeError && (
                      <strong role="alert">
                        {"type" in f && f.type === "date"
                          ? "起始日期不能晚于截止日期"
                          : "下限不能大于上限"}
                      </strong>
                    )}
                  </div>
                );
              })}
            </div>
            {groups.length > 6 && (
              <button
                className="qb-expand"
                type="button"
                aria-expanded={expanded}
                onClick={() => expand(!expanded)}
              >
                {expanded
                  ? "收起更多条件"
                  : "更多条件（" + (groups.length - 6) + "）"}
                <ChevronDown size={14} />
              </button>
            )}
          </>
        )}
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
            <button type="button" disabled={!!invalid} onClick={save}>
              保存当前视图
            </button>
            <button type="button" onClick={restore}>
              应用视图
            </button>
            <span role="status">{notice}</span>
          </>
        )}
      </div>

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
                {endId && "group" in f ? (f.group ?? f.label) : f.label} ·{" "}
                {query[f.id]}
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
