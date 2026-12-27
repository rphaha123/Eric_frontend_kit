import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("组合条件重置分页，关闭筛选恢复键盘焦点，清除后恢复全部", async ({
  page,
}) => {
  await page.goto("/");
  const table = page.locator(".orders");
  const filters = table.getByRole("button", { name: "筛选", exact: true });
  await table.getByLabel("下一页").click();
  await filters.click();
  await table.getByLabel("采购员", { exact: true }).selectOption("陈明远");
  await table.getByLabel("起始日期").fill("2026-12-21");
  await table.getByLabel("截止日期").fill("2026-12-24");
  await expect(table.locator("tbody tr")).toHaveCount(2);
  await expect(table.locator(".metrics strong").first()).toHaveText(
    "16,080.00",
  );
  await page.keyboard.press("Escape");
  await expect(filters).toBeFocused();
  await table.getByText("清空条件").click();
  await expect(table.locator("tbody tr")).toHaveCount(6);
});
test("视图恢复筛选、排序、分页和列，不保存自由搜索词", async ({ page }) => {
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("每页条数").selectOption("5");
  await t.getByText("只看待审核").click();
  await t.getByRole("button", { name: "金额（元）", exact: true }).click();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "显示列" }).click();
  await expect(t.getByRole("checkbox", { name: "订单编号" })).toBeDisabled();
  await t.getByRole("checkbox", { name: "操作列" }).uncheck();
  await t.getByRole("checkbox", { name: "采购员" }).uncheck();
  await page.keyboard.press("Escape");
  await t.getByLabel("搜索订单").fill("江南");
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "常用视图" }).click();
  await t.getByText("保存当前视图").click();
  await page.reload();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "常用视图" }).click();
  await t.getByText("应用视图").click();
  await expect(t.locator("tbody tr")).toHaveCount(3);
  await expect(t.locator("tbody tr").first()).toContainText("3,600.00");
  await expect(t.getByRole("columnheader", { name: "采购员" })).toHaveCount(0);
  await expect(t.locator("tbody .dt-actions").first()).toHaveCSS(
    "position",
    "static",
  );
  await expect(t.getByLabel("每页条数")).toHaveValue("5");
  await expect(t.getByLabel("搜索订单")).toHaveValue("");
});
test("导出仅包含可见列，按当前排序区分本页与全部匹配", async ({ page }) => {
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "显示列" }).click();
  await t.getByRole("checkbox", { name: "采购员" }).uncheck();
  await page.keyboard.press("Escape");
  await t.getByRole("button", { name: "金额（元）", exact: true }).click();
  await t.getByLabel("更多操作").click();
  await t.getByRole("button", { name: "导出 CSV" }).click();
  for (const [name, n] of [
    ["导出本页", 6],
    ["全部匹配", 12],
  ] as const) {
    const result = page.waitForEvent("download");
    await t.getByText(name).click();
    const content = await readFile(await (await result).path(), "utf8");
    expect(content).not.toContain("采购员");
    expect(content).not.toContain("操作");
    expect(content.split("\r\n")).toHaveLength(n + 1);
    expect(content.split("\r\n")[1]).toContain("PO-24015");
  }
});
test("设备排序保持缺测在末尾，详情顺序匹配视图", async ({ page }) => {
  await page.goto("/?example=equipment");
  const t = page.locator(".equipment");
  await t.getByRole("button", { name: "CPU (%)", exact: true }).click();
  await expect(t.locator("tbody tr").first()).toContainText("环境监测终端");
  await t.getByRole("button", { name: "CPU (%)", exact: true }).click();
  await expect(t.locator("tbody tr").first()).toContainText("冷链监测终端");
  await expect(t.locator("tbody tr").last()).toContainText("仓储读码器");
  await t.locator(".eq-name").first().click();
  await t.getByText("下一台").click();
  await expect(t.getByRole("dialog")).toContainText("质检工作站");
});
test("窄屏可筛选和排序，切换桌面保留同一批记录", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const t = page.locator(".orders");
  await t.getByLabel("筛选", { exact: true }).click();
  await t.getByLabel("订单状态", { exact: true }).selectOption("待审核");
  await t.getByLabel("排序", { exact: false }).selectOption("amount:asc");
  await expect(t.locator("summary").first()).toContainText("3,600.00");
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(t.locator("tbody tr")).toHaveCount(3);
  await expect(t.locator("tbody tr").first()).toContainText("3,600.00");
});
