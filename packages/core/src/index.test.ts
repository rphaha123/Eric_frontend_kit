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
