<template>
  <div class="page-container">
    <ToastHost
      v-if="error"
      :messages="[{ type: 'error', text: error }]"
      @close="error = ''"
    />

    <BaseSection title="篩選條件" icon="📊">
      <form class="filters" @submit.prevent>
        <div class="row">
          <div class="col">
            <label class="label">顯示維度</label>
            <div class="toggle-group">
              <BaseButton
                type="button"
                :variant="filters.groupBy === 'month' ? 'primary' : 'ghost'"
                @click="setGroup('month')"
                >月份</BaseButton
              >
              <BaseButton
                type="button"
                :variant="filters.groupBy === 'week' ? 'primary' : 'ghost'"
                @click="setGroup('week')"
                >週</BaseButton
              >
              <BaseButton
                type="button"
                :variant="filters.groupBy === 'day' ? 'primary' : 'ghost'"
                @click="setGroup('day')"
                >日</BaseButton
              >
            </div>
          </div>

          <div class="col">
            <BaseSelect
              label="年份"
              v-model="filters.year"
              :options="yearOptions"
              :disabled="loading"
            />
          </div>

          <div class="col" v-if="filters.groupBy !== 'month'">
            <BaseSelect
              label="月份"
              v-model="filters.month"
              :options="monthOptions"
              :disabled="loading"
            />
          </div>

          <div class="col">
            <BaseSelect
              label="課程（可選）"
              v-model="filters.courseId"
              :options="courseOptions"
              :disabled="loading || loadingCourses"
            />
          </div>

          <div class="col actions">
            <BaseButton type="button" :disabled="loading" @click="refresh"
              >更新</BaseButton
            >
          </div>
        </div>
      </form>
    </BaseSection>

    <div class="chart-card">
      <div v-if="loading" class="skeleton">載入中…</div>
      <div v-else class="chart-wrap">
        <Line :data="chartData" :options="chartOptions" :height="360" />
      </div>
    </div>

    <BaseSection title="說明" icon="ℹ️">
      <ul class="notes">
        <li>出席率 = 已出席 /（已出席 + 未出席 + 請假），以百分比顯示。</li>
        <li>
          切換「月份 / 週 /
          日」可查看不同粒度的趨勢；選擇月份後可看該月的週或日曲線。
        </li>
      </ul>
    </BaseSection>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from "vue";
import axios from "axios";
import { Line } from "vue-chartjs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

// 你的基礎元件都在 components/base

import BaseSection from "@/components/base/BaseSection.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import ToastHost from "@/components/base/ToastHost.vue";

// 共用 API base（跟你其他頁面一致）
import { API_BASE_URL } from "@/config/api";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

// ---------------- Axios（與出缺勤查詢頁相同風格） ----------------
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: false, // JWT 放 Header
  headers: { "Content-Type": "application/json" },
});
api.interceptors.request.use((cfg) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("jwtToken");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      // 視你的專案：這裡可 router.push('/login') 或丟錯
      console.warn("未授權，請登入");
    }
    return Promise.reject(err);
  }
);

// API endpoint（和後端 Controller 保持一致）
const API_ANALYTICS = "/api/attendance/analytics";
const API_COURSES_FOR_TREND = "/api/attendance/analytics/courses";

// -------- 下拉選項
const now = new Date();
const currentYear = now.getFullYear();
const yearOptions = Array.from({ length: 4 }, (_, i) => ({
  label: `${currentYear - i} 年`,
  value: currentYear - i,
}));
const monthOptions = Array.from({ length: 12 }, (_, i) => ({
  label: `${i + 1} 月`,
  value: i + 1,
}));
const courseOptions = ref([{ label: "全部課程", value: "" }]);
const loadingCourses = ref(false);

async function loadCourses() {
  try {
    loadingCourses.value = true;
    error.value = ""; // 讓 ToastHost 能顯示錯誤

    const { year, month, groupBy } = filters.value;
    // 只有週/日才需要帶 month
    const params = { year, ...(groupBy !== "month" ? { month } : {}) };

    const { data: payload } = await api.get(API_COURSES_FOR_TREND, { params });
    const raw = payload?.data ?? payload ?? [];

    const opts = (Array.isArray(raw) ? raw : []).map((c) => ({
      label: c.name,
      value: String(c.id), // 建議轉字串，避免 Number/Long 型別比對失敗
    }));

    // 保留既有選擇（若存在）
    const current = String(filters.value.courseId ?? "");
    const exists = opts.some((o) => String(o.value) === current);

    courseOptions.value = [{ label: "全部課程", value: "" }, ...opts];
    if (!exists) filters.value.courseId = "";
  } catch (e) {
    console.error(e);
    error.value =
      e?.response?.data?.message || e?.message || "課程清單載入失敗";
    courseOptions.value = [{ label: "全部課程", value: "" }];
  } finally {
    loadingCourses.value = false;
  }
}

// -------- 狀態
const loading = ref(false);
const error = ref("");
const trendPoints = ref([]); // [{label, present, total, rate}]

const filters = ref({
  groupBy: "month", // month | week | day
  year: currentYear,
  month: now.getMonth() + 1,
  courseId: "",
});

// -------- 行為
const setGroup = (g) => {
  if (filters.value.groupBy !== g) filters.value.groupBy = g;
};
const refresh = () => fetchAttendanceTrend({ ...filters.value });

watch(
  () => ({ ...filters.value }),
  () => refresh(),
  { deep: true }
);
onMounted(async () => {
  await loadCourses();
  refresh();
});

