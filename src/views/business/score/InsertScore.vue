<template>
  <div class="container">
    <PageTitleBar title="批次新增考試成績" subtitle="選擇條件後批次建立成績記錄" />

    <BaseSection>
      <template #header><h3>選擇條件</h3></template>

      <div class="form-grid">
        <!-- 年級 -->
        <div class="form-item">
          <label class="form-label">選擇年級</label>
          <BaseSelect v-model="grade" :options="gradeOptions" placeholder="-- 請選擇年級 --" />
        </div>

        <!-- 課程 -->
        <div class="form-item">
          <label class="form-label">選擇課程</label>
          <BaseSelect
            v-model="courseId"
            :options="courseSelectOptions"
            placeholder="-- 請選擇課程 --"
            @update:modelValue="handleCourseChanged"
          />
        </div>

        <!-- 教師（主任以上可自由選；老師自動帶自己並禁用） -->
        <div class="form-item">
          <label class="form-label">選擇教師</label>
          <BaseSelect
            v-model="teacherId"
            :options="teacherSelectOptions"
            
            placeholder="-- 請選擇教師 --"
          />
        </div>

        <!-- 考卷（依課程載入） -->
        <div class="form-item">
          <label class="form-label">選擇考卷</label>
          <BaseSelect
            v-model="examPaperId"
            :options="examPaperSelectOptions"
            placeholder="-- 請選擇考卷 --"
          />
        </div>
      </div>
    </BaseSection>

    <!-- 學生選擇 -->
    <BaseSection v-if="grade">
      <template #header>
        <div class="student-header">
          <h3>選擇學生</h3>
          <div class="student-info">
            <BaseButton variant="ghost" size="sm" @click="toggleSelectAll">
              {{ allSelected ? "取消全選" : "全選" }}
            </BaseButton>
            <span class="student-count">共 {{ filteredStudents.length }} 位學生</span>
          </div>
        </div>
      </template>

      <div class="student-grid">
        <label v-for="s in filteredStudents" :key="s.id" class="student-item">
          <input type="checkbox" :value="s.id" v-model="selectedStudentIds" />
          <span>{{ s.name }}</span>
        </label>
      </div>

      <div v-if="filteredStudents.length === 0" class="empty-students">
        <p>該年級暫無學生資料</p>
      </div>
    </BaseSection>

    <!-- 提交 -->
    <div class="submit-section">
      <BaseButton
        variant="primary"
        size="lg"
        @click="submitBatch"
        :loading="submitting"
        :disabled="!canSubmit"
      >
        新增成績紀錄
      </BaseButton>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";

import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseSection from "@/components/base/BaseSection.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseButton from "@/components/base/BaseButton.vue";

/* ===== 常數 ===== */
const basePath = "http://localhost:8080/EAMS";
// 新版 API（優先）
const BATCH_URL = `${basePath}/api/exam-results/grade/batch`;
// 舊版相容 API（fallback）
const LEGACY_URL = `${basePath}/api/exam-results/batchInsert`;

/* ===== Router ===== */
const router = useRouter();

/* ===== JWT（容錯解析） ===== */
function b64urlToUtf8(b64url = "") {
  let b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4;
  if (pad) b64 += "=".repeat(4 - pad);
  try { return decodeURIComponent(escape(window.atob(b64))); }
  catch { return window.atob(b64); }
}
function parseJwtSafe(rawToken) {
  try {
    const token = (rawToken || "").replace(/^Bearer\s+/i, "");
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(b64urlToUtf8(parts[1]));
    return payload?.user ?? payload;
  } catch { return null; }
}
function getToken() {
  return (
    localStorage.getItem("jwtToken") ||
    localStorage.getItem("token") ||
    localStorage.getItem("access_token") ||
    ""
  );
}
const me = ref(parseJwtSafe(getToken()));
const isDirector = computed(() => {
  const r = (me.value?.role || "").toLowerCase();
  return ["director","academic_director","admin","super_admin"].includes(r) || me.value?.id === 45;
});
const isTeacher = computed(() => (me.value?.role || "").toLowerCase() === "teacher");

/* ===== 狀態 ===== */
const grade = ref("");
const courseId = ref("");
const teacherId = ref("");
const examPaperId = ref("");
const selectedStudentIds = ref([]);
const allSelected = ref(false);
const submitting = ref(false);

