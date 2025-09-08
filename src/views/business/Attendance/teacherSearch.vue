<template>
  <div class="page-container">
    <div class="main-bg">
      <ToastHost
        v-if="error"
        :messages="[{ type: 'error', text: error }]"
        @close="error = ''"
      />

      <!-- 查詢條件 -->
      <BaseSection title="查詢條件" icon="🔎" style="margin-bottom: 18px">
        <form @submit.prevent="handleSearch" class="search-form">
          <div class="form-row">
            <div class="form-group">
              課程關鍵字：
              <BaseInput
                label="課程關鍵字"
                v-model="searchParams.courseName"
                :disabled="loading"
                placeholder="例：國一 普通班"
              />
            </div>

            <div class="form-group">
              日期：
              <BaseInput
                label="上課日期"
                type="date"
                v-model="searchParams.lessonDate"
                :disabled="loading"
              />
            </div>

            <div class="form-group">
              學生關鍵字：
              <BaseInput
                label="姓名"
                v-model="searchParams.studentName"
                :disabled="loading"
                placeholder="輸入姓名"
              />
            </div>

            <BaseButton
              type="submit"
              variant="primary"
              :loading="loading"
              class="search-btn"
            >
              🔍 查詢
            </BaseButton>
            <BaseButton
              type="button"
              variant="secondary"
              :disabled="loading"
              @click="resetSearch"
            >
              重置
            </BaseButton>
            <!-- 一鍵輸入按鈕 -->
            <BaseButton
              type="button"
              size="sm"
              variant="ghost"
              :disabled="loading"
              @click="searchParams.courseName = '國一'"
              class="quick-btn"
            >
              快速輸入"國一"
            </BaseButton>
            <BaseButton
              type="button"
              size="sm"
              variant="ghost"
              :disabled="loading"
              @click="searchParams.studentName = '陳'"
              class="quick-btn"
            >
              快速輸入"陳"
            </BaseButton>

            <!-- 右側工具列：補點名按鈕 -->
            <div class="right-tools">
              <BaseButton
                type="button"
                variant="primary"
                @click="openMakeupModal"
                title="管理員補點名"
              >
                補點名
              </BaseButton>
            </div>
          </div>
        </form>
        <!-- 表格工具列：前端即時搜尋 + 排序 -->
        <div class="table-tools">
          <div class="tool-group">
            <label>出缺勤</label>
            <select
              v-model="localFilter.status"
              :disabled="loading || initialLoading"
            >
              <option value="">全部</option>
              <option value="ATTEND">出席</option>
              <option value="ABSENT">缺席</option>
              <option value="LATE">遲到</option>
              <option value="LEAVE">請假</option>
            </select>
          </div>

          <div class="tool-group">
            <label>假單狀態</label>
            <select
              v-model="localFilter.leave"
              :disabled="loading || initialLoading"
            >
              <option value="">全部</option>
              <option value="APPROVED">已核准</option>
              <option value="PENDING">未審核</option>
              <option value="REJECTED">未通過</option>
            </select>
          </div>

          <div class="tool-group">
            <label>排序欄位</label>
            <select v-model="sortKey" :disabled="loading || initialLoading">
              <option value="lessonDate">日期</option>
              <option value="studentName">學生</option>
              <option value="courseName">課程</option>
              <option value="status">出缺勤</option>
              <option value="leaveRequestStatusText">假單狀態</option>
            </select>
          </div>

          <div class="tool-group">
            <label>方向</label>
            <select v-model="sortDir" :disabled="loading || initialLoading">
              <option value="asc">升冪 ↑</option>
              <option value="desc">降冪 ↓</option>
            </select>
          </div>
        </div>
      </BaseSection>

      <!-- 出缺勤統計 -->
      <BaseSection title="出缺勤統計" icon="📊" style="margin-bottom: 18px">
        <div style="display: flex; gap: 24px; flex-wrap: wrap">
          <StatCard :value="statistics.present" label="出席" color="blue" />
          <StatCard :value="statistics.absent" label="缺席" color="red" />
          <StatCard :value="statistics.late" label="遲到" color="green" />
          <StatCard :value="statistics.leave" label="請假" color="purple" />
        </div>
      </BaseSection>

      <!-- 老師查詢結果表 -->
      <DataTable
        :columns="tableColumns"
        :rows="pagedRows"
        :loading="loading || initialLoading"
        empty-message="查無符合條件的紀錄"
      >
        <template #status="{ row }">
          <span :class="getStatusClass(row.statusText)">{{
            row.statusText || "-"
          }}</span>
        </template>

        <template #actions="{ row }">
          <BaseButton
            v-if="row.leaveRequestId"
            size="sm"
            @click="openLeaveModal(row.leaveRequestId)"
            title="檢視請假單"
          >
            檢視假表
          </BaseButton>
          <span v-else>-</span>
        </template>
      </DataTable>

      <!-- 分頁 -->
      <div class="pager-bar" v-if="totalItems > 0">
        <div class="pager-left">
          <label>每頁</label>
          <select v-model.number="pageSize" @change="goPage(1)">
            <option :value="5">5</option>
            <option :value="10">10</option>
            <option :value="20">20</option>
            <option :value="50">50</option>
          </select>
          <span>筆｜共 {{ totalItems }} 筆</span>
        </div>
        <div class="pager-right">
          <BaseButton size="sm" :disabled="currentPage === 1" @click="prevPage"
            >上一頁</BaseButton
          >
          <span class="page-indicator"
            >第 {{ currentPage }} / {{ totalPages }} 頁</span
          >
          <BaseButton
            size="sm"
            :disabled="currentPage === totalPages"
            @click="nextPage"
            >下一頁</BaseButton
          >
          <label class="goto-label">跳至</label>
          <input
            class="goto-input"
            type="number"
            min="1"
            :max="totalPages"
            v-model.number="gotoPageInput"
            @keyup.enter="goPage(gotoPageInput)"
          />
          <BaseButton size="sm" @click="goPage(gotoPageInput)">前往</BaseButton>
        </div>
      </div>

      <!-- 補點名 Modal -->
      <BaseModal
        class="makeup-modal"
        :open="showMakeupModal"
        @close="closeMakeupModal"
        title="補點名"
      >
        <div class="makeup-body">
          <!-- 補點名 Modal 表單區 -->
          <form @submit.prevent="loadMakeupList" class="makeup-form">
            <div class="row">
              <!-- 先選日期 -->
              <div class="form-group">
                補點名日期：
                <BaseInput
                  label="日期"
                  type="date"
                  v-model="makeup.lessonDate"
                  :disabled="makeup.loading || makeup.submitting"
                />
              </div>

              <!-- 再選課程（下拉：OO課 第X~Y節） -->
              <div class="form-group" style="min-width: 280px">
                課程（第幾節）：
                <select
                  class="status-select"
                  v-model="makeup.selectedScheduleId"
                  :disabled="
                    makeup.loading ||
                    makeup.submitting ||
                    !makeup.scheduleOptions.length
                  "
                  title="請先選日期再選課程"
                >
                  <option value="" disabled>請選擇課程</option>
                  <option
                    v-for="opt in makeup.scheduleOptions"
                    :key="opt.value"
                    :value="opt.value"
                  >
                    {{ opt.label }}
                  </option>
                </select>
              </div>

              <div class="spacer"></div>

              <BaseButton
                type="submit"
                variant="primary"
                :loading="makeup.loading"
                :disabled="!makeup.lessonDate || !makeup.selectedScheduleId"
              >
                讀取名單
              </BaseButton>
              <BaseButton
                type="button"
                variant="secondary"
                :disabled="
                  !makeup.list.length || makeup.loading || makeup.submitting
                "
                @click="setAllMakeup('ATTEND')"
              >
                全設出席
              </BaseButton>
              <BaseButton
                type="button"
                variant="ghost"
                :disabled="
                  !makeup.list.length || makeup.loading || makeup.submitting
                "
                @click="setAllMakeup('ABSENT')"
              >
                全設缺席
              </BaseButton>
            </div>
          </form>

          <!-- 這段替換你原本的 DataTable 區塊 -->
          <div class="makeup-table-wrap">
            <DataTable
              :columns="makeupColumns"
              :rows="makeup.list"
              :loading="makeup.loading"
              empty-message="請先選日期與課程後，點『讀取名單』"
            >
              <template #currentStatus="{ row }">
                <span :class="getStatusClass(row.statusText)">{{
                  row.statusText || "-"
                }}</span>
              </template>

              <template #newStatus="{ row }">
                <select
                  class="status-select"
                  v-model="row.newStatus"
                  :disabled="row.locked || makeup.submitting"
                  :title="
                    row.locked ? '此學生請假已核准，無法變更' : '選擇補點名狀態'
                  "
                >
                  <option value="ATTEND">出席</option>
                  <option value="ABSENT">缺席</option>
                </select>
                <span v-if="row.locked" class="lock-hint">（已核准假單）</span>
              </template>
            </DataTable>
          </div>

          <div class="makeup-actions">
            <BaseButton
              type="button"
              variant="success"
              :loading="makeup.submitting"
              :disabled="!canSubmitMakeup"
              @click="submitMakeup"
            >
              送出
            </BaseButton>
          </div>
        </div>
      </BaseModal>

      <!-- 檢視假表（唯讀 + 老師審核） -->
      <BaseModal
        class="leave-modal"
        :open="showLeaveModal"
        @close="showLeaveModal = false"
        title="請假單資訊"
      >
        <div class="leave-modal-body">
          <div class="row">
            <span class="label">學生：</span>
            <span class="value">{{ selectedLeave?.studentName || "-" }}</span>
          </div>
          <div class="row">
            <span class="label">課程：</span>
            <span class="value">{{ selectedLeave?.courseName || "-" }}</span>
          </div>
          <div class="row">
            <span class="label">日期：</span>
            <span class="value">{{ selectedLeave?.lessonDate || "-" }}</span>
          </div>
          <div class="row">
            <span class="label">類型：</span>
            <span class="value">{{ displayLeaveType }}</span>
          </div>
          <div class="row">
            <span class="label">原因：</span>
            <span class="value">{{ selectedLeave?.reason || "-" }}</span>
          </div>
          <div class="row">
            <span class="label">狀態：</span>
            <span class="value">{{ selectedLeave?.statusText || "-" }}</span>
          </div>
          <div class="row">
            <span class="label">申請時間：</span>
            <span class="value">{{ selectedLeave?.submittedAt || "-" }}</span>
          </div>

          <div class="row">
            <span class="label">附件：</span>
            <span class="value">
              <template v-if="attachmentViews.length">
                <ul class="attach-list">
                  <li
                    v-for="att in attachmentViews"
                    :key="att.key"
                    class="attach-item"
                  >
                    <template v-if="att.isImage">
                      <a :href="att.url" target="_blank" rel="noopener">
                        <img :src="att.url" :alt="att.name" class="thumb" />
                      </a>
                      <div class="caption">
                        <a :href="att.url" target="_blank" rel="noopener">{{
                          att.name
                        }}</a>
                      </div>
                    </template>
                    <template v-else>
                      <a :href="att.url" target="_blank" rel="noopener">{{
                        att.name
                      }}</a>
                    </template>
                  </li>
                </ul>
              </template>
              <template v-else>無</template>
            </span>
          </div>

          <div class="review-actions">
            <div v-if="!isActionable" class="hint">
              此假單已通過，無法再次操作
            </div>
            <BaseButton
              variant="success"
              :disabled="!isActionable || reviewing"
              :loading="reviewing && reviewAction === 'approve'"
              @click="approve()"
            >
              通過
            </BaseButton>
            <BaseButton
              variant="danger"
              :disabled="!isActionable || reviewing"
              :loading="reviewing && reviewAction === 'reject'"
              @click="reject()"
            >
              未通過
            </BaseButton>
          </div>
        </div>
      </BaseModal>
    </div>
  </div>
