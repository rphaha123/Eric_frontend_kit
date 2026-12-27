import { expect, test } from "vitest";
import { project } from "./project";
test("standalone project ships source and license without workspace dependencies", async () => {
  const input = { version: 1, preset: "saas", mode: "dark" };
  const files = await project(input);
  expect(files["package.json"]).not.toContain("workspace:");
  expect(files["src/orders.tsx"]).toContain('from "./button"');
  expect(files["LICENSE.shadcn.md"]).toContain("MIT License");
  expect(JSON.parse(files["frontend-kit.json"])).toEqual(input);
  expect(files["tokens.css"]).toContain("--afk-mode: dark");
});
