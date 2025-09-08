<script setup>
import { ref, onMounted, computed, watch } from "vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import StatCard from "@/components/UI/StatCard.vue";
import DataTable from "@/components/base/DataTable.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import CreatePaymentForm from "./createPaymentForm.vue";
import EditPaymentForm from "./EditPaymentForm.vue";
import ToastHost from "@/components/base/ToastHost.vue";
import api from "@/api/fee/axios.js";

const searchTerm = ref("");
const tuitionList = ref([]);
const isCreateModalOpen = ref(false);
const isEditModalOpen = ref(false);
const editingItem = ref(null);
const stats = ref({ unpaid: 0, partial: 0, paid: 0, refunded: 0 });

// 🔢 分頁狀態（全部在父層控制）
const page = ref(1);
const pageSize = ref(10);
const pageSizes = [10, 20, 50, 100];

// 表格欄位定義
const tableColumns = [
  { key: "noticeNo", label: "學費通知單" },
  { key: "studentName", label: "學生姓名" },
  { key: "courseName", label: "課程名稱" },
  { key: "netAmount", label: "應繳金額" },
  { key: "status", label: "狀態" }, // ✅ 新增
  { key: "payDate", label: "繳費期限" },
  { key: "remark", label: "備註" },
  { key: "actions", label: "操作" },
];

onMounted(() => {
  loadData();
});

function loadData() {
  api
    .get(`/apiGetAllPayment`)
    .then((data) => {
      console.log("完整回傳資料@!!!!!!!!!!!：", data);
      tuitionList.value = data;
      calculateStats(data);
      page.value = 1; // 重新載入回到第一頁
    })
    .catch((err) => console.error("載入失敗:", err));
}

function calculateStats(data) {
  const today = new Date();
  const result = { unpaid: 0, partial: 0, paid: 0, overdue: 0, refunded: 0 };

  data.forEach((item) => {
    // 🚫 已作廢的單子不參與計算
    if (item.isVoided) return;

    const amount = parseInt(item.netAmount) || 0;
    const dueDate = new Date(item.payDate);
    const isOverdue = dueDate < today;

    switch (item.payStatus) {
      case "unpaid":
        result.unpaid += amount;
        if (isOverdue) result.overdue += amount;
        break;
      case "partial":
        result.partial += amount;
        if (isOverdue) result.overdue += amount / 2;
        break;
      case "paid":
        result.paid += amount;
        break;
      case "refunded":
        result.refunded += amount;
        break;
    }
  });

  stats.value = result;
}

// 🔎 搜尋過濾（不動 DataTable）
const filteredRows = computed(() => {
  const q = (searchTerm.value || "").trim().toLowerCase();
  if (!q) return tuitionList.value;
  return tuitionList.value.filter((item) =>
    [
      item.noticeNo,
      item.studentName,
      item.courseName,
      item.netAmount,
      item.payStatus,
      item.payDate,
      item.remark,
      item.voidReason,
    ]
      .map((v) => (v ?? "").toString().toLowerCase())
      .some((txt) => txt.includes(q))
  );
});

// 🧮 分頁計算（父層 slice）
const totalItems = computed(() => filteredRows.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalItems.value / pageSize.value))
);
const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

// ✅ 重要：當搜尋/資料改變，回到第 1 頁避免空白頁
watch([searchTerm, filteredRows], () => {
  page.value = 1;
});

// ✅ 修正創建按鈕點擊函數
function openCreateModal() {
  console.log("Opening create modal...");
  isCreateModalOpen.value = true;
}

function openEditModal(item) {
  console.log("Opening edit modal for:", item);
  const remarkForEdit =
    item.payStatus === "refunded"
      ? item.voidReason || item.remark || ""
      : item.remark || "";

  const cleanItem = {
    id: item.id,
    noticeNo: item.noticeNo,
    studentName: item.studentName,
    courseName: item.courseName,
    netAmount: item.netAmount,
    payStatus: item.payStatus,
    payDate: item.payDate,
    startDate: item.startDate,
    endDate: item.endDate,
    remark: remarkForEdit.substring(0, 100) || "",
  };

  editingItem.value = cleanItem;
  isEditModalOpen.value = true;
}

