import { HelpTip } from "./help-tip";
import { useEffect, useState, type ReactNode } from "react";
import {
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
  type SortingState,
  type VisibilityState,
  type Column,
  type ColumnDef,
  type Table,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
} from "lucide-react";

const collator = new Intl.Collator("zh-CN", {
  numeric: true,
  sensitivity: "base",
});

export type DataColumn<T> = {
  id: string;
  label: string;
  help?: string;
  minWidth?: number;
  value: (item: T) => string | number | undefined;
  cell?: (item: T) => ReactNode;
  align?: "right" | "left";
  locked?: boolean;
  sortable?: boolean;
  create?: false | import("./create-page").CreateField;
  filter?: import("./column-filters").FilterSpec;
};
export type TableFreeze = { header: boolean; left: boolean; right: boolean };
export function useDataTable<T>({
  rows,
  columns,
  keyOf,
  pageSize = 10,
  rowActions,
  initialFreeze,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  keyOf: (item: T) => string;
  pageSize?: number;
  rowActions?: (item: T) => ReactNode;
  initialFreeze?: Partial<TableFreeze>;
}) {
  const defaults: TableFreeze = {
    header: true,
    left: true,
    right: !!rowActions,
    ...initialFreeze,
  };
  const [freeze, setFreeze] = useState(defaults);
  const [sorting, setSorting] = useState<SortingState>([]);
  const [visibility, setVisibility] = useState<VisibilityState>({});
  const [size, resize] = useState(0);
  const [offset, setOffset] = useState(0);
  const limit = Math.max(1, size || pageSize);
  const pageIndex = Math.floor(
    Math.min(offset, Math.max(0, rows.length - 1)) / limit,
  );
  const first = () => setOffset(0);
  const table = useReactTable<T>({
    data: rows,
    getRowId: keyOf,
    columns: columns.map<ColumnDef<T>>((c, index) => ({
      id: c.id,
      header: c.label,
      accessorFn: c.value,
      enableHiding: index !== 0 && !c.locked,
      enableSorting: c.sortable !== false,
      sortDescFirst: false,
      sortUndefined: "last",
      sortingFn: (left, right, id) => {
        const a = left.getValue<string | number>(id),
          b = right.getValue<string | number>(id);
        return typeof a === "number" && typeof b === "number"
          ? a - b
          : collator.compare(String(a), String(b));
      },
    })),
    state: {
      sorting,
      columnVisibility: visibility,
      pagination: { pageIndex, pageSize: limit },
    },
    autoResetPageIndex: false,
    enableMultiSort: false,
    onSortingChange: (next) => {
      setSorting(next);
      first();
    },
    onColumnVisibilityChange: setVisibility,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });
  return {
    table,
    columns,
    rowActions,
    freeze,
    setFreeze,
    defaults,
    first,
    size,
    setSize: (n: number) => {
      resize(n);
      first();
    },
    go: (index: number) => setOffset(index * limit),
    results: table.getSortedRowModel().rows.map((row) => row.original),
  };
}
export type DataModel<T> = ReturnType<typeof useDataTable<T>>;
function SortLabel<T>({ column }: { column: Column<T> }) {
  const dir = column.getIsSorted();
  const Icon =
    dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;
  const label = String(column.columnDef.header);
  return column.getCanSort() ? (
    <button
      type="button"
      className="dt-sort"
      onClick={column.getToggleSortingHandler()}
    >
      {label}
      <Icon size={13} />
    </button>
  ) : (
    label
  );
}
export function DataTable<T>({
  model,
  label,
  compact,
  desktop,
  empty,
  onOpen,
  loading = false,
  error,
}: {
  model: DataModel<T>;
  label: string;
  compact?: (item: T) => ReactNode;
  desktop?: (rows: T[]) => ReactNode;
  empty?: ReactNode;
  loading?: boolean;
  error?: ReactNode;
  onOpen?: (item: T) => void;
}) {
  const { table, columns, rowActions, freeze, go, size, setSize, results } =
    model;
  const { pageIndex, pageSize } = table.getState().pagination;
  const pages = table.getPageCount();
  const rows = table.getRowModel().rows;
  const start = pageIndex * pageSize;
  const visible = columns.filter((c) => table.getColumn(c.id)?.getIsVisible());
  const sort = table.getState().sorting[0];
  const startPage = Math.max(0, Math.min(pages - 3, pageIndex - 1));
  return (
    <div
      className="dt"
      data-freeze-header={freeze.header}
      data-freeze-left={freeze.left}
      data-freeze-right={freeze.right}
      data-compact={!!compact}
      aria-busy={loading}
    >
      {loading ? (
        <div className="dt-notice" role="status">
          数据加载中…
        </div>
      ) : (
        error && (
          <div className="dt-notice" role="alert">
            {error}
          </div>
        )
      )}
      <div
        className="dt-scroll"
        onFocus={({ currentTarget: viewport, target }) => {
          if (!target.matches(":focus-visible")) return;
          const cell = target.closest("th, td");
          const row = cell?.parentElement;
          if (
            !row ||
            (freeze.left && cell === row.firstElementChild) ||
            (freeze.right && cell === row.lastElementChild)
          )
            return;
          // Native focus scrolling can leave controls partly behind sticky cells.
          const bounds = viewport.getBoundingClientRect();
          const left = freeze.left
            ? row.firstElementChild!.getBoundingClientRect().right
            : bounds.left;
          const right = freeze.right
            ? row.lastElementChild!.getBoundingClientRect().left
            : bounds.left + viewport.clientWidth;
          const control = target.getBoundingClientRect();
          const margin = 4;
          if (control.left < left + margin)
            viewport.scrollLeft += control.left - left - margin;
          else if (control.right > right - margin)
            viewport.scrollLeft += control.right - right + margin;
        }}
        tabIndex={0}
        role="region"
        aria-label={label + "表格区域"}
      >
        {desktop ? (
          rows.length ? (
            desktop(rows.map((row) => row.original))
          ) : null
        ) : (
          <table aria-label={label}>
            <thead>
              <tr>
                {visible.map((c) => {
                  const col = table.getColumn(c.id)!;
                  const dir = col.getIsSorted();
                  return (
                    <th
                      scope="col"
                      key={c.id}
                      style={{ minWidth: c.minWidth }}
                      data-align={c.align}
                      aria-sort={
                        dir === "asc"
                          ? "ascending"
                          : dir === "desc"
                            ? "descending"
                            : undefined
                      }
                    >
                      <span className="kit-with-help">
                        <SortLabel column={col} />
                        {c.help && <HelpTip label={c.label} text={c.help} />}
                      </span>
                    </th>
                  );
                })}
                {rowActions && (
                  <th className="dt-actions" scope="col">
                    操作
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  data-open={!!onOpen}
                  onClick={
                    onOpen
                      ? (e) => {
                          if (
                            (e.target as HTMLElement).closest(
                              "button,input,select,a,textarea,label,.dt-actions",
                            ) ||
                            window.getSelection()?.toString()
                          )
                            return;
                          e.currentTarget
                            .querySelector<HTMLElement>("button")
                            ?.focus();
                          onOpen(row.original);
                        }
                      : undefined
                  }
                >
                  {visible.map((c) => (
                    <td key={c.id} data-align={c.align}>
                      {c.cell
                        ? c.cell(row.original)
                        : (c.value(row.original) ?? "—")}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="dt-actions">
                      <div>{rowActions(row.original)}</div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {compact && (
        <div className="dt-compact">
          <label>
            排序
            <select
              value={sort ? sort.id + ":" + (sort.desc ? "desc" : "asc") : ""}
              onChange={(e) => {
                const v = e.target.value;
                table.setSorting(
                  v
                    ? [
                        {
                          id: v.slice(0, v.lastIndexOf(":")),
                          desc: v.endsWith(":desc"),
                        },
                      ]
                    : [],
                );
              }}
            >
              <option value="">默认顺序</option>
              {visible
                .filter((c) => c.sortable !== false)
                .map((c) => (
                  <optgroup key={c.id} label={c.label}>
                    <option value={c.id + ":asc"}>{c.label} ↑</option>
                    <option value={c.id + ":desc"}>{c.label} ↓</option>
                  </optgroup>
                ))}
            </select>
          </label>
          {rows.map((r) => (
            <div key={r.id}>{compact(r.original)}</div>
          ))}
        </div>
      )}
      {!rows.length && !loading && !error && (
        <div className="dt-empty">
          <PackageOpen size={22} />
          {empty ?? "没有匹配的记录"}
        </div>
      )}
      <footer className="dt-footer" hidden={!rows.length}>
        <span aria-live="polite">
          {results.length ? `${start + 1}–${start + rows.length} / ` : ""}
          {results.length} 条
        </span>
        <select
          aria-label="每页条数"
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        >
          <option value={0}>自动</option>
          {[5, 10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} 条/页
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="上一页"
          disabled={!pageIndex}
          onClick={() => go(pageIndex - 1)}
        >
          <ChevronLeft size={16} />
        </button>
        {Array.from(
          { length: Math.min(3, pages) },
          (_, i) => startPage + i,
        ).map((i) => (
          <button
            type="button"
            key={i}
            aria-current={pageIndex === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            {i + 1}
          </button>
        ))}
        <button
          type="button"
          aria-label="下一页"
          disabled={pageIndex + 1 >= pages}
          onClick={() => go(pageIndex + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </footer>
    </div>
  );
}
function quote(value: unknown) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[\s\uFEFF]*[=+@-]/.test(text))
    text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function exportCsv<T>(
  table: Table<T>,
  scope: "page" | "all",
  label: string,
) {
  const cols = table.getVisibleLeafColumns();
  const rows = (
    scope === "page" ? table.getRowModel() : table.getSortedRowModel()
  ).rows;
  downloadCsv(label + "-" + (scope === "page" ? "本页" : "全部匹配"), [
    cols.map((c) => c.columnDef.header),
    ...rows.map((r) => cols.map((c) => r.getValue(c.id))),
  ]);
}

export function downloadCsv(label: string, lines: unknown[][]) {
  const content = lines.map((row) => row.map(quote).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
  );
  a.download = label + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function RecordActions({
  id,
  onOpen,
}: {
  id: string;
  onOpen: () => void;
}) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 1800);
    return () => clearTimeout(timer);
  }, [message]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setMessage("已复制");
    } catch {
      setMessage("复制失败");
    }
  }
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={onOpen}>
        详情
      </button>
      <button
        type="button"
        className="dt-copy"
        aria-live="polite"
        onClick={copy}
      >
        {message || "复制编号"}
      </button>
    </>
  );
}
