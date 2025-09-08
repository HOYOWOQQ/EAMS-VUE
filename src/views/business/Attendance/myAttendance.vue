<template>
  <div class="page-container">
    <div class="main-bg">
      <!-- 錯誤訊息提示 -->
      <ToastHost
        v-if="error"
        :messages="[{ type: 'error', text: error }]"
        @close="clearError"
      />

      <!-- 查詢條件 -->
      <BaseSection title="查詢條件" icon="🔎" style="margin-bottom: 18px">
        <form :key="formKey" @submit.prevent="handleSearch" class="search-form">
          <div class="form-row">
            <div class="form-group">
              課程名稱：
              <BaseSelect
                label="課程名稱"
                v-model="searchParams.courseId"
                :options="courseOptions"
                :disabled="loading || isLoadingCourses"
                placeholder="請選擇課程"
              />
            </div>
            <div class="form-group">
              請假日期：
              <BaseInput
                label="查詢日期"
                type="date"
                v-model="searchParams.lessonDate"
                :disabled="loading"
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

            <!-- 我要請假（靠右） -->
            <BaseButton
              type="button"
              variant="primary"
              :disabled="loading"
              @click="openApplyLeave"
              class="apply-btn"
            >
              我要請假
            </BaseButton>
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

      <!-- 出缺勤統計卡片 -->
      <BaseSection title="出缺勤統計" icon="📊" style="margin-bottom: 18px">
        <div class="stat-cards">
          <StatCard :value="statistics.present" label="出席" color="blue" />
          <StatCard :value="statistics.absent" label="缺席" color="red" />
          <StatCard :value="statistics.late" label="遲到" color="green" />
          <StatCard :value="statistics.leave" label="請假" color="purple" />
          <StatCard
            :value="attendanceRateText"
            label="出席率"
            class="rate-card"
            :class="attendanceRateClass"
          />
        </div>
      </BaseSection>

      <!-- 出缺勤資料表格（顯示分頁後的資料） -->
      <DataTable
        :columns="tableColumns"
        :rows="pagedRows"
        :loading="loading || initialLoading"
        empty-message="查無出缺勤紀錄，請選擇不同的查詢條件或聯繫老師確認課程安排"
      >
        <template #status="{ row }">
          <span :class="getStatusClass(row.statusText)">{{
            row.statusText || "-"
          }}</span>
        </template>

        <!-- 檢視假表按鈕（僅有 leaveRequestId 才顯示） -->
        <template #actions="{ row }">
          <BaseButton
            v-if="row.leaveRequestId"
            size="sm"
            @click="openLeaveModal(row.leaveRequestId)"
            title="檢視該筆請假單"
          >
            檢視假表
          </BaseButton>
          <span v-else>-</span>
        </template>
      </DataTable>

      <!-- 分頁控制 -->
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

      <!-- 檢視假表 Modal（唯讀 + 補件） -->
      <BaseModal
        class="leave-modal"
        :open="showLeaveModal"
        @close="showLeaveModal = false"
        title="請假單資訊"
      >
        <div class="leave-modal-body">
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

          <!-- 附件（圖片預覽 + 連結） -->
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
                        <a :href="att.url" target="_blank" rel="noopener">
                          {{ att.name }}
                        </a>
                      </div>
                    </template>
                    <template v-else>
                      <a :href="att.url" target="_blank" rel="noopener">
                        {{ att.name }}
                      </a>
                    </template>
                  </li>
                </ul>
              </template>
              <template v-else>無</template>
            </span>
          </div>

          <!-- 補件（僅允許圖片；老師已審核就不能補件） -->
          <div class="supplement-area">
            <input
              type="file"
              accept="image/*"
              @change="onPickFile"
              :disabled="!canSupplement || uploading"
            />
            <BaseButton
              variant="primary"
              :disabled="!canSupplement || !uploadFile || uploading"
              :loading="uploading"
              @click="submitSupplement"
            >
              補件
            </BaseButton>
            <div v-if="!canSupplement" class="hint">此假單已審核，無法補件</div>
          </div>
        </div>
      </BaseModal>

      <!-- 我要請假：申請彈窗 -->
      <BaseModal
        class="apply-leave-modal"
        :open="showApplyLeave"
        @close="showApplyLeave = false"
        title="我要請假"
      >
        <form @submit.prevent="submitLeave" class="leave-form">
          <!-- 缺席記錄（可複選） -->
          <div class="form-group">
            <label>請選擇請假的出缺勤紀錄（可複選）：</label>
            <select
              v-model="formData.attendanceIds"
              multiple
              :disabled="loading"
            >
              <option
                v-for="opt in absentOptions"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
            <div class="loading-text" v-if="loadingAbsent">載入缺席記錄中…</div>
          </div>

          <!-- 請假類型 -->
          <div class="form-group">
            <label>請假類型：</label>
            <BaseSelect
              v-model="formData.leaveType"
              :options="statusOptions"
              placeholder="請選擇請假類型"
              :disabled="loading"
            />
          </div>

          <!-- 請假原因 -->
          <div class="form-group">
            <label
              >請假原因：
              <!-- 一鍵輸入按鈕 -->
              <BaseButton
                type="button"
                size="sm"
                variant="ghost"
                :disabled="loading"
                @click="formData.reason = '感冒'"
                class="quick-btn"
              >
                快速輸入"感冒"
              </BaseButton>
            </label>
            <BaseInput
              v-model="formData.reason"
              placeholder="請輸入請假原因"
              :disabled="loading"
            />
          </div>

          <!-- 附件 -->
          <div class="form-group">
            <label for="leavefile">附件：</label>
            <input type="file" id="leavefile" :disabled="loading" />
          </div>

          <!-- 送出 -->
          <div class="submit-btn">
            <BaseButton
              type="submit"
              variant="primary"
              :disabled="loading || !canSubmit"
            >
              {{ loading ? "送出中..." : "送出" }}
            </BaseButton>
          </div>
        </form>
      </BaseModal>
    </div>
  </div>
