import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/?example=templates");
});
test("首条命中、遮挡检测、停用与撤销", async ({ page }) => {
  const t = page.locator(".pt"),
    flow = t.getByLabel("流量模拟", { exact: true });
  await t.getByLabel("按规则试算").selectOption("3");
  await expect(flow).toContainText("命中 #4");
  await t.getByLabel("上移禁止直连数据库").click();
  await expect(flow).toContainText("拒绝访问");
  await expect(t.getByText("已被第 4 条规则覆盖")).toBeVisible();
  await t.getByRole("switch", { name: "禁止直连数据库" }).click();
  await expect(flow).toContainText("命中 #5");
  await t.getByLabel("撤销全部更改").click();
  await expect(flow).toContainText("命中 #4");
  await t.getByLabel("模拟源区域").selectOption("研发区");
  await t.getByLabel("模拟目的区域").selectOption("办公区");
  await expect(flow).toContainText("默认拒绝");
});
test("在规则前插入例外、核对访问变化并保存到审计", async ({ page }) => {
  const t = page.locator(".pt"),
    d = t.getByRole("dialog");
  await t.getByText("新增规则").click();
  await d.getByLabel("规则名称").fill("暂停门户");
  await expect(d).toContainText("已被第 2 条规则覆盖");
  await d.getByLabel("插入位置").selectOption("0");
  await expect(d).toContainText("新增拒绝 1");
  await d.locator("summary").click();
  await expect(d.locator("details")).toContainText("办公区 → 业务区");
  await d.getByText("应用到草稿").click();
  await expect(t.locator(".pt-route")).toContainText("拒绝访问");
  await t.getByText("保存模板").click();
  await expect(t.locator(".pt-version")).toHaveText("v2");
  await page.getByLabel("业务示例").selectOption("audit");
  await expect(page.locator(".biz-audit tbody tr").first()).toContainText(
    "保存策略模板",
  );
});
test("窄屏复制内置模板后编辑副本，原模板保持只读", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const t = page.locator(".pt"),
    d = t.getByRole("dialog");
  await t.getByLabel("选择模板").selectOption({ label: "最小权限" });
  await expect(t.getByText("新增规则")).toHaveCount(0);
  await t.getByText("复制模板").click();
  await d.getByText("确认创建").click();
  await t.getByLabel("编辑访问业务门户").click();
  await d.getByRole("radio", { name: "拒绝" }).check();
  await d.getByText("应用到草稿").click();
  await expect(t.locator(".pt-route")).toContainText("拒绝访问");
  await t.getByLabel("选择模板").selectOption({ label: "最小权限" });
  await expect(t.locator(".pt-route")).toContainText("允许访问");
  expect(await t.evaluate((x) => x.scrollWidth - x.clientWidth)).toBe(0);
});
