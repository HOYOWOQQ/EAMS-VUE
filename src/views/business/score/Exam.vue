<template>
  <div class="container">
    <!-- ===== 頁首 ===== -->
    <PageTitleBar title="考試卷管理">
      <template #actions>
        <template v-if="canView">
          <BaseButton
            v-if="canEdit"
            @click="openPaperModalForCreate()"
            variant="primary"
          >
            ＋ 新增考試卷
          </BaseButton>
          <BaseButton
            v-if="canEdit"
            @click="openExamModalForCreate()"
            variant="secondary"
            style="margin-left: 8px"
          >
            ＋ 新增考試
          </BaseButton>
        </template>
      </template>
    </PageTitleBar>

    <!-- ===== 無權限（與 StudentList 風格一致的阻擋卡） ===== -->
    <BaseSection v-if="hasAccessChecked && !canView">
      <div class="no-access">
        <div class="na-icon">🔒</div>
        <h3>沒有權限</h3>
        <p>此頁面僅開放「教師 / 主任 / 管理員」操作。</p>
        <div class="na-actions">
          <BaseButton variant="secondary" @click="$router.push('/')">回首頁</BaseButton>
        </div>
      </div>
    </BaseSection>

    <!-- ===== 有權限才渲染實際內容 ===== -->
    <template v-if="hasAccessChecked && canView">
      <!-- Exam 卡片列（右下角小工具：新增考卷／編輯／刪除） -->
      <div class="exam-cards">
        <div
          v-for="ex in exams"
          :key="ex.id"
          class="exam-item"
          :class="{ active: selectedExam?.id === ex.id }"
        >
          <ExamCard
            :exam="ex"
            :active="selectedExam?.id === ex.id"
            @click="() => selectExam(ex)"
          />

          <div class="exam-actions" v-if="canEdit" @click.stop>
            <button
              class="icon-btn"
              title="新增考卷"
              @click.stop="openPaperModalForCreate(ex)"
            >
              <!-- plus-box -->
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path
                  d="M17,13H13V17H11V13H7V11H11V7H13V11H17M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3Z"
                />
              </svg>
            </button>
            <button
              class="icon-btn"
              title="編輯考試"
              @click.stop="openExamModalForEdit(ex)"
            >
              <!-- pencil -->
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path
                  d="M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z"
                />
              </svg>
            </button>
            <button
              class="icon-btn danger"
              title="刪除考試"
              @click.stop="confirmDeleteExam(ex)"
            >
              <!-- trash-can-outline -->
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path
                  d="M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z"
                />
              </svg>
            </button>
          </div>
        </div>

        <div v-if="exams.length === 0" class="muted">目前沒有考試資料</div>
      </div>

      <!-- 工具列 -->
      <div class="toolbar">
        <div class="left">
          <span v-if="selectedExam">目前篩選：{{ selectedExam.name }}</span>
        </div>
        <div class="right">
          <BaseInput
            v-model="paperQuery"
            placeholder="搜尋考卷（名稱 / 課程 / 描述）"
            style="min-width: 260px"
          />
          <BaseButton v-if="selectedExam" variant="ghost" @click="clearExam"
            >清除篩選</BaseButton
          >
        </div>
      </div>

      <!-- 列表上方全選 + 批次發放 -->
      <div class="batchbar">
        <label class="select-all">
          <input
            type="checkbox"
            :checked="isAllSelected"
            @change="toggleSelectAll"
          />
          全選本頁考卷
        </label>

        <BaseButton
          v-if="canEdit"
          variant="secondary"
          :disabled="selectedPaperIds.length === 0"
          @click="grantScholarshipBatch"
        >
          一鍵發放：所選考卷的前三名
        </BaseButton>
      </div>

      <!-- 考卷表格 -->
      <DataTable :columns="columns" :rows="filteredRows" :loading="loading">
        <template #select="{ row }">
          <input
            type="checkbox"
            :value="row.id"
            v-model="selectedPaperIds"
            @click.stop
          />
        </template>

        <template #actions="{ row }">
          <div class="row-actions">
            <BaseButton
              v-if="canEdit"
              variant="ghost"
              size="sm"
              @click="() => openPaperModalForEdit(row)"
            >
              編輯
            </BaseButton>
            <BaseButton
              v-if="canEdit"
              variant="danger"
              size="sm"
              @click="() => confirmDeletePaper(row.id, row.name)"
            >
              刪除
            </BaseButton>

            <span class="divider" />

            <BaseButton
              size="sm"
              variant="secondary"
              @click="() => viewQuestionSheet(row)"
            >
              查看題目卷
            </BaseButton>
            <!-- <BaseButton
              v-if="canEdit"
              size="sm"
              variant="primary"
              @click="() => buildAnswerSheet(row)"
              :loading="building[row.id] === true"
            >
              產生答案卷
            </BaseButton> -->
          </div>
        </template>
      </DataTable>

      <!-- ===== 考卷 Modal ===== -->
      <BaseModal
        :open="showPaperModal"
        :title="paperModalTitle"
        @close="closePaperModal"
      >
        <div class="form-grid">
          <label>考卷名稱</label>
          <BaseInput
            v-model="paperForm.name"
            placeholder="請輸入考卷名稱"
            :state="paperErrors.name ? 'error' : 'normal'"
            :message="paperErrors.name"
          />

          <label>課程名稱</label>
          <BaseSelect
            v-if="!isEditPaper"
            v-model="paperForm.courseId"
            :options="courseSelectOptions"
            :placeholder="isId45 ? '主任可任選課程（不檢查任課）' : '請選擇課程（會驗證是否為任課）'"
            :state="paperErrors.courseId ? 'error' : 'normal'"
            :message="paperErrors.courseId"
          />
          <BaseInput v-else v-model="paperForm.courseName" :disabled="true" />

          <label>考試（對應 Exam）</label>
          <BaseSelect
            v-model="paperForm.examId"
            :options="examSelectOptions"
            placeholder="請選擇考試"
            :state="paperErrors.examId ? 'error' : 'normal'"
            :message="paperErrors.examId"
          />

          <label>科目</label>
          <BaseSelect
            v-model="paperForm.subjectId"
            :options="subjectOptions"
            placeholder="請選擇科目"
          />

          <label>考試類型</label>
          <BaseSelect
            v-model="paperForm.examType"
            :options="examTypeOptions"
            placeholder="請選擇考試類型"
          />

          <label>考試日期</label>
          <BaseInput v-model="paperForm.examDate" type="date" />

          <label>總分</label>
          <BaseInput
            v-model="paperForm.totalScore"
            type="number"
            placeholder="請輸入總分 (0-100)"
            :state="paperErrors.totalScore ? 'error' : 'normal'"
            :message="paperErrors.totalScore"
          />

          <label>描述</label>
          <textarea
            v-model="paperForm.description"
            class="base-input"
            rows="3"
            placeholder="請輸入描述"
          />
        </div>

        <template #footer>
          <BaseButton variant="ghost" @click="closePaperModal">取消</BaseButton>
          <BaseButton
            v-if="canEdit"
            variant="primary"
            @click="savePaper"
            :loading="saving"
            >儲存</BaseButton
          >
        </template>
      </BaseModal>

      <!-- ===== 考試 Modal ===== -->
      <BaseModal
        :open="showExamModal"
        :title="examModalTitle"
        @close="closeExamModal"
      >
        <div class="form-grid">
          <label>考試名稱</label>
          <BaseInput
            v-model="examForm.name"
            placeholder="請輸入考試名稱"
            :state="examErrors.name ? 'error' : 'normal'"
            :message="examErrors.name"
          />

          <label>考試類型</label>
          <BaseSelect
            v-model="examForm.type"
            :options="examTypeOptions"
            placeholder="請選擇考試類型"
          />

          <label>考試日期</label>
          <BaseInput v-model="examForm.examDate" type="date" />

          <label>描述</label>
          <textarea
            v-model="examForm.description"
            class="base-input"
            rows="3"
            placeholder="請輸入描述"
          />
        </div>

        <template #footer>
          <BaseButton variant="ghost" @click="closeExamModal">取消</BaseButton>
          <BaseButton
            v-if="canEdit"
            variant="primary"
            @click="saveExam"
            :loading="savingExam"
            >儲存</BaseButton
          >
        </template>
      </BaseModal>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";