</template>

<script setup>
import {
  ref,
  reactive,
  computed,
  onMounted,
  watch,
  onBeforeUnmount,
} from "vue";
import axios from "axios";

import ToastHost from "@/components/base/ToastHost.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import DataTable from "@/components/base/DataTable.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import StatCard from "@/components/UI/StatCard.vue";
import { API_BASE_URL } from "@/config/api";

/* ===== API 路徑 ===== */
const API_ATTENDANCE_SEARCH = "/api/attendance/teachersearch";
const API_LEAVE_DETAIL = (id) => `/api/leave/${id}`;
const API_LEAVE_APPROVE = (id) => `/api/leave/approve/${id}`;
const API_LEAVE_REJECT = (id) => `/api/leave/reject/${id}`;
const API_MAKEUP_LIST = "/api/attendance/admin/makeup/list";
const API_MAKEUP_APPLY = "/api/attendance/admin/makeup";
const ATTACH_BASE = "/uploads/attachments/";
const API_SCHEDULES_BY_DATE = "/api/attendance/schedulesByDate";

/* ===== axios ===== */
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
  withCredentials: false,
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
    if (err?.response?.status === 401) window.location.href = "/login";
    return Promise.reject(err);
  }
);

/* ===== 老師查詢 ===== */
const searchParams = reactive({
  courseName: "",
  lessonDate: "",
  studentName: "",
});
const tableColumns = [
  { key: "studentName", label: "學生" },
  { key: "courseName", label: "課程" },
  { key: "lessonDate", label: "日期" },
  { key: "periodRange", label: "節次" },
  { key: "status", label: "出缺勤狀態" },
  { key: "remark", label: "備註" },
  { key: "leaveRequestStatusText", label: "假單狀態" },
  { key: "actions", label: "檢視假表" },
];