const allStudents = ref([]);
const courseOptions = ref([]);
const teacherOptions = ref([]);   // /api/course/teacherByCourse?courseId=
const examPaperOptions = ref([]); // /api/exam-papers/by-course/{courseId}

/* ===== 下拉顯示 ===== */
const gradeOptions = [
  { label: "國一", value: "1" },
  { label: "國二", value: "2" },
  { label: "國三", value: "3" }
];
const courseSelectOptions = computed(() =>
  (courseOptions.value || []).map(c => ({ label: c.name, value: c.id }))
);
const teacherSelectOptions = computed(() =>
  (teacherOptions.value || []).map(t => ({ label: t.name, value: t.id }))
);
const examPaperSelectOptions = computed(() =>
  (examPaperOptions.value || []).map(p => ({ label: p.name, value: p.id }))
);

/* ===== 學生篩選 ===== */
const filteredStudents = computed(() =>
  (allStudents.value || []).filter(s => String(s.grade) === String(grade.value))
);
const canSubmit = computed(() =>
  !!teacherId.value && !!examPaperId.value && selectedStudentIds.value.length > 0
);

/* ===== 全選 ===== */
function toggleSelectAll() {
  allSelected.value = !allSelected.value;
  selectedStudentIds.value = allSelected.value
    ? filteredStudents.value.map(s => s.id)
    : [];
}

