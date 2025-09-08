<script setup>
import {
  ref,
  reactive,
  onMounted,
  onBeforeUnmount,
  computed,
  watch,
} from "vue";
import { useRouter } from "vue-router";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import StatCard from "@/components/UI/StatCard.vue";
import DataTable from "@/components/base/DataTable.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import ToastHost from "@/components/base/ToastHost.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import api from "@/api/fee/axios.js";

/* =========================
   🔧 Utils
   ========================= */
const router = useRouter();
const today = () => new Date();
const toISODate = (d) => d.toISOString().slice(0, 10);
const fmtNumber = (n) =>
  (Number.isFinite(Number(n)) ? Number(n) : 0).toLocaleString();
const fmtAmount = (n) => {
  const num = Number(n) || 0;
  const sign = num > 0 ? "+" : num < 0 ? "" : ""; // 扣款後端若已負數，就不再加負號
  return `${sign}${fmtNumber(num)}`;
};
const fmtDateTime = (val) => {
  if (!val) return "";
  const d = typeof val === "string" ? new Date(val) : val;
  if (Number.isNaN(d.getTime())) return val;
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mi = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
};

const SHOW_ADJUST_REFUND = true;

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

/* =========================
   🔍 查詢條件（統一用 query.*）
   ========================= */
const query = reactive({
  start: toISODate(firstDayOfMonth(today())),
  end: toISODate(lastDayOfMonth(today())),
  q: "",
});

/* 快速區間 */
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

/* =========================
   📊 狀態
   ========================= */
const overview = ref({
  totalBalance: 0,
  totalDeposit: 0,
  totalUsed: 0,
  totalAdjust: 0,
  totalRefund: 0,
});
const txList = ref([]); // 清單資料（先前端分頁）
const loading = ref(false);

/* =========================
   🔢 分頁（前端）
   ========================= */
const page = ref(1);
const pageSize = ref(10);
const pageSizes = [10, 20, 50, 100];

const students = ref([]);

const sourceTypeOptions = [
  { label: "獎學金 (Scholarship)", value: "scholarship" },
  { label: "學費 (Tuition)", value: "tuition" },
  { label: "餐費 (Meal)", value: "meal" },
  { label: "系統調整 (System)", value: "system" },
  // { label: "管理員加值 (Manual)", value: "manual" },
  // { label: "其他 (Other)", value: "other" },
];

// 初始化資料

fetch("http://localhost:8080/EAMS/api/member/student/all")
  .then((res) => res.json())
  .then((data) => {
    console.log("學生資料 :", data);
    students.value = data.data.map((s) => ({
      label: s.name,
      value: s.id,
    }));
  });

/* 欄位 */
const tableColumns = [
  { key: "createdAt", label: "日期" },
  { key: "studentName", label: "學生" },
  { key: "type", label: "類型" },
  { key: "amount", label: "金額" },
  { key: "balanceAfter", label: "餘額" },
  { key: "sourceType", label: "來源" },
  { key: "sourceId", label: "來源ID/單號" },
  { key: "operatorName", label: "經手人" },
  { key: "description", label: "備註" },
];

/* =========================
   🧰 錢包操作 Modal
   ========================= */
const isOpModalOpen = ref(false);
const opForm = ref({
  mode: "deposit",
  studentId: "",
  amount: 0,
  remark: "",
  sourceType: "",
  sourceId: "",
});

