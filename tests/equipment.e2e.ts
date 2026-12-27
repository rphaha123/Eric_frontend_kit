import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("业务示例").selectOption("equipment");
});
test("交叉筛选保留同维度的选项，详情按结果集切换", async ({ page }) => {
  const rows = page.locator(".equipment tbody tr");
  await expect(rows).toHaveCount(9);
  await page.locator(".kit-metrics").getByText("高负载").click();
  await expect(rows).toHaveCount(2);
  await page.locator(".kit-facets").getByText("苏州").click();
  await expect(page.locator(".kit-metrics button").first()).toContainText("3");
  await expect(page.locator(".kit-facets")).toContainText("100%");
  await rows.first().click();
  const drawer = page.getByRole("dialog", { name: "设备详情" });
  await expect(drawer).toContainText("冷链监测终端");
  await drawer.getByText("下一台").click();
  await expect(drawer).toContainText("质检工作站");
  await page.keyboard.press("Escape");
  await expect(rows.first().locator("button")).toBeFocused();
  await page.getByLabel("业务示例").selectOption("orders");
  await page.getByLabel("业务示例").selectOption("equipment");
  await expect(rows).toHaveCount(2);
});
test("零值、未上报和没有匹配项可区分", async ({ page }) => {
  const input = page.getByLabel("搜索设备");
  await input.fill("环境");
  await expect(page.locator(".equipment tbody tr")).toContainText("0%");
  await input.fill("仓储");
  await expect(page.locator(".equipment tbody tr")).toContainText("—");
  await input.fill("无匹配");
  await expect(page.locator(".eq-empty")).toBeVisible();
  await expect(page.locator(".kit-facets")).not.toContainText("NaN");
  await page.getByText("清空条件").click();
  await expect(page.locator(".equipment tbody tr")).toHaveCount(9);
});
test("窄屏明细不溢出", async ({ page }) => {
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.locator(".equipment")).toBeVisible();
    expect(
      await page
        .locator(".equipment")
        .evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeLessThanOrEqual(1);
  }
});
test("键盘打开深色设备详情，时间线区分离线与未上报", async ({ page }) => {
  await page.getByRole("button", { name: "深色" }).click();
  await page.locator(".kit-metrics").getByText("离线").click();
  const row = page.locator(".equipment tbody .eq-name");
  await row.focus();
  await page.keyboard.press("Enter");
  const drawer = page.getByRole("dialog", { name: "设备详情" });
  await expect(drawer).toHaveCSS("background-color", "rgb(15, 23, 42)");
  await expect(drawer).toContainText("未收到数据");
  await expect(drawer.getByText("下一台")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(row).toBeFocused();
});
