<route lang="yaml">
name: home
meta:
  title: 主页
</route>

<script lang="ts" setup>
import Layout from "@/layouts/index.vue";
import * as echarts from "echarts";
import { computed, onBeforeMount, onMounted, watch } from "vue";
import ResizeObserver from "resize-observer-polyfill";
import useSettingsStore from "@/store/modules/settings";
import dayjs from "dayjs";
import { deltaPct, formatInt, formatMoney, rangeLabel, prevRangeLabel } from "@/utils/stats";

const settingsStore = useSettingsStore();

const colorScheme = computed(() => {
  return settingsStore.settings.app.colorScheme;
});

let apiDashboard: any = {
  getBaseInfo: () => {},
  getBaiduVisit: (params?: any) => {},
  getChatStatistic: (params?: any) => {},
  getVideoStatistic: (params?: any) => {},
};
let charCharts: echarts.ECharts;
let baiduCharts: echarts.ECharts;
let videoCharts: echarts.ECharts;
let observer: ResizeObserver;
const baiduDays = ref(30);

// ===== 方向 B：日期范围联动 =====
const todayISO = () => dayjs().format("YYYY-MM-DD");
const dateRange = ref<[string, string]>([
  dayjs().subtract(6, "day").format("YYYY-MM-DD"),
  dayjs().format("YYYY-MM-DD"),
]);
const baseRange = ref<{ current: any; previous: any }>({ current: {}, previous: {} });
const rangeLoading = ref(false);

const rangeTitle = computed(() =>
  rangeLabel(dateRange.value[0], dateRange.value[1], todayISO())
);
const prevTitle = computed(() => prevRangeLabel(dateRange.value[0], dateRange.value[1]));

function applyShortcut(kind: "today" | "7" | "30" | "90") {
  if (kind === "today") {
    const t = todayISO();
    dateRange.value = [t, t];
  } else {
    const n = kind === "7" ? 6 : kind === "30" ? 29 : 89;
    dateRange.value = [dayjs().subtract(n, "day").format("YYYY-MM-DD"), todayISO()];
  }
}

function onShortcutChange(label: string | number | boolean | undefined) {
  if (label === "今日") applyShortcut("today");
  else if (label === "近7天") applyShortcut("7");
  else if (label === "近30天") applyShortcut("30");
  else if (label === "近90天") applyShortcut("90");
}

async function getBaseInfoByRange() {
  const [startDate, endDate] = dateRange.value;
  if (!startDate || !endDate) return;
  rangeLoading.value = true;
  try {
    const res = await apiDashboard.getBaseInfoByRange({ startDate, endDate });
    baseRange.value = res.data;
  } finally {
    rangeLoading.value = false;
  }
}

// ===== 方向 B：收入分析 =====
const groupBy = ref<"package" | "channel">("package");
const revenueData = ref<any>({ date: [], revenue: [], previousRevenue: [], total: 0, previousTotal: 0, groups: [] });
let revenueTrendChart: echarts.ECharts;
let revenueGroupChart: echarts.ECharts;

const revenueTrendOption = {
  title: { text: "每日收入趋势", left: "2%", padding: [10, 0] },
  tooltip: { trigger: "axis" },
  legend: { data: ["本期收入", "上期收入"] },
  grid: { top: "60px", left: "2%", right: "4%", bottom: "3%", containLabel: true },
  xAxis: { type: "category", boundaryGap: false, data: [], splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1, type: "solid" } } },
  yAxis: { type: "value", splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1, type: "solid" } } },
  series: [
    { name: "本期收入", type: "bar", itemStyle: { color: "#67C23A" }, data: [] },
    { name: "上期收入", type: "line", smooth: true, symbol: "none", lineStyle: { type: "dashed", color: "#909399", width: 1 }, itemStyle: { color: "#909399" }, data: [] },
  ],
};

const revenueGroupOption = {
  title: { text: "收入构成（按套餐）", left: "2%", padding: [10, 0] },
  tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
  grid: { top: "60px", left: "2%", right: "8%", bottom: "3%", containLabel: true },
  xAxis: { type: "value", splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1, type: "solid" } } },
  yAxis: { type: "category", data: [], inverse: true, splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1, type: "solid" } } },
  series: [{ name: "收入", type: "bar", itemStyle: { color: "#67C23A" }, data: [] }],
};

