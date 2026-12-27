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
export function columnFilters<T>(
  columns: DataColumn<T>[],
  source: readonly T[],
) {
  const fields: QueryField[] = [];
  const checks: ((row: T, query: Query) => boolean)[] = [];
  for (const { id, label, value, filter } of columns) {
    if (filter === false) continue;
    const values =
      filter === undefined || filter === "select"
        ? source.map(value).filter((v) => v !== undefined && v !== "")
        : [];
    const spec =
      filter ??
      (values.length && values.every((v) => typeof v === "number")
        ? "number"
        : values.length &&
            values.every((v) => typeof v === "string" && validDate(v))
          ? "date"
          : "text");
    if (spec === "select" || (typeof spec === "object" && "options" in spec)) {
      fields.push({
        id,
        label,
        options:
          spec === "select" ? [...new Set(values.map(String))] : spec.options,
      });
      checks.push((r, q) => !q[id] || String(value(r) ?? "") === q[id]);
    } else if (spec === "text") {
      fields.push({ id, label, type: "text" });
      checks.push(
        (r, q) =>
          !q[id] ||
          String(value(r) ?? "")
            .toLowerCase()
            .includes(q[id].trim().toLowerCase()),
      );
    } else {
      const type = typeof spec === "object" ? spec.type : spec;
      const [min, max] =
        typeof spec === "object" ? spec.keys : [id + ".min", id + ".max"];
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
