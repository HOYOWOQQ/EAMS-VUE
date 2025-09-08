<template>
  <div class="revenue-page">
    <!-- Header -->
    <div class="header">
      <div>
        <h1 class="title">收益儀表板</h1>
        <p class="subtitle">學費收入、獎學金支出與淨收益的總覽</p>
      </div>

      <!-- Date Range -->
      <div class="date-range">
        <label>
          開始
          <input type="date" v-model="query.start" @change="reloadAll" />
        </label>
        <span>—</span>
        <label>
          結束
          <input type="date" v-model="query.end" @change="reloadAll" />
        </label>
        <div class="quick-btns">
          <button class="btn" @click="setThisMonth">本月</button>
          <button class="btn" @click="setThisQuarter">本季</button>
          <button class="btn" @click="setLast30">近30天</button>
        </div>
      </div>
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <KpiCard
        label="總收入 (已收學費)"
        :value="fmt(overview.totalRevenue)"
        :delta="overview.revenueDelta"
        positive
      />
      <KpiCard
        label="應收帳款 (未繳)"
        :value="fmt(overview.accountsReceivable)"
        :delta="overview.arDelta"
      />
      <KpiCard
        label="獎學金支出"
        :value="fmt(overview.scholarshipExpense)"
        :delta="overview.scholarDelta"
      />
      <KpiCard
        label="淨收益"
        :value="fmt(overview.netIncome)"
        :delta="overview.netDelta"
        :emphasis="true"
      />
      <!--    <KpiCard
        label="退費"
        :value="fmt(overview.refundExpense)"
        :delta="overview.refundDelta"
      />  -->
    </div>

    <!-- Charts Row -->
    <div class="card">
      <div class="card-header">
        <h3>月度趨勢</h3>
        <small>收入 vs 獎學金支出 vs 淨收益</small>
      </div>
      <div class="chart-box chart-box--line">
        <canvas ref="lineChartRef"></canvas>
      </div>
    </div>

    <!-- 收入來源占比 -->
    <div class="card">
      <div class="card-header">
        <h3>收入來源占比</h3>
        <small>依課程/類別分佈</small>
      </div>
      <!-- ✅ 新增 wrapper，固定高度 -->
      <div class="chart-box chart-box--donut">
        <canvas ref="donutChartRef"></canvas>
      </div>

      <ul class="legend" v-if="breakdown.length">
        <li v-for="b in breakdown" :key="b.label">
          <span class="dot"></span>{{ b.label }}：{{ fmt(b.amount) }}
        </li>
      </ul>
    </div>

    <!-- Tables -->
    <div class="tables-grid">
      <div class="card table-card">
        <div class="card-header">
          <h3>收入明細（已收學費）</h3>
          <button class="btn ghost" @click="goTo('/payment')">
            查看全部 →
          </button>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>日期</th>
              <th>學生</th>
              <th>課程/科目</th>
              <th class="right">金額</th>
              <th>狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in income.rows" :key="row.id">
              <td>{{ d(row.payDate) }}</td>
              <td>{{ row.studentName }}</td>
              <td>{{ row.courseName || row.subjectName }}</td>
              <td class="right">{{ fmt(row.amount) }}</td>
              <td>
                <span class="pill success" v-if="row.payStatus === 'paid'"
                  >已繳</span
                ><span class="pill" v-else>—</span>
              </td>
            </tr>
            <tr v-if="!income.rows.length">
              <td colspan="5" class="empty">暫無資料</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="card table-card">
        <div class="card-header">
          <h3>支出明細（獎學金）</h3>
          <button class="btn ghost" @click="goTo('/wallet/backend')">
            查看全部 →
          </button>
        </div>
        <table class="table">
          <thead>
            <tr>
              <th>日期</th>
              <th>學生</th>
              <th>考卷/類別</th>
              <th class="right">金額</th>
              <th>狀態</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in expense.rows" :key="row.id">
              <td>{{ dt(row.grantTime) }}</td>
              <td>{{ row.studentName }}</td>
              <td>{{ row.examPaperName || row.type }}</td>
              <td class="right neg">{{ fmt(row.amount) }}</td>
              <td>
                <span class="pill success" v-if="row.status === 'granted'"
                  >已發</span
                >
                <span class="pill warn" v-else-if="row.status === 'revoked'"
                  >撤銷</span
                >
                <span class="pill">—</span>
              </td>
            </tr>
            <tr v-if="!expense.rows.length">
              <td colspan="5" class="empty">暫無資料</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import api from "@/api/fee/axios";
import { Chart } from "chart.js/auto";
import KpiCard from "@/components/base/KpiCard.vue";