// -------- Chart.js data / options
const chartData = computed(() => toChartData(trendPoints.value));
const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: { display: true, labels: { color: "#111827" } }, // 深色字
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const name = ctx.dataset.label;
          const v = ctx.parsed.y;
          return ctx.dataset.yAxisID === "y"
            ? `${name}: ${v.toFixed?.(1) ?? v}%`
            : `${name}: ${Math.round(v)}`;
        },
      },
    },
    title: { display: false },
  },
  scales: {
    // 左軸：百分比
    y: {
      type: "linear",
      position: "left",
      min: 0,
      max: 100,
      ticks: { color: "#374151", callback: (v) => `${v}%` },
      grid: { drawBorder: false, color: "rgba(0,0,0,0.06)" },
    },
    // 右軸：缺席數
    y1: {
      type: "linear",
      position: "right",
      beginAtZero: true,
      ticks: { color: "#991b1b", precision: 0 },
      grid: { drawOnChartArea: false }, // 不疊網格
    },
    x: { ticks: { color: "#374151" }, grid: { display: false } },
  },
};

// ==============================
// 內嵌「API 呼叫 + 正規化」(axios 版，簡單！)
// ==============================
async function fetchAttendanceTrend(params) {
  loading.value = true;
  error.value = "";
  try {
    const query = {
      groupBy: params.groupBy,
      year: params.year,
      // 只有週/日才帶 month
      ...(params.groupBy !== "month" ? { month: params.month } : {}),
      // 有選課程才帶
      ...(params.courseId ? { courseId: params.courseId } : {}),
    };
    const { data: payload } = await api.get(API_ANALYTICS, { params: query });
    const list = Array.isArray(payload) ? payload : payload?.data ?? [];
    trendPoints.value = normalizeTrend(params, list);
  } catch (e) {
    console.error(e);
    error.value = e?.response?.data?.message || e?.message || "載入失敗";
    trendPoints.value = [];
  } finally {
    loading.value = false;
  }
}

function normalizeTrend(params, list) {
  const { groupBy, year, month } = params;

  if (groupBy === "month") {
    const map = new Map(
      list.map((item) => [
        Number(item.month || item.label?.replace("月", "")),
        item,
      ])
    );
    return Array.from({ length: 12 }, (_, i) =>
      point(map.get(i + 1), `${i + 1}月`)
    );
  }

  if (groupBy === "week") {
    const map = new Map(
      list.map((item) => [
        Number(item.week || item.label?.replace("第", "").replace("週", "")),
        item,
      ])
    );
    const weeks = guessWeeksCount(year, month);
    return Array.from({ length: weeks }, (_, i) =>
      point(map.get(i + 1), `第${i + 1}週`)
    );
  }

  const days = daysInMonth(year, month);
  const map = new Map(
    list.map((item) => [Number(item.day || item.label), item])
  );
  return Array.from({ length: days }, (_, i) =>
    point(map.get(i + 1), String(i + 1))
  );
}

function point(src, label) {
  const present = Number(src?.present ?? src?.presentCount ?? 0);
  const total = Number(src?.total ?? src?.totalCount ?? 0);
  const rate = total > 0 ? (present / total) * 100 : 0;
  return { label, present, total, rate };
}

function toChartData(points) {
  const labels = points.map((p) => p.label);

  const rates = points.map(
    (p) => Number(p.rate?.toFixed?.(2) ?? p.rate ?? 0) || 0
  );
  const absents = points.map((p) => {
    const total = Number(p.total ?? p.totalCount ?? 0);
    const present = Number(p.present ?? p.presentCount ?? 0);
    return Math.max(0, total - present);
  });

  return {
    labels,
    datasets: [
      {
        label: "出席率",
        data: rates,
        yAxisID: "y", // 左軸（%）
        fill: true,
        tension: 0.35,
        pointRadius: 3,
        borderWidth: 2,
        // 顏色：藍
        borderColor: "rgba(37, 99, 235, 1)", // #2563eb
        backgroundColor: "rgba(37, 99, 235, 0.15)",
        pointBackgroundColor: "rgba(37, 99, 235, 1)",
        pointBorderColor: "#fff",
      },
      {
        label: "缺席數量",
        data: absents,
        yAxisID: "y1", // 右軸（數量）
        fill: false,
        tension: 0.35,
        pointRadius: 3,
        borderWidth: 3,
        borderDash: [6, 3],
        // 顏色：紅
        borderColor: "rgba(220, 38, 38, 1)", // #dc2626
        backgroundColor: "transparent",
        pointBackgroundColor: "rgba(220, 38, 38, 1)",
        pointBorderColor: "#fff",
      },
    ],
  };
}

// 小工具
function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}
function guessWeeksCount(year, month) {
  const first = new Date(year, month - 1, 1).getDay();
  const days = daysInMonth(year, month);
  return Math.min(6, Math.max(4, Math.ceil((first + days) / 7)));
}
</script>

<style scoped>
.page-container {
  display: grid;
  gap: 16px;
}
.filters .row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  gap: 12px;
  align-items: end;
}
.label {
  display: block;
  font-size: 12px;
  margin-bottom: 6px;
  color: #666;
}
.toggle-group {
  display: inline-flex;
  gap: 8px;
}
.actions {
  display: flex;
  align-items: end;
}
.chart-card {
  background: var(--card-bg, #fff);
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.06);
  min-height: 420px;
}
.chart-wrap {
  height: 360px;
}
.skeleton {
  height: 360px;
  display: grid;
  place-items: center;
  opacity: 0.7;
}
.notes {
  padding-left: 18px;
}
@media (max-width: 900px) {
  .filters .row {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