const statistics = reactive({ present: 0, absent: 0, late: 0, leave: 0 });
const error = ref("");
const loading = ref(false);
const initialLoading = ref(true);
const attendanceData = ref([]);

// 前端即時搜尋 & 排序
const localFilter = reactive({
  keyword: "",
  status: "", // ATTEND / ABSENT / LATE / LEAVE
  leave: "", // APPROVED / PENDING / REJECTED
});

const sortKey = ref("lessonDate"); // lessonDate / studentName / courseName / status / leaveRequestStatusText
const sortDir = ref("asc"); // asc / desc

function normalizeStr(v) {
  return (v || "").toString().trim().toLowerCase();
}
function toDateNum(v) {
  const s = (v || "").replaceAll("/", "-");
  const d = new Date(s);
  return isNaN(d.getTime()) ? Number.NEGATIVE_INFINITY : d.getTime();
}

const filteredRows = computed(() => {
  const kw = normalizeStr(localFilter.keyword);
  const st = (localFilter.status || "").toUpperCase();
  const lv = (localFilter.leave || "").toUpperCase();

  return attendanceData.value.filter((r) => {
    const hitKw =
      !kw ||
      normalizeStr(r.studentName).includes(kw) ||
      normalizeStr(r.courseName).includes(kw) ||
      normalizeStr(r.lessonDate).includes(kw);

    const hitStatus = !st || (r.status || "").toUpperCase() === st;

    const leaveCode = (r.leaveRequestStatus || "").toUpperCase();
    const leaveText = normalizeStr(r.leaveRequestStatusText);
    const hitLeave =
      !lv ||
      leaveCode === lv ||
      (lv === "APPROVED" && /核准|通过/.test(leaveText)) ||
      (lv === "PENDING" && /未審核|待處理/.test(leaveText)) ||
      (lv === "REJECTED" && /未通過|拒絕|退回/.test(leaveText));

    return hitKw && hitStatus && hitLeave;
  });
});

