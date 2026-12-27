import { test, expect } from "vitest";
import { createStages } from "../packages/ui/src/create-page";
test("新增表单根据原始数据推断控件，跳过系统列并自动分步", () => {
  const stages = createStages(
    [
      { id: "id", label: "系统编号", value: () => 1, create: false },
      { id: "date", label: "日期", value: () => "2026-01-01" },
      { id: "number", label: "计数", value: () => 0 },
      { id: "kind", label: "种类", value: () => "甲", filter: "select" },
      ...Array.from({ length: 6 }, (_, i) => ({
        id: "name" + i,
        label: "名称",
        value: () => "文字",
      })),
    ],
    [{}],
  );
  expect(stages.map((s) => s.sections[0][1].length)).toEqual([8, 1]);
  expect(stages[0].sections[0][1].slice(0, 4)).toMatchObject([
    { type: "date" },
    { type: "number" },
    { options: ["甲"] },
    { type: "text" },
  ]);
});