import DataTable from "@/components/base/DataTable.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import PageTitleBar from "@/components/base/PageTitleBar.vue";
import ExamCard from "@/components/exam/ExamCard.vue";

import { api, getCurrentUserFromToken } from "@/api/member/member.js";
import feeApi from "@/api/fee/axios";

const router = useRouter();
const basePath = "/api";

/* ===== 角色/權限：加入 UID=45 的特例 ===== */
const me = ref(null);
const roles = ref([]);
const hasAccessChecked = ref(false);

const isId45 = computed(() => {
  const id = Number(me.value?.id || me.value?.userId || me.value);
  return id === 45;
});

const canView = computed(() => {
  const rs = (roles.value || []).map((r) => String(r).toUpperCase());
  const byRole =
    rs.some(
      (r) =>
        r.includes("TEACHER") ||
        r.includes("DIRECTOR") ||
        r.includes("ACADEMIC") ||
        r.includes("ADMIN") ||
        r.includes("SUPER")
    );
  return byRole || isId45.value; // ← 特例
});
const canEdit = canView;

/* 解析角色（容錯） */
function safeParseRoles() {
  try {
    const raw = localStorage.getItem("jwtToken");
    if (raw) {
      const payload = JSON.parse(atob(raw.split(".")[1] || "e30="));
      const arr = Array.isArray(payload.roles)
        ? payload.roles
        : payload.role
        ? [payload.role]
        : [];
      if (arr.length) return arr;
    }
  } catch {}
  try {
    const u = JSON.parse(localStorage.getItem("userInfo") || "{}");
    const arr = Array.isArray(u.roles) ? u.roles : u.role ? [u.role] : [];
    return arr;
  } catch {
    return [];
  }
}

