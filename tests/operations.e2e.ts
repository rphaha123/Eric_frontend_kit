import { test, expect, type Page } from "@playwright/test";
async function open(page: Page, key: string) {
  await page.goto("/?example=" + key);
  const panel = page.locator(".biz-" + key);
  await expect(panel).toBeVisible();
  return panel;
}
test("租户新增、配额校验和跨模块审计", async ({ page }) => {
  const t = await open(page, "tenants");
  const dialog = t.getByRole("dialog");
  await t.locator("tbody").getByText("调配额").first().click();
  await dialog.getByLabel("席位上限").fill("1");
  await dialog.getByText("保存").click();
  await expect(dialog.getByRole("alert")).toContainText("最小值");
  await dialog.getByLabel("席位上限").fill("600");
  await dialog.getByText("保存").click();
  await expect(t.locator("tbody tr").first()).toContainText("600");
  await t.getByRole("button", { name: "新增", exact: true }).click();
  await dialog.getByLabel("租户名称").fill("远航科技");
  await dialog.getByLabel("管理员").fill("马宁");
  await dialog.getByLabel("套餐").selectOption("专业版");
  await dialog.getByLabel("地域").selectOption("杭州");
  await dialog.getByLabel("席位上限").fill("100");
  await dialog.getByText("保存").click();
  await expect(t.locator("tbody tr").first()).toContainText("远航科技");
  await page.getByLabel("业务示例").selectOption("policies");
  await page
    .locator(".biz-policies")
    .getByRole("button", { name: "新增", exact: true })
    .click();
  await expect(page.getByRole("checkbox", { name: /远航科技/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByLabel("业务示例").selectOption("audit");
  const log = page.locator(".biz-audit tbody");
  await expect(log.locator("tr").first()).toContainText("新增租户");
  await expect(log.locator("tr").nth(1)).toContainText("调整配额");
});
test("策略草稿选目标、确认下发、仅重试未回执租户", async ({ page }) => {
  const t = await open(page, "policies"),
    d = t.getByRole("dialog");
  await t.getByRole("button", { name: "新增", exact: true }).click();
  await d.getByLabel("策略名称").fill("归档检查");
  await d.getByLabel("策略类型").selectOption("文件留存");
  await d.getByLabel("执行参数").selectOption("保留 180 天");
  await expect(d.getByText("保存草稿")).toBeDisabled();
  await expect(d.getByRole("checkbox", { name: /已暂停/ })).toBeDisabled();
  await d.getByRole("checkbox").first().check();
  await d.getByText("保存草稿").click();
  const first = t.locator("tbody tr").first();
  await expect(first).toContainText("归档检查");
  await first.getByText("下发", { exact: true }).click();
  await expect(d).toContainText("保留 180 天");
  await d.getByRole("button", { name: /确认下发/ }).click();
  await expect(first).toContainText("已完成");
  await t
    .locator("tbody")
    .getByRole("button", { name: "重试" })
    .first()
    .click();
  await expect(d.locator(".biz-targets>div")).toHaveCount(1);
  await d.getByRole("button", { name: /确认下发/ }).click();
  await expect(t.locator("tbody tr").nth(1)).toContainText("已完成");
});
test("资产分类可收起，领用归还保留操作记录", async ({ page }) => {
  const t = await open(page, "assets"),
    d = t.getByRole("dialog");
  await t.locator(".kit-facets").getByText("服务器").click();
  await t.getByLabel("收起资产分类").click();
  await expect(t.locator("tbody tr")).toHaveCount(3);
  const row = t.locator("tbody tr").first();
  await row.getByText("领用").click();
  await d.getByLabel("保管人").fill("周晓");
  await d.getByText("确认领用").click();
  await expect(row).toContainText("周晓");
  await row.getByText("归还").click();
  await d.getByText("确认归还").click();
  await expect(row).toContainText("在库");
  await row.getByText("详情").click();
  await expect(d).toContainText("归还资产");
  await expect(d).toContainText("领用资产");
});
test("告警认领、结案和重开", async ({ page }) => {
  const t = await open(page, "alerts"),
    d = t.getByRole("dialog");
  const row = t.locator("tbody tr").first();
  await row.getByText("认领", { exact: true }).click();
  await d.getByText("确认认领").click();
  await expect(row).toContainText("处理中");
  await row.getByText("解决", { exact: true }).click();
  await d.getByLabel("处理结果").fill("已释放磁盘空间");
  await d.getByText("确认解决").click();
  await row.getByText("详情").click();
  await expect(d).toContainText("已释放磁盘空间");
  await page.keyboard.press("Escape");
  await row.getByText("重开").click();
  await d.getByLabel("重开原因").fill("再次告警");
  await d.getByText("确认重开").click();
  await expect(row).toContainText("待认领");
});
test("日志日期柱联动、按对象追溯和详情", async ({ page }) => {
  const t = await open(page, "audit");
  const day = t.locator(".biz-days button").last();
  await day.click();
  await expect(day).toHaveAttribute("aria-pressed", "true");
  await expect(t.locator("tbody tr")).toHaveCount(
    Number(await day.locator(".trend-sum").textContent()),
  );
  await t
    .locator(".biz-days button")
    .nth(4)
    .click({ modifiers: ["Shift"] });
  await expect(t.locator(".biz-days [aria-pressed=true]")).toHaveCount(3);
  await t.locator("tbody tr").first().getByText("追溯").click();
  await expect(t.locator(".qb-active")).toContainText("对象编号");
  await t.locator("tbody tr").first().getByText("详情").click();
  await expect(t.getByRole("dialog")).toContainText("同一对象的操作");
});
test("五个示例在窄屏可搜索、查看、返回，切换保留查询", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto("/");
  for (const key of ["tenants", "policies", "assets", "alerts", "audit"]) {
    await page.getByLabel("业务示例").selectOption(key);
    const t = page.locator(".biz-" + key);
    await expect(t.locator(".dt-compact")).toBeVisible();
    expect(await t.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
    await t.getByRole("searchbox").fill("不存在");
    await t.getByText("清空条件").click();
    await t.locator(".biz-row").first().getByText("详情").click();
    await expect(t.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await t.getByRole("searchbox").fill("保留查询");
  }
  await page.getByLabel("业务示例").selectOption("tenants");
  await expect(page.locator(".biz-tenants").getByRole("searchbox")).toHaveValue(
    "保留查询",
  );
});
