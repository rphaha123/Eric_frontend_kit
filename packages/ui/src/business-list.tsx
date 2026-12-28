import {
  useId,
  useState,
  useRef,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { Table2, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { type DataColumn, DataTable, useDataTable } from "./data-table";
import { columnFilters, type Query } from "./column-filters";
import { QueryBar } from "./query-bar";
import { HelpTip } from "./help-tip";
import { DetailDrawer } from "./detail-drawer";
import { CreatePage, type CreateField } from "./create-page";
import { StatusText, MetricFilter, FacetFilter } from "./records";

export type Entry = { id: string; name: string; state: string };
type Tone = "normal" | "ok" | "critical" | "warning";
export type Edit = {
  title: string;
  fields: Record<string, CreateField & { label: string }>;
  save: (data: Record<string, string>) => void;
  submit?: string;
  help?: string;
};
export type Action = { label: string; run: () => void };
type Facet<T> = {
  id: string;
  title: string;
  options: readonly string[];
  value: (row: T) => string;
};
export type PageView<T> = {
  rows: T[];
  open: (r: T) => void;
  actions: (r: T) => ReactNode;
};
export type Scope<T> = {
  rows: T[];
  query: Query;
  change: (q: Query) => void;
  without: (...keys: string[]) => T[];
};
type Props<T extends Entry> = {
  overview?: (scope: Scope<T>) => ReactNode;
  workspace?: { label: string; render: (view: PageView<T>) => ReactNode };
  rail?: (scope: Scope<T>) => ReactNode;

  title: string;
  entity: string;
  children?: ReactNode;
  quickFilters?: (q: Query, change: (q: Query) => void) => ReactNode;
  help: string;
  view: string;
  rows: T[];
  columns: DataColumn<T>[];
  tones: Record<string, Tone>;
  customCreate?: (finish: (saved: boolean) => void) => ReactNode;
  create?: (data: Record<string, string>) => void;
  action: (
    r: T,
    edit: (form: Edit) => void,
    filter: (q: Query) => void,
  ) => Action;
  compact: (r: T) => ReactNode;
  detail?: (r: T) => ReactNode;
  facet?: Facet<T>;
};
export function BusinessList<T extends Entry>({
  title,
  entity,
  children,
  quickFilters,
  help,
  view,
  rows,
  columns,
  tones,
  create,
  customCreate,
  action,
  compact,
  detail,
  facet,
  overview,
  workspace,
  rail,
}: Props<T>) {
  const [query, setQuery] = useState<Query>({});
  const [selected, select] = useState<string>();
  const [adding, add] = useState(false);
  const [edit, setEdit] = useState<Edit>();
  const root = useRef<HTMLElement>(null);
  const [expanded, toggle] = useState<boolean>();
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || !facet) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0)
        setNarrow(entry.contentRect.width <= 620);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [facet?.id]);
  const facets = expanded ?? !narrow;
  const [listMode, showList] = useState(false);
  const panel = useId();
  const Toggle = facets ? PanelLeftClose : PanelLeftOpen;
  const state = (r: T) => (
    <StatusText label={r.state} tone={tones[r.state] ?? "normal"} />
  );
  const schema = columns.map((col, i) =>
    i === 0
      ? {
          ...col,
          locked: true,
          cell: (r: T) => (
            <button
              type="button"
              className="biz-link"
              aria-haspopup="dialog"
              onClick={() => select(r.id)}
            >
              {r.name}
            </button>
          ),
        }
      : col.id === "state"
        ? { ...col, cell: state, filter: { options: Object.keys(tones) } }
        : col,
  );
  const filters = columnFilters(schema, rows);
  const search = query.search?.trim().toLowerCase();
  const found = rows.filter(
    (r) =>
      !search ||
      schema.some((c) =>
        String(c.value(r) ?? "")
          .toLowerCase()
          .includes(search),
      ),
  );
  function matching(q: Query) {
    return found.filter((r) => filters.matches(r, q));
  }
  const scope = matching({ ...query, state: "" });
  const results = scope.filter((r) => !query.state || r.state === query.state);
  function change(q: Query): void {
    setQuery(q);
    model.first();
  }
  function actions(r: T) {
    const next = action(r, setEdit, change);
    return (
      <>
        <button type="button" onClick={() => select(r.id)}>
          详情
        </button>
        <button type="button" onClick={next.run}>
          {next.label}
        </button>
      </>
    );
  }
  const model = useDataTable<T>({
    rows: results,
    columns: schema,
    keyOf: (r) => r.id,
    rowActions: actions,
  });
  const index = model.results.findIndex((r) => r.id === selected);
  const current = model.results[index];
  const peers = facet ? matching({ ...query, [facet.id]: "" }) : [];
  // 各维度独立重算，切换分类时保留搜索和其他列的条件。
  const context: Scope<T> = {
    rows: results,
    query,
    change,
    without: (...keys) =>
      matching(
        Object.fromEntries(
          Object.entries(query).filter(([key]) => !keys.includes(key)),
        ),
      ),
  };
  return (
    <article ref={root} className={"biz biz-" + view}>
      <header className="biz-head">
        <div>
          {facet && (
            <button
              className="biz-toggle"
              aria-controls={panel}
              aria-expanded={facets}
              aria-label={(facets ? "收起" : "展开") + facet.title}
              onClick={() => toggle(!facets)}
            >
              <Toggle size={16} />
              {narrow && <span>分类</span>}
            </button>
          )}
          <h2 className="kit-with-help">
            {title}
            <HelpTip label={title} text={help} />
          </h2>
        </div>
        <MetricFilter
          label={title + "状态"}
          value={query.state || ""}
          onChange={(state) => change({ ...query, state })}
          items={[
            { key: "", label: "全部", count: scope.length },
            ...Object.entries(tones).map(([key, tone]) => ({
              key,
              label: key,
              tone,
              count: scope.filter((r) => r.state === key).length,
            })),
          ]}
        />
      </header>
      {overview?.(context)}
      <div className="biz-layout">
        {facet && (
          <section className="biz-facet" id={panel} hidden={!facets}>
            <h3>{facet.title}</h3>
            <FacetFilter
              label={facet.title}
              value={query[facet.id] || ""}
              onChange={(value) =>
                change({
                  ...query,
                  [facet.id]: value === query[facet.id] ? "" : value,
                })
              }
              items={facet.options.map((key) => ({
                key,
                label: key,
                count: peers.filter((r) => facet.value(r) === key).length,
              }))}
            />
            {rail?.(context)}
          </section>
        )}
        <div className="biz-list">
          <QueryBar
            onColumns={workspace ? () => showList(true) : undefined}
            primaryActions={
              workspace && (
                <button
                  className="qb-tool work-mode"
                  aria-pressed={listMode}
                  onClick={() => showList(!listMode)}
                >
                  <Table2 size={15} />
                  <span>{listMode ? workspace.label : "明细表"}</span>
                </button>
              )
            }
            title={title}
            viewKey={view}
            searchLabel={"搜索" + entity}
            placeholder={columns
              .slice(0, 3)
              .map((c) => c.label)
              .join("、")}
            model={model}
            quickFilters={quickFilters?.(query, change)}
            fields={filters.fields}
            query={query}
            onChange={setQuery}
            onCreate={create || customCreate ? () => add(true) : undefined}
          />
          <DataTable
            label={title}
            empty={
              <div className="work-empty">
                没有匹配的{entity}
                {Object.values(query).some(Boolean) && (
                  <button onClick={() => change({})}>重置查询</button>
                )}
              </div>
            }
            desktop={
              workspace && !listMode
                ? (items) =>
                    workspace.render({
                      rows: items,
                      open: (r) => select(r.id),
                      actions,
                    })
                : undefined
            }
            model={model}
            onOpen={(r) => select(r.id)}
            compact={(r) => (
              <div className="biz-row">
                <button
                  type="button"
                  className="biz-link"
                  onClick={() => select(r.id)}
                >
                  {r.name}
                </button>
                {state(r)}
                <div>{compact(r)}</div>
                <div className="biz-actions">{actions(r)}</div>
              </div>
            )}
          />
        </div>
      </div>
      {children}
      {adding &&
        customCreate?.((saved) => {
          if (saved) {
            change({});
            model.table.setSorting([]);
          }
          add(false);
        })}
      {adding && create && (
        <CreatePage
          title={"新增" + entity}
          columns={columns}
          source={rows}
          onCancel={() => add(false)}
          onSave={(data) => {
            create(data);
            change({});
            model.table.setSorting([]);
            add(false);
          }}
        />
      )}
      {edit && (
        <CreatePage
          title={edit.title}
          help={edit.help}
          submitLabel={edit.submit}
          source={[{}]}
          columns={Object.entries(edit.fields).map(([id, spec]) => ({
            id,
            label: spec.label,
            create: spec,
            value: () => undefined,
          }))}
          onCancel={() => setEdit(undefined)}
          onSave={(data) => {
            edit.save(data);
            setEdit(undefined);
          }}
        />
      )}
      {current && (
        <DetailDrawer
          title={entity + "详情"}
          unit="条"
          count={results.length}
          index={index}
          onMove={(n) => select(model.results[n].id)}
          onDismiss={() => select(undefined)}
          facts={schema.map((c) => ({
            label: c.label,
            value: c.id === "state" ? state(current) : c.value(current),
          }))}
        >
          {detail?.(current)}
        </DetailDrawer>
      )}
    </article>
  );
}

export function field<T>(
  id: keyof T & string,
  label: string,
  options: Partial<DataColumn<T>> = {},
): DataColumn<T> {
  return {
    id,
    label,
    value: (r) => {
      const v = r[id];
      return typeof v === "string" || typeof v === "number" ? v : undefined;
    },
    create: false,
    ...options,
  };
}
