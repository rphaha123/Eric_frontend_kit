import type { DataColumn } from "./data-table";

export type Query = Record<string, string>;
export type QueryField = { id: string; label: string } & (
  | { options: readonly string[] }
  | { type: "text" }
  | {
      type: "number" | "date";
      minField?: string;
      maxField?: string;
      group?: string;
    }
);
export type FilterSpec =
  | false
  | "text"
  | "number"
  | "date"
  | "select"
  | { options: readonly string[] }
  | { type: "date" | "number"; keys: [string, string] };

export function validDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  );
}

export function reversed(field: QueryField, query: Query) {
  if (!("maxField" in field && field.maxField)) return false;
  const a = query[field.id],
    b = query[field.maxField];
  return (
    !!a && !!b && (field.type === "number" ? Number(a) > Number(b) : a > b)
  );
}

// Infer from source records, never from a filtered page.
export function columnInput<T>(
  { value, filter }: DataColumn<T>,
  source: readonly T[],
): { options: readonly string[] } | { type: "text" | "number" | "date" } {
  const values =
    !filter || filter === "select"
      ? source.map(value).filter((v) => v !== undefined && v !== "")
      : [];
  const spec =
    filter ||
    (values.length && values.every((v) => typeof v === "number")
      ? "number"
      : values.length &&
          values.every((v) => typeof v === "string" && validDate(v))
        ? "date"
        : "text");

  if (spec === "select") return { options: [...new Set(values.map(String))] };
  if (typeof spec === "object")
    return "options" in spec ? spec : { type: spec.type };
  return { type: spec };
}

export function columnFilters<T>(
  columns: DataColumn<T>[],
  source: readonly T[],
) {
  const fields: QueryField[] = [];
  const checks: ((row: T, query: Query) => boolean)[] = [];
  for (const column of columns) {
    const { id, label, value, filter } = column;
    if (filter === false) continue;
    const input = columnInput(column, source);
    if ("options" in input) {
      fields.push({ id, label, options: input.options });
      checks.push((r, q) => !q[id] || String(value(r) ?? "") === q[id]);
    } else if (input.type === "text") {
      fields.push({ id, label, type: "text" });
      checks.push(
        (r, q) =>
          !q[id] ||
          String(value(r) ?? "")
            .toLowerCase()
            .includes(q[id].trim().toLowerCase()),
      );
    } else {
      const type = input.type;
      const [min, max] =
        typeof filter === "object" && "keys" in filter
          ? filter.keys
          : [id + ".min", id + ".max"];
      fields.push(
        {
          id: min,
          group: label,
          label:
            type === "date"
              ? label.replace(/日期$/, "") + "起始日期"
              : label + "下限",
          type,
          maxField: max,
        },
        {
          id: max,
          group: label,
          label:
            type === "date"
              ? label.replace(/日期$/, "") + "截止日期"
              : label + "上限",
          type,
          minField: min,
        },
      );
      checks.push((r, q) => {
        if (!q[min] && !q[max]) return true;
        const v = value(r);
        if (v === undefined || v === "") return false;
        if (type === "number")
          return (
            (!q[min] || Number(v) >= Number(q[min])) &&
            (!q[max] || Number(v) <= Number(q[max]))
          );
        return (
          validDate(String(v)) &&
          (!q[min] || String(v) >= q[min]) &&
          (!q[max] || String(v) <= q[max])
        );
      });
    }
  }
  return {
    fields,
    matches: (row: T, query: Query) =>
      checks.every((check) => check(row, query)),
  };
}