async function confirmDelete(item) {
  const confirmMsg = `⚠️ 作廢後即不可逆，請務必確認！\n\n要作廢 ${item.studentName} 的學費通知單 (${item.noticeNo}) 嗎？`;
  if (!confirm(confirmMsg)) return;

  const reason = prompt("請輸入作廢原因（必填）：");
  if (!reason || reason.trim() === "") {
    alert("❌ 作廢原因不可為空！");
    return;
  }

  try {
    const res = await api.put(`/apiVoidPayment/${item.id}`, null, {
      params: { reason },
    });

    if (res.success) {
      showNotification("✅ 已作廢！", "success");
      loadData();
    } else {
      showNotification(res.message || "❌ 作廢失敗", "error");
    }
  } catch (err) {
    console.error("作廢失敗:", err);
    showNotification("❌ 作廢失敗，請稍後再試", "error");
  }
}

async function confirmRefund(item) {
  const confirmMsg = `⚠️ 退費後金額會退回學生 (${item.studentName}) 錢包，並取消課程註冊。\n\n確定要退費這筆繳費單 (${item.noticeNo}) 嗎？`;
  if (!confirm(confirmMsg)) return;

  const reason = prompt("請輸入退費原因（必填）：");
  if (!reason || reason.trim() === "") {
    alert("❌ 退費原因不可為空！");
    return;
  }

  try {
    // Step 1: 退費
    const refundRes = await api.post(`/api/refund/${item.id}`, null, {
      params: { reason },
    });

    if (!refundRes.success) {
      showNotification(refundRes.message || "❌ 退費失敗", "error");
      return;
    }

    showNotification("✅ 已退費完成！", "success");

    // Step 2: 取消註冊
    try {
      const cancelRes = await api.delete(
        `/api/course-enroll/cancel/${item.courseId}/${item.studentId}`
      );

      if (cancelRes.success) {
        showNotification("📌 課程註冊已取消！", "success");
      } else {
        showNotification("⚠️ 註冊取消失敗", "error");
      }
    } catch (err) {
      ss;
      console.error("取消註冊失敗:", err);
      showNotification("⚠️ 退費成功，但取消註冊失敗", "error");
    }

    // Step 3: 更新畫面
    loadData();
  } catch (err) {
    console.error("退費失敗:", err);
    showNotification("❌ 系統錯誤，退費失敗", "error");
  }
}

// ✅ 修正提交處理函數
function handleSubmitted() {
  console.log("Form submitted, closing modals and reloading data...");

  // 關閉所有 modal
  isCreateModalOpen.value = false;
  isEditModalOpen.value = false;

  // 重新載入資料
  loadData();

  // 顯示成功訊息
  showNotification("操作完成！", "success");
}

// ✅ 處理創建表單關閉
function handleCreateClose() {
  console.log("Closing create modal...");
  isCreateModalOpen.value = false;
}

// ✅ 處理編輯表單關閉
function handleEditClose() {
  console.log("Closing edit modal...");
  isEditModalOpen.value = false;
}

function showNotification(message, type = "info") {
  const event = new CustomEvent("toast", { detail: { message, type } });
  window.dispatchEvent(event);
}

// 🔘 分頁控制事件（純前端）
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
</script>