async function getRevenueInfo() {
  const [startDate, endDate] = dateRange.value;
  if (!startDate || !endDate) return;
  const res = await apiDashboard.getRevenueStatistic({ startDate, endDate, groupBy: groupBy.value });
  revenueData.value = res.data;
  // 趋势图
  revenueTrendOption.xAxis.data = res.data.date;
  revenueTrendOption.series[0].data = res.data.revenue;
  revenueTrendOption.series[1].data = res.data.previousRevenue;
  const trendDom = document.getElementById("revenue-trend") as HTMLElement;
  const existingTrend = echarts.getInstanceByDom(trendDom);
  if (existingTrend) existingTrend.dispose();
  revenueTrendChart = echarts.init(trendDom);
  revenueTrendChart.setOption(revenueTrendOption);
  // 分组图
  const groups = res.data.groups || [];
  revenueGroupOption.title.text = `收入构成（按${groupBy.value === "package" ? "套餐" : "支付渠道"}）`;
  revenueGroupOption.yAxis.data = groups.map((g: any) => g.key);
  revenueGroupOption.series[0].data = groups.map((g: any) => g.total);
  const groupDom = document.getElementById("revenue-group") as HTMLElement;
  const existingGroup = echarts.getInstanceByDom(groupDom);
  if (existingGroup) existingGroup.dispose();
  revenueGroupChart = echarts.init(groupDom);
  revenueGroupChart.setOption(revenueGroupOption);
}

// ===== 方向 C/D：积分消耗 + 任务质量 =====
const usageData = ref<any>({ date: [], consume: [], previousConsume: [], totalConsume: 0, previousTotalConsume: 0, totalRefund: 0, previousTotalRefund: 0, netConsume: 0, previousNetConsume: 0, byType: [] });
let usageTrendChart: echarts.ECharts;
let usageTypeChart: echarts.ECharts;
let qualityRateChart: echarts.ECharts;