</template>

<script setup>
/* ======================== Imports ======================== */
import { ref, reactive, computed, onMounted } from "vue";
import axios from "axios";
import { useRouter } from "vue-router";

import ToastHost from "@/components/base/ToastHost.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import DataTable from "@/components/base/DataTable.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import StatCard from "@/components/UI/StatCard.vue";
import { API_BASE_URL } from "@/config/api";

/* ======================== API 路徑 ======================== */
const API_COURSE_BY_STUDENT = "/api/attendance/courseByStudentId";
const API_STUDENT_SEARCH = "/api/attendance/studentsearch";
const API_LEAVE_DETAIL = (id) => `/api/leave/${id}`;
const API_UPLOAD_ATTACHMENT = "/api/upload/attachment";
const API_LEAVE_UPLOAD = (id) => `/api/leave/upload/${id}`;
const API_LEAVE_ABSENT = "/api/leave/absent";
const API_LEAVE_CREATE_BATCH = "/api/leave/createBatch";
const ATTACH_BASE = "/api/upload/attachment/";

/* ======================== Axios（JWT同teacherSearch風格） ======================== */
const router = useRouter();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  withCredentials: false,
  headers: { "Content-Type": "application/json" },
});

// 出站：自動帶 Authorization（含 FormData 邏輯）
api.interceptors.request.use((cfg) => {
  const token =
    localStorage.getItem("accessToken") || localStorage.getItem("jwtToken");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;

  if (cfg.data instanceof FormData) {
    delete cfg.headers["Content-Type"]; // 讓瀏覽器自己帶 boundary
  } else {
    cfg.headers["Content-Type"] =
      cfg.headers["Content-Type"] || "application/json";
  }
  return cfg;
});

// 入站：攔 401 → 導回登入
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) router.push("/login");
    return Promise.reject(err);
  }
);

/* ======================== 狀態 & 欄位 ======================== */
// 查詢條件
const searchParams = reactive({ courseId: "", lessonDate: "" });

const statistics = reactive({
  present: 0,
  absent: 0,
  late: 0,
  leave: 0,
});

// 表格欄位
const tableColumns = [
  { key: "courseName", label: "課程名稱" },
  { key: "lessonDate", label: "日期" },
  { key: "periodRange", label: "節次" },
  { key: "status", label: "出缺勤狀態" },
  { key: "remark", label: "備註" },
  { key: "leaveRequestStatusText", label: "假單狀態" },
  { key: "actions", label: "檢視假表" },
];