/* ===== 共用 fetch（自動帶 Authorization） ===== */
function authHeaders() {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", token.startsWith("Bearer") ? token : `Bearer ${token}`);
  return headers;
}
async function authedJson(url, init = {}) {
  const headers = new Headers(init.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", token.startsWith("Bearer") ? token : `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  if (res.status === 204) return null;
  return res.json();
}

/* 避免 fetch 無回應卡死（支援 finally） */
function fetchWithTimeout(input, init = {}, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(input, { ...init, signal: ctrl.signal })
    .finally(() => clearTimeout(id));
}

/* ===== 初始載入 ===== */
async function fetchInitialData() {
  try {
    const [courses, students] = await Promise.all([
      authedJson(`${basePath}/api/course/all`),         // { data: [...] }
      authedJson(`${basePath}/api/member/student/all`)  // { data: [...] }
    ]);
    courseOptions.value = courses?.data || [];
    allStudents.value = students?.data || [];

    // 老師登入 → 鎖定 teacherId
    if (isTeacher.value && me.value?.id) {
      teacherId.value = String(me.value.id);
    }
  } catch (e) {
    Swal.fire("錯誤", "資料載入失敗", "error");
  }
}

/* ===== 課程改變：載入教師與考卷 ===== */
async function handleCourseChanged() {
  teacherOptions.value = [];
  examPaperOptions.value = [];
  examPaperId.value = "";

  // 老師仍鎖定自己；主任以上清空以便選擇
  if (isTeacher.value && me.value?.id) teacherId.value = String(me.value.id);
  else teacherId.value = "";

  if (!courseId.value) return;
  await Promise.all([fetchTeachersByCourse(), fetchPapersByCourse()]);
}
async function fetchTeachersByCourse() {
  try {
    const data = await authedJson(
      `${basePath}/api/course/teacherByCourse?courseId=${courseId.value}`
    );
    teacherOptions.value = data?.data || [];
    if (isTeacher.value && me.value?.id) {
      teacherId.value = String(me.value.id);
    }
  } catch {
    Swal.fire("錯誤", "載入教師失敗", "error");
  }
}
async function fetchPapersByCourse() {
  try {
    // 對應 ExamPaperController：GET /api/exam-papers/by-course/{courseId}
    const list = await authedJson(`${basePath}/api/exam-papers/by-course/${courseId.value}`);
    examPaperOptions.value = list || [];
  } catch {
    Swal.fire("錯誤", "目前課程沒有建立考卷", "error");
  }
}

/* ===== 工具：分批 + 重試（降低鎖衝突） ===== */
function chunk(arr, size) {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/* 依新版 controller 發送一批；失敗時自動 fallback 到舊版 */
async function postBatch(params) {
  const headers = authHeaders();

  // 先試新版 /grade/batch
  let res = await fetchWithTimeout(`${BATCH_URL}?${params.toString()}`, { method: "POST", headers }, 20000);
  if (res.ok) return true;

  // 新版若回 404/405 等，再打舊版 /batchInsert 做相容
  if ([404, 405].includes(res.status)) {
    res = await fetchWithTimeout(`${LEGACY_URL}?${params.toString()}`, { method: "POST", headers }, 20000);
    return res.ok;
  }
  return false;
}

/* 單批呼叫：把教師/考卷/學生 IDs 組成 querystring 並送出 */
async function callBatchInsert(studentIds) {
  const teacherParam = isTeacher.value && me.value?.id ? me.value.id : teacherId.value;

  const params = new URLSearchParams();
  params.append("teacherId", teacherParam);
  params.append("examPaperId", examPaperId.value);
  studentIds.forEach(id => params.append("studentIds", id));
  // 你如果要預設分數，可再加：params.append("defaultScore", 0);

  return postBatch(params);
}

/* ===== 送出：分批送，失敗重試；避免 Swal 被 await 阻塞 ===== */
async function submitBatch() {
  if (!canSubmit.value) {
    Swal.fire("錯誤", "請選擇教師、考卷與學生", "error");
    return;
  }

  const ids = [...selectedStudentIds.value];
  const groups = chunk(ids, 10);         // 每批 10 人，降低鎖衝突
  let okCount = 0, failCount = 0;

  submitting.value = true;

  // 不 await，否則後續流程被阻塞
  Swal.fire({
    title: "批次新增進行中…",
    html: `0 / ${ids.length}`,
    allowOutsideClick: false,
    didOpen: () => Swal.showLoading()
  });

  try {
    for (let gi = 0; gi < groups.length; gi++) {
      const group = groups[gi];

      // 重試 3 次（遇死結 / 500 / timeout 等）
      let done = false;
      for (let attempt = 1; attempt <= 3 && !done; attempt++) {
        try {
          const ok = await callBatchInsert(group);
          if (ok) {
            okCount += group.length;
            done = true;
          } else {
            if (attempt < 3) await sleep(attempt * 200); // 200ms → 400ms
          }
        } catch {
          if (attempt < 3) await sleep(attempt * 300);   // 300ms → 600ms
        }
      }
      if (!done) failCount += group.length;

      // 更新進度
      const finished = okCount + failCount;
      Swal.update({
        html: `${finished} / ${ids.length}（成功 ${okCount}，失敗 ${failCount}）`
      });

      // 各批之間小暫停，進一步降低鎖衝突
      await sleep(100);
    }

    if (failCount === 0) {
      await Swal.fire({ icon: "success", title: "新增完成", text: `共 ${okCount} 筆成功。` });
      router.push("/score/input");
    } else if (okCount > 0) {
      await Swal.fire({
        icon: "warning",
        title: "部分成功",
        text: `成功 ${okCount} 筆，失敗 ${failCount} 筆。請稍後重試失敗的學生。`
      });
    } else {
      await Swal.fire({ icon: "error", title: "全部失敗", text: "請稍後再試或聯繫管理員。" });
    }
  } finally {
    submitting.value = false;
  }
}

/* ===== init ===== */
onMounted(fetchInitialData);
</script>

<style scoped>
.container { padding: 20px; }
.form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 24px; }
.form-item { display: flex; flex-direction: column; gap: 8px; }
.form-label { font-weight: 600; color: #374151; }

.student-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.student-header h3 { margin: 0; color: #374151; font-size: 18px; }
.student-info { display: flex; align-items: center; gap: 12px; }
.student-count { font-size: 14px; color: #6b7280; }

.student-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 12px; max-height: 400px; overflow-y: auto; padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px; background: #f8fafc; }
.student-item { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 6px; background: white; border: 1px solid #e5e7eb; cursor: pointer; transition: all 0.2s; }
.student-item:hover { background: #f0f9ff; border-color: #3b82f6; }
.student-item input[type="checkbox"] { margin: 0; cursor: pointer; }
.student-item span { font-size: 14px; color: #374151; }

.empty-students { text-align: center; padding: 40px 20px; color: #6b7280; }

.submit-section { display: flex; justify-content: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb; }

@media (max-width: 768px) {
  .form-grid { grid-template-columns: 1fr; }
  .student-header { flex-direction: column; align-items: stretch; text-align: center; }
  .student-info { justify-content: center; }
  .student-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); max-height: 300px; }
}
@media (max-width: 480px) {
  .student-grid { grid-template-columns: 1fr; }
  .student-item { justify-content: flex-start; }
}
</style>