/* ===== 頁面資料 ===== */
const loading = ref(false);
const exams = ref([]);
const selectedExam = ref(null);
const rows = ref([]);

/* 搜尋 */
const paperQuery = ref("");
const filteredRows = computed(() => {
  const q = paperQuery.value.trim().toLowerCase();
  if (!q) return rows.value;
  return (rows.value || []).filter(
    (r) =>
      String(r.name || "").toLowerCase().includes(q) ||
      String(r.courseName || "").toLowerCase().includes(q) ||
      String(r.description || "").toLowerCase().includes(q)
  );
});

/* 勾選／全選 */
const selectedPaperIds = ref([]);
const isAllSelected = computed(() => {
  const pageIds = (filteredRows.value || []).map((r) => r.id);
  if (pageIds.length === 0) return false;
  return pageIds.every((id) => selectedPaperIds.value.includes(id));
});
function toggleSelectAll() {
  const pageIds = (filteredRows.value || []).map((r) => r.id);
  if (isAllSelected.value) {
    selectedPaperIds.value = selectedPaperIds.value.filter(
      (id) => !pageIds.includes(id)
    );
  } else {
    const set = new Set([...selectedPaperIds.value, ...pageIds]);
    selectedPaperIds.value = Array.from(set);
  }
}

/* 表格欄位 */
const columns = [
  { key: "select", label: "" },
  { key: "name", label: "考卷名稱" },
  { key: "courseName", label: "課程名稱" },
  { key: "subjectName", label: "科目" },
  { key: "examType", label: "考試類型" },
  { key: "examDate", label: "考試時間" },
  { key: "totalScore", label: "總分" },
  { key: "description", label: "描述" },
  { key: "createTime", label: "產生時間" },
  { key: "actions", label: "操作" },
];

