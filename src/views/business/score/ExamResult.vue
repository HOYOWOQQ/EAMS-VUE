<template>
  <div class="container">
    <PageTitleBar title="成績總覽" />

    <!-- 篩選列 -->
    <BaseSection title="篩選條件">
      <div class="filter-section">
        <!-- 學生姓名（模糊） -->
        <div v-if="!isStudent" class="filter-item">
          <label>學生姓名</label>
          <BaseInput
            v-model.trim="studentQuery"
            placeholder="輸入學生姓名（模糊）"
          />
          <BaseButton @click="applyLocalFilter">查詢</BaseButton>
          <BaseButton variant="ghost" @click="resetFilter">重置</BaseButton>
        </div>

        <!-- 考卷 -->
        <div v-if="!isStudent" class="filter-item">
          <label>考卷</label>
          <BaseSelect
            v-model="filters.paperName"
            :options="paperOptions"
            placeholder="全部"
            :clearable="true"
            @update:modelValue="applyLocalFilter"
          />
        </div>

        <!-- 教師（主任以上） -->
        <div v-if="isDirector" class="filter-item">
          <label>教師</label>
          <BaseSelect
            v-model="filters.teacherName"
            :options="teacherOptions"
            placeholder="全部"
            :clearable="true"
            @update:modelValue="applyLocalFilter"
          />
        </div>

        <div class="actions">
          <!-- 新增：跳轉 -->
          <BaseButton v-if="canEdit" @click="goToBatchInsert"
            >新增成績</BaseButton
          >

          <!-- 全選 / 全不選 -->
          <BaseButton
            v-if="rows.length"
            variant="ghost"
            @click="toggleAll(!isAllSelected)"
          >
            {{ isAllSelected ? "全不選" : "全選" }}
          </BaseButton>

          <!-- 發放獎學金（暫無 API） -->
          <!-- <BaseButton v-if="canEdit" variant="ghost" @click="sendScholarship">
            發放獎學金
          </BaseButton> -->
        </div>
      </div>
    </BaseSection>

    <!-- 統計卡 -->
    <div class="stats-grid">
      <StatCard label="筆數" :value="stats.count" />
      <StatCard label="平均" :value="stats.avg" />
      <StatCard
        label="及格率"
        :value="stats.passRate"
        unit="%"
        color="yellow"
      />
      <StatCard label="最高 / 最低" :value="stats.max + ' / ' + stats.min" />
    </div>

    <!-- 資料表 -->
    <DataTable :columns="columns" :rows="rows" :loading="loading">
      <!-- 勾選欄（列） -->
      <template #selectRow="{ row }">
        <input
          type="checkbox"
          :checked="selectedSet.has(row.id)"
          @change="toggleRow(row.id, $event.target.checked)"
        />
      </template>

      <!-- 表頭勾選 -->
      <template #header-selectRow>
        <input
          type="checkbox"
          :checked="isAllSelected"
          :indeterminate.prop="isIndeterminate"
          @change="toggleAll($event.target.checked)"
        />
      </template>

      <template #studentName="{ row }">
        {{ row.studentName || "-" }}
      </template>

      <template #examPaperName="{ row }">
        {{ row.examPaperName || "-" }}
      </template>

      <template #score="{ row }">
        {{ row.score ?? "-" }}
      </template>

      <template #comment="{ row }">
        {{ row.comment ?? "-" }}
      </template>

      <template #reviewName="{ row }">
        {{ row.reviewName || "-" }}
      </template>

      <template #rankInClass="{ row }">
        {{ row.rankInClass ?? "-" }}
      </template>

      <template #actions="{ row }">
        <BaseButton
          v-if="canEdit"
          size="sm"
          class="mr-2"
          @click.stop="openEditModal(row)"
          >編輯</BaseButton
        >
        <BaseButton
          v-if="canEdit"
          size="sm"
          variant="danger"
          @click.stop="confirmDelete(row)"
          >刪除</BaseButton
        >
      </template>
    </DataTable>

    <!-- 編輯 Modal -->
    <BaseModal :open="editOpen" @close="editOpen = false">
      <template #title>
        <div class="modal-header">
          <h3>編輯成績</h3>
          <p class="sub">僅允許修改分數與評語</p>
        </div>
      </template>

      <div class="modal-form-grid">
        <div class="form-item">
          <label>學生姓名</label>
          <BaseInput :model-value="form.studentName" disabled />
        </div>
        <div class="form-item">
          <label>考卷</label>
          <BaseInput :model-value="form.examPaperName" disabled />
        </div>
        <div class="form-item">
          <label>目前分數</label>
          <BaseInput
            v-model.number="form.score"
            type="number"
            min="0"
            max="100"
          />
          <small class="hint">60 分(含)以上為及格</small>
        </div>
        <div class="form-item">
          <label>目前排名</label>
          <BaseInput :model-value="form.rankInClass ?? '-'" disabled />
        </div>
        <div class="form-item span-2">
          <label>評語</label>
          <BaseInput
            v-model="form.comment"
            placeholder="（選填）給學生的建議或備註"
          />
        </div>
      </div>

      <template #footer>
        <div class="modal-actions">
          <BaseButton variant="ghost" @click="editOpen = false"
            >取消</BaseButton
          >
          <BaseButton @click="submitForm">儲存</BaseButton>
        </div>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { api } from "@/api/member/member.js";