const sortedRows = computed(() => {
  const rows = [...filteredRows.value];
  const key = sortKey.value;
  const dir = sortDir.value === "asc" ? 1 : -1;

  rows.sort((a, b) => {
    let av = a[key];
    let bv = b[key];

    if (key === "lessonDate") {
      av = toDateNum(a.lessonDate);
      bv = toDateNum(b.lessonDate);
    } else if (typeof av === "string" && typeof bv === "string") {
      av = av.toLowerCase();
      bv = bv.toLowerCase();
    }

    if (av < bv) return -1 * dir;
    if (av > bv) return 1 * dir;
    return 0;
  });
  return rows;
});

const pageSize = ref(10);
const currentPage = ref(1);
const gotoPageInput = ref(1);
const totalItems = computed(() => sortedRows.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalItems.value / pageSize.value))
);
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return sortedRows.value.slice(start, start + pageSize.value);
});

function prevPage() {
  if (currentPage.value > 1) currentPage.value--;
}
function nextPage() {
  if (currentPage.value < totalPages.value) currentPage.value++;
}
function goPage(n) {
  let p = Number(n) || 1;
  p = Math.min(Math.max(1, p), totalPages.value);
  currentPage.value = p;
  gotoPageInput.value = p;
}
function statusTextFromCode(code) {
  switch ((code || "").toUpperCase()) {
    case "ATTEND":
      return "出席";
    case "ABSENT":
      return "缺席";
    case "LATE":
      return "遲到";
    case "LEAVE":
      return "請假";
    default:
      return "";
  }
}

function getStatusClass(text) {
  if (!text) return "status-pill";
  if (text.includes("出席")) return "status-pill present";
  if (text.includes("缺席")) return "status-pill absent";
  if (text.includes("遲到")) return "status-pill late";
  if (text.includes("請假")) return "status-pill leave";
  return "status-pill";
}
function updateStatistics(rows) {
  const s = { present: 0, absent: 0, late: 0, leave: 0 };
  for (const r of rows) {
    if (r.status === "ATTEND") s.present++;
    else if (r.status === "ABSENT") s.absent++;
    else if (r.status === "LATE") s.late++;
    else if (r.status === "LEAVE") s.leave++;
  }
  Object.assign(statistics, s);
}
const handleSearch = async () => {
  try {
    loading.value = true;
    error.value = "";
    const res = await api.get(API_ATTENDANCE_SEARCH, { params: searchParams });
    if (typeof res.data === "string" && res.data.includes("<!DOCTYPE html")) {
      throw new Error("伺服器回傳錯誤頁面，請確認是否登入");
    }
    const result = res.data || [];
    attendanceData.value = result.map((r) => ({
      ...r,
      statusText: r.statusText || statusTextFromCode(r.status),
      periodRange:
        r.periodStart && r.periodEnd
          ? `第${r.periodStart}-${r.periodEnd}節`
          : "",
    }));
    updateStatistics(result);
    currentPage.value = 1;
    gotoPageInput.value = 1;
  } catch (e) {
    error.value = e?.message || "資料載入失敗";
  } finally {
    loading.value = false;
    initialLoading.value = false;
  }
};

