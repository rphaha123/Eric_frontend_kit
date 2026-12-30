import { test, expect } from "@playwright/test";
const cases = [
  ["运行巡检", "", "复检异常", "复检"],
  ["批量安装", "Windows", "批量安装", "安装"],
  ["软件升级", "全部旧版", "发布升级", "升级"],
  ["特征库", "12.28.02", "同步所选", "同步特征库"],
  ["审批卸载", "", "核对卸载", "卸载"],
  ["值班团队", "林悦", "移交主值", "交接"],
  ["情报提炼", "异常重定向", "生成规则", "生成规则"],
  ["URL 防护", "notice.example", "批量发布", "发布 URL"],
  ["虚拟补丁", "文件服务异常上传", "启用观察", "启用观察"],
  ["任务回执", "MS-1002", "重试失败项", "同步特征库"],
];
for (const [scene, option, button, confirm] of cases) {
  test("MSS 五击内 · " + scene, async ({ page }) => {
    await page.goto("/?example=mss");
    const m = page.locator(".ms"),
      area = m.locator("main"),
      d = m.getByRole("dialog");
    await m.waitFor();
    await page.evaluate(() => {
      document.body.dataset.clicks = "0";
      document.addEventListener(
        "pointerdown",
        () =>
          (document.body.dataset.clicks = String(
            Number(document.body.dataset.clicks) + 1,
          )),
        true,
      );
    });
    await m
      .getByRole("navigation", { name: "运营场景" })
      .getByText(scene)
      .click();
    await m.locator(".mc-trigger").hover();
    await m.locator(".mc-pop").getByText("江南制造").click();
    if (option)
      await area
        .getByRole("button", { name: new RegExp(option) })
        .first()
        .click();
    await area.getByRole("button", { name: new RegExp(button + "（") }).click();
    await expect(d).not.toContainText("远航物流");
    if (scene === "审批卸载") {
      await expect(d.getByLabel(/JN-1016/)).toBeDisabled();
      await expect(d.getByText("确认卸载")).toBeDisabled();
      await d.getByText("确认防护缺口").click();
    }
    if (scene === "批量安装")
      await expect(d.getByLabel(/JN-1020/)).toBeDisabled();
    await d.getByText("确认" + confirm, { exact: true }).click();
    await expect(d).toHaveCount(0);
    const clicks = Number(
      await page.locator("body").getAttribute("data-clicks"),
    );
    expect(clicks).toBeLessThanOrEqual(5);
    expect(clicks).toBe(option || scene === "审批卸载" ? 5 : 4);
    await expect(
      scene === "任务回执"
        ? area.locator(".ms-jobs")
        : area.locator(".ms-notice"),
    ).toContainText("MS-1003");
  });
}
test("MSS 仅重试超时对象，离开后安装和回执仍联动", async ({ page }) => {
  await page.goto("/?example=mss&scene=install");
  const m = page.locator(".ms");
  await m.getByRole("button", { name: /批量安装（/ }).click();
  await m.getByText("确认安装").click();
  await expect(m.locator(".ms-notice")).toContainText("失败 1");
  await m.getByText("查看回执").click();
  await m.getByText(/重试失败项/).click();
  await expect(m.locator(".ms-checks label")).toHaveCount(1);
  await m.getByText("确认安装").click();
  await expect(m.locator(".ms-results")).toContainText("JN-1017");
  await m.getByText("运行巡检").click();
  await expect(m.locator(".ms-nodes button")).toHaveCount(57);
});
test("MSS 提炼、发布、跨户隔离与撤回", async ({ page }) => {
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms"),
    area = m.locator("main");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("江南制造").click();
  await area.getByText("可疑下载页").click();
  await expect(area.getByText(/生成规则/)).toBeDisabled();
  await area
    .getByLabel("内部研判记录")
    .fill("样本 https://sample.example.invalid/a?token=redacted");
  await expect(area.getByRole("alert")).toBeVisible();
  await area
    .getByLabel("内部研判记录")
    .fill("内审 https://sample.example.invalid/a");
  await area.getByText(/生成规则/).click();
  await m.getByText("确认生成规则").click();
  await m.getByText("URL 防护").click();
  await expect(area).toContainText("sample.example");
  await area.getByText(/批量发布/).click();
  await m.getByText("确认发布 URL").click();
  await expect(area.locator("progress")).toHaveAttribute("value", "13");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("星桥科技").click();
  await expect(area).not.toContainText("sample.example");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("江南制造").click();
  await area.getByText(/撤回（/).click();
  await m.getByText("确认撤回 URL").click();
  await expect(area.locator("progress")).toHaveAttribute("value", "0");
});
test("MSS 触屏查看十个场景及取消恢复", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 780 },
    hasTouch: true,
  });
  try {
    await page.goto("/?example=mss");
    const m = page.locator(".ms");
    for (const [scene] of cases) {
      await m
        .getByRole("navigation", { name: "运营场景" })
        .getByText(scene)
        .tap();
      expect(await m.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    }
    const btn = m.getByText(/重试失败项/);
    await btn.tap();
    await page.keyboard.press("Escape");
    await expect(btn).toBeFocused();
  } finally {
    await page.close();
  }
});
test("MSS 内部补丁按客户生成，与既有门户补丁独立", async ({ page }) => {
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms"),
    area = m.locator("main");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("江南制造").click();
  await area.getByText("门户会话异常", { exact: true }).click();
  const submit = async (name: string) => {
    await area.getByRole("button", { name: new RegExp(name + "（") }).click();
    await m.getByText("确认" + name, { exact: true }).click();
  };
  await submit("生成补丁");
  await m.getByText("虚拟补丁", { exact: true }).first().click();
  await area.getByText("门户会话异常").click();
  await expect(area.getByText(/转为拦截（/)).toBeDisabled();
  await submit("启用观察");
  await submit("转为拦截");
  await submit("撤回补丁");
  await expect(area.getByText(/撤回补丁（/)).toBeDisabled();
  await area.getByText("门户异常访问").click();
  await expect(area.locator(".ms-stages section").nth(1)).toContainText(
    "JN-1003",
  );
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("星桥科技").click();
  await expect(area).not.toContainText("门户会话异常");
});
test("MSS 每户试点只选一台，回退恢复各自的原版本", async ({ page }) => {
  await page.goto("/?example=mss&scene=upgrade");
  const m = page.locator(".ms"),
    release = m.locator(".ms-release");
  const before = await release.innerText();
  await m.getByText(/发布升级（/).click();
  await expect(m.locator(".ms-checks label")).toHaveCount(3);
  await m.getByText("确认升级").click();
  expect(await release.innerText()).not.toBe(before);
  await m.getByText(/回退版本（/).click();
  await m.getByText("确认回退").click();
  await expect(release).toHaveText(before, { useInnerText: true });
  await expect(m.getByText(/回退版本（/)).toBeDisabled();
});
test("MSS 窄屏长地址从核对到入库均可换行", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms");
  await m
    .getByLabel("内部研判记录")
    .fill("https://sample.example.invalid/" + "x".repeat(220));
  await m.getByText(/生成规则（/).click();
  expect(
    await m
      .getByRole("dialog")
      .locator(".detail-body")
      .evaluate((el) => el.scrollWidth - el.clientWidth),
  ).toBe(0);
  await m.getByText("确认生成规则").click();
  await m.getByText("URL 防护").click();
  await expect(m.locator(".ms-url")).toContainText("sample.example");
  expect(await m.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
test("一级菜单独立链接、历史导航与客户范围", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=install");
  const m = page.locator(".ms");
  await expect(page.locator(".studio")).toHaveCount(0);
  await expect(m.getByRole("navigation").getByRole("link")).toHaveCount(14);
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("远航物流").click();
  await m.getByRole("link", { name: "审批卸载" }).click();
  await expect(page).toHaveURL(/scene=retire/);
  await expect(m.getByText("查看关联资产")).toBeVisible();
  await page.goBack();
  await expect(m.getByRole("main", { name: "批量安装" })).toBeVisible();
  await expect(m.locator(".ms-install aside")).toBeVisible();
  await expect(m.locator(".ms-host")).toHaveCount(4);
  await page.goForward();
  await expect(page).toHaveTitle(/审批卸载/);
});
test("试点范围不可通过清单筛选扩大，空搜索可恢复", async ({ page }) => {
  await page.goto("/?example=mss&scene=upgrade");
  const m = page.locator(".ms-objects");
  await m.getByText("后续批次", { exact: true }).first().click();
  await expect(m.getByText(/按结果升级/)).toBeDisabled();
  await m.getByRole("searchbox").fill("no-such-host");
  await m.getByText("清空筛选").click();
  await m.getByText("JN-1001").click();
  await expect(page.getByRole("dialog")).toContainText("订单接口");
  await page.keyboard.press("Escape");
  await expect(m.getByText("JN-1001")).toBeFocused();
});
test("主备互换保留两名不同责任人及历史快照", async ({ page }) => {
  await page.goto("/?example=mss&scene=team");
  const m = page.locator(".ms");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("江南制造").click();
  await m.getByText(/^移交主值（/).click();
  await expect(m.getByRole("dialog")).toContainText("主备互换");
  await m.getByText("确认交接").click();
  await expect(m.locator(".ms-roster")).toContainText("主值　何安");
  await expect(m.locator(".ms-roster")).toContainText("备值　周晓");
  await m.getByText("查看回执").click();
  await expect(m.locator(".ms-results")).toContainText("周晓 → 何安");
});
test("待核实情报仅可为已复核客户生成，地址无匹配时禁止发布", async ({
  page,
}) => {
  await page.goto("/?example=mss&scene=intel");
  const m = page.locator(".ms");
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("江南制造").click();
  await m.getByText("可疑下载页", { exact: true }).click();
  await m.getByText(/标记已核实/).click();
  await m.getByText("确认核实线索").click();
  await m.locator(".mc-trigger").hover();
  await m.locator(".mc-pop").getByText("值班组 · 3 户").click();
  await m.getByText("可疑下载页", { exact: true }).click();
  await m.getByText(/生成规则（1/).click();
  await expect(
    m.getByRole("dialog").getByLabel("整组选择远航物流"),
  ).toBeDisabled();
  await m.getByText("确认生成规则").click();
  await m.getByRole("link", { name: "URL 防护" }).click();
  await m.getByLabel("查找规则地址").fill("missing-url");
  await expect(m.getByText(/^批量发布（/)).toBeDisabled();
});
test("万户工作台按地域和告警联查，跨页选择后返回原队列", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=cloud");
  const m = page.locator(".ms");
  await expect(m.locator(".mc-metrics")).toContainText("10,000");
  await expect(m.locator("tbody tr")).toHaveCount(10);
  await m.locator(".mc-region").getByText("华南").click();
  await m
    .locator(".mc-metrics")
    .getByText(/探针异常/)
    .click();
  await expect(m.locator("tbody tr").first()).toContainText("华南");
  await m.locator("tbody input").first().check();
  await m.getByLabel("下一页租户").click();
  await m.locator("tbody input").first().check();
  await m.getByText("进入巡检（2）").click();
  await expect(m.locator(".ms-group")).toHaveCount(2);
  await page.goBack();
  await expect(m.locator(".mc-region[aria-pressed=true]")).toContainText(
    "华南",
  );
  await expect(m.locator(".mc-selection button")).toHaveCount(2);
  await expect(m.locator("tbody input").first()).toBeChecked();
});
test("搜索末户，资源扩容只写入目标回执，切换租户后无串户", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=cloud");
  const m = page.locator(".ms");
  await m.getByLabel("搜索租户名称或编号").fill("tn-10000");
  await m.getByText("资源", { exact: true }).click();
  await m.getByText("席位扩容").click();
  await m.getByRole("spinbutton", { name: "新增席位" }).fill("0");
  await expect(m.getByText("核对变更")).toBeDisabled();
  await m.getByRole("spinbutton", { name: "新增席位" }).fill("15");
  await m.getByText("核对变更").click();
  await m.getByText("确认扩容").click();
  await m.getByText("查看回执").click();
  await expect(page).toHaveURL(/scope=TN-10000/);
  await expect(m.locator(".ms-results")).toContainText("→");
  await m.locator(".mc-trigger").click();
  await m.getByLabel("租户名称或 TN 编号").fill("TN-00001");
  await page.keyboard.press("Enter");
  await expect(m.locator(".ms-jobs")).not.toContainText("MS-1003");
});
test("服务过期时限制部署，续期后客户可操作", async ({ page }) => {
  await page.goto("/?view=app&example=mss&scene=install&scope=TN-00367");
  const m = page.locator(".ms");
  await expect(m.getByText(/^批量安装（/)).toBeDisabled();
  await m.getByText("管理服务").click();
  await m.getByText("资源", { exact: true }).click();
  await m.getByText("核对变更").click();
  await m.getByText("确认续期").click();
  await m.getByRole("link", { name: "批量安装" }).click();
  await expect(m.getByText(/^批量安装（/)).toBeEnabled();
});
test("触屏切换万户范围及无效范围恢复", async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 780 },
    hasTouch: true,
  });
  try {
    await page.goto("/?view=app&example=mss&scene=health&scope=TN-99999");
    const m = page.locator(".ms");
    await expect(m.getByRole("alert")).toBeVisible();
    await m.locator(".mc-trigger").tap();
    await m.getByLabel("租户名称或 TN 编号").fill("10000");
    await m.getByText("TN-10000", { exact: true }).tap();
    await expect(m.locator(".ms-group")).toHaveCount(1);
    await m.getByRole("link", { name: "租户运营" }).tap();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  } finally {
    await page.close();
  }
});
test("批量日志增配只修改已勾选的租户，跳页与折叠监控保持可用", async ({
  page,
}) => {
  await page.goto("/?view=app&example=mss&scene=cloud");
  const m = page.locator(".ms");
  await m.getByText("收起监控").click();
  await expect(m.locator(".mc-chart")).toHaveCount(0);
  const box = m.getByLabel("租户页码");
  await box.fill("1000");
  await box.press("Enter");
  await expect(m.locator("tbody")).toContainText("TN-10000");
  const before = await m.locator("tbody tr").nth(2).innerText();
  await m.locator("tbody input").first().check();
  await m.locator("tbody input").nth(1).check();
  await m.getByText("批量调配").click();
  await m.getByText("日志增配", { exact: true }).click();
  await m.getByText("核对变更（2）").click();
  await expect(m.locator(".ms-checks label")).toHaveCount(2);
  await m.getByText("确认日志增配").click();
  await expect(m.locator(".ms-notice")).toContainText("成功 2");
  expect(await m.locator("tbody tr").nth(2).innerText()).toBe(before);
  await m.getByText("查看回执").click();
  await expect(m.locator(".ms-results>div")).toHaveCount(2);
});
