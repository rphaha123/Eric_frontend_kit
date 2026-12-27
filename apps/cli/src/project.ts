import { readFile } from "node:fs/promises";
import { generate } from "@afk/generator";
const source = (path: string) =>
  readFile(new URL("../../../" + path, import.meta.url), "utf8");
export async function project(input: unknown) {
  const assets = generate(input);
  const ui = JSON.parse(await source("packages/ui/package.json"));
  const { fontFamily } = JSON.parse(assets["design-contract.json"]);
  const fontPackage =
    fontFamily === "system"
      ? null
      : "@fontsource-variable/noto-" + fontFamily + "-sc";
  for (const name of Object.keys(ui.dependencies)) {
    if (name.startsWith("@fontsource-variable/") && name !== fontPackage)
      delete ui.dependencies[name];
  }
  const studio = JSON.parse(await source("apps/studio/package.json"));
  const root = JSON.parse(await source("package.json"));
  const { typescript, ...dev } = root.devDependencies;
  const devDependencies = {
    typescript,
    "@types/react": dev["@types/react"],
    "@types/react-dom": dev["@types/react-dom"],
    ...Object.fromEntries(
      ["vite", "@vitejs/plugin-react", "tailwindcss", "@tailwindcss/vite"].map(
        (name) => [name, studio.dependencies[name]],
      ),
    ),
  };
  const manifest = {
    name: "afk-project",
    private: true,
    type: "module",
    packageManager: root.packageManager,
    scripts: { dev: "vite", build: "tsc --noEmit && vite build" },
    dependencies: ui.dependencies,
    devDependencies,
  };
  return {
    ...assets,
    "package.json": JSON.stringify(manifest, null, 2) + "\n",
    "frontend-kit.json": JSON.stringify(input, null, 2) + "\n",
    "tsconfig.json":
      JSON.stringify(
        {
          compilerOptions: {
            target: "ES2022",
            module: "ESNext",
            moduleResolution: "Bundler",
            jsx: "react-jsx",
            strict: true,
            skipLibCheck: true,
          },
          include: ["src"],
        },
        null,
        2,
      ) + "\n",
    "vite.config.ts": await source("apps/studio/vite.config.ts"),
    "index.html": (await source("apps/studio/index.html")).replace(
      "Eric · 项目风格预览",
      "采购管理",
    ),
    "src/button.tsx": await source("packages/ui/src/button.tsx"),
    "src/help-tip.tsx": await source("packages/ui/src/help-tip.tsx"),
    "src/data-table.tsx": await source("packages/ui/src/data-table.tsx"),
    "src/query-bar.tsx": await source("packages/ui/src/query-bar.tsx"),
    "src/column-filters.ts": await source("packages/ui/src/column-filters.ts"),
    "src/create-dialog.tsx": await source("packages/ui/src/create-dialog.tsx"),
    "src/table.css": await source("packages/ui/src/table.css"),
    "src/records.tsx": await source("packages/ui/src/records.tsx"),
    "src/records.css": await source("packages/ui/src/records.css"),
    "src/equipment.tsx": await source("packages/ui/src/equipment.tsx"),
    "src/equipment.css": await source("packages/ui/src/equipment.css"),
    "src/orders.tsx": await source("packages/ui/src/orders.tsx"),
    "src/detail-drawer.tsx": await source("packages/ui/src/detail-drawer.tsx"),
    "src/detail-drawer.css": await source("packages/ui/src/detail-drawer.css"),
    "src/orders.css": await source("packages/ui/src/orders.css"),
    "LICENSE.shadcn.md": await source("packages/ui/LICENSE.shadcn.md"),
    "src/main.tsx": `import { createRoot } from "react-dom/client";
import { Orders } from "./orders";
import { Equipment } from "./equipment";
import "./style.css";

const example = new URLSearchParams(location.search).get("example");
if (example === "equipment") document.title = "设备台账";
createRoot(document.getElementById("root")!).render(example === "equipment" ? <Equipment /> : <Orders />);
`,
    ...(fontPackage
      ? {
          "public/OFL.txt": await source(
            "apps/studio/public/type/OFL-noto-" + fontFamily + "-sc.txt",
          ),
        }
      : {}),
    "src/style.css": `@import "tailwindcss";
${fontPackage ? '@import "' + fontPackage + '/index.css";' : ""}
@import "../tokens.css";
@import "./orders.css";
@import "./equipment.css";
body { padding: var(--afk-gap); background: var(--muted); }
`,
    ".gitignore": "node_modules/\ndist/\n.env*\n",
    "README.md":
      "# 采购管理示例\n\n使用 Node.js 22.12+ 和 pnpm 10。执行 pnpm install 后运行 pnpm dev，执行 pnpm build 检查类型并构建。请提交首次安装生成的 pnpm-lock.yaml。默认展示采购订单，在根地址后添加 ?example=equipment 查看设备台账。\n",
  };
}