import { onMounted, reactive, ref, computed } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";

import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import StatCard from "@/components/UI/StatCard.vue";
import DataTable from "@/components/base/DataTable.vue";

const router = useRouter();

/* ---------- SweetAlert2 helpers ---------- */
const toastSuccess = (title = "成功") =>
  Swal.fire({ icon: "success", title, timer: 1400, showConfirmButton: false });
const toastError = (title = "發生錯誤", text = "") =>
  Swal.fire({ icon: "error", title, text });
const confirmDialog = async (
  title = "確定要進行此操作嗎？",
  text = "",
  confirmText = "確定",
  cancelText = "取消"
) => {
  const { isConfirmed } = await Swal.fire({
    icon: "question",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
  });
  return isConfirmed;
};

/* ---------- JWT 解析 ---------- */
function b64urlToUtf8(b64url = "") {
  let b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4;
  if (pad) b64 += "=".repeat(4 - pad);
  try {
    return decodeURIComponent(escape(window.atob(b64)));
  } catch {
    return window.atob(b64);
  }
}
function parseJwtSafe(rawToken) {
  try {
    const token = (rawToken || "").replace(/^Bearer\s+/i, "");
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(b64urlToUtf8(parts[1]));
    return payload?.user ?? payload;
  } catch {
    return null;
  }
}
function getCurrentUserFromToken() {
  const raw =
    localStorage.getItem("jwtToken") ||
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    "";
  return parseJwtSafe(raw);
}
const jwtUser = ref(null);

/* ---------- 角色 ---------- */
const isDirector = computed(() => {
  const role = (jwtUser.value?.role || "").toLowerCase();
  return (
    ["director", "academic_director", "admin", "super_admin"].includes(role) ||
    jwtUser.value?.id === 45
  );
});
const isTeacher = computed(
  () =>
    isDirector.value || (jwtUser.value?.role || "").toLowerCase() === "teacher"
);
const isStudent = computed(
  () => (jwtUser.value?.role || "").toLowerCase() === "student"
);
const canEdit = computed(() => isDirector.value || isTeacher.value);

/* ---------- 篩選 / 下拉 ---------- */
const studentQuery = ref("");
const filters = reactive({
  paperName: "", // 空字串 = 全部
  teacherName: "",
});
const paperOptions = ref([]); // [{label, value}]，value 為考卷名稱字串
const teacherOptions = ref([]); // [{label, value}]，value 為教師名稱字串