// UI 狀態
const loading = ref(false);
const error = ref("");
const records = ref([]);
const total = ref(0);
const initialLoading = ref(true);
const isLoadingCourses = ref(false);
const courseOptions = ref([]);
const attendanceData = ref([]);
const formKey = ref(0);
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

/* ======================== 分頁 ======================== */
const pageSize = ref(20);
const currentPage = ref(1);
const gotoPageInput = ref(1);
const totalItems = computed(() => sortedRows.value.length);
const totalPages = computed(() =>
  Math.max(1, Math.ceil(totalItems.value / pageSize.value))
);
const pagedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  const end = start + pageSize.value;
  return sortedRows.value.slice(start, end);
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

/* ======================== 共用工具 ======================== */
const clearError = () => (error.value = "");

const showStats = computed(
  () =>
    statistics.present > 0 ||
    statistics.absent > 0 ||
    statistics.late > 0 ||
    statistics.leave > 0
);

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
  statistics.present = s.present;
  statistics.absent = s.absent;
  statistics.late = s.late;
  statistics.leave = s.leave;
}

// ✅ 出席率（含請假在分母，與你原本一致）
const attendanceRate = computed(() => {
  const denom =
    statistics.present + statistics.late + statistics.absent + statistics.leave;
  if (!denom) return 0;
  return Math.round((statistics.present / denom) * 1000) / 10;
});
const attendanceRateText = computed(
  () => `${attendanceRate.value.toFixed(1)}%`
);
const attendanceRateClass = computed(() => {
  if (attendanceRate.value === 100) return "rate-gold";
  if (attendanceRate.value >= 80) return "rate-green";
  if (attendanceRate.value >= 60) return "rate-yellow";
  return "rate-red";
});

/* ======================== 課程選單 ======================== */
const loadCourses = async () => {
  try {
    isLoadingCourses.value = true;
    error.value = "";

    const { data: payload } = await api.get(API_COURSE_BY_STUDENT);
    const raw = payload?.data ?? payload ?? [];
    const opts = Array.isArray(raw)
      ? raw.map((c) => ({ label: c.name, value: c.id }))
      : [];

    // 在最前面插入「全部課程」
    courseOptions.value = [{ label: "全部課程", value: null }, ...opts];
  } catch (err) {
    error.value = err?.message || "載入課程失敗";
    courseOptions.value = [{ label: "全部課程", value: null }];
  } finally {
    isLoadingCourses.value = false;
  }
};

/* ======================== 查詢：我的出缺勤 ======================== */
const handleSearch = async () => {
  try {
    loading.value = true;
    error.value = "";

    const params = {};
    if (searchParams.courseId != null && searchParams.courseId !== "")
      params.courseId = searchParams.courseId;
    if (searchParams.lessonDate) params.lessonDate = searchParams.lessonDate;

    const { data: payload } = await api.get(API_STUDENT_SEARCH, { params });

    const result = payload?.data ?? payload ?? [];
    attendanceData.value = (Array.isArray(result) ? result : []).map((r) => ({
      ...r,
      periodRange:
        r.periodStart && r.periodEnd
          ? `第${r.periodStart}-${r.periodEnd}節`
          : "",
    }));

    updateStatistics(attendanceData.value);
    currentPage.value = 1;
    gotoPageInput.value = 1;
  } catch (err) {
    error.value = err?.message || "資料載入失敗";
  } finally {
    loading.value = false;
    initialLoading.value = false;
  }
};

function resetSearch() {
  // 1) 清空查詢條件
  searchParams.courseId = null; // BaseSelect 用 null 清最乾淨
  searchParams.lessonDate = "";

  // 2) 重置分頁
  currentPage.value = 1;
  gotoPageInput.value = 1;

  // 3) 強制重繪表單，清掉子元件內部狀態
  formKey.value++;

  // 4) 重新查詢（不帶任何條件 → 預設載入全部）
  handleSearch();
}

/* ======================== 檢視假單 / 補件（原有） ======================== */
const showLeaveModal = ref(false);
const selectedLeave = ref(null);
const uploading = ref(false);
const uploadFile = ref(null);
const canSupplement = computed(
  () =>
    selectedLeave.value?.status === "PENDING" ||
    selectedLeave.value?.status === "REJECTED"
);