/* ===== 補點名（管理員） ===== */
const showMakeupModal = ref(false);
const makeup = reactive({
  lessonDate: "",
  selectedScheduleId: "",
  scheduleOptions: [],
  loading: false,
  submitting: false,
  list: [],
});

function toISODateString(v) {
  if (!v) return "";
  // 已是 ISO 直接回傳
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;

  if (typeof v === "string") {
    const s = v.replaceAll("/", "-"); // 2025/08/06 -> 2025-08-06
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  }
  try {
    const d = new Date(v);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
  } catch (_) {}
  return "";
}

const makeupColumns = [
  { key: "studentName", label: "學生" },
  { key: "courseName", label: "課程" },
  { key: "lessonDate", label: "日期" },
  { key: "currentStatus", label: "目前狀態" },
  { key: "newStatus", label: "補點名狀態" },
];
function openMakeupModal() {
  showMakeupModal.value = true;
}
function closeMakeupModal() {
  showMakeupModal.value = false;
}
const canSubmitMakeup = computed(() => {
  if (!makeup.list.length) return false;
  if (!makeup.selectedScheduleId) return false;
  if (!toISODateString(makeup.lessonDate)) return false;
  return makeup.list.some(
    (r) => !r.locked && (r.newStatus === "ATTEND" || r.newStatus === "ABSENT")
  );
});

// 依日期撈課表下拉
async function loadSchedulesForDate() {
  makeup.scheduleOptions = [];
  makeup.selectedScheduleId = "";
  if (!makeup.lessonDate) return;
  try {
    makeup.loading = true;
    error.value = "";
    const iso = toISODateString(makeup.lessonDate); // ← 新增
    const { data } = await api.get(API_SCHEDULES_BY_DATE, {
      params: { date: iso }, // ← 用 ISO
    });
    const payload = data?.data ?? data ?? [];
    makeup.scheduleOptions = (Array.isArray(payload) ? payload : []).map(
      (s) => ({
        label:
          s.label || `${s.courseName}（第${s.periodStart}-${s.periodEnd}節）`,
        value: s.id,
      })
    );
  } catch (e) {
    error.value =
      e?.response?.data?.message || e?.message || "課程清單載入失敗";
  } finally {
    makeup.loading = false;
  }
}

// 調整讀取名單：改用 selectedScheduleId
async function loadMakeupList() {
  if (!makeup.lessonDate) {
    error.value = "請先選擇日期";
    return;
  }
  if (!makeup.selectedScheduleId) {
    error.value = "請先選擇課程";
    return;
  }
  try {
    makeup.loading = true;
    error.value = "";
    const iso = toISODateString(makeup.lessonDate); // ← 新增
    const { data } = await api.get(API_MAKEUP_LIST, {
      params: {
        courseScheduleId: makeup.selectedScheduleId,
        lessonDate: iso, // ← 用 ISO
      },
    });
    const payload = data?.data ?? data ?? [];
    makeup.list = (Array.isArray(payload) ? payload : []).map((r) => {
      const aid = Number(r.attendanceId ?? r.id ?? r.attendance?.id);
      const statusCode = (r.status || "").toUpperCase();
      return {
        ...r,
        attendanceId: Number.isInteger(aid) ? aid : null,
        currentStatus: r.statusText || statusTextFromCode(r.status),
        newStatus: statusCode === "ATTEND" ? "ATTEND" : "ABSENT",
        locked:
          (r.leaveRequestStatusText &&
            /已核准|已通过/.test(r.leaveRequestStatusText)) ||
          r.leaveApproved === true,
      };
    });
  } catch (e) {
    error.value =
      e?.response?.data?.message || e?.message || "補點名名單載入失敗";
  } finally {
    makeup.loading = false;
  }
}