/* ---------- 資料 ---------- */
const allRows = ref([]);
const rows = ref([]);
const loading = ref(false);

/* ---------- 勾選 ---------- */
const selectedSet = ref(new Set());
const isAllSelected = computed(
  () => rows.value.length > 0 && selectedSet.value.size === rows.value.length
);
const isIndeterminate = computed(
  () => selectedSet.value.size > 0 && selectedSet.value.size < rows.value.length
);
function toggleRow(id, checked) {
  const s = selectedSet.value;
  checked ? s.add(id) : s.delete(id);
  selectedSet.value = new Set(s);
}
function toggleAll(checked) {
  if (!rows.value.length) return;
  const s = new Set(selectedSet.value);
  if (checked) rows.value.forEach((r) => s.add(r.id));
  else rows.value.forEach((r) => s.delete(r.id));
  selectedSet.value = new Set(s);
}

/* ---------- 統計卡 ---------- */
const stats = reactive({ count: 0, avg: 0, passRate: 0, max: "-", min: "-" });
function recomputeStats() {
  const list = rows.value || [];
  stats.count = list.length;
  if (!list.length) {
    stats.avg = 0;
    stats.passRate = 0;
    stats.max = "-";
    stats.min = "-";
    return;
  }
  const scores = list
    .map((r) => Number(r.score))
    .filter((n) => Number.isFinite(n));
  const sum = scores.reduce((a, b) => a + b, 0);
  const pass = scores.filter((s) => s >= 60).length;
  stats.avg = Math.round((sum / scores.length) * 10) / 10;
  stats.passRate = Math.round((pass / scores.length) * 1000) / 10;
  stats.max = Math.max(...scores);
  stats.min = Math.min(...scores);
}

/* ---------- DataTable 欄位 ---------- */
const columns = [
  { key: "selectRow", label: "" },
  { key: "studentName", label: "學生" },
  { key: "examPaperName", label: "考卷" },
  { key: "score", label: "分數" },
  { key: "comment", label: "評語" },
  { key: "reviewName", label: "最後審核" },
  { key: "rankInClass", label: "排名" },
  { key: "actions", label: "操作" },
];

/* ---------- Modal（編輯） ---------- */
const editOpen = ref(false);
const form = reactive({
  id: undefined,
  studentName: "",
  examPaperName: "",
  rankInClass: null,
  score: null,
  comment: "",
});

function openEditModal(row) {
  form.id = row.id;
  form.studentName = row.studentName ?? row.student_name ?? "";
  form.examPaperName = row.examPaperName ?? row.exam_paper_name ?? "";
  form.rankInClass = row.rankInClass ?? row.rank_in_class ?? null;
  form.score = row.score ?? 0;
  form.comment = row.comment ?? "";
  editOpen.value = true;
}

/* ---------- 送出編輯 ---------- */
async function submitForm() {
  try {
    if (!form.id) return;
    await api.patch(`/api/exam-results/${form.id}`, {
      score: form.score,
      comment: form.comment,
    });
    editOpen.value = false;
    await refreshTable();
    toastSuccess("編輯成功");
  } catch (err) {
    console.error(err);
    toastError("編輯失敗", "請稍後再試。");
  }
}

/* ---------- 刪除 ---------- */
async function confirmDelete(row) {
  if (!canEdit.value) return;
  const ok = await confirmDialog(
    "是否要刪除此筆成績？",
    `${row.studentName ?? row.student_name}／${
      row.examPaperName ?? row.exam_paper_name
    }`,
    "確定刪除",
    "取消"
  );
  if (!ok) return;
  try {
    const studentId = row.student_id ?? row.studentId;
    const paperId = row.exam_paper_id ?? row.examPaperId;
    await api.delete("/api/exam-results/delete", {
      params: { studentId, examPaperId: paperId },
    });
    await refreshTable();
    toastSuccess("刪除成功");
  } catch (err) {
    console.error(err);
    toastError("刪除失敗", "請稍後再試。");
  }
}

