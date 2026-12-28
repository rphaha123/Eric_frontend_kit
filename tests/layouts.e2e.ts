import { test, expect } from "@playwright/test";
test("浏览、收藏、对比和返回焦点", async ({ page }) => {
  await page.goto("/?example=layouts");
  const root = page.locator(".lx");
  await expect(root.locator("[data-choice]")).toHaveCount(15);
  await root.getByLabel("收藏服务拓扑").click();
  await root.getByLabel("收藏配额分配").click();
  await page.reload();
  await root.getByRole("button", { name: "对比", exact: true }).click();
  await expect(root.getByLabel("对比布局1")).toHaveValue("1");
  await expect(root.getByLabel("对比布局2")).toHaveValue("14");
  await root.getByLabel("对比布局1").selectOption("6");
  await root.getByText("放大").first().click();
  await root.locator('[data-cell="114"]').press("ArrowUp");
  await expect(root.locator('[data-cell="90"]')).toBeFocused();
  await root.getByText("全部布局").click();
  await expect(root.locator('[data-choice="6"]')).toBeFocused();
  await root.getByText("已收藏 2").click();
  await expect(root.locator("[data-choice]")).toHaveCount(2);
  await root.getByLabel("收藏服务拓扑").click();
  await root.getByLabel("收藏配额分配").click();
  await expect(root.getByText("浏览全部")).toBeVisible();
});
test("十五种布局各自响应操作，缩略图不参与焦点巡游", async ({ page }) => {
  await page.goto("/?example=layouts");
  const root = page.locator(".lx");
  await root.locator('[data-choice="0"]').click();
  const view = root.locator(".lx-scene");
  const next = () => root.getByLabel("下一个布局").click();
  await view.getByLabel("推进华东仓补货").click();
  await expect(view.getByLabel("退回华东仓补货")).toBeVisible();
  await next();
  await view.getByText("接入网关").click();
  await expect(view).toContainText("8 ms");
  await next();
  await view.getByText("新客数").click();
  await expect(view).toContainText("53");
  await next();
  await view.getByRole("button", { name: /需求评审/ }).click();
  await expect(view).toContainText("3 月 1 日");
  await next();
  await view.getByRole("button", { name: /数据库/ }).click();
  await expect(view).toContainText("25,600");
  await next();
  await view.getByText("通过", { exact: true }).click();
  await expect(view).toContainText("已通过");
  await next();
  await view.getByLabel(/周一0时/).click();
  await expect(view).toContainText("周一 · 0 时");
  await next();
  await view.getByText("财务中心").click();
  await expect(view).toContainText("资金管理");
  await next();
  await view.getByText("模拟完成灰度验证").click();
  await expect(view).toContainText("灰度实例健康");
  await next();
  await view.getByText("清空库位").click();
  await expect(view).toContainText("入库 20 件");
  await next();
  await view.getByText("仅看变化").click();
  await expect(view.getByText("防护基线")).toHaveCount(0);
  await next();
  await view.getByRole("button", { name: /直接访问/ }).click();
  await expect(view).toContainText("直接访问流向");
  await next();
  await view.getByText("财务复核").click();
  await expect(view).toContainText("13:00");
  await next();
  await view.getByText("自然搜索").click();
  await expect(view).toContainText("10,800");
  await next();
  await view.getByLabel("增加搜索营销").click();
  await expect(view).toContainText("3 万");
});
test("触屏窄屏可切换所有布局并保留收藏", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 320, height: 780 },
  });
  try {
    await page.goto("/?example=layouts&layout=1");
    const root = page.locator(".lx");
    await root.getByLabel("收藏泳道看板").tap();
    for (let i = 0; i < 15; i++) {
      await expect(root.locator(".lx-scene")).toBeVisible();
      expect(await root.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
      await root.getByLabel("下一个布局").tap();
    }
    await expect(root.getByLabel("收藏泳道看板")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  } finally {
    await page.close();
  }
});
