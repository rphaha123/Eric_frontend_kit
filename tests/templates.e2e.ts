import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("/?example=templates");
});
test("检测动作独立于通知门槛，保存写入审计", async ({ page }) => {
  const t = page.locator(".pt");
  const sql = t.getByRole("group", { name: "SQL 注入防护动作" });
  await sql.getByText("告警").click();
  await t.getByLabel("SQL 注入灵敏度").selectOption("严格");
  await t.getByLabel("最低风险").selectOption("高危");
  await t.getByLabel("触发次数").selectOption("3");
  await t.getByText("站内信").click();
  await t.getByLabel("邮件").check();
  await expect(t.getByText("参与统计 5 项")).toBeVisible();
  await sql.getByText("关闭").click();
  await expect(t.getByLabel("SQL 注入灵敏度")).toBeDisabled();
  await expect(t.getByText("参与统计 4 项")).toBeVisible();
  await t.getByText("保存模板").click();
  await expect(t.locator(".pt-version")).toHaveText("v2");
  await page.getByLabel("业务示例").selectOption("audit");
  await expect(page.locator(".biz-audit tbody tr").first()).toContainText(
    "保存策略模板",
  );
});
test("误报例外仅属于指定检测项，拒绝通配和重复配置，支持撤销", async ({
  page,
}) => {
  const t = page.locator(".pt"),
    d = t.getByRole("dialog"),
    open = t.getByLabel("SQL 注入误报例外");
  await open.click();
  await d.getByLabel("精确路径").fill("/*");
  await d.getByLabel("请求参数").fill("search");
  await d.getByLabel("例外原因").fill("搜索框误报");
  await d.getByText("应用到草稿").click();
  await expect(d).toBeVisible();
  await d.getByLabel("精确路径").fill("/search");
  await d.getByText("应用到草稿").click();
  await expect(open).toContainText("1 项");
  await expect(t.getByLabel("命令注入误报例外")).toHaveText("例外");
  await open.click();
  await d.getByLabel("精确路径").fill("/search");
  await d.getByLabel("请求参数").fill("search");
  await expect(d.getByRole("alert")).toBeVisible();
  await page.keyboard.press("Escape");
  await t.getByLabel("撤销全部更改").click();
  await expect(open).toHaveText("例外");
});
test("新建时选择严格防护基线，按动作筛选和分组折叠", async ({ page }) => {
  const t = page.locator(".pt"),
    d = t.getByRole("dialog");
  await t.getByRole("button", { name: "新建", exact: true }).click();
  await d.getByLabel("模板名称").fill("财务平台");
  await d.getByLabel("防护基线").selectOption("严格防护");
  await d.getByText("确认创建").click();
  await t.getByText("拦截 11").click();
  await t.getByRole("button", { name: /Web 攻击防护/ }).click();
  await expect(t.getByLabel("SQL 注入风险级别")).toBeHidden();
  await expect(t.getByLabel("恶意文件上传灵敏度")).toHaveValue("严格");
});
test("手机复制内置观察模板，原模板保持只读", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const t = page.locator(".pt"),
    sql = t.getByRole("group", { name: "SQL 注入防护动作" });
  await t.getByLabel("选择模板").selectOption({ label: "观察模式" });
  await expect(sql.getByText("拦截")).toBeDisabled();
  await t.getByText("复制模板").click();
  await t.getByText("确认创建").click();
  await sql.getByText("拦截").click();
  await t.getByLabel("选择模板").selectOption({ label: "观察模式" });
  await expect(sql.getByText("告警")).toHaveAttribute("aria-pressed", "true");
  expect(await t.evaluate((x) => x.scrollWidth - x.clientWidth)).toBe(0);
});