/* 類型選項 & 科目 */
const examTypeOptions = computed(() =>
  ["期中", "期末", "段考", "隨堂測驗"].map((v) => ({ label: v, value: v }))
);
const subjectOptions = [
  { label: "國文", value: 1 },
  { label: "英文", value: 2 },
  { label: "數學", value: 3 },
  { label: "自然", value: 4 },
  { label: "社會", value: 5 },
];
const subjectLabelMap = Object.fromEntries(
  subjectOptions.map((o) => [o.value, o.label])
);

/* 生命週期 */
onMounted(async () => {
  try {
    me.value = getCurrentUserFromToken();
  } catch {
    me.value = null;
  }
  roles.value = safeParseRoles();
  hasAccessChecked.value = true;

  if (canView.value) {
    fetchExams();
    fetchCourses();
  }
});

/* 讀 Exam 卡片（含 Papers） */
async function fetchExams() {
  try {
    const { data } = await api.get(`${basePath}/exam-papers/exams/search-with-papers`);
    exams.value = Array.isArray(data) ? data : [];
    if (selectedExam.value) {
      const hit = (exams.value || []).find((x) => x.id === selectedExam.value.id);
      if (hit) selectExam(hit);
    }
  } catch (err) {
    console.error(err);
    Swal.fire("錯誤", "讀取考試清單失敗", "error");
  }
}

/* 讀某 Exam 底下的 Papers */
async function fetchPapersOfExam(examId) {
  loading.value = true;
  try {
    const { data } = await api.get(`${basePath}/exam-papers/exams/${examId}/papers`);
    rows.value = (data || []).map((e) => ({
      ...e,
      subjectName: subjectLabelMap[e.subjectId] || e.subjectName || "--",
      examDate: formatDate(e.examDate),
      createTime: formatDateTime(e.createTime),
    }));
    const availableIds = new Set(rows.value.map((r) => r.id));
    selectedPaperIds.value = selectedPaperIds.value.filter((id) =>
      availableIds.has(id)
    );
  } catch (err) {
    console.error(err);
    Swal.fire("錯誤", "載入考卷失敗", "error");
  } finally {
    loading.value = false;
  }
}

function selectExam(exam) {
  selectedExam.value = exam;
  fetchPapersOfExam(exam.id);
}
function clearExam() {
  selectedExam.value = null;
  rows.value = [];
  selectedPaperIds.value = [];
}

/* 取得課程（表單用） */
const courseOptions = ref([]);
const courseSelectOptions = computed(() =>
  (courseOptions.value || []).map((c) => ({ label: c.name, value: c.id }))
);
async function fetchCourses() {
  try {
    const { data } = await api.get(`${basePath}/course/all`);
    courseOptions.value = data?.data || [];
  } catch (error) {
    console.error("載入課程失敗:", error);
    Swal.fire("錯誤", "無法載入課程資料", "error");
  }
}

/* 日期工具 */
function formatDate(str) {
  if (!str) return "--";
  return new Date(str).toLocaleDateString("zh-TW");
}
function formatDateTime(str) {
  if (!str) return "--";
  return new Date(str).toLocaleString("zh-TW", { hour12: false });
}

/* ===== 考卷 Modal 與 CRUD ===== */
const showPaperModal = ref(false);
const paperModalTitle = ref("");
const isEditPaper = ref(false);
const saving = ref(false);
const paperErrors = ref({});
const originalCourseId = ref(null); // ← 編輯時保留原始課程ID

const paperForm = ref({
  id: "",
  name: "",
  courseId: "",
  courseName: "",
  examId: "",
  subjectId: null,
  examType: "",
  examDate: "",
  totalScore: "",
  description: "",
});
const examSelectOptions = computed(() =>
  (exams.value || []).map((x) => ({ label: x.name, value: x.id }))
);