function setAllMakeup(status) {
  for (const r of makeup.list) if (!r.locked) r.newStatus = status;
}
async function submitMakeup() {
  try {
    makeup.submitting = true;
    error.value = "";
    const rollCallMap = {};
    for (const r of makeup.list) {
      if (r.locked) continue;
      const st = (r.newStatus || "").toUpperCase();
      if (st !== "ATTEND" && st !== "ABSENT") continue;
      const aid = Number(r.attendanceId ?? r.id);
      if (Number.isInteger(aid)) rollCallMap[aid] = st;
    }
    if (Object.keys(rollCallMap).length === 0) {
      error.value = "沒有可套用的補點名項目";
      return;
    }
    const iso = toISODateString(makeup.lessonDate); // ← 新增
    const body = {
      courseScheduleId: Number(makeup.selectedScheduleId),
      rollCallMap,
    };
    await api.post(
      `${API_MAKEUP_APPLY}?lessonDate=${encodeURIComponent(iso)}`, // ← 用 ISO
      body
    );
    await loadMakeupList();
    await handleSearch();
  } catch (e) {
    error.value = e?.response?.data?.message || e?.message || "補點名失敗";
  } finally {
    makeup.submitting = false;
  }
}

watch(
  () => makeup.lessonDate,
  () => loadSchedulesForDate()
);

/* ===== 假單詳情（唯讀）＋ 老師審核 ===== */
const showLeaveModal = ref(false);
const selectedLeave = ref(null);
const reviewing = ref(false);
const reviewAction = ref(null);
const LEAVE_TYPE_TEXT = {
  PERSONAL: "事假",
  SICK: "病假",
  PUBLIC: "公假",
  FUNERAL: "喪假",
  OTHER: "其他",
};
const displayLeaveType = computed(() => {
  const v = selectedLeave.value;
  return v ? v.leaveTypeText || LEAVE_TYPE_TEXT[v.leaveType] || "-" : "-";
});
// 允許 PENDING、REJECTED 都能操作（配合後端新規則）
const ACTIONABLE_STATUSES = ["PENDING", "REJECTED"];

const isActionable = computed(() => {
  const s = (selectedLeave.value?.status || "").toString().toUpperCase();
  return ACTIONABLE_STATUSES.includes(s);
});

