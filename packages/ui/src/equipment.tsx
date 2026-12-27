import { HelpTip } from "./help-tip";
import { useId, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { columnFilters } from "./column-filters";
import { CreatePage, useCreatePage } from "./create-page";
import {
  type DataColumn,
  DataTable,
  RecordActions,
  useDataTable,
} from "./data-table";
import { QueryBar, type Query } from "./query-bar";
import { DetailDrawer } from "./detail-drawer";
import {
  MetricFilter,
  FacetFilter,
  UsageMeter,
  StatusText,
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
const assetFields = [
  ["site", "所在区域"],
  ["owner", "负责人"],
  ["model", "设备型号"],
  ["serial", "序列号"],
  ["firmware", "固件版本"],
  ["network", "接入方式"],
  ["installed", "投用日期"],
  ["service", "下次巡检"],
] as const;
type Device = Record<(typeof assetFields)[number][0], string> & {
  name: string;
  id: string;
  region: (typeof regions)[number];
  state: State;
  cpu: number | null;
  memory: number | null;
};
const assetCreate: Record<
  (typeof assetFields)[number][0],
  import("./create-page").CreateField
> = {
  owner: {
    stage: "设备档案",
    section: "基本信息",
    type: "text",
    required: true,
    maxLength: 32,
  },
  model: {
    stage: "设备档案",
    section: "安装位置与标识",
    required: true,
    maxLength: 48,
    placeholder: "如 PLC-400",
  },
  site: {
    placeholder: "如包装一线",
    stage: "设备档案",
    section: "安装位置与标识",
    maxLength: 64,
  },
  serial: {
    placeholder: "见机身铭牌",
    stage: "设备档案",
    section: "安装位置与标识",
    maxLength: 64,
  },
  firmware: {
    placeholder: "如 3.2.1",
    stage: "接入与维护",
    section: "网络接入",
    maxLength: 32,
  },
  network: { stage: "接入与维护", section: "网络接入" },
  installed: { stage: "接入与维护", section: "维护计划" },
  service: { stage: "接入与维护", section: "维护计划", minField: "installed" },
};
const initialDevices: Device[] = inventory.map(
  ([name, region, cpu, memory], i) => {
    const state: State =
      cpu === null
        ? "离线"
        : Math.max(cpu, memory) >= threshold
          ? "高负载"
          : "在线";
    return {
      name,
      site: [
        "包装一线",
        "冷链仓",
        "入库区",
        "生产二线",
        "质检室",
        "分拣区",
        "环境站",
        "装配线",
        "出库区",
      ][i],
      owner: ["陈明远", "林悦", "赵松"][i % 3],
      model: [
        "PLC-400",
        "T-210",
        "RF-300",
        "DAQ-16",
        "QC-10",
        "ST-20",
        "ENV-8",
        "PLC-320",
        "RF-310",
      ][i],
      serial: "SN-2025-" + (32018 + i),
      firmware: ["3.2.1", "2.8.0", "1.9.4"][i % 3],
      network: i % 3 === 1 ? "无线网络" : "以太网",
      installed: "2025-03-" + (12 + i),
      service: "2027-01-" + (10 + i),
      id: "EQ-" + (1086 - i),
      region: regions[region],
      cpu,
      memory,
      state,
    };
  },
);
function history(device: Device) {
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
  const panelId = useId();
  const [regionsOpen, setRegionsOpen] = useState(true);
  const toggleLabel = regionsOpen ? "收起地域筛选" : "展开地域筛选";
  const ToggleIcon = regionsOpen ? PanelLeftClose : PanelLeftOpen;
  const [query, change] = useState<Query>({});
  const region = query.region ?? "",
    state = query.state || "全部";
  const [index, inspect] = useState<number | null>(null);
  const { creating, startCreate, closeCreate } = useCreatePage();
  const [devices, setDevices] = useState(initialDevices);
  const columns: DataColumn<Device>[] = [
    {
      id: "name",
      create: {
        stage: "设备档案",
        section: "基本信息",
        label: "设备名称",
        placeholder: "如包装线控制器",
        required: true,
        maxLength: 64,
      },
      label: "设备 / 编号",
      minWidth: 156,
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
      create: {
        stage: "设备档案",
        section: "基本信息",
        required: true,
        defaultValue: region || regions[0],
      },
      filter: { options: regions },
      label: "地域",
      help: `设备所在城市。点击地域分布中的城市可筛选，再点一次取消。`,
      value: (r) => r.region,
    },
    {
      id: "state",
      create: false,
      filter: { options: Object.keys(tones) },
      label: "状态",
      help: `CPU 或内存达到 ${threshold}% 计为高负载。本次未收到数据的设备显示为离线。`,
      value: (r) => r.state,
      cell: (r) => <StatusText tone={tones[r.state]} label={r.state} />,
    },
    {
      id: "cpu",
      create: false,
      label: "CPU (%)",
      minWidth: 130,
      help: `本次采样的 CPU 使用率。0% 表示已上报且使用率为零，“—”表示未上报。`,
      value: (r) => r.cpu ?? undefined,
      cell: (r) => (
        <UsageMeter label="CPU" value={r.cpu} warningAt={threshold} />
      ),
    },
    {
      id: "memory",
      create: false,
      label: "内存 (%)",
      minWidth: 130,
      help: `本次采样中已用内存占总内存的比例。达到 ${threshold}% 时标为高负载。`,
      value: (r) => r.memory ?? undefined,
      cell: (r) => (
        <UsageMeter label="内存" value={r.memory} warningAt={threshold} />
      ),
    },
    ...assetFields.map<DataColumn<Device>>(([id, label]) => ({
      id,
      label,
      minWidth: 112,
      create: assetCreate[id],
      filter:
        id === "network" || id === "owner"
          ? "select"
          : id === "installed" || id === "service"
            ? "date"
            : "text",
      value: (r) => r[id] || undefined,
    })),
  ];
  const filters = columnFilters(columns, devices);
  const memoryEnd = filters.fields.findIndex((f) => f.id === "memory.max");
  filters.fields.splice(memoryEnd + 1, 0, {
    id: "resource",
    label: "高负载指标",
    options: ["CPU", "内存"],
  });
  const base = { ...query, region: "", state: "" };
  const found = devices.filter(
    (r) =>
      filters.matches(r, base) &&
      (!query.resource ||
        ((query.resource === "CPU" ? r.cpu : r.memory) ?? 0) >= threshold) &&
      [r.name, r.id].some((text) =>
        text.toLowerCase().includes(query.search?.trim().toLowerCase() ?? ""),
      ),
  );
  const scope = found.filter((r) => !region || r.region === region);
  const states = found.filter((r) => state === "全部" || r.state === state);
  const results = scope.filter((r) => state === "全部" || r.state === state);
  function open(r: Device) {
    inspect(model.results.indexOf(r));
  }
  const model = useDataTable({
    rows: results,
    keyOf: (r) => r.id,
    rowActions: (r) => <RecordActions id={r.id} onOpen={() => open(r)} />,
    columns,
  });
  const current = index === null ? null : model.results[index];
  return (
    <article className="equipment">
      {creating && (
        <CreatePage
          title="新增设备"
          help="设备编号由系统自动分配。填写档案后可补充网络接入和维护计划。首次收到采样前，设备显示为离线。"
          columns={columns}
          source={devices}
          onCancel={closeCreate}
          onSave={(data) => {
            setDevices([
              {
                id: "EQ-" + (1078 + devices.length),
                name: data.name,
                region: regions.find((r) => r === data.region)!,
                owner: data.owner,
                model: data.model,
                state: "离线",
                cpu: null,
                memory: null,
                site: data.site,
                serial: data.serial,
                network: data.network,
                installed: data.installed,
                service: data.service,
                firmware: data.firmware,
              },
              ...devices,
            ]);
            change({});
            model.table.setSorting([]);
            model.first();
            closeCreate();
          }}
        />
      )}
      <div className="list-content">
        <header>
          <div className="eq-title">
            <button
              type="button"
              aria-expanded={regionsOpen}
              aria-controls={panelId}
              title={toggleLabel}
              aria-label={toggleLabel}
              onClick={() => setRegionsOpen((open) => !open)}
            >
              <ToggleIcon size={16} aria-hidden="true" />
            </button>
            <h2>
              设备台账
              <HelpTip
                label="设备台账"
                text={`总数包含所有匹配页。CPU 或内存达到 ${threshold}% 计为高负载，“—”表示未上报。`}
              />
            </h2>
          </div>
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
        </header>
        <div className="eq-layout">
          <section
            id={panelId}
            className="eq-distribution"
            hidden={!regionsOpen}
          >
            <div className="eq-region-heading">
              <h3 className="kit-with-help">
                地域分布
                <HelpTip
                  label="地域分布"
                  text="占比按当前状态、搜索和指标条件下的全部地域计算。选择城市可筛选设备，收起面板后条件仍然生效。"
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
              title="设备台账"
              model={model}
              searchLabel="搜索设备"
              placeholder="设备名称或编号"
              viewKey="equipment"
              query={query}
              onChange={change}
              onCreate={startCreate}
              fields={filters.fields}
            />
            <DataTable
              label="设备台账"
              model={model}
              onOpen={open}
              empty={
                <p className="eq-empty">没有匹配的设备，请调整筛选条件。</p>
              }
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
                    <UsageMeter
                      label="CPU"
                      value={r.cpu}
                      warningAt={threshold}
                    />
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
            facts={[
              { label: "设备名称", value: current.name },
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
              ...assetFields.map(([id, label]) => ({
                label,
                value: current[id],
              })),
            ]}
          >
            <h3 className="eq-log">当班记录</h3>
            {initialDevices.includes(current) ? (
              <ActivityTimeline items={history(current)} />
            ) : (
              <p>暂无采样记录</p>
            )}
          </DetailDrawer>
        )}
      </div>
    </article>
  );
}