function openPaperModalForCreate(exam) {
  if (!canEdit.value) return;
  paperModalTitle.value = "新增考試卷";
  isEditPaper.value = false;
  paperErrors.value = {};
  originalCourseId.value = null;
  paperForm.value = {
    id: "",
    name: "",
    courseId: "",
    courseName: "",
    examId: exam?.id || selectedExam.value?.id || "",
    subjectId: null,
    examType: "",
    examDate: "",
    totalScore: "",
    description: "",
  };
  showPaperModal.value = true;
}
function openPaperModalForEdit(row) {
  if (!canEdit.value) return;
  paperModalTitle.value = "編輯考試卷";
  isEditPaper.value = true;
  paperErrors.value = {};
  originalCourseId.value = row.courseId || null; // ← 記住原 courseId
  paperForm.value = {
    id: row.id || "",
    name: row.name || "",
    courseId: row.courseId || "",
    courseName: row.courseName || "",
    examId: row.examId || selectedExam.value?.id || "",
    subjectId: row.subjectId ?? null,
    examType: row.examType || "",
    examDate: row.examDate ? String(row.examDate).substring(0, 10) : "",
    totalScore: row.totalScore ?? "",
    description: row.description ?? "",
  };
  showPaperModal.value = true;
}
function closePaperModal() {
  showPaperModal.value = false;
  paperErrors.value = {};
}
function validatePaper() {
  paperErrors.value = {};
  if (!paperForm.value.name?.toString().trim())
    paperErrors.value.name = "考卷名稱不得為空";
  if (!isEditPaper.value && !paperForm.value.courseId)
    paperErrors.value.courseId = "請選擇課程";
  if (!paperForm.value.examId) paperErrors.value.examId = "請選擇考試";
  const totalScore = parseInt(paperForm.value.totalScore);
  if (isNaN(totalScore) || totalScore < 0 || totalScore > 100)
    paperErrors.value.totalScore = "總分需介於 0~100";
  return Object.keys(paperErrors.value).length === 0;
}
async function savePaper() {
  if (!canEdit.value) {
    Swal.fire("權限不足", "僅教師/主任可操作", "warning");
    return;
  }
  if (!validatePaper()) return;

  saving.value = true;

  // 若是編輯狀態，沿用原本的 courseId（因為欄位被鎖住）
  const courseIdToSend = isEditPaper.value
    ? originalCourseId.value
    : paperForm.value.courseId || null;

  const payload = {
    id: paperForm.value.id || null,
    examId: paperForm.value.examId,
    name: paperForm.value.name,
    courseId: courseIdToSend,
    subjectId: paperForm.value.subjectId || null,
    examType: paperForm.value.examType,
    examDate: paperForm.value.examDate,
    totalScore: parseInt(paperForm.value.totalScore),
    description: paperForm.value.description,
  };

  try {
    await api.post(`${basePath}/exam-papers`, payload);
    Swal.fire("成功", "考卷已儲存", "success");
    closePaperModal();
    if (selectedExam.value) await fetchPapersOfExam(selectedExam.value.id);
    await fetchExams();
  } catch (err) {
    console.error(err);
    Swal.fire("錯誤", err.response?.data || "儲存失敗", "error");
  } finally {
    saving.value = false;
  }
}
function confirmDeletePaper(id, name) {
  if (!canEdit.value) {
    Swal.fire("權限不足", "僅教師/主任可操作", "warning");
    return;
  }
  Swal.fire({
    title: "確認刪除？",
    text: `確定要刪除「${name}」的考卷嗎？`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "是，刪除！",
  }).then(async (ret) => {
    if (!ret.isConfirmed) return;
    try {
      await api.delete(`${basePath}/exam-papers/${id}`);
      Swal.fire("已刪除", "該考卷已被刪除。", "success");
      if (selectedExam.value) await fetchPapersOfExam(selectedExam.value.id);
      await fetchExams();
    } catch (err) {
      console.error(err);
      Swal.fire("無法刪除", "考試卷可能已有成績或關聯資料，請先清理。", "error");
    }
  });
}

/* ===== 考試 Modal 與 CRUD ===== */
const showExamModal = ref(false);
const examModalTitle = ref("");
const isEditExam = ref(false);
const savingExam = ref(false);
const examErrors = ref({});
const examForm = ref({
  id: "",
  name: "",
  type: "",
  examDate: "",
  description: "",
});

