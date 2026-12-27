import { test, expect } from "vitest";
import { resolve } from "./index";
test.each([
  ["#000000", "#ffffff", 21],
  ["#FFFFFF", "#000000", 21],
  ["#777777", "#000000", 4.69],
])("contrast for %s", (primary, foreground, ratio) => {
  const c = resolve({ version: 1, preset: "erp", primary });
  expect(c.primaryTextContrast).toBe(ratio);
  expect(c.tokens["--primary-foreground"]).toBe(foreground);
});
test("invalid primary cannot reach the contrast calculation", () => {
  expect(() =>
    resolve({ version: 1, preset: "erp", primary: "#abcd" }),
  ).toThrow();
});
test("旧配置默认使用轻盈无衬线，字重和字体独立解析", () => {
  const base = { version: 1, preset: "erp" };
  const defaults = resolve(base).tokens;
  expect(defaults["--afk-font"]).toContain("Noto Sans SC");
  expect(defaults["--afk-weight"]).toBe("360");
  const custom = resolve({
    ...base,
    fontFamily: "serif",
    fontWeight: "strong",
  }).tokens;
  expect(custom["--afk-font"]).toContain("Noto Serif SC");
  expect(custom["--afk-heading"]).toBe("630");
  expect(
    resolve({ ...base, fontFamily: "system" }).tokens["--afk-font"],
  ).toContain("system-ui");
});
test.each([
  { fontFamily: "url(bad)" },
  { fontWeight: "900" },
  { fontWeight: 300 },
])("拒绝无效字形配置 %j", (value) => {
  expect(() => resolve({ version: 1, preset: "erp", ...value })).toThrow();
});