/* ---------- 其它操作 ---------- */
function goToBatchInsert() {
  router.push("/score/batch-insert");
}
function sendScholarship() {
  const count = selectedSet.value.size;
  if (count === 0) {
    Swal.fire({ icon: "info", title: "請先勾選要發放的學生" });
    return;
  }
  Swal.fire({
    icon: "info",
    title: "尚未連接 API",
    text: `目前已選擇 ${count} 筆資料。`,
  });
}

/* ---------- 下拉載入（關鍵修正） ---------- */
async function loadPaperOptions() {
  if (isStudent.value) return;
  try {
    const { data } = await api.get("/api/exam-results/papers");
    const names = Array.isArray(data) ? data : [];
    // value = 名稱字串；加「全部」空值選項
    paperOptions.value = [
      { label: "全部", value: "" },
      ...names.map((n) => ({ label: n, value: n })),
    ];
  } catch (e) {
    console.error(e);
  }
}
async function loadTeacherOptions() {
  if (!isDirector.value) return;
  try {
    const { data } = await api.get("/api/exam-results/teachers");
    const names = Array.isArray(data) ? data : [];
    teacherOptions.value = [
      { label: "全部", value: "" },
      ...names.map((n) => ({ label: n, value: n })),
    ];
  } catch (e) {
    console.error(e);
  }
}

/* ---------- 前端篩選（含模糊） ---------- */
const normalize = (s) => (s ?? "").toString().trim();
function normalizeRow(r) {
  return {
    ...r,
    id: r.id,
    studentName: r.studentName ?? r.student_name,
    examPaperName: r.examPaperName ?? r.exam_paper_name,
    reviewName: r.reviewName ?? r.reviewed_by_name ?? r.reviewedByName,
    rankInClass: r.rankInClass ?? r.rank_in_class,
  };
}
function applyLocalFilter() {
  let list = allRows.value.map(normalizeRow);

  if (filters.paperName) {
    const target = normalize(filters.paperName);
    list = list.filter((r) => normalize(r.examPaperName) === target);
  }
  if (filters.teacherName) {
    const t = normalize(filters.teacherName);
    list = list.filter((r) => normalize(r.reviewName) === t);
  }
  if (studentQuery.value) {
    const q = normalize(studentQuery.value);
    list = list.filter((r) => normalize(r.studentName).includes(q));
  }

  rows.value = list;

  // 清掉目前畫面看不到的勾選
  const keep = new Set(rows.value.map((r) => r.id));
  selectedSet.value = new Set(
    [...selectedSet.value].filter((id) => keep.has(id))
  );

  recomputeStats();
}
function resetFilter() {
  studentQuery.value = "";
  filters.paperName = "";
  filters.teacherName = "";
  applyLocalFilter();
}

/* ---------- 載入表格 ---------- */
async function refreshTable() {
  try {
    loading.value = true;
    const { data } = await api.get("/api/exam-results");
    allRows.value = (data || []).map(normalizeRow);
    applyLocalFilter();
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
}

/* ---------- init ---------- */
onMounted(async () => {
  jwtUser.value = getCurrentUserFromToken();
  await loadPaperOptions();
  await loadTeacherOptions();
  await refreshTable();
});
</script>

<style scoped>
.container {
  padding: 20px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin: 16px 0 24px;
}
.filter-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}
.filter-item {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filter-item label {
  font-weight: 600;
  color: #374151;
  min-width: 80px;
}
.actions {
  display: flex;
  gap: 8px;
}
.modal-form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.form-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.form-item.span-2 {
  grid-column: span 2;
}
.hint {
  color: #6b7280;
  font-size: 12px;
}
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
  .filter-section {
    flex-direction: column;
    align-items: stretch;
  }
  .modal-form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