function openExamModalForCreate() {
  if (!canEdit.value) return;
  examModalTitle.value = "新增考試";
  isEditExam.value = false;
  examErrors.value = {};
  examForm.value = { id: "", name: "", type: "", examDate: "", description: "" };
  showExamModal.value = true;
}
function openExamModalForEdit(exam) {
  if (!canEdit.value) return;
  examModalTitle.value = "編輯考試";
  isEditExam.value = true;
  examErrors.value = {};
  examForm.value = {
    id: exam.id || "",
    name: exam.name || "",
    type: exam.type || "",
    examDate: exam.examDate ? String(exam.examDate).substring(0, 10) : "",
    description: exam.description || "",
  };
  showExamModal.value = true;
}
function closeExamModal() {
  showExamModal.value = false;
  examErrors.value = {};
}
function validateExam() {
  examErrors.value = {};
  if (!examForm.value.name?.toString().trim())
    examErrors.value.name = "考試名稱不得為空";
  return Object.keys(examErrors.value).length === 0;
}
async function saveExam() {
  if (!canEdit.value) {
    Swal.fire("權限不足", "僅教師/主任可操作", "warning");
    return;
  }
  if (!validateExam()) return;

  savingExam.value = true;
  const payload = {
    id: examForm.value.id || null,
    name: examForm.value.name,
    type: examForm.value.type,
    examDate: examForm.value.examDate,
    description: examForm.value.description,
  };
  try {
    const { data } = await api.post(`${basePath}/exam-papers/exams`, payload);
    Swal.fire("成功", "考試已儲存", "success");
    closeExamModal();
    await fetchExams();
    if (!examForm.value.id && data?.id) {
      const found = (exams.value || []).find((x) => x.id === data.id);
      if (found) selectExam(found);
    }
  } catch (err) {
    console.error(err);
    Swal.fire("錯誤", err.response?.data || "儲存失敗", "error");
  } finally {
    savingExam.value = false;
  }
}
function confirmDeleteExam(exam) {
  if (!canEdit.value) {
    Swal.fire("權限不足", "僅教師/主任可操作", "warning");
    return;
  }
  Swal.fire({
    title: "確認刪除考試？",
    text: `將刪除「${exam.name}」以及其下考卷等關聯資料`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "是，刪除！",
  }).then(async (ret) => {
    if (!ret.isConfirmed) return;
    try {
      await api.delete(`${basePath}/exam-papers/exams/${exam.id}`);
      Swal.fire("已刪除", "考試已刪除。", "success");
      if (selectedExam.value?.id === exam.id) clearExam();
      await fetchExams();
    } catch (err) {
      console.error(err);
      Swal.fire("刪除失敗", err.response?.data || "請確認是否有關聯資料", "error");
    }
  });
}

/* ===== 題目卷/答案卷 ===== */
const building = ref({});
async function viewQuestionSheet(row) {
  try {
    const { data } = await api.get(
      `${basePath}/question-bank/exam-papers/${row.id}/question-sheet`
    );
    if (!data || !data.id) {
      const res = await Swal.fire({
        title: "尚未建立題目卷",
        text: "是否前往題庫建立題目卷？（建立後可一鍵產生答案卷）",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "前往題庫",
        cancelButtonText: "取消",
      });
      if (res.isConfirmed)
        router.push({ path: "/question-bank", query: { paperId: row.id } });
      return;
    }
    const itemCount = (data.items || []).length;
    Swal.fire("題目卷", `題目卷編號：${data.id}\n題數：${itemCount}`, "info");
  } catch (err) {
    console.error(err);
    Swal.fire("讀取失敗", err.response?.data || "無法取得題目卷", "error");
  }
}
async function buildAnswerSheet(row) {
  try {
    building.value[row.id] = true;
    await api.post(
      `${basePath}/question-bank/exam-papers/${row.id}/answer-sheet/build`
    );
    Swal.fire("完成", "已依題目卷產生答案卷！", "success");
  } catch (err) {
    console.error(err);
    Swal.fire("產生失敗", err.response?.data || "請確認是否已建立題目卷", "error");
  } finally {
    building.value[row.id] = false;
  }
}