function buildAttachmentUrl(fileName) {
  return `${api.defaults.baseURL}${ATTACH_BASE}${encodeURIComponent(fileName)}`;
}
function isImageFile(name = "") {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
}
function normalizeAttachments(atts) {
  if (!atts) return [];
  if (Array.isArray(atts)) return atts;
  if (typeof atts === "string") {
    const s = atts.trim();
    if (s.startsWith("[") && s.endsWith("]")) {
      try {
        const parsed = JSON.parse(s);
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {}
    }
    return s
      .split(/[,\s]+/)
      .map((x) => x.trim())
      .filter(Boolean);
  }
  if (typeof atts === "object") {
    const n = atts.fileName || atts.name || atts.path || atts.url || "";
    return n ? [n] : [];
  }
  return [];
}
const attachmentViews = computed(() => {
  const list = normalizeAttachments(selectedLeave.value?.attachments);
  return list.map((item, idx) => {
    let name = "",
      url = "";
    if (typeof item === "string") {
      name = item;
      url = buildAttachmentUrl(name);
    } else if (item && typeof item === "object") {
      name = item.name || item.fileName || item.path || `附件${idx + 1}`;
      url = item.url || buildAttachmentUrl(name);
    } else {
      name = `附件${idx + 1}`;
      url = "";
    }
    return { key: idx, name, url, isImage: isImageFile(name) };
  });
});
const getLeaveDetail = (id) => api.get(API_LEAVE_DETAIL(id));
watch(showLeaveModal, (open) => {
  const cls = "modal-lg-leave";
  if (open) document.body.classList.add(cls);
  else document.body.classList.remove(cls);
});
onBeforeUnmount(() => document.body.classList.remove("modal-lg-leave"));
async function openLeaveModal(leaveId) {
  try {
    const res = await getLeaveDetail(leaveId);
    const payload = res.data;
    const ok = payload?.success ?? true;
    const data = ok ? payload?.data ?? payload : null;
    if (!ok || !data) throw new Error(payload?.message || "讀取假單失敗");
    const rawAtts =
      data.attachments ?? data.attachmentPath ?? data.attachmentPaths;
    selectedLeave.value = {
      ...data,
      attachments: normalizeAttachments(rawAtts),
    };
    showLeaveModal.value = true;
  } catch (e) {
    error.value = e?.message || "讀取假單失敗";
  }
}
async function approve() {
  if (!selectedLeave.value?.id || reviewing.value) return;
  try {
    reviewing.value = true;
    reviewAction.value = "approve";

    // 重新抓一次，避免用到舊狀態
    const latest = await getLeaveDetail(selectedLeave.value.id);
    const data = latest?.data?.data ?? latest?.data;
    const s = (data?.status || "").toUpperCase();
    if (!ACTIONABLE_STATUSES.includes(s)) {
      throw new Error(`目前狀態為 ${s}，不可審核（需為 PENDING）`);
    }

    // 送空 JSON（避免 Required request body is missing）
    const { data: resp } = await api.post(
      API_LEAVE_APPROVE(selectedLeave.value.id),
      {}
    );
    const ok = resp?.success ?? true;
    if (!ok) throw new Error(resp?.message || "審核失敗");

    showLeaveModal.value = false;
    selectedLeave.value = null;
    await handleSearch();
  } catch (e) {
    const msg =
      e?.response?.data?.message ||
      (typeof e?.response?.data === "string" ? e.response.data : "") ||
      e?.message ||
      "審核失敗";
    error.value = msg;
    console.error("approve error:", e?.response || e);
  } finally {
    reviewing.value = false;
    reviewAction.value = null;
  }
}

async function reject() {
  if (!selectedLeave.value?.id || reviewing.value) return;
  try {
    reviewing.value = true;
    reviewAction.value = "reject";

    const latest = await getLeaveDetail(selectedLeave.value.id);
    const data = latest?.data?.data ?? latest?.data;
    const s = (data?.status || "").toUpperCase();
    if (!ACTIONABLE_STATUSES.includes(s)) {
      throw new Error(`目前狀態為 ${s}，不可審核（需為 PENDING）`);
    }

    const { data: resp } = await api.post(
      API_LEAVE_REJECT(selectedLeave.value.id),
      {} // 同樣不要用 null
    );
    const ok = resp?.success ?? true;
    if (!ok) throw new Error(resp?.message || "退回失敗");

    showLeaveModal.value = false;
    selectedLeave.value = null;
    await handleSearch();
  } catch (e) {
    const msg =
      e?.response?.data?.message ||
      (typeof e?.response?.data === "string" ? e.response.data : "") ||
      e?.message ||
      "退回失敗";
    error.value = msg;
    console.error("reject error:", e?.response || e);
  } finally {
    reviewing.value = false;
    reviewAction.value = null;
  }
}

/* ===== 初始化 ===== */
function resetSearch() {
  searchParams.courseName = "";
  searchParams.lessonDate = "";
  searchParams.studentName = "";
  handleSearch();
}
onMounted(async () => {
  await handleSearch();
});
</script>

<style scoped>
/* ===================== Table 字體 ===================== */
:deep(.data-table th) {
  font-size: 20px;
  font-weight: 600;
  color: #111827;
  background-color: #f3f3f3;
}
:deep(.data-table td) {
  font-size: 18px;
  color: #374151;
  line-height: 1.6;
}

/* ===================== Layout ===================== */
.page-container {
  padding: 18px;
  max-width: 100%;
  margin: 0 auto;
}
.main-bg {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.04);
  padding: 32px 24px;
}
.search-form .form-row {
  display: flex;
  gap: 16px;
  align-items: end;
  flex-wrap: wrap;
}

/* 查詢列右側工具列（補點名按鈕靠右） */
.right-tools {
  margin-left: auto;
  display: flex;
  align-items: end;
}

/* ===================== Pager ===================== */
.pager-bar {
  margin: 10px 0 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: #000;
}
.pager-left,
.pager-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager-left select {
  padding: 4px 8px;
}
.page-indicator {
  min-width: 120px;
  text-align: center;
}
.goto-label {
  margin-left: 6px;
}
.goto-input {
  width: 72px;
  padding: 4px 8px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
}

/* ===================== 狀態 pill ===================== */
.status-pill {
  padding: 2px 8px;
  border-radius: 999px;
  background: #eee;
  font-size: 20px;
}
.status-pill.present {
  background: #8dbffb;
}
.status-pill.absent {
  background: #fad6ca;
}
.status-pill.late {
  background: #c4edc7;
}
.status-pill.leave {
  background: #efc0ee;
}