const LEAVE_TYPE_TEXT = {
  PERSONAL: "事假",
  SICK: "病假",
  PUBLIC: "公假",
  FUNERAL: "喪假",
  OTHER: "其他",
};
const displayLeaveType = computed(() => {
  const v = selectedLeave.value;
  if (!v) return "-";
  return v.leaveTypeText || LEAVE_TYPE_TEXT[v.leaveType] || "-";
});

// 判斷是不是圖片
function isImageFile(name = "") {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
}

// 正規化 attachments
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

// 組 URL
function buildAttachmentUrl(fileName) {
  return `${API_BASE_URL}${ATTACH_BASE}${encodeURIComponent(fileName)}`;
}

const attachmentViews = computed(() => {
  const list = normalizeAttachments(selectedLeave.value?.attachments);
  return list.map((item, idx) => {
    let name = "";
    let url = "";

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

async function getLeaveDetail(id) {
  const { data: payload } = await api.get(API_LEAVE_DETAIL(id));
  const ok = payload?.success ?? true;
  const data = ok ? payload?.data ?? payload : null;
  if (!ok || !data) throw new Error(payload?.message || "讀取假單失敗");
  return data;
}

async function openLeaveModal(leaveId) {
  try {
    const data = await getLeaveDetail(leaveId);

    const raw = data.attachments ?? data.attachmentPath ?? data.attachmentPaths;
    selectedLeave.value = { ...data, attachments: normalizeAttachments(raw) };

    uploadFile.value = null;
    showLeaveModal.value = true;
  } catch (err) {
    error.value = err?.message || "讀取假單失敗";
  }
}

function onPickFile(e) {
  const f = e.target.files?.[0];
  if (!f) return;
  if (!/^image\//.test(f.type)) {
    error.value = "只能上傳圖片檔（jpg/png/gif等）";
    e.target.value = "";
    return;
  }
  uploadFile.value = f;
}

// 補件：上傳 → 關聯
async function postLeaveSupplement(id, file) {
  // 1) 上傳檔案
  const fd = new FormData();
  fd.append("file", file);
  const { data: uploadPayload } = await api.post(API_UPLOAD_ATTACHMENT, fd);

  const fileName = uploadPayload?.fileName || uploadPayload?.data?.fileName;
  if (!fileName) throw new Error("上傳成功但未取得檔名");

  // 2) 關聯假單
  const body = new URLSearchParams({ attachmentPath: fileName });
  const { data } = await api.post(API_LEAVE_UPLOAD(id), body.toString(), {
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
  });
  return data;
}

async function submitSupplement() {
  if (!selectedLeave.value?.id) return;
  if (!uploadFile.value) {
    error.value = "請先選擇要上傳的圖片";
    return;
  }
  if (!canSupplement.value) {
    error.value = "此假單已審核，無法補件";
    return;
  }

  try {
    uploading.value = true;
    const resp = await postLeaveSupplement(
      selectedLeave.value.id,
      uploadFile.value
    );
    const ok = resp?.success ?? true;
    if (!ok) throw new Error(resp?.message || "補件失敗");

    if (resp?.data?.attachments)
      selectedLeave.value.attachments = resp.data.attachments;

    uploadFile.value = null;
    showLeaveModal.value = false;
    selectedLeave.value = null;
    await handleSearch();
  } catch (err) {
    error.value = err?.message || "補件失敗";
  } finally {
    uploading.value = false;
  }
}

/* ======================== 我要請假：申請流程 ======================== */
const showApplyLeave = ref(false);
const formData = reactive({
  attendanceIds: [],
  leaveType: "",
  reason: "",
});
const absentOptions = ref([]);
const loadingAbsent = ref(false);

const statusOptions = [
  { value: "PERSONAL", label: "事假" },
  { value: "SICK", label: "病假" },
  { value: "PUBLIC", label: "公假" },
  { value: "FUNERAL", label: "喪假" },
  { value: "OTHER", label: "其他" },
];

const canSubmit = computed(
  () =>
    Array.isArray(formData.attendanceIds) &&
    formData.attendanceIds.length > 0 &&
    !!formData.leaveType &&
    !loading.value
);

// 正規化後端回傳
const normalizeResponse = (raw) => {
  const d = typeof raw === "object" ? raw : {};
  const ok =
    d.success === true ||
    d.success === "true" ||
    d.status === "OK" ||
    d.status === "SUCCESS" ||
    d.code === 0 ||
    d.code === 200;
  return {
    ok,
    message: d.message || d.msg || d.error || "",
    data: d.data ?? d.result ?? d.payload ?? null,
  };
};

// 取得可請假的缺席清單
const fetchAbsentOptions = async () => {
  try {
    loadingAbsent.value = true;
    error.value = "";
    const res = await api.get(API_LEAVE_ABSENT);

    if (typeof res.data === "string" && res.data.includes("<!DOCTYPE html")) {
      throw new Error("未登入或伺服器錯誤，請重新登入後再試");
    }
    const { ok, message, data } = normalizeResponse(res.data);
    if (!ok && !(message && message.includes("成功"))) {
      throw new Error(message || "缺席資料載入失敗");
    }

    const list = Array.isArray(data) ? data : [];
    absentOptions.value = list.map((att) => ({
      label: `${att.courseName}｜${att.lessonDate} 第${att.periodStart}-${att.periodEnd}節`,
      value: att.id,
    }));
  } catch (err) {
    console.error("❌ 載入 absent 資料失敗", err);
    error.value = err.message || "伺服器錯誤";
    absentOptions.value = [];
  } finally {
    loadingAbsent.value = false;
  }
};

async function openApplyLeave() {
  // 開啟前先刷新可申請的缺席清單
  await fetchAbsentOptions();
  // 清空表單
  formData.attendanceIds = [];
  formData.leaveType = "";
  formData.reason = "";
  const fileInput = document.getElementById("leavefile");
  if (fileInput) fileInput.value = "";
  showApplyLeave.value = true;
}

// 送出請假申請（批次）
const submitLeave = async () => {
  try {
    error.value = "";
    loading.value = true;

    if (
      !Array.isArray(formData.attendanceIds) ||
      formData.attendanceIds.length === 0
    ) {
      throw new Error("請選擇要請假的缺席記錄");
    }
    if (!formData.leaveType) {
      throw new Error("請選擇請假類型");
    }

    // 先上傳附件（如果有）
    const fileInput = document.getElementById("leavefile");
    let uploadedFileName = null;

    if (fileInput?.files?.length > 0) {
      const fd = new FormData();
      fd.append("file", fileInput.files[0]);

      const uploadRes = await api.post(API_UPLOAD_ATTACHMENT, fd);
      if (
        typeof uploadRes.data === "string" &&
        uploadRes.data.includes("<!DOCTYPE html")
      ) {
        throw new Error("未登入或上傳服務錯誤，請重新登入後再試");
      }
      if (uploadRes.data?.error) {
        throw new Error(uploadRes.data?.error || "上傳失敗");
      }
      uploadedFileName =
        uploadRes.data?.fileName || uploadRes.data?.data?.fileName || null;
    }

    // 組 payload 並呼叫建立假單（批次）
    const payload = {
      attendanceIds: formData.attendanceIds.map(Number),
      leaveType: formData.leaveType,
      reason: (formData.reason || "").trim(),
      attachmentPath: uploadedFileName,
    };

    const leaveRes = await api.post(API_LEAVE_CREATE_BATCH, payload);
    if (
      typeof leaveRes.data === "string" &&
      leaveRes.data.includes("<!DOCTYPE html")
    ) {
      throw new Error("未登入或伺服器錯誤，請重新登入後再試");
    }

    const { ok, message } = normalizeResponse(leaveRes.data);
    if (!ok && !(message && message.includes("成功"))) {
      throw new Error(message || "請假失敗");
    }

    alert(message || "請假申請已送出");
    // 關彈窗 + 清表單 + 刷新缺席清單 + 重新查詢我的出缺勤
    showApplyLeave.value = false;
    formData.attendanceIds = [];
    formData.leaveType = "";
    formData.reason = "";
    if (fileInput) fileInput.value = "";
    await fetchAbsentOptions();
    await handleSearch();
  } catch (err) {
    console.error("請假送出失敗:", err);
    error.value = err.message || "送出失敗";
  } finally {
    loading.value = false;
  }
};

/* ======================== Init ======================== */
onMounted(async () => {
  await loadCourses();
  await handleSearch();
});
</script>

<style scoped>
/* 出席率卡片顏色 */
.rate-card[data-color="teal"] {
  --stat-color: #9e9e9e;
}
.rate-card.rate-gold {
  --stat-color: #d4af37;
}
.rate-card.rate-green {
  --stat-color: #34a853;
}
.rate-card.rate-yellow {
  --stat-color: #fbbc04;
}
.rate-card.rate-red {
  --stat-color: #ea4335;
}

/* 表格字體 */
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
:deep(.stat-label) {
  font-size: 20px;
}

.page-container {
  padding: 18px;
  max-width: 100%;
  margin: 0 auto;
}

.main-bg {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 2px 16px 0 rgba(0, 0, 0, 0.04);
  padding: 32px 24px;
}

/* 查詢條件區塊：一列橫向排列 */
.search-form .form-row {
  display: flex;
  gap: 16px;
  align-items: end;
  flex-wrap: nowrap !important;
  flex-direction: row !important;
  width: 100%;
}
.search-form .form-row > * {
  flex: 0 0 auto;
}
/* 我要請假按鈕靠右 */
.apply-btn {
  margin-left: auto;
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

/* 統計卡片 */
.stat-cards {
  display: flex;
  gap: 24px;
  flex-wrap: nowrap;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
.stat-cards > * {
  flex: 1 1 0;
  min-width: 0;
}

/* 分頁列 */
.pager-bar {
  margin: 10px 0 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  color: #000;
}
.pager-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager-left select {
  padding: 4px 8px;
}
.pager-right {
  display: flex;
  align-items: center;
  gap: 8px;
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

/* 狀態膠囊 */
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

/* 檢視假表 Modal */
:deep(.leave-modal .base-modal__content),
:deep(.leave-modal .base-modal-content),
:deep(.leave-modal .modal-content) {
  width: min(860px, 96vw);
  max-height: 88vh;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.18);
  padding: 36px 28px;
  animation: modal-fade-in 0.25s ease-out;
  overflow: visible;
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
  gap: 14px;
  font-size: 16px;
  color: #374151;
  display: flex;
  flex-direction: column;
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
.supplement-area {
  position: static;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px dashed #e5e7eb;
}
.hint {
  font-size: 14px;
  color: #9ca3af;
}

/* 我要請假 Modal */
:deep(.apply-leave-modal .base-modal__content),
:deep(.apply-leave-modal .base-modal-content),
:deep(.apply-leave-modal .modal-content) {
  width: min(760px, 96vw);
  max-height: 88vh;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.16);
  padding: 28px 24px;
  animation: modal-fade-in 0.25s ease-out;
  overflow: auto;
}
:deep(.apply-leave-modal .base-modal__header h3),
:deep(.apply-leave-modal .modal-header h3) {
  font-size: 26px;
  font-weight: 700;
  color: #1f2937;
}
.leave-form {
  width: 100%;
}
.leave-form .form-row {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.form-group {
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
label {
  font-weight: 600;
  color: #23395d;
  margin-bottom: 2px;
  font-size: 16px;
}
select,
input[type="file"],
.leave-form input,
.leave-form textarea {
  border: 1px solid #e3e8ee;
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 15px;
  background: #f7f9fb;
  transition: border-color 0.2s;
}
select:focus,
.leave-form input:focus,
.leave-form textarea:focus {
  border-color: #7da0fa;
  outline: none;
}
select[multiple] {
  min-height: 120px;
  padding: 10px;
}
.leave-form input::placeholder,
.leave-form textarea::placeholder {
  color: #b6c2d6;
}
.loading-text {
  font-size: 14px;
  color: #7da0fa;
  margin-top: 5px;
}
.submit-btn {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
.submit-btn button,
.submit-btn .base-button {
  border-radius: 10px !important;
  font-size: 16px;
  padding: 10px 32px;
  background: linear-gradient(90deg, #7da0fa 0%, #23395d 100%);
  color: #fff;
  border: none;
  box-shadow: 0 2px 8px rgba(30, 41, 59, 0.08);
  transition: background 0.2s;
}
.submit-btn button:disabled,
.submit-btn .base-button:disabled {
  background: #b6c2d6 !important;
  color: #fff !important;
  cursor: not-allowed;
}

/* 動畫 */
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

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 20px;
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