/* 一鍵發放前三名獎學金（批次） */
async function grantScholarshipBatch() {
  if (selectedPaperIds.value.length === 0) {
    Swal.fire("提示", "請先勾選至少一張考卷", "info");
    return;
  }
  const ok = await Swal.fire({
    title: "確認發放？",
    text: `確定要為以下 ${selectedPaperIds.value.length} 張考卷，一鍵發放前三名獎學金嗎？`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "是，發放！",
    cancelButtonText: "取消",
  });
  if (!ok.isConfirmed) return;

  try {
    const { data } = await feeApi.post("/api/grant-top3/batch", {
      examPaperIds: selectedPaperIds.value,
      dryRun: false,
    });
    const lines = (data?.results || []).map(
      (r) =>
        `考卷 ${r.examPaperId}: 成功 ${r.grantedCount} 筆，略過 ${r.skippedCount} 筆${
          r.error ? `，錯誤：${r.error}` : ""
        }`
    );
    Swal.fire("處理完成", lines.join("\n") || "已完成發放", "success");
  } catch (err) {
    console.error(err);
    Swal.fire("批次發放失敗", err.response?.data?.message || err.message, "error");
  }
}
</script>

<style scoped>
.container { padding: 20px; }

/* 無權限樣式 */
.no-access {
  padding: 28px 16px;
  text-align: center;
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 12px;
}
.na-icon { font-size: 42px; line-height: 1; margin-bottom: 6px; }
.na-actions { margin-top: 10px; display: flex; justify-content: center; }

/* 卡片列 */
.exam-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 12px;
}
.exam-item { position: relative; }
.exam-item.active :deep(.card) { outline: 2px solid #3b82f6; }

/* 小卡右下角功能鈕 */
.exam-actions {
  position: absolute; right: 8px; bottom: 8px;
  display: flex; gap: 6px;
}
.icon-btn {
  width: 28px; height: 28px; display: inline-flex;
  align-items: center; justify-content: center;
  border: 1px solid #e5e7eb; border-radius: 6px; background: #fff;
  box-shadow: 0 1px 2px rgba(0,0,0,.04);
}
.icon-btn:hover { background: #f8fafc; }
.icon-btn svg { width: 18px; height: 18px; fill: currentColor; color: #374151; }
.icon-btn.danger { border-color: #fecaca; }
.icon-btn.danger svg { color: #dc2626; }

.toolbar {
  display: flex; justify-content: space-between; align-items: center;
  gap: 12px; margin: 6px 0 12px;
}
.toolbar .right { display: flex; align-items: center; gap: 8px; }
.toolbar .left { color: #374151; }

.batchbar {
  display: flex; align-items: center; justify-content: space-between; margin: 8px 0 8px;
}
.select-all { color: #374151; display: inline-flex; align-items: center; gap: 8px; }

.row-actions { display: flex; align-items: center; gap: 8px; }
.row-actions .divider { width: 1px; height: 18px; background: #e5e7eb; margin: 0 4px; }

.form-grid {
  display: grid; grid-template-columns: 1fr; gap: 16px; margin-bottom: 20px;
}
.form-grid label { font-weight: 600; color: #374151; margin-bottom: 4px; }
.base-input {
  padding: 12px 16px; border: 1.5px solid #e5e7eb; border-radius: 8px;
  font-size: 1rem; outline: none; background: #f8fafc; color: #374151;
  transition: border .12s, box-shadow .12s; resize: vertical;
}
.base-input:focus { border-color: #3b82f6; background: #fff; box-shadow: 0 1px 3px #0001; }

.muted { color: #9ca3af; font-size: .95rem; grid-column: 1/-1; text-align: center; padding: 10px 0; }
</style>
