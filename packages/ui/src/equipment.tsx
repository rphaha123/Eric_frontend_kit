import { HelpTip } from "./help-tip";
import { useState } from "react";
import { DataTable, useDataTable } from "./data-table";
import { QueryBar, type Query } from "./query-bar";
import { DetailDrawer } from "./detail-drawer";
import {
  MetricFilter,
  FacetFilter,
  UsageMeter,
  StatusText,
  RecordFacts,
  ActivityTimeline,
} from "./records";
const regions = ["上海", "苏州", "宁波"] as const;
const inventory = [
  ["包装线控制器", 0, 42, 61],
  ["冷链监测终端", 1, 91, 76],
  ["仓储读码器", 2, null, null],
  ["产线采集站", 0, 24, 32],
  ["质检工作站", 1, 66, 88],
  ["自动分拣机", 0, 37, 48],
  ["环境监测终端", 2, 0, 15],
  ["装配线控制器", 0, 54, 63],
  ["出库读码器", 1, 28, 40],
] as const;
const tones = { 在线: "ok", 高负载: "warning", 离线: "critical" } as const;
type State = keyof typeof tones;
const threshold = 85;
const devices = inventory.map(([name, region, cpu, memory], i) => {
  const state: State =
    cpu === null
      ? "离线"
      : Math.max(cpu, memory) >= threshold
        ? "高负载"
        : "在线";
  return {
    name,
    id: "EQ-" + (1086 - i),
    region: regions[region],
    cpu,
    memory,
    state,
  };
});
function history(device: (typeof devices)[number]) {
  const { cpu, memory, state } = device;
  return [
    {
      id: "sample",
      time: "14:30",
      title: state === "离线" ? "未收到数据" : "状态采样",
      description:
        state === "离线"
          ? "本次未上报，无法判断资源占用。"
          : `CPU ${cpu}% · 内存 ${memory}%`,
    },
    {
      id: "check",
      time: "14:25",
      title: "完成例行检查",
      description: "通信正常，设备已响应。",
    },
    {
      id: "start",
      time: "08:00",
      title: "开始当班监测",
      description: device.region + " · " + device.name,
    },
  ];
}
export function Equipment() {
  const [query, change] = useState<Query>({});
  const region = query.region ?? "",
    state = query.state || "全部";
  const [index, inspect] = useState<number | null>(null);
  const found = devices.filter(
    (r) =>
      (!query.resource ||
        ((query.resource === "CPU" ? r.cpu : r.memory) ?? 0) >= threshold) &&
      [r.name, r.id].some((text) =>
        text.toLowerCase().includes(query.search?.trim().toLowerCase() ?? ""),
      ),
  );
  const scope = found.filter((r) => !region || r.region === region);
  const states = found.filter((r) => state === "全部" || r.state === state);
  const results = scope.filter((r) => state === "全部" || r.state === state);
  function open(r: (typeof devices)[number]) {
    inspect(model.results.indexOf(r));
  }
  const model = useDataTable({
    rows: results,
    keyOf: (r) => r.id,
    columns: [
      {
        id: "name",
        label: "设备 / 编号",
        help: `点击设备名称查看采样记录。可按设备名称或编号搜索。`,
        locked: true,
        value: (r) => r.name + " / " + r.id,
        cell: (r) => (
          <button
            className="eq-name"
            aria-haspopup="dialog"
            onClick={() => open(r)}
          >
            {r.name}
            <small>{r.id}</small>
          </button>
        ),
      },
      {
        id: "region",
        label: "地域",
        help: `设备所在城市。点击地域分布中的城市可筛选，再点一次取消。`,
        value: (r) => r.region,
      },
      {
        id: "state",
        label: "状态",
        help: `CPU 或内存达到 ${threshold}% 计为高负载。本次未收到数据的设备显示为离线。`,
        value: (r) => r.state,
        cell: (r) => <StatusText tone={tones[r.state]} label={r.state} />,
      },
      {
        id: "cpu",
        label: "CPU (%)",
        help: `本次采样的 CPU 使用率。0% 表示已上报且使用率为零，“—”表示未上报。`,
        value: (r) => r.cpu ?? undefined,
        cell: (r) => (
          <UsageMeter label="CPU" value={r.cpu} warningAt={threshold} />
        ),
      },
      {
        id: "memory",
        label: "内存 (%)",
        help: `本次采样中已用内存占总内存的比例。达到 ${threshold}% 时标为高负载。`,
        value: (r) => r.memory ?? undefined,
        cell: (r) => (
          <UsageMeter label="内存" value={r.memory} warningAt={threshold} />
        ),
      },
    ],
  });
  const current = index === null ? null : model.results[index];
  return (
    <article className="equipment">
      <header>
        <h2>设备台账</h2>
        <MetricFilter
          label="设备状态"
          value={state}
          onChange={(key) => {
            change({ ...query, state: key === "全部" ? "" : key });
            model.first();
          }}
          items={[
            { key: "全部", label: "全部", count: scope.length },
            ...Object.keys(tones).map((s) => {
              const key = s as State;
              return {
                key,
                label: key,
                tone: tones[key],
                count: scope.filter((r) => r.state === key).length,
              };
            }),
          ]}
        />
        <span>示例快照 · 2026.12.24 14:30</span>
      </header>
      <div className="eq-layout">
        <section className="eq-distribution">
          <div className="eq-region-heading">
            <h3 className="kit-with-help">
              地域分布
              <HelpTip
                label="地域分布"
                text="占比按当前状态、搜索和指标条件下的全部地域计算。选择城市只缩小右侧列表范围。"
              />
            </h3>
            <small>共 {states.length} 台</small>
          </div>
          <FacetFilter
            label="按地域筛选"
            value={region}
            onChange={(key) => {
              change({ ...query, region: region === key ? "" : key });
              model.first();
            }}
            items={regions.map((key) => ({
              key,
              label: key,
              count: states.filter((r) => r.region === key).length,
            }))}
          />
        </section>
        <section className="eq-results">
          <QueryBar
            help="显示符合全部查询条件的设备总数，包含其他分页。点击设备名称可查看详情。"
            title={`${region || "全部地域"} · ${results.length} 台`}
            model={model}
            searchLabel="搜索设备"
            placeholder="设备名称或编号"
            viewKey="equipment"
            query={query}
            onChange={change}
            fields={[
              { id: "state", label: "设备状态", options: Object.keys(tones) },
              { id: "region", label: "设备地域", options: regions },
              { id: "resource", label: "高负载指标", options: ["CPU", "内存"] },
            ]}
          />
          <DataTable
            label="设备台账"
            model={model}
            onOpen={open}
            empty={<p className="eq-empty">没有匹配的设备，请调整筛选条件。</p>}
            compact={(r) => (
              <button
                key={r.id}
                className="eq-row"
                aria-haspopup="dialog"
                onClick={() => open(r)}
              >
                <span>
                  {r.name}
                  <small>{r.id}</small>
                </span>
                <span>{r.region}</span>
                <StatusText tone={tones[r.state]} label={r.state} />
                <span>
                  <small>CPU</small>
                  <UsageMeter label="CPU" value={r.cpu} warningAt={threshold} />
                </span>
                <span>
                  <small>内存</small>
                  <UsageMeter
                    label="内存"
                    value={r.memory}
                    warningAt={threshold}
                  />
                </span>
              </button>
            )}
          />
          <p>CPU 或内存达到 {threshold}% 计为高负载。未上报显示“—”。</p>
        </section>
      </div>
      {current && index !== null && (
        <DetailDrawer
          title="设备详情"
          unit="台"
          count={results.length}
          index={index}
          onMove={inspect}
          onDismiss={() => inspect(null)}
        >
          <h3>{current.name}</h3>
          <RecordFacts
            items={[
              { label: "设备编号", value: current.id },
              { label: "地域", value: current.region },
              {
                label: "状态",
                value: (
                  <StatusText
                    tone={tones[current.state]}
                    label={current.state}
                  />
                ),
              },
              {
                label: "CPU",
                value: current.cpu === null ? null : current.cpu + "%",
              },
              {
                label: "内存",
                value: current.memory === null ? null : current.memory + "%",
              },
            ]}
          />
          <h3 className="eq-log">当班记录</h3>
          <ActivityTimeline items={history(current)} />
        </DetailDrawer>
      )}
    </article>
  );
}
