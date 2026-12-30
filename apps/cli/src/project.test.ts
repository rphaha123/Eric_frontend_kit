import { expect, test } from "vitest";
import { project } from "./project";
test("standalone project ships source and license without workspace dependencies", async () => {
  const input = { version: 1, preset: "saas", mode: "dark" };
  const files = await project(input);
  expect(files["package.json"]).not.toContain("workspace:");
  expect(files["src/query-bar.tsx"]).toContain('from "./button"');
  expect(files["src/create-page.tsx"]).toContain('from "./button"');
  expect(files["src/column-filters.ts"]).toContain("function columnFilters");
  for (const name of [
    "business-list.tsx",
    "daily-trend.tsx",
    "example-data.ts",
    "policy-templates.tsx",
    "policy-templates.css",
    "examples.tsx",
    "workspaces.tsx",
    "workspaces.css",
    "controls.tsx",
    "operations.tsx",
    "mss.tsx",
    "mss.css",
    "mss-model.ts",
    "mss-parts.tsx",
    "mss-objects.tsx",
    "mss-service.ts",
    "mss-desk.tsx",
    "mss-cases.tsx",
    "mss-service.css",
    "mss-cloud.tsx",
    "mss-directory.ts",
    "mss-fleet.tsx",
    "mss-defense.tsx",

    "layout-gallery.tsx",
    "layout-gallery.css",
    "layout-analysis.tsx",
    "layout-operations.tsx",
    "layout-planning.tsx",
    "layout-parts.tsx",

    "examples.css",
  ])
    expect(Object.keys(files)).toContain("src/" + name);
  expect(files["src/main.tsx"]).toContain("Operations");
  expect(files["LICENSE.shadcn.md"]).toContain("MIT License");
  expect(JSON.parse(files["frontend-kit.json"])).toEqual(input);
  expect(files["tokens.css"]).toContain("--afk-mode: dark");
});
test.each(["system", "serif", "sans"])(
  "项目只安装选定的字体 %s",
  async (fontFamily) => {
    const files = await project({ version: 1, preset: "erp", fontFamily });
    const fonts = Object.keys(
      JSON.parse(files["package.json"]).dependencies,
    ).filter((k) => k.startsWith("@fontsource"));
    expect(fonts).toEqual(
      fontFamily === "system"
        ? []
        : [`@fontsource-variable/noto-${fontFamily}-sc`],
    );
    if (fontFamily === "system")
      expect(files["src/style.css"]).not.toContain("@fontsource");
    else {
      expect(files["public/OFL.txt"]).toContain("SIL OPEN FONT LICENSE");
      expect(files["src/style.css"]).toContain(fonts[0]);
    }
  },
);