function openOpModal(mode) {
  opForm.value = {
    mode,
    studentId: "",
    amount: "",
    remark: "",
    sourceType: "",
    sourceId: "",
  };

  if (mode === "deposit") {
    opForm.value.sourceOptions = sourceTypeOptions.filter((opt) =>
      ["scholarship", "meal", "other"].includes(opt.value)
    );
  } else if (mode === "used") {
    opForm.value.sourceOptions = sourceTypeOptions.filter((opt) =>
      ["tuition", "meal"].includes(opt.value)
    );
  } else if (mode === "adjust") {
    opForm.value.sourceOptions = sourceTypeOptions.filter((opt) =>
      ["system", "other"].includes(opt.value)
    );
  }
  isOpModalOpen.value = true;
}
function closeOpModal() {
  isOpModalOpen.value = false;
}
async function submitOp() {
  if (!opForm.value.remark || !opForm.value.remark.trim()) {
    alert("備註為必填"); // ✅ 原始警告
    return;
  }

  try {
    let payload = {
      studentId: opForm.value.studentId,
      remark: opForm.value.remark,
      sourceType: opForm.value.sourceType,
      sourceId: opForm.value.sourceId ? Number(opForm.value.sourceId) : null,
    };

    let url = "/api/wallet/deposit";

    if (opForm.value.mode === "deposit") {
      payload.amount = Number(opForm.value.amount);
    } else if (opForm.value.mode === "used") {
      url = "/api/wallet/use";
      payload.amount = Number(opForm.value.amount);
      payload.allowOverdraft = false;
    } else if (opForm.value.mode === "adjust") {
      url = "/api/wallet/adjust";
      payload.deltaAmount = Number(opForm.value.amount);
    }

    const result = await api.post(url, payload);

    if (result.success) {
      alert("操作完成！"); // ✅ 成功提示
      isOpModalOpen.value = false;
      await reloadAll();
    } else {
      alert(result.message || "操作失敗"); // ✅ 錯誤提示
    }
  } catch (err) {
    console.error("❌ submitOp error:", err);
    const msg =
      err.response?.data?.message || // 後端錯誤訊息
      err.message || // Axios/JS 錯誤訊息
      "操作失敗"; // fallback
    alert(msg); // ✅ 最原始的錯誤訊息提示
  }
}

/* =========================
   🔄 載入資料
   ========================= */
onMounted(() => {
  reloadAll();
});

async function reloadAll() {
  loading.value = true;
  try {
    await Promise.all([loadOverview(), loadTx()]);
    page.value = 1;
  } finally {
    loading.value = false;
  }
}

async function loadOverview() {
  try {
    const resp = await api.get("api/wallet/overview", {
      params: {
        start: query.start || null,
        end: query.end || null,
        q: query.q || null,
      },
    });
    console.log(resp);
    if (resp?.success && resp?.response) {
      overview.value = resp.response;
    } else if (resp && resp.totalBalance !== undefined) {
      overview.value = resp;
    }
  } catch (e) {
    console.error(e);
    window.dispatchEvent(
      new CustomEvent("toast", {
        detail: { message: "總覽載入失敗", type: "error" },
      })
    );
  }
}

async function loadTx() {
  try {
    const resp = await api.get("api/wallet/transactions", {
      params: {
        start: query.start || null,
        end: query.end || null,
        q: query.q || null,
        // 若後端支援後端分頁，可帶 page/size
        // page: page.value, size: pageSize.value
      },
    });
    if (resp?.success && Array.isArray(resp?.response?.records)) {
      txList.value = resp.response.records;
    } else if (resp?.success && Array.isArray(resp?.response)) {
      txList.value = resp.response;
    } else if (Array.isArray(resp)) {
      txList.value = resp;
    } else {
      txList.value = [];
    }
  } catch (err) {
    console.error("❌ submitOp error:", err);

    // 優先取後端回傳的 message
    const msg =
      err.response?.data?.message || // 後端 JSON 的 message
      err.message || // Axios 的錯誤訊息
      "操作失敗"; // fallback

    window.dispatchEvent(
      new CustomEvent("toast", {
        detail: { message: msg, type: "error" },
      })
    );
  }
}
/* =========================
   🔎 前端搜尋 + 分頁
   ========================= */
const filteredRows = computed(() => {
  const q = (query.q || "").trim().toLowerCase();
  const s = query.start ? new Date(query.start) : null;
  const e = query.end ? new Date(query.end) : null;

  return txList.value.filter((row) => {
    const t = row.createdAt ? new Date(row.createdAt) : null;
    if (s && t && t < s) return false;
    if (e && t && t > e) return false;

    if (!q) return true;
    const bag = [
      row.studentName,
      row.type,
      row.amount,
      row.balanceAfter,
      row.sourceType,
      row.sourceId,
      row.operatorName,
      row.remark,
      row.createdAt,
    ].map((v) => (v ?? "").toString().toLowerCase());
    return bag.some((txt) => txt.includes(q));
  });
});

const totalItems = computed(() => filteredRows.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalItems.value / pageSize.value))
);
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

watch([() => query.q, () => query.start, () => query.end, filteredRows], () => {
  page.value = 1;
});

/* 分頁控制 */
function toFirst() {
  if (page.value > 1) page.value = 1;
}
function toPrev() {
  if (page.value > 1) page.value -= 1;
}
function toNext() {
  if (page.value < totalPages.value) page.value += 1;
}
function toLast() {
  if (page.value < totalPages.value) page.value = totalPages.value;
}
function changeSize(e) {
  pageSize.value = Number(e.target.value) || 10;
  page.value = 1;
}