// --- Utilities ---
const router = useRouter();
const today = () => new Date();
const toISODate = (d) => d.toISOString().slice(0, 10);

function firstDayOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function lastDayOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function firstDayOfQuarter(d) {
  const q = Math.floor(d.getMonth() / 3) * 3;
  return new Date(d.getFullYear(), q, 1);
}
function lastDayOfQuarter(d) {
  const q = Math.floor(d.getMonth() / 3) * 3;
  return new Date(d.getFullYear(), q + 3, 0);
}

// --- Query state ---
const query = reactive({
  start: toISODate(firstDayOfMonth(today())),
  end: toISODate(lastDayOfMonth(today())),
});

// --- Data state ---
const overview = reactive({
  totalRevenue: 0,
  accountsReceivable: 0,
  scholarshipExpense: 0,
  refundExpense: 0,
  netIncome: 0,
  revenueDelta: null,
  arDelta: null,
  scholarDelta: null,
  netDelta: null,
});

const series = ref([]);
const breakdown = ref([]);
const income = reactive({ rows: [] });
const expense = reactive({ rows: [] });
const refund = reactive({ rows: [] });

// --- Charts ---
const lineChartRef = ref(null);
const donutChartRef = ref(null);
let lineChart, donutChart;

function destroyCharts() {
  if (lineChart) {
    lineChart.destroy();
    lineChart = null;
  }
  if (donutChart) {
    donutChart.destroy();
    donutChart = null;
  }
}

function renderLineChart() {
  const toNum = (v) => (v == null ? 0 : Number(v));
  const labels = series.value.map((s) => s.label);
  const tuitionPaid = series.value.map((s) => toNum(s.tuitionPaid));
  const scholar = series.value.map((s) => toNum(s.scholarshipExpense));
  const refundAmt = series.value.map((s) => toNum(s.refundExpense));
  const net = series.value.map((s) => toNum(s.netIncome));

  const ctx = lineChartRef.value.getContext("2d");
  const maxY = Math.max(...tuitionPaid, ...scholar, ...net, 0) * 1.1;

  lineChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "收入(學費)",
          data: tuitionPaid,
          borderColor: "#4CAF50",
          borderWidth: 2,
          tension: 0.3,
        },
        // {
        //   label: "退費",
        //   data: refundAmt,
        //   borderColor: "#F44336",
        //   borderWidth: 2,
        //   tension: 0.3,
        // },
        {
          label: "支出(獎學金)",
          data: scholar,
          borderColor: "#9C27B0",
          borderWidth: 2,
          tension: 0.3,
        },
        {
          label: "淨收益",
          data: net,
          borderColor: "#2196F3",
          borderWidth: 2,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false, // ✅ 讓圖表依容器高度拉伸
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: maxY,
          grace: "5%",
          ticks: {
            callback: function (value) {
              // 顯示千分位 + "元"
              return new Intl.NumberFormat("zh-TW", {
                style: "currency",
                currency: "TWD",
                maximumFractionDigits: 0,
              }).format(value);
            },
          },
        },
      },
    },
  });
}

function renderDonut() {
  const labels = breakdown.value.map((b) => b.label);
  const values = breakdown.value.map((b) => b.amount);
  const ctx = donutChartRef.value.getContext("2d");

  donutChart = new Chart(ctx, {
    type: "doughnut",
    data: { labels, datasets: [{ data: values }] },
    options: {
      responsive: true,
      maintainAspectRatio: false, // ✅ 同上
      plugins: { legend: { position: "bottom" } },
    },
  });
}

// --- API calls ---
async function fetchOverview() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/overview", {
    params: { start, end },
  });
  Object.assign(overview, res.response);
}

async function fetchSeries() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/series", {
    params: { granularity: "month", start, end },
  });
  series.value = res?.response ?? [];
}

async function fetchBreakdown() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/breakdown", {
    params: { dimension: "courseType", start, end },
  });
  const data = res?.response ?? { content: [] };
  breakdown.rows = data.content || data.rows || [];
  breakdown.value = res?.response ?? [];
}

async function fetchIncome() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/income", {
    params: { page: 0, size: 10, start, end },
  });
  const data = res?.response ?? { content: [] };
  income.rows = data.content || data.rows || [];
}

async function fetchExpense() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/expense", {
    params: { page: 0, size: 10, start, end },
  });
  const data = res?.response ?? { content: [] };
  expense.rows = data.content || data.rows || [];
}

async function fetchRefund() {
  const { start, end } = query;
  const res = await api.get("/api/admin/revenue/refund", {
    params: { page: 0, size: 10, start, end },
  });
  const data = res?.response ?? { content: [] };
  refund.rows = data.content || data.rows || [];
}