/* ===================== 補點名 Modal ===================== */
/* 讓可滾內容的底部多一點空間，不被 sticky 挡住 */
.makeup-table-wrap {
  padding-bottom: 88px; /* 須大於 .makeup-actions 的高度 */
}
/* Modal 內容：把 padding-bottom 交給 sticky 底欄處理，避免雙重空白 */
:deep(.makeup-modal .base-modal__content),
:deep(.makeup-modal .base-modal-content),
:deep(.makeup-modal .modal-content) {
  width: min(980px, 96vw);
  max-height: 88vh;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.18);
  /* 原本有 padding: 28px 24px; 改為底部 0，讓 sticky 底欄貼齊圓角 */
  padding: 28px 24px 0;
  overflow: auto;
}

/* sticky 底欄拉到整個寬度、補上底部圓角，避免「破圖感」 */
.makeup-actions {
  position: sticky;
  bottom: 0;
  left: 0;
  right: 0;
  /* 拉齊到 modal 內側邊緣（跟上面 24px 一致） */
  margin: 0 -24px 0;
  padding: 12px 24px;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  background: #fff;
  border-top: 1px solid #e5e7eb;
  border-bottom-left-radius: 16px;
  border-bottom-right-radius: 16px;
  /* 提升視覺層次，避免表格下邊線透出 */
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.06);
}
.makeup-body {
  display: grid;
  gap: 14px;
}
.makeup-form .row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
  margin-bottom: 6px;
}
.makeup-form .spacer {
  flex: 1 1 auto;
  min-width: 12px;
}
.status-select {
  padding: 6px 8px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f8fafc;
  font-size: 0.95rem;
  outline: none;
}
.lock-hint {
  margin-left: 8px;
  font-size: 13px;
  color: #9ca3af;
}

/* ===================== Leave Modal ===================== */
:deep(.leave-modal .base-modal__content),
:deep(.leave-modal .base-modal-content),
:deep(.leave-modal .modal-content) {
  width: min(860px, 96vw);
  max-height: 88vh;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.18);
  padding: 36px 28px;
  overflow: visible;
  animation: modal-fade-in 0.25s ease-out;
}
:deep(.leave-modal .base-modal__header h3),
:deep(.leave-modal .modal-header h3) {
  font-size: 30px;
  font-weight: 700;
  color: #1f2937;
}
:deep(.leave-modal .base-modal__close),
:deep(.leave-modal .modal-close) {
  color: #6b7280;
  transition: color 0.2s;
}
:deep(.leave-modal .base-modal__close:hover),
:deep(.leave-modal .modal-close:hover) {
  color: #111827;
}
.leave-modal-body {
  display: grid;
  gap: 14px;
  font-size: 16px;
  color: #374151;
}
.leave-modal-body .row {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}
.leave-modal-body .label {
  width: 100px;
  font-weight: 600;
  color: #4b5563;
  text-align: center;
  font-size: 20px;
}
.leave-modal-body .value {
  flex: 1;
  line-height: 1.6;
  text-align: left;
  font-size: 18px;
}
.attach-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
  padding: 0;
  margin: 0;
  list-style: none;
}
.attach-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.thumb {
  width: 140px;
  height: 140px;
  border-radius: 10px;
  border: 1px solid #e5e7eb;
  object-fit: cover;
  background: #f9fafb;
  transition: transform 0.2s, box-shadow 0.2s;
}
.thumb:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12);
}
.caption {
  font-size: 13px;
  color: #2563eb;
  text-align: center;
  word-break: break-all;
}
.hint {
  font-size: 14px;
  color: #9ca3af;
  margin-top: auto;
  min-height: 32px;
}
.review-actions {
  position: sticky;
  bottom: 0;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
  margin-top: 24px;
  border-top: 1px solid #e5e7eb;
  background: #fff;
}
.quick-btn {
  margin-left: 6px;
  font-size: 13px;
  color: #6b7280; /* 灰色字 */
  border: 1px solid #d1d5db;
  padding: 2px 6px;
  border-radius: 6px;
  background: #f9fafb;
}
.quick-btn:hover {
  background: #f3f4f6;
  color: #111827;
}

/* 表格工具列 */
.table-tools {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  align-items: end;
  padding: 10px 0 6px;
  margin-top: 8px;
}
.table-tools .tool-group {
  display: flex;
  gap: 8px;
  align-items: center;
}
.table-tools .tool-group label {
  font-size: 14px;
  color: #4b5563;
  white-space: nowrap;
}
.table-tools select {
  padding: 6px 8px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f8fafc;
  outline: none;
}

@media (max-width: 768px) {
  .table-tools {
    gap: 8px 12px;
  }
}

/* ===================== 動畫 & RWD ===================== */
@keyframes modal-fade-in {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@media (max-width: 768px) {
  .search-form .form-row {
    gap: 12px;
  }
  .page-indicator {
    min-width: 96px;
  }
}
</style>