/* 類型 → 樣式 */
const typeBadgeClass = (type) => {
  const t = (type || "").toLowerCase();
  if (t === "deposit" || t === "grant" || t === "refund")
    return "badge badge-green";
  if (t === "used") return "badge badge-red";
  if (t === "adjust") return "badge badge-yellow";
  return "badge";
};
</script>

<template>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h2 class="header-title">💼 錢包管理</h2>

      <!-- 搜尋與快速日期列（黏住上方） -->
      <div class="toolbar">
        <div class="filters">
          <BaseInput
            v-model="query.q"
            placeholder="🔍 搜尋（姓名、單號、來源…）"
          />
          <label class="date-pair">
            <span>開始</span>
            <input
              class="date"
              type="date"
              v-model="query.start"
              @change="reloadAll"
            />
          </label>
          <span>—</span>
          <label class="date-pair">
            <span>結束</span>
            <input
              class="date"
              type="date"
              v-model="query.end"
              @change="reloadAll"
            />
          </label>

          <div class="quick-btns">
            <button class="btn" @click="setThisMonth">本月</button>
            <button class="btn" @click="setThisQuarter">本季</button>
            <button class="btn" @click="setLast30">近30天</button>
          </div>

          <!-- <BaseButton type="secondary" @click="reloadAll" :disabled="loading">
            {{ loading ? "載入中…" : "重新整理" }}
          </BaseButton> -->
        </div>

        <div class="header-actions">
          <BaseButton type="primary" @click="openOpModal('deposit')"
            >➕ 手動加值</BaseButton
          >
          <BaseButton type="warning" @click="openOpModal('used')"
            >➖ 手動扣款</BaseButton
          >
          <BaseButton type="secondary" @click="openOpModal('adjust')"
            >🛠 校正</BaseButton
          >
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-grid">
      <StatCard
        color="blue"
        label="平台總餘額"
        :value="overview.totalBalance"
      />
      <StatCard
        color="green"
        label="期間入帳 (deposit)+(refund)"
        :value="overview.totalDeposit + overview.totalRefund"
      />
      <StatCard
        color="red"
        label="期間支出 (used)"
        :value="overview.totalUsed"
      />
      <StatCard
        v-if="SHOW_ADJUST_REFUND"
        color="yellow"
        label="校正 (adjust)"
        :value="overview.totalAdjust"
      />
    </div>
    <!-- <StatCard
      v-if="SHOW_ADJUST_REFUND"
      color="purple"
      label="退款 (refund)"
      :value="overview.totalRefund"
    /> -->

    <!-- Table -->
    <div class="card">
      <DataTable :columns="tableColumns" :rows="pagedRows">
        <!-- 日期 -->
        <template #createdAt="{ row }">
          <span class="mono">{{ fmtDateTime(row.createdAt) }}</span>
        </template>

        <!-- 類型徽章 -->
        <template #type="{ row }">
          <span :class="typeBadgeClass(row.type)">{{ row.type || "-" }}</span>
        </template>

        <!-- 金額：正綠負紅 -->
        <template #amount="{ row }">
          <span
            :class="[
              'amount',
              (Number(row.amount) || 0) < 0
                ? 'neg'
                : (Number(row.amount) || 0) > 0
                ? 'pos'
                : '',
            ]"
          >
            {{ fmtAmount(row.amount) }}
          </span>
        </template>

        <!-- 餘額：0 也顯示 0 -->
        <template #balanceAfter="{ row }">
          <span class="mono">{{
            row.balanceAfter ?? row.balanceAfter === 0
              ? fmtNumber(row.balanceAfter)
              : "-"
          }}</span>
        </template>

        <!-- 來源 -->
        <template #sourceType="{ row }">
          <span class="chip">{{ row.sourceType || "-" }}</span>
        </template>

        <!-- 經手人 -->
        <template #operatorName="{ row }">
          <span>{{ row.operatorName || row.createdBy || "-" }}</span>
        </template>

        <!-- 備註 -->
        <template #description="{ row }">
          <span class="remark" :title="row.description">{{
            row.description || "-"
          }}</span>
        </template>
      </DataTable>

      <!-- 空狀態 -->
      <div v-if="!loading && totalItems === 0" class="empty">
        <div>找不到資料，試試看更換日期區間或關鍵字。</div>
      </div>
    </div>

    <!-- Pagination -->
    <div class="dt-pagination">
      <div class="dt-page-left">
        每頁
        <select :value="pageSize" @change="changeSize">
          <option v-for="s in pageSizes" :key="s" :value="s">{{ s }}</option>
        </select>
        筆，顯示
        <strong
          >{{ (page - 1) * pageSize + 1 }} -
          {{ Math.min(page * pageSize, totalItems) }}</strong
        >
        / 共 <strong>{{ totalItems }}</strong> 筆
      </div>
      <div class="dt-page-right">
        <button @click="toFirst" :disabled="page <= 1">«</button>
        <button @click="toPrev" :disabled="page <= 1">‹</button>
        <span class="dt-page-info"
          >第 <strong>{{ page }}</strong> / {{ totalPages }}</span
        >
        <button @click="toNext" :disabled="page >= totalPages">›</button>
        <button @click="toLast" :disabled="page >= totalPages">»</button>
      </div>
    </div>

    <!-- 錢包操作 Modal -->
    <BaseModal :open="isOpModalOpen" title="錢包操作" @close="closeOpModal">
      <div class="op-form">
        <label>操作類型</label>
        <select v-model="opForm.mode">
          <option value="deposit">加值</option>
          <option value="used">扣款</option>
          <option value="adjust">校正</option>
        </select>

        <label>學生姓名</label>
        <BaseSelect
          v-model="opForm.studentId"
          :options="students"
          placeholder="請選擇學生"
        />

        <label>金額</label>
        <BaseInput
          v-model="opForm.amount"
          type="number"
          placeholder="正數=入帳；扣款請用「扣款」模式"
        />

        <label>來源</label>
        <BaseSelect
          v-model="opForm.sourceType"
          :options="opForm.sourceOptions"
          placeholder="請選擇來源"
        />

        <label>備註</label>
        <BaseInput
          v-model="opForm.remark"
          placeholder="備註（必填）"
          required
        />

        <div class="op-actions">
          <BaseButton type="primary" @click="submitOp">送出</BaseButton>
          <BaseButton type="secondary" @click="closeOpModal">取消</BaseButton>
        </div>
      </div>
    </BaseModal>

    <ToastHost />
  </div>
