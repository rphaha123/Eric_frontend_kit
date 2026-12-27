import { expect, test } from "vitest";
import {
  columnFilters,
  validDate,
  reversed,
} from "../packages/ui/src/column-filters";
const rows = [
  { name: "Ab01", date: "2024-02-29", load: 0 },
  { name: "B", date: "2024-03-01", load: undefined },
];
const { fields, matches } = columnFilters<(typeof rows)[number]>(
  [
    { id: "name", label: "名称", value: (r) => r.name },
    { id: "day", label: "日期", value: (r) => r.date },
    { id: "load", label: "负载", value: (r) => r.load },
    { id: "hidden", label: "操作", value: (r) => r.name, filter: false },
  ],
  rows,
);
test("自动推断列类型并跳过禁用列", () => {
  expect(fields.map((f) => ("type" in f ? f.type : "select"))).toEqual([
    "text",
    "date",
    "date",
    "number",
    "number",
  ]);
  expect(validDate("2025-02-29")).toBe(false);
});
test("文本忽略大小写，区间含边界，未上报不计为零", () => {
  expect(
    matches(rows[0], {
      name: " ab ",
      "day.min": "2024-02-29",
      "day.max": "2024-02-29",
      "load.max": "0",
    }),
  ).toBe(true);
  expect(matches(rows[1], { "load.max": "0" })).toBe(false);
  expect(reversed(fields[3], { "load.min": "10", "load.max": "2" })).toBe(true);
  expect(
    reversed(fields[1], { "day.min": "2024-03-01", "day.max": "2024-02-29" }),
  ).toBe(true);
});