const usageTrendOption = {
  title: { text: "每日积分消耗", left: "2%", padding: [10, 0] },
  tooltip: { trigger: "axis" },
  legend: { data: ["本期消费", "上期消费"] },
  grid: { top: "60px", left: "2%", right: "4%", bottom: "3%", containLabel: true },
  xAxis: { type: "category", boundaryGap: false, data: [], splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  yAxis: { type: "value", splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  series: [
    { name: "本期消费", type: "bar", itemStyle: { color: "#409EFF" }, data: [] },
    { name: "上期消费", type: "line", symbol: "none", lineStyle: { type: "dashed", color: "#909399", width: 1 }, itemStyle: { color: "#909399" }, data: [] },
  ],
};

const usageTypeOption = {
  title: { text: "消费构成（按任务类型）", left: "2%", padding: [10, 0] },
  tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
  grid: { top: "60px", left: "2%", right: "8%", bottom: "3%", containLabel: true },
  xAxis: { type: "value", splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  yAxis: { type: "category", data: [], inverse: true, splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  series: [{ name: "消费", type: "bar", itemStyle: { color: "#409EFF" }, data: [] }],
};

async function getUsageInfo() {
  const [startDate, endDate] = dateRange.value;
  if (!startDate || !endDate) return;
  const res = await apiDashboard.getUsageStatistic({ startDate, endDate });
  usageData.value = res.data;
  usageTrendOption.xAxis.data = res.data.date;
  usageTrendOption.series[0].data = res.data.consume;
  usageTrendOption.series[1].data = res.data.previousConsume;
  const trendDom = document.getElementById("usage-trend") as HTMLElement;
  const existingTrend = echarts.getInstanceByDom(trendDom);
  if (existingTrend) existingTrend.dispose();
  usageTrendChart = echarts.init(trendDom);
  usageTrendChart.setOption(usageTrendOption);
  const byType = res.data.byType || [];
  usageTypeOption.yAxis.data = byType.map((t: any) => t.type);
  usageTypeOption.series[0].data = byType.map((t: any) => t.total);
  const typeDom = document.getElementById("usage-type") as HTMLElement;
  const existingType = echarts.getInstanceByDom(typeDom);
  if (existingType) existingType.dispose();
  usageTypeChart = echarts.init(typeDom);
  usageTypeChart.setOption(usageTypeOption);
}

// ===== 任务质量 =====
const qualityData = ref<any>({ tasks: [], previousTasks: [] });

const qualityRateOption = {
  title: { text: "各类任务成功率", left: "2%", padding: [10, 0] },
  tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
  grid: { top: "60px", left: "2%", right: "8%", bottom: "3%", containLabel: true },
  xAxis: { type: "value", max: 100, splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  yAxis: { type: "category", data: [], inverse: true, splitLine: { show: true, lineStyle: { color: ["#ffffff1a"], width: 1 } } },
  series: [{ name: "成功率", type: "bar", data: [], itemStyle: { color: "#67C23A" }, label: { show: true, position: "right", formatter: "{c}%" } }],
};

async function getQualityInfo() {
  const [startDate, endDate] = dateRange.value;
  if (!startDate || !endDate) return;
  const res = await apiDashboard.getTaskQualityStatistic({ startDate, endDate });
  qualityData.value = res.data;
  const tasks = res.data.tasks || [];
  qualityRateOption.yAxis.data = tasks.map((t: any) => t.label);
  qualityRateOption.series[0].data = tasks.map((t: any) => (t.successRate == null ? 0 : t.successRate));
  const dom = document.getElementById("quality-rate") as HTMLElement;
  const existing = echarts.getInstanceByDom(dom);
  if (existing) existing.dispose();
  qualityRateChart = echarts.init(dom);
  qualityRateChart.setOption(qualityRateOption);
}

watch(groupBy, () => getRevenueInfo());

function deltaClass(current: any, previous: any): string {
  const { direction } = deltaPct(Number(current || 0), Number(previous || 0));
  if (direction === "up") return "delta-up";
  if (direction === "down") return "delta-down";
  return "delta-flat";
}

function deltaText(current: any, previous: any): string {
  const { pct, direction } = deltaPct(Number(current || 0), Number(previous || 0));
  if (pct === null) return direction === "up" ? "新增" : "-";
  if (direction === "flat") return "持平";
  const arrow = direction === "up" ? "↑" : "↓";
  return `${arrow} ${Math.abs(pct)}%`;
}

const chatChartsOption = {
  title: {
    text: "对话统计",
    left: "2%",
    padding: [10, 0],
  },
  tooltip: {
    trigger: "axis",
    axisPointer: {
      type: "cross",
      label: {
        backgroundColor: "#6a7985",
      },
    },
  },
  legend: {
    top: "30px",
    data: [
      {
        name: "对话数量",
        icon: "rect",
        itemWidth: 10,
        itemHeight: 5,
      },
      {
        name: "绘画数量",
        icon: "rect",
      },
      {
        name: "视频数量",
        icon: "rect",
      },
      {
        name: "上期对话",
        icon: "rect",
        itemWidth: 10,
        itemHeight: 5,
      },
      {
        name: "上期绘画",
        icon: "rect",
      },
      {
        name: "上期视频",
        icon: "rect",
      },
    ],
  },
  toolbox: {
    feature: {
      saveAsImage: {},
      restore: {},
      magicType: {
        type: ["line", "bar", "stack"],
      },
    },
    right: "60px",
  },
  grid: {
    top: "80px",
    left: "2%",
    right: "4%",
    bottom: "3%",
    containLabel: true,
  },
  xAxis: [
    {
      type: "category",
      boundaryGap: false,
      data: [],
      splitLine: {
        show: true,
        lineStyle: {
          color: ["#ffffff1a"],
          width: 1,
          type: "solid",
        },
      },
    },
  ],
  yAxis: [
    {
      type: "value",
      splitLine: {
        show: true,
        lineStyle: {
          width: 1,
          color: ["#ffffff1a"],
          type: "solid",
        },
      },
    },
  ],
  series: [
    {
      name: "对话数量",
      type: "bar",
      smooth: true,
      itemStyle: {},
      areaStyle: {
        color: "rgba(17, 76, 255, 0.2)",
      },
      emphasis: {
        focus: "series",
      },
      data: [],
    },
    {
      name: "绘画数量",
      type: "bar",
      smooth: true,
      itemStyle: {},
      areaStyle: {
        color: "#00d7ff33",
      },
      emphasis: {
        focus: "series",
      },
      data: [],
    },
    {
      name: "视频数量",
      type: "bar",
      smooth: true,
      itemStyle: {
        color: "#9fe6b8",
      },
      areaStyle: {
        color: "rgba(159, 230, 184, 0.2)",
      },
      emphasis: {
        focus: "series",
      },
      data: [],
    },
    {
      name: "上期对话",
      type: "line",
      smooth: true,
      lineStyle: { type: "dashed", color: "#909399", width: 1 },
      itemStyle: { color: "#909399" },
      symbol: "none",
      data: [],
    },
    {
      name: "上期绘画",
      type: "line",
      smooth: true,
      lineStyle: { type: "dashed", color: "#909399", width: 1 },
      itemStyle: { color: "#909399" },
      symbol: "none",
      data: [],
    },
    {
      name: "上期视频",
      type: "line",
      smooth: true,
      lineStyle: { type: "dashed", color: "#909399", width: 1 },
      itemStyle: { color: "#909399" },
      symbol: "none",
      data: [],
    },
  ],
};

const baiduVisitChartsOption = {
  title: {
    text: "访问量统计",
    left: "2%",
    padding: [10, 0],
  },
  tooltip: {
    trigger: "axis",
  },
  legend: {
    data: ["pv", "uv", "ip"],
  },
  toolbox: {
    feature: {
      saveAsImage: {},
      restore: {},
      magicType: {
        type: ["line", "bar", "stack"],
      },
    },
    right: "60px",
  },
  grid: {
    top: "80px",
    left: "2%",
    right: "4%",
    bottom: "3%",
    containLabel: true,
  },
  xAxis: {
    type: "category",
    boundaryGap: false,
    data: [],
    splitLine: {
      show: true,
      lineStyle: {
        // 分隔线样式
        color: ["#ffffff1a"],
        width: 1,
        type: "solid",
      },
    },
  },
  yAxis: {
    type: "value",
    splitLine: {
      show: true,
      lineStyle: {
        width: 1,
        color: ["#ffffff1a"],
        type: "solid",
      },
    },
  },
  series: [
    {
      name: "pv",
      type: "bar",
      smooth: true,
      areaStyle: {
        color: "rgba(17, 76, 255, 0.2)",
      },
      data: [],
    },
    {
      name: "uv",
      type: "bar",
      smooth: true,
      areaStyle: {
        color: "#00d7ff33",
      },
      data: [],
    },
    {
      name: "ip",
      smooth: true,
      areaStyle: {
        color: "rgba(0, 215, 255, 0.2)",
      },
      type: "bar",
      data: [],
    },
  ],
};

const daysList = [
  {
    label: 7,
    value: "最近七天",
  },
  {
    label: 15,
    value: "最近半月",
  },
  {
    label: 30,
    value: "最近一月",
  },
  {
    label: 90,
    value: "最近三月",
  },
];

// 异步获取api
async function dynamicGetApi() {
  const res = await import("@/api/modules/dashboard");
  apiDashboard = res.default;
}


async function getBaiduVisitInfo() {
  const res = await apiDashboard.getBaiduVisit({ days: baiduDays.value });
  const { data } = res;
  baiduVisitChartsOption.xAxis.data = data.items[0].map((t: Array<{}>) => t[0]);
  baiduVisitChartsOption.series.forEach((item, index) => {
    item.data = data.items[1].map((t: Array<{}>) => t[index]);
  });
  const chartDom = document.getElementById("baidu") as HTMLElement;
  const existing = echarts.getInstanceByDom(chartDom);
  if (existing) existing.dispose();
  baiduCharts = echarts.init(chartDom);
  baiduCharts.setOption(baiduVisitChartsOption);
}

async function getChatStatisticInfo() {
  const [startDate, endDate] = dateRange.value;
  if (!startDate || !endDate) return;
  const res = await apiDashboard.getChatStatisticByRange({ startDate, endDate });
  const { date, chat, draw, video, previous } = res.data;
  chatChartsOption.xAxis[0].data = date;
  chatChartsOption.series[0].data = chat;
  chatChartsOption.series[1].data = draw;
  chatChartsOption.series[2].data = video;
  // 上期对比虚线（previous 仅区间模式存在；days 模式后端不带 previous）
  chatChartsOption.series[3].data = previous?.chat ?? [];
  chatChartsOption.series[4].data = previous?.draw ?? [];
  chatChartsOption.series[5].data = previous?.video ?? [];
  const chartDom = document.getElementById("chat") as HTMLElement;
  const existing = echarts.getInstanceByDom(chartDom);
  if (existing) existing.dispose();
  charCharts = echarts.init(chartDom);
  charCharts.setOption(chatChartsOption);
}

watch(dateRange, () => {
  getBaseInfoByRange();
  getChatStatisticInfo();
  getRevenueInfo();
  getUsageInfo();
  getQualityInfo();
});

watch(colorScheme, () => {
  changeColorScheme();
});

function changeColorScheme() {
  const colorScheme = settingsStore.settings.app.colorScheme;
  const lineColor = colorScheme === "dark" ? ["#ffffff1a"] : ["#0000001a"];
  chatChartsOption.yAxis[0].splitLine.lineStyle.color = lineColor;
  chatChartsOption.xAxis[0].splitLine.lineStyle.color = lineColor;
  charCharts.setOption(chatChartsOption);
  baiduVisitChartsOption.yAxis.splitLine.lineStyle.color = lineColor;
  baiduVisitChartsOption.xAxis.splitLine.lineStyle.color = lineColor;
  baiduCharts.setOption(baiduVisitChartsOption);
  revenueTrendOption.yAxis.splitLine.lineStyle.color = lineColor;
  revenueTrendOption.xAxis.splitLine.lineStyle.color = lineColor;
  if (revenueTrendChart) revenueTrendChart.setOption(revenueTrendOption);
  revenueGroupOption.yAxis.splitLine.lineStyle.color = lineColor;
  revenueGroupOption.xAxis.splitLine.lineStyle.color = lineColor;
  if (revenueGroupChart) revenueGroupChart.setOption(revenueGroupOption);
  usageTrendOption.yAxis.splitLine.lineStyle.color = lineColor;
  usageTrendOption.xAxis.splitLine.lineStyle.color = lineColor;
  if (usageTrendChart) usageTrendChart.setOption(usageTrendOption);
  usageTypeOption.yAxis.splitLine.lineStyle.color = lineColor;
  usageTypeOption.xAxis.splitLine.lineStyle.color = lineColor;
  if (usageTypeChart) usageTypeChart.setOption(usageTypeOption);
  qualityRateOption.yAxis.splitLine.lineStyle.color = lineColor;
  qualityRateOption.xAxis.splitLine.lineStyle.color = lineColor;
  if (qualityRateChart) qualityRateChart.setOption(qualityRateOption);
}

onMounted(async () => {
  await dynamicGetApi();
  getBaseInfoByRange();
  await Promise.all([
    getChatStatisticInfo(),
    getBaiduVisitInfo(),
    getRevenueInfo(),
    getUsageInfo(),
    getQualityInfo(),
  ]);
  changeColorScheme();
});

onMounted(() => {
  observer = new ResizeObserver(() => {
    charCharts && charCharts.resize();
    baiduCharts && baiduCharts.resize();
    revenueTrendChart && revenueTrendChart.resize();
    revenueGroupChart && revenueGroupChart.resize();
    usageTrendChart && usageTrendChart.resize();
    usageTypeChart && usageTypeChart.resize();
    qualityRateChart && qualityRateChart.resize();
  });
  const chatElm = document.getElementById("chat");
  chatElm && observer?.observe(chatElm);
  const baiduElm = document.getElementById("baidu");
  baiduElm && observer?.observe(baiduElm);
  const revTrendElm = document.getElementById("revenue-trend");
  revTrendElm && observer?.observe(revTrendElm);
  const revGroupElm = document.getElementById("revenue-group");
  revGroupElm && observer?.observe(revGroupElm);
  const usageTrendElm = document.getElementById("usage-trend");
  usageTrendElm && observer?.observe(usageTrendElm);
  const usageTypeElm = document.getElementById("usage-type");
  usageTypeElm && observer?.observe(usageTypeElm);
  const qualityElm = document.getElementById("quality-rate");
  qualityElm && observer?.observe(qualityElm);
});

onBeforeMount(() => {
  observer && observer.disconnect();
});
</script>

<template>
  <Layout>
    <div style="padding: 15px">
      <!-- <el-alert class="mb-3" :closable="false" title="当前是【演示账号】" description="演示账号无权操作编辑数据、无法查看邮箱、卡密、key等敏感信息、无法删除数据、仅可以查看有效的信息、如果您想体验超级管理员的权限、请联系作者、请合理使用演示账号、如果您有好的提议、欢迎联系作者反馈！" type="error" effect="dark" /> -->
      <el-card class="mb-3">
        <div class="flex align-center justify-between" style="flex-wrap: wrap; gap: 10px">
          <div class="flex align-center" style="gap: 10px">
            <el-icon><Calendar /></el-icon>
            <span class="font-bold">数据时间范围</span>
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              value-format="YYYY-MM-DD"
              :clearable="false"
              style="width: 260px"
            />
          </div>
          <el-radio-group :model-value="rangeTitle" @change="onShortcutChange">
            <el-radio-button value="今日">今日</el-radio-button>
            <el-radio-button value="近7天">近7天</el-radio-button>
            <el-radio-button value="近30天">近30天</el-radio-button>
            <el-radio-button value="近90天">近90天</el-radio-button>
          </el-radio-group>
        </div>
      </el-card>
      <el-row :gutter="10" class="dashboard-stats-row" v-loading="rangeLoading">
        <el-col class="stat-col mb-3">
          <el-card>
            <template #header>
              <div class="flex align-center">
                <el-icon><UserFilled /></el-icon>
                <span class="ml-1 font-bold">{{ rangeTitle }}新增用户</span>
              </div>
            </template>
            <div class="stat-main">
              <b class="font-6">{{ formatInt(baseRange.current.userCount || 0) }}</b>
              <span :class="deltaClass(baseRange.current.userCount, baseRange.previous.userCount)">
                {{ deltaText(baseRange.current.userCount, baseRange.previous.userCount) }}
              </span>
            </div>
            <div class="stat-sub">{{ prevTitle }}</div>
          </el-card>
        </el-col>
        <el-col class="stat-col mb-3">
          <el-card>
            <template #header>
              <div class="flex align-center">
                <el-icon><ChatLineSquare /></el-icon>
                <span class="ml-1 font-bold">{{ rangeTitle }}对话数量</span>
              </div>
            </template>
            <div class="stat-main">
              <b class="font-6">{{ formatInt(baseRange.current.newChatCount || 0) }}</b>
              <span :class="deltaClass(baseRange.current.newChatCount, baseRange.previous.newChatCount)">
                {{ deltaText(baseRange.current.newChatCount, baseRange.previous.newChatCount) }}
              </span>
            </div>
            <div class="stat-sub">{{ prevTitle }}</div>
          </el-card>
        </el-col>
        <el-col class="stat-col mb-3">
          <el-card>
            <template #header>
              <div class="flex align-center">
                <el-icon><MagicStick /></el-icon>
                <span class="ml-1 font-bold">{{ rangeTitle }}绘画数量</span>
              </div>
            </template>
            <div class="stat-main">
              <b class="font-6">{{ formatInt(baseRange.current.newDrawCount || 0) }}</b>
              <span :class="deltaClass(baseRange.current.newDrawCount, baseRange.previous.newDrawCount)">
                {{ deltaText(baseRange.current.newDrawCount, baseRange.previous.newDrawCount) }}
              </span>
            </div>
            <div class="stat-sub">{{ prevTitle }}</div>
          </el-card>
        </el-col>
        <el-col class="stat-col mb-3">
          <el-card>
            <template #header>
              <div class="flex align-center">
                <el-icon><VideoPlay /></el-icon>
                <span class="ml-1 font-bold">{{ rangeTitle }}视频数量</span>
              </div>
            </template>
            <div class="stat-main">
              <b class="font-6">{{ formatInt(baseRange.current.newVideoCount || 0) }}</b>
              <span :class="deltaClass(baseRange.current.newVideoCount, baseRange.previous.newVideoCount)">
                {{ deltaText(baseRange.current.newVideoCount, baseRange.previous.newVideoCount) }}
              </span>
            </div>
            <div class="stat-sub">{{ prevTitle }}</div>
          </el-card>
        </el-col>
        <el-col class="stat-col mb-3">
          <el-card>
            <template #header>
              <div class="flex align-center">
                <el-icon><Compass /></el-icon>
                <span class="ml-1 font-bold">{{ rangeTitle }}订单数量</span>
              </div>
            </template>
            <div class="stat-main">
              <b class="font-6">{{ formatInt(baseRange.current.newOrderCount || 0) }}</b>
              <span :class="deltaClass(baseRange.current.newOrderCount, baseRange.previous.newOrderCount)">
                {{ deltaText(baseRange.current.newOrderCount, baseRange.previous.newOrderCount) }}
              </span>
            </div>
            <div class="stat-sub">{{ prevTitle }}</div>
          </el-card>
        </el-col>
      </el-row>

      <el-card style="width: 100%" class="mb-5">
        <template #header>
          <div class="flex align-center justify-between">
            <div>
              <el-icon><Histogram /></el-icon>
              <span class="ml-1 font-bold">对话信息统计</span>
              <span class="range-hint">{{ rangeTitle }}（虚线为上期对比）</span>
            </div>
          </div>
        </template>
        <div id="chat" />
      </el-card>

      <el-card style="width: 100%" class="mb-5">
        <template #header>
          <div class="flex align-center justify-between" style="flex-wrap: wrap; gap: 10px">
            <div>
              <el-icon><Wallet /></el-icon>
              <span class="ml-1 font-bold">收入分析</span>
              <span class="range-hint">{{ rangeTitle }}</span>
            </div>
            <el-radio-group v-model="groupBy">
              <el-radio-button value="package">按套餐</el-radio-button>
              <el-radio-button value="channel">按支付渠道</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <div class="revenue-summary">
          <div class="revenue-total">
            <span class="label">{{ rangeTitle }}总收入</span>
            <b class="font-6">{{ formatMoney(revenueData.total || 0) }}</b>
            <span :class="deltaClass(revenueData.total, revenueData.previousTotal)">
              {{ deltaText(revenueData.total, revenueData.previousTotal) }}
            </span>
          </div>
          <div class="revenue-sub">{{ prevTitle }}</div>
        </div>
        <el-row :gutter="10">
          <el-col :xs="24" :md="14">
            <div id="revenue-trend" />
          </el-col>
          <el-col :xs="24" :md="10">
            <div id="revenue-group" />
          </el-col>
        </el-row>
      </el-card>

      <el-card style="width: 100%" class="mb-5">
        <template #header>
          <div class="flex align-center justify-between" style="flex-wrap: wrap; gap: 10px">
            <div>
              <el-icon><Wallet /></el-icon>
              <span class="ml-1 font-bold">积分消耗</span>
              <span class="range-hint">{{ rangeTitle }}</span>
            </div>
          </div>
        </template>
        <div class="usage-summary">
          <div class="usage-item">
            <span class="label">区间消费</span>
            <b class="font-6">{{ formatInt(usageData.totalConsume || 0) }}</b>
            <span :class="deltaClass(usageData.totalConsume, usageData.previousTotalConsume)">
              {{ deltaText(usageData.totalConsume, usageData.previousTotalConsume) }}
            </span>
          </div>
          <div class="usage-item">
            <span class="label">区间退费</span>
            <b class="font-6 refund-num">{{ formatInt(usageData.totalRefund || 0) }}</b>
            <span :class="deltaClass(usageData.totalRefund, usageData.previousTotalRefund)">
              {{ deltaText(usageData.totalRefund, usageData.previousTotalRefund) }}
            </span>
          </div>
          <div class="usage-item">
            <span class="label">净消耗</span>
            <b class="font-6">{{ formatInt(usageData.netConsume || 0) }}</b>
            <span :class="deltaClass(usageData.netConsume, usageData.previousNetConsume)">
              {{ deltaText(usageData.netConsume, usageData.previousNetConsume) }}
            </span>
          </div>
          <div class="usage-sub">{{ prevTitle }}</div>
        </div>
        <el-row :gutter="10">
          <el-col :xs="24" :md="14">
            <div id="usage-trend" />
          </el-col>
          <el-col :xs="24" :md="10">
            <div id="usage-type" />
          </el-col>
        </el-row>
      </el-card>

      <el-card style="width: 100%" class="mb-5">
        <template #header>
          <div class="flex align-center justify-between" style="flex-wrap: wrap; gap: 10px">
            <div>
              <el-icon><DataAnalysis /></el-icon>
              <span class="ml-1 font-bold">任务质量</span>
              <span class="range-hint">{{ rangeTitle }}</span>
            </div>
            <el-button type="primary" size="small" @click="$router.push('/statistic/task-failures')">查看失败详情</el-button>
          </div>
        </template>
        <el-row :gutter="10" class="quality-cards-row">
          <el-col v-for="t in qualityData.tasks" :key="t.type" :xs="12" :sm="8" :md="4" class="mb-2">
            <div class="quality-card">
              <div class="qc-label">{{ t.label }}</div>
              <div class="qc-rate">
                <b :class="t.successRate == null ? 'qc-na' : (t.successRate >= 90 ? 'qc-good' : t.successRate >= 70 ? 'qc-mid' : 'qc-bad')">
                  {{ t.successRate == null ? '-' : t.successRate + '%' }}
                </b>
              </div>
              <div class="qc-meta">
                成功 {{ t.success }} / 失败 <span class="qc-fail">{{ t.fail }}</span>
              </div>
              <div v-if="t.topReasons && t.topReasons.length" class="qc-reasons">
                <div v-for="r in t.topReasons.slice(0, 3)" :key="r.reason" class="qc-reason">
                  <el-tooltip :content="r.reason" placement="top">
                    <span class="qc-reason-text">{{ r.reason }}</span>
                  </el-tooltip>
                  <span class="qc-reason-count">×{{ r.count }}</span>
                </div>
              </div>
            </div>
          </el-col>
        </el-row>
        <div id="quality-rate" />
      </el-card>

      <el-card style="width: 100%" class="mb-5">
        <template #header>
          <div class="flex align-center justify-between">
            <div>
              <el-icon><Histogram /></el-icon>
              <span class="ml-1 font-bold">网站访客统计</span>
            </div>
            <div>
              <el-radio-group v-model="baiduDays" @change="getBaiduVisitInfo">
                <el-radio-button
                  v-for="item in daysList"
                  :key="item.value"
                  :value="item.label"
                >
                  {{ item.value }}
                </el-radio-button>
              </el-radio-group>
            </div>
          </div>
        </template>
        <div id="baidu" />
      </el-card>
    </div>
  </Layout>
</template>

<style lang="scss" scoped>
#chat,
#baidu {
  width: 100%;
  height: 350px;
  margin-top: 18px;
}

.stat-main {
  display: flex;
  align-items: baseline;
  gap: 8px;
  .delta-up {
    color: #67c23a;
    font-size: 13px;
    font-weight: 600;
  }
  .delta-down {
    color: #f56c6c;
    font-size: 13px;
    font-weight: 600;
  }
  .delta-flat {
    color: #909399;
    font-size: 13px;
  }
}
.stat-sub {
  margin-top: 6px;
  color: #909399;
  font-size: 12px;
}

.dashboard-stats-row {
  display: flex;
  flex-wrap: wrap;

  .stat-col {
    flex: 0 0 20%;
    max-width: 20%;
    min-width: 200px; /* 保证在极小屏幕下不会压缩得太难看 */

    @media (max-width: 1400px) {
      flex: 0 0 33.33%;
      max-width: 33.33%;
    }

    @media (max-width: 992px) {
      flex: 0 0 50%;
      max-width: 50%;
    }

    @media (max-width: 576px) {
      flex: 0 0 100%;
      max-width: 100%;
    }

    :deep(.el-card__header) {
      padding: 12px 15px;

      .flex.align-center {
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
        display: block; /* 保证 ellipsis 生效 */

        span {
          vertical-align: middle;
        }

        .el-icon {
          vertical-align: middle;
          margin-right: 4px;
        }
      }
    }
  }
}

.range-hint {
  margin-left: 8px;
  color: #909399;
  font-size: 12px;
  font-weight: normal;
}

#revenue-trend,
#revenue-group {
  width: 100%;
  height: 320px;
  margin-top: 18px;
}
.revenue-summary {
  margin-bottom: 8px;
  .revenue-total {
    display: flex;
    align-items: baseline;
    gap: 10px;
    .label {
      color: #909399;
      font-size: 13px;
    }
  }
  .revenue-sub {
    margin-top: 4px;
    color: #909399;
    font-size: 12px;
  }
  .delta-up {
    color: #67c23a;
    font-weight: 600;
  }
  .delta-down {
    color: #f56c6c;
    font-weight: 600;
  }
  .delta-flat {
    color: #909399;
  }
}

#usage-trend,
#usage-type {
  width: 100%;
  height: 320px;
  margin-top: 18px;
}
.usage-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 8px;
  .usage-item {
    display: flex;
    align-items: baseline;
    gap: 8px;
    .label {
      color: #909399;
      font-size: 13px;
    }
    .refund-num {
      color: #e6a23c;
    }
  }
  .usage-sub {
    width: 100%;
    color: #909399;
    font-size: 12px;
  }
  .delta-up { color: #67c23a; font-weight: 600; }
  .delta-down { color: #f56c6c; font-weight: 600; }
  .delta-flat { color: #909399; }
}

#quality-rate {
  width: 100%;
  height: 260px;
  margin-top: 18px;
}
.quality-cards-row {
  margin-bottom: 8px;
}
.quality-card {
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  padding: 10px 12px;
  .qc-label {
    color: #909399;
    font-size: 13px;
  }
  .qc-rate {
    margin: 4px 0;
    b {
      font-size: 20px;
    }
    .qc-good { color: #67c23a; }
    .qc-mid { color: #e6a23c; }
    .qc-bad { color: #f56c6c; }
    .qc-na { color: #909399; }
  }
  .qc-meta {
    font-size: 12px;
    color: #909399;
    .qc-fail { color: #f56c6c; }
  }
  .qc-reasons {
    margin-top: 6px;
    .qc-reason {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #909399;
      line-height: 18px;
      .qc-reason-text {
        max-width: 70%;
        overflow: hidden;
        white-space: nowrap;
        text-overflow: ellipsis;
      }
      .qc-reason-count { color: #e6a23c; }
    }
  }
}
</style>