console.log("計算結果:", overview);

async function reloadAll() {
  // if (lineChartRef.value) renderLineChart();
  // if (donutChartRef.value) renderDonut();
  await Promise.all([
    fetchOverview(),
    fetchSeries(),
    fetchBreakdown(),
    fetchIncome(),
    fetchExpense(),
    fetchRefund(),
  ]);
  destroyCharts();
  renderLineChart();
  renderDonut();
}

// --- Date quick set ---
function setThisMonth() {
  query.start = toISODate(firstDayOfMonth(today()));
  query.end = toISODate(lastDayOfMonth(today()));
  reloadAll();
}
function setThisQuarter() {
  query.start = toISODate(firstDayOfQuarter(today()));
  query.end = toISODate(lastDayOfQuarter(today()));
  reloadAll();
}
function setLast30() {
  const end = today();
  const start = new Date(end.getTime() - 29 * 24 * 3600 * 1000);
  query.start = toISODate(start);
  query.end = toISODate(end);
  reloadAll();
}

// --- Helpers ---
const fmt = (n) =>
  n == null
    ? "-"
    : new Intl.NumberFormat("zh-TW", {
        style: "currency",
        currency: "TWD",
        maximumFractionDigits: 0,
      }).format(n);
const d = (s) => (s ? new Date(s).toLocaleDateString() : "");
const dt = (s) => (s ? new Date(s).toLocaleDateString("zh-TW") : "");
function goTo(path) {
  router.push(path);
}

onMounted(() => reloadAll());
</script>

<style scoped>
/* ✅ 固定兩張圖的高度（可依喜好調整） */
.chart-box {
  height: 280px;
}
.chart-box--donut {
  height: 260px;
}

/* ✅ 避免 grid 佔滿整個卡片高度 */
.card {
  align-items: start;
}

/* （可選）保險：就算外層搞怪，也限制 canvas 最高高度 */
.chart-box canvas {
  max-height: 100%;
  width: 100%;
}

.revenue-page {
  display: grid;
  gap: 16px;
  padding: 16px;
}
.header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.title {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
}
.subtitle {
  margin: 2px 0 0;
  color: #6b7280;
}
.date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}
.date-range label {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  color: #6b7280;
}
.date-range input[type="date"] {
  padding: 6px 10px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}
.quick-btns {
  display: flex;
  gap: 6px;
}
.btn {
  padding: 8px 12px;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
  cursor: pointer;
}
.btn:hover {
  background: #f8fafc;
}
.btn.ghost {
  background: transparent;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}
.kpi {
  border: 1px solid #eef2f7;
  border-radius: 14px;
  padding: 16px;
  background: #fff;
  display: grid;
  gap: 6px;
}
.kpi.emphasis {
  border-color: #dbeafe;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.08);
}
.kpi-label {
  color: #64748b;
  font-size: 13px;
}
.kpi-value {
  font-size: 22px;
  font-weight: 800;
}
.kpi-delta {
  font-size: 12px;
  color: #6b7280;
}
.kpi-delta .up {
  color: #16a34a;
  font-weight: 700;
  margin-right: 6px;
}
.kpi-delta .down {
  color: #dc2626;
  font-weight: 700;
  margin-right: 6px;
}

.charts-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 12px;
}
.card {
  border: 1px solid #eef2f7;
  border-radius: 14px;
  background: #fff;
  padding: 14px;
  display: grid;
  gap: 10px;
}
.card-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}
.legend {
  margin: 0;
  padding: 0 10px;
  list-style: none;
  display: grid;
  gap: 6px;
}
.legend .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #93c5fd;
  display: inline-block;
  margin-right: 6px;
}

.tables-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.table-card {
  overflow: hidden;
}
.table {
  width: 100%;
  border-collapse: collapse;
}
.table thead th {
  text-align: left;
  font-weight: 600;
  color: #475569;
  background: #f8fafc;
  padding: 10px;
  border-bottom: 1px solid #e5e7eb;
}
.table tbody td {
  padding: 10px;
  border-bottom: 1px solid #f1f5f9;
}
.table .right {
  text-align: right;
}
.empty {
  text-align: center;
  color: #94a3b8;
  padding: 16px;
}
.pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: #e2e8f0;
  font-size: 12px;
  color: #475569;
}
.pill.success {
  background: #dcfce7;
  color: #15803d;
}
.pill.warn {
  background: #fee2e2;
  color: #b91c1c;
}
.neg {
  color: #b91c1c;
}

@media (max-width: 1100px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .charts-grid {
    grid-template-columns: 1fr;
  }
  .tables-grid {
    grid-template-columns: 1fr;
  }
}
</style>
