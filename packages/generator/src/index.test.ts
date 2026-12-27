import { expect, test } from "vitest";
import { generate } from "./index";
const base = { version: 1, preset: "erp" };
test.each(["erp", "saas", "mes"])("stable output for %s", (preset) => {
  const input = { ...base, preset };
  expect(generate(input)).toEqual(generate(input));
});
test.each([
  { minSize: 14, bodySize: 13 },
  { density: "tiny" },
  { preset: "other" },
  { version: 2 },
  { primary: "red" },
  { typo: 1 },
])("reject invalid %j", (options) => {
  expect(() => generate({ ...base, ...options })).toThrow();
});
test("overrides propagate to every asset", () => {
  const files = generate({
    ...base,
    minSize: 14,
    primary: "#ffff00",
    density: "comfortable",
    pageTitle: 28,
  });
  expect(JSON.parse(files["design-contract.json"])).toMatchObject({
    minSize: 14,
    layout: { row: 52 },
    pageTitle: 28,
  });
  expect(files["tokens.css"]).toContain("--afk-small: 14px");
  expect(files["tokens.css"]).toContain("--primary-foreground: #000000");
  expect(files["AGENTS.md"]).toContain("至少 14px");
  expect(files["AGENTS.md"]).toContain("HelpTip");
  expect(files["AGENTS.md"]).toContain(
    "新增等常用操作靠左，搜索、筛选和更多操作靠右",
  );
});
test.each([
  { bodySize: 16, sectionTitle: 14 },
  { sectionTitle: 20, pageTitle: 18 },
  { mode: "auto" },
  { radius: 7 },
])("reject inconsistent theme %j", (options) => {
  expect(() => generate({ ...base, ...options })).toThrow();
});
test("system theme is exported to the project and agent rules", () => {
  const assets = generate({
    ...base,
    mode: "system",
    radius: 8,
    sectionTitle: 18,
  });
  expect(assets["tokens.css"]).toContain("--afk-mode: light dark");
  expect(assets["tokens.css"]).toContain("--radius: 8px");
  expect(assets["AGENTS.md"]).toContain("system");
});
