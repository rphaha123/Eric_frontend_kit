import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("切换主题、字号和密度时保留筛选", async ({ page }) => {
  await page.goto("/");
  const orders = page.locator(".orders");
  const btn = orders.locator("[data-slot=button]");
  await btn.click();
  await page.getByRole("button", { name: "深色" }).click();
  await expect(orders).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await page.getByLabel("最小字号").selectOption("14");
  await page.getByLabel("正文字号").selectOption("16");
  await page.getByLabel("页面标题").selectOption("24");
  await page.getByLabel("圆角").selectOption("8");
  await page.getByRole("button", { name: "宽松" }).click();
  await expect(orders.locator("footer")).toHaveCSS("font-size", "14px");
  await expect(orders.locator("h2")).toHaveCSS("font-size", "24px");
  await expect(btn).toHaveCSS("font-size", "16px");
  await expect(btn).toHaveCSS("border-radius", "8px");
  await expect(btn).toHaveCSS("min-height", "40px");
  await expect(orders.locator("tbody tr")).toHaveCount(3);
  await page.getByRole("button", { name: "跟随系统" }).click();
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
  await page.getByText("导出配置").click();
  expect(
    JSON.parse(await readFile(await (await download).path(), "utf8")),
  ).toEqual(JSON.parse(await readFile("examples/erp.json", "utf8")));
});
test("从明细切换到生成内容再返回，查询和排序仍生效", async ({ page }) => {
  await page.goto("/");
  const rows = page.locator("tbody tr");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(rows.first()).toContainText("PO-24012");
  await page.getByRole("button", { name: "金额（元）" }).click();
  await expect(rows.first()).toContainText("3,600.00");
  await page.getByLabel("搜索订单").fill("江南");
  await expect(rows).toHaveCount(2);
  await page.getByLabel("圆角").selectOption("8");
  await page.getByRole("button", { name: "设计变量" }).click();
  await expect(page.locator("pre")).toContainText("--radius: 8px");
  await page.getByRole("button", { name: "配置源码" }).click();
  await expect(page.locator("pre")).toContainText('"radius": 8');
  await page.getByRole("button", { name: "页面预览" }).click();
  await expect(rows).toHaveCount(2);
  await page.getByLabel("搜索订单").fill("无匹配订单");
  await page.getByRole("button", { name: "清空筛选" }).click();
  await expect(rows).toHaveCount(6);
});
test("工作台导航与工具栏不重叠，窄屏可逐笔核对订单", async ({ page }) => {
  await page.goto("/");
  for (const width of [1366, 1440, 1920, 390]) {
    await page.setViewportSize({ width, height: 768 });
    const nav = await page.locator(".mast nav").boundingBox();
    const tools = await page.locator(".tools").boundingBox();
    expect(nav!.y + nav!.height).toBeLessThanOrEqual(tools!.y);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
  await page.getByLabel("专注模式", { exact: true }).click();
  await expect(page.locator(".mast")).toBeHidden();
  const first = page.locator(".order-list details").first();
  await expect(first).toBeVisible();
  await expect(first).toContainText("12,480.00");
  await first.locator("summary").click();
  await expect(first.locator("p")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".mast")).toBeVisible();
});
test("按筛选结果汇总，撤销重做不改变查询", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("搜索订单").fill("江南");
  const metrics = page.locator(".metrics");
  await expect(metrics).toContainText("25,360.00");
  await page.getByRole("button", { name: "只看待审核" }).click();
  await expect(metrics).toContainText("12,480.00");
  await page.getByRole("button", { name: "宽松" }).click();
  await page.getByRole("button", { name: "撤销" }).click();
  await expect(page.getByRole("button", { name: "紧凑" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "重做" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("搜索订单").fill("无结果");
  await expect(metrics.locator("strong").first()).toHaveText("0.00");
});
test("手机配置面板关闭后焦点回到触发按钮", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const open = page.getByRole("button", { name: "项目配置" });
  await open.click();
  await page.getByRole("button", { name: "深色" }).click();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await expect(page.locator(".orders")).toHaveCSS(
    "background-color",
    "rgb(15, 23, 42)",
  );
});
test("桌面按高度调整每页笔数", async ({ page }) => {
  await page.goto("/");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.locator("tbody tr")).toHaveCount(10);
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(page.locator("tbody tr")).toHaveCount(6);
});