</template>

<style scoped>
/* Layout */
.container {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}
.header {
  margin-bottom: 12px;
}
.header-title {
  font-size: 28px;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
}

/* Toolbar */
.toolbar {
  position: sticky;
  top: 0;
  z-index: 5;
  background: #fff;
  padding: 10px 0 12px;
  border-bottom: 1px solid #f0f0f0;
}
.filters {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}
.header-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}

.date {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: #fff;
}
.date-pair {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666;
  font-size: 13px;
}

.quick-btns {
  display: inline-flex;
  gap: 6px;
  margin-left: 6px;
}
.btn {
  padding: 6px 10px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 8px;
  cursor: pointer;
}
.btn:hover {
  background: #f8f8f8;
}

/* Stats */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin: 14px 0 12px;
}

/* Card wrapper for table */
.card {
  background: #fff;
  border: 1px solid #eee;
  border-radius: 12px;
  padding: 6px 8px;
}

/* Table cell styles */
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
    "Liberation Mono", "Courier New", monospace;
}
.amount {
  font-weight: 600;
}
.amount.pos {
  color: #15803d;
} /* green-700 */
.amount.neg {
  color: #b91c1c;
} /* red-700 */
.chip {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  background: #f3f4f6;
  border: 1px solid #e5e7eb;
  font-size: 12px;
}

/* Badges */
.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  border: 1px solid #e5e7eb;
  background: #f9fafb;
}
.badge-green {
  background: #ecfdf5;
  border-color: #d1fae5;
  color: #065f46;
}
.badge-red {
  background: #fef2f2;
  border-color: #fecaca;
  color: #991b1b;
}
.badge-yellow {
  background: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

/* Empty */
.empty {
  padding: 20px;
  text-align: center;
  color: #666;
}

/* Pagination */
.dt-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 4px;
  gap: 12px;
}
.dt-page-left,
.dt-page-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.dt-page-right button {
  padding: 6px 10px;
  border: 1px solid #ddd;
  background: #fff;
  border-radius: 8px;
  cursor: pointer;
}
.dt-page-right button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.dt-page-info {
  margin: 0 6px;
}

/* Modal form */
.op-form {
  display: grid;
  gap: 10px;
}
.op-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 6px;
}
select {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: #fff;
}

.remark {
  font-size: 14px; /* 或 0.875rem */
  line-height: 1.5;
  color: #555;
  white-space: normal;
  overflow-wrap: anywhere; /* 長字也會斷行 */
}
</style>
