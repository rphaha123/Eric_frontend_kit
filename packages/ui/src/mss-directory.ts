// 仅保存租户级快照，进入工作范围时才构造单机明细。
export const favorites = ["江南制造", "远航物流", "星桥科技"];
export const regions = ["华东", "华北", "华南", "西南", "华中"];
export const tiers = ["标准版", "专业版", "企业版"];
export const batchLimit = 10;
const cities = [
  "杭州",
  "成都",
  "南京",
  "合肥",
  "宁波",
  "长沙",
  "武汉",
  "深圳",
  "天津",
  "福州",
];
const brands = [
  "云帆",
  "景明",
  "恒远",
  "青辰",
  "星河",
  "知行",
  "瑞达",
  "凌峰",
  "海岳",
  "东辰",
];
const industries = [
  "科技",
  "制造",
  "物流",
  "医药",
  "能源",
  "商贸",
  "通信",
  "材料",
  "金融",
  "食品",
];
export const directory = Array.from({ length: 10000 }, (_, i) => {
  const seq = i + 1;
  const org =
    i === 3
      ? "海州市第一医院"
      : (favorites[i] ??
        cities[i % 10] +
          brands[Math.floor(i / 10) % 10] +
          industries[Math.floor(i / 100) % 10] +
          " · " +
          (Math.floor(i / 1000) + 1) +
          "部");
  const id = "TN-" + String(seq).padStart(5, "0");
  const tier = i < 3 ? 1 : (i * 17 + Math.floor(i / 11)) % 3;
  const quota = i < 3 ? 20 : [20, 40, 80][tier];
  const regionIndex = (i * 3 + Math.floor(i / 13)) % 5;
  const used =
    i < 3
      ? 16
      : Math.floor(
          (quota *
            Math.min(
              100,
              [66, 52, 61, 44, 55][regionIndex] + ((i * 37) % 46),
            )) /
            100,
        );
  const gb = [50, 150, 500][tier];
  const traffic = Math.round((gb * (19 + ((i * 73) % 102))) / 100);
  const abnormal = i < 3 ? 3 : i % 9 === 0 ? 1 + (i % 4) : 0;
  const days = i < 3 ? 45 + i * 30 : (i * 79) % 366;
  return {
    id,
    org,
    i,
    region: regions[regionIndex],
    group: "运营 " + String(Math.floor(i / 100) + 1).padStart(3, "0") + " 组",
    tier: tiers[tier],
    quota,
    used,
    assets: used + 4,
    gb,
    traffic,
    abnormal,
    days,
  };
});
export type Tenant = (typeof directory)[number];
export const byOrg = new Map(directory.map((t) => [t.org, t]));
export const byId = new Map(directory.map((t) => [t.id, t]));
export function parseScope() {
  const param = new URLSearchParams(location.search).get("scope");
  if (!param) return favorites;
  const ids = [...new Set(param.split(","))];
  if (ids.length > batchLimit || ids.some((id) => !byId.has(id))) return [];
  return ids.map((id) => byId.get(id)!.org);
}
export function lookup(t: Tenant, q: string) {
  return !q || t.org.includes(q) || t.id.includes(q.toUpperCase());
}