<template>
  <div class="container">
    <!-- Header Section -->
    <div class="header">
      <h2 class="header-title">💰 學費管理系統</h2>
      <div class="search-container">
        <BaseInput
          v-model="searchTerm"
          placeholder="🔍 搜尋學生（學號、姓名、卡號）"
        />
      </div>
      <div class="header-actions">
        <!-- ✅ 修正創建按鈕 -->
        <BaseButton type="primary" @click="openCreateModal">
          <template #icon>
            <i class="bi bi-plus-circle"></i>
          </template>
          新增學費帳單
        </BaseButton>
      </div>
    </div>

    <!-- Statistics Cards -->
    <div class="stats-grid">
      <StatCard color="blue" label="💰 待收金額計算" :value="stats.unpaid" />
      <StatCard color="green" label="✅ 已收總額" :value="stats.paid" />
      <StatCard color="red" label="⚠️ 逾期金額" :value="stats.overdue" />
      <StatCard color="red" label="🔻 退費總額" :value="stats.refunded" />
    </div>

    <!-- Tuition Records Table -->

    <DataTable :columns="tableColumns" :rows="pagedRows" @edit="openEditModal">
      <!-- 繳費狀態顯示 -->
      <template #status="{ row }">
        <span v-if="row?.isVoided" class="status-badge voided">已作廢</span>
        <span v-else-if="row?.payStatus === 'paid'" class="status-badge paid"
          >已繳清</span
        >
        <span
          v-else-if="row?.payStatus === 'unpaid'"
          class="status-badge unpaid"
          >待繳中</span
        >
        <span
          v-else-if="row?.payStatus === 'partial'"
          class="status-badge partial"
          >部分繳納</span
        >
        <span
          v-else-if="row?.payStatus === 'refunded'"
          class="status-badge refunded"
          >已退費</span
        >
        <span v-else class="status-badge">{{ row?.payStatus || "" }}</span>
      </template>

      <template #remark="{ row }">
        <span class="remark-text">
          {{
            row?.payStatus === "refunded"
              ? row?.voidReason || row?.remark || ""
              : row?.remark || ""
          }}
        </span>
      </template>

      <!-- 操作按鈕 -->
      <template #actions="{ row }">
        <div style="display: flex; gap: 8px">
          <!-- 已作廢：不可操作 -->
          <template v-if="row?.isVoided">
            <span style="color: #888; font-size: 15px">已作廢</span>
          </template>

          <!-- 已繳清：允許退費 -->
          <template v-else-if="row?.payStatus === 'paid'">
            <BaseButton @click="confirmRefund(row)" variant="warning" size="sm">
              退費
            </BaseButton>
            <BaseButton @click="confirmDelete(row)" variant="danger" size="sm">
              作廢
            </BaseButton>
          </template>

          <!-- 未繳/部分繳納：可編輯+作廢 -->
          <template v-else>
            <BaseButton
              @click="openEditModal(row)"
              variant="secondary"
              size="sm"
            >
              編輯
            </BaseButton>
            <BaseButton @click="confirmDelete(row)" variant="danger" size="sm">
              作廢
            </BaseButton>
          </template>
        </div>
      </template>
    </DataTable>

    <!-- 分頁列（父層控制） -->
    <div class="dt-pagination">
      <div class="dt-page-left">
        每頁
        <select :value="pageSize" @change="changeSize">
          <option v-for="s in pageSizes" :key="s" :value="s">{{ s }}</option>
        </select>
        筆，顯示
        <strong>
          {{ (page - 1) * pageSize + 1 }}
          -
          {{ Math.min(page * pageSize, totalItems) }}
        </strong>
        / 共 <strong>{{ totalItems }}</strong> 筆
      </div>
      <div class="dt-page-right">
        <button @click="toFirst" :disabled="page <= 1">«</button>
        <button @click="toPrev" :disabled="page <= 1">‹</button>
        <span class="dt-page-info"
          >第 <strong>{{ page }}</strong> / {{ totalPages }} 頁</span
        >
        <button @click="toNext" :disabled="page >= totalPages">›</button>
        <button @click="toLast" :disabled="page >= totalPages">»</button>
      </div>
    </div>

    <!-- 創建 Modal -->
    <BaseModal
      :open="isCreateModalOpen"
      title="📋 創建學費通知"
      @close="handleCreateClose"
    >
      <CreatePaymentForm
        @submitted="handleSubmitted"
        @close="handleCreateClose"
      />
    </BaseModal>

    <!-- 編輯 Modal -->
    <BaseModal
      :open="isEditModalOpen"
      title="📝 編輯學費通知"
      @close="handleEditClose"
    >
      <EditPaymentForm
        :payment-data="editingItem"
        @submitted="handleSubmitted"
        @close="handleEditClose"
      />
    </BaseModal>

    <ToastHost />
  </div>
</template>

<style scoped>
.container {
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 2rem;
}
.header-title {
  font-size: 28px;
  font-weight: 700;
  color: #333;
}
.search-container {
  flex: 1;
  max-width: 400px;
}
.header-actions {
  display: flex;
  gap: 1rem;
  align-items: center;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}
.status-refunded {
  color: #c0392b; /* 紅色 */
}

.status-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  color: white;
}

.status-badge.paid {
  background-color: #27ae60; /* 綠色 */
}

.status-badge.unpaid {
  background-color: #2980b9; /* 藍色 */
}

.status-badge.partial {
  background-color: #f1c40f; /* 黃色 */
  color: #333;
}

.status-badge.refunded {
  background-color: #c0392b; /* 紅色 */
}

.status-badge.voided {
  background-color: #7f8c8d; /* 灰色 */
}

/* 分頁列樣式（與 DataTable 分開） */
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
select {
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: #fff;
}

.remark-text {
  font-size: 14px; /* 或 0.875rem */
  line-height: 1.5;
  color: #555;
  white-space: normal;
  overflow-wrap: anywhere; /* 長字也會斷行 */
}
</style>
