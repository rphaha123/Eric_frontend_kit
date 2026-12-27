import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("切换主题、字号和密度时保留筛选", async ({ page }) => {
  await page.goto("/");
  const orders = page.locator(".orders");
  const btn = orders.getByRole("button");
  await btn.click();
  await page.getByLabel("主题").selectOption("dark");
  await expect(orders).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await page.getByLabel("最小字号").selectOption("14");
  await page.getByLabel("正文字号").selectOption("16");
  await page.getByLabel("页面标题").selectOption("24");
  await page.getByLabel("圆角").selectOption("8");
  await page.getByLabel("信息密度").selectOption("comfortable");
  await expect(orders.locator("footer")).toHaveCSS("font-size", "14px");
  await expect(orders.locator("h2")).toHaveCSS("font-size", "24px");
  await expect(btn).toHaveCSS("font-size", "16px");
  await expect(btn).toHaveCSS("border-radius", "8px");
  await expect(btn).toHaveCSS("min-height", "40px");
  await expect(orders.locator("tbody tr")).toHaveCount(3);
  await page.getByLabel("主题").selectOption("system");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(orders).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(orders).toHaveCSS("background-color", "rgb(15, 23, 42)");
});
test("失败的导入和取消重置不丢失已导入配置", async ({ page }) => {
  await page.goto("/");
  const upload = page.getByLabel("导入配置");
  await upload.setInputFiles("examples/erp.json");
  await upload.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"version":2}'),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByText("重置", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("导出配置 ↓").click();
  expect(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
  ).toEqual(JSON.parse(await readFile("examples/erp.json", "utf8")));
});
