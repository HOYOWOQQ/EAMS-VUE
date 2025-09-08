<template>
  <div class="qb-container">
    <!-- ===== 未授權視圖 ===== -->
    <div v-if="!isAllowed" class="no-access">
      <div class="card">
        <div class="icon">🔒</div>
        <h2>沒有權限</h2>
        <p>此頁僅限 <strong>教師／主任</strong> 使用。若需權限請聯繫管理員。</p>
      </div>
    </div>

    <!-- ===== 授權視圖 ===== -->
    <template v-else>
      <PageTitleBar title="題庫系統">
        <template #actions>
          <div class="title-actions">
            <BaseButton v-if="canEdit" variant="secondary" @click="reloadAll"
              >重新整理</BaseButton
            >
            <BaseButton
              v-if="canEdit"
              variant="primary"
              @click="openCreateModal"
              >新增題庫</BaseButton
            >
          </div>
        </template>
      </PageTitleBar>

      <div class="grid">
        <!-- ===================== 題庫（左側） ===================== -->
        <section class="panel">
          <div class="panel-title">題庫</div>

          <div class="filters">
            <BaseSelect
              v-model="query.subjectIdStr"
              :options="subjectOptions"
              placeholder="全部科目"
              style="min-width: 160px"
            />
            <BaseInput
              v-model="query.keyword"
              placeholder="關鍵字（題幹/選項）"
              style="min-width: 260px"
              @keydown.enter="fetchQuestions(0)"
            />
            <BaseButton variant="primary" @click="fetchQuestions(0)"
              >搜尋</BaseButton
            >

            <div class="spacer"></div>
            <div class="muted">已選 {{ selectedIds.length }} 題</div>
          </div>

          <DataTable
            :columns="qColumns"
            :rows="questions"
            :loading="loading.q"
            @row-click="toggleRow"
            row-class="qb-row"
            :row-active-fn="(r) => selectedSet.has(r.id)"
          >
            <template #select="{ row }">
              <input
                type="checkbox"
                :value="row.id"
                v-model="selectedIds"
                @click.stop
              />
            </template>

            <template #content="{ row }">
              <div class="q-content" :title="row.content">
                {{ row.content || "(無題幹)" }}
              </div>
            </template>

            <template #actions="{ row }">
              <div class="row-actions">
                <BaseButton
                  size="sm"
                  variant="ghost"
                  @click.stop="previewQuestion(row.id)"
                  >預覽</BaseButton
                >
                <BaseButton
                  v-if="canEdit"
                  size="sm"
                  variant="ghost"
                  @click.stop="openEditModal(row.id)"
                  >編</BaseButton
                >
                <BaseButton
                  v-if="canEdit"
                  size="sm"
                  variant="ghost"
                  @click.stop="confirmDelete(row.id)"
                  >刪</BaseButton
                >
              </div>
            </template>
          </DataTable>

          <div class="pager">
            <BaseButton
              :disabled="page.number === 0"
              @click="fetchQuestions(page.number - 1)"
              >上一頁</BaseButton
            >
            <span
              >第 {{ page.number + 1 }} / {{ page.totalPages }} 頁（共
              {{ page.totalElements }} 題）</span
            >
            <BaseButton
              :disabled="page.number + 1 >= page.totalPages"
              @click="fetchQuestions(page.number + 1)"
            >
              下一頁
            </BaseButton>
          </div>
        </section>

        <!-- ===================== 建卷（右側） ===================== -->
        <section class="panel">
          <div class="panel-title">題目卷 / 答案卷</div>

          <div class="builder">
            <div class="row">
              <label>考試</label>
              <BaseSelect
                v-model="chosenExamIdStr"
                :options="examSelectOptions"
                placeholder="請選擇 Exam"
                @change="onExamChange"
              />
            </div>
            <div class="row">
              <label>考卷</label>
              <BaseSelect
                v-model="chosenPaperIdStr"
                :options="paperSelectOptions"
                placeholder="請選擇 ExamPaper"
              />
            </div>
            <div class="row">
              <label>預設配分</label>
              <BaseInput
                type="number"
                v-model="defaultPoints"
                placeholder="預設每題配分"
              />
            </div>

            <hr class="divider" />

            <div class="big-actions">
              <BaseButton
                :disabled="!canBuild"
                variant="primary"
                :loading="loading.build"
                @click="buildQuestionSheet"
              >
                以已勾選題目建立 / 覆寫 題目卷
              </BaseButton>
              <BaseButton
                :disabled="!chosenPaperIdStr"
                variant="secondary"
                :loading="loading.answer"
                @click="buildAnswerSheet"
              >
                產生答案卷
              </BaseButton>
            </div>

            <div class="row">
              <!-- <BaseButton
                :disabled="!chosenPaperIdStr"
                variant="ghost"
                :loading="loading.sheet"
                @click="loadSheetItems"
              >
                載入題目卷明細
              </BaseButton> -->
              <!-- <BaseButton
                :disabled="!chosenPaperIdStr"
                variant="ghost"
                :loading="loading.ansItems"
                @click="loadAnswerItems"
              >
                載入答案卷明細
              </BaseButton> -->
            </div>
          </div>

          <!-- ============ 卷明細在右側面板最下方 ============ -->
          <div class="sheet-sections">
            <div class="sheet-box">
              <div class="sheet-head">
                <div>
                  題目卷明細（paperId: {{ chosenPaperIdNumber || "-" }}）
                </div>
                <BaseButton
                  v-if="chosenPaperIdStr"
                  size="sm"
                  variant="secondary"
                  :loading="loading.sheet"
                  @click="loadSheetItems"
                >
                  重新整理
                </BaseButton>
              </div>
              <div v-if="qSheetItems.length === 0" class="muted">
                尚無題目卷或沒有題目。
              </div>
              <ol v-else class="sheet-items">
                <li v-for="it in qSheetItems" :key="it.id">
                  <div
                    class="item-content"
                    :title="it.stem || it.question?.content"
                  >
                    {{ it.stem || it.question?.content || "(無題幹)" }}
                  </div>
                  <div class="muted">
                    順序 #{{ it.seqNo }} / 配分 {{ it.points ?? 0 }}
                  </div>
                </li>
              </ol>
            </div>

            <div class="sheet-box">
              <div class="sheet-head">
                <div>答案卷明細</div>
                <BaseButton
                  v-if="chosenPaperIdStr"
                  size="sm"
                  variant="secondary"
                  :loading="loading.ansItems"
                  @click="loadAnswerItems"
                >
                  重新整理
                </BaseButton>
              </div>
              <div v-if="ansItems.length === 0" class="muted">
                尚未產生答案卷或沒有題目。
              </div>
              <ol v-else class="sheet-items">
                <li v-for="(a, idx) in ansItems" :key="idx">
                  <div class="item-content" :title="a.stem">
                    {{ a.stem || "(無題幹)" }}
                  </div>
                  <div class="muted">
                    順序 #{{ a.seqNo }} / 配分 {{ a.points ?? 0 }} / 正解：{{
                      a.correct || "-"
                    }}
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </section>
      </div>

      <!-- ===== 單題預覽 ===== -->
      <BaseModal
        :open="preview.open"
        title="題目預覽"
        @close="preview.open = false"
      >
        <div class="preview">
          <div class="pv-stem">{{ preview.stem }}</div>
          <ol class="pv-options">
            <li v-for="opt in preview.options" :key="opt.key">
              <strong>{{ opt.key }}.</strong> {{ opt.text }}
            </li>
          </ol>
          <div class="pv-ans">
            答案：<strong>{{ preview.answerLabel || "(未設定)" }}</strong>
            <span v-if="preview.answerText">（{{ preview.answerText }}）</span>
          </div>
        </div>
        <template #footer>
          <BaseButton variant="ghost" @click="preview.open = false"
            >關閉</BaseButton
          >
        </template>
      </BaseModal>

      <!-- ===== 新增/編輯 題庫 ===== -->
      <BaseModal
        :open="edit.open"
        :title="edit.mode === 'create' ? '新增題庫' : '編輯題庫'"
        @close="closeEditModal"
      >
        <div class="form-grid">
          <div class="row">
            <label>科目</label>
            <BaseSelect
              v-model="edit.form.subjectName"
              :options="subjectNameOptions"
              placeholder="請選擇科目"
            />
          </div>

          <div class="row">
            <label>題型</label>
            <BaseSelect
              v-model="edit.form.type"
              :options="qTypeOptions"
              placeholder="請選擇題型"
            />
          </div>

          <div class="row">
            <label>題幹</label>
            <BaseInput v-model="edit.form.stem" placeholder="請輸入題幹" />
          </div>

          <div class="row">
            <label>配分</label>
            <BaseInput
              type="number"
              v-model.number="edit.form.points"
              placeholder="預設配分 (整數)"
            />
          </div>

          <div class="row">
            <label>說明</label>
            <BaseInput
              v-model="edit.form.explanation"
              placeholder="解釋 / 補充（可空）"
            />
          </div>

          <div class="opt-list">
            <div class="opt-row" v-for="(o, i) in edit.form.options" :key="i">
              <div class="opt-label">{{ letters[i] }}</div>
              <BaseInput
                v-model="edit.form.options[i]"
                placeholder="選項文字"
              />
              <BaseButton
                size="sm"
                variant="ghost"
                @click="removeOption(i)"
                :disabled="edit.form.options.length <= 4"
                >刪</BaseButton
              >
            </div>
            <BaseButton size="sm" variant="secondary" @click="addOption"
              >＋增加選項</BaseButton
            >
          </div>

          <div class="row">
            <label>正解</label>
            <BaseSelect
              v-model="edit.form.answerLabel"
              :options="answerOptions"
              placeholder="請選擇正確選項"
            />
          </div>
        </div>

        <template #footer>
          <BaseButton variant="ghost" @click="closeEditModal">取消</BaseButton>
          <BaseButton
            variant="primary"
            :loading="loading.save"
            @click="submitEdit"
          >
            {{ edit.mode === "create" ? "新增" : "儲存" }}
          </BaseButton>
        </template>
      </BaseModal>
    </template>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import Swal from "sweetalert2";

import DataTable from "@/components/base/DataTable.vue";
import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import BaseModal from "@/components/base/BaseModal.vue";
import { api } from "@/api/member/member.js";

const basePath = "/api";
const route = useRoute();

/* ===== 角色：只有 老師/主任/管理 才可見 ===== */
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
      if (arr.length) return arr.map((r) => String(r).toUpperCase());
    }
  } catch {}
  try {
    const info = JSON.parse(localStorage.getItem("userInfo") || "{}");
    const arr = Array.isArray(info.roles)
      ? info.roles
      : info.role
      ? [info.role]
      : [];
    return arr.map((r) => String(r).toUpperCase());
  } catch {}
  return [];
}
const roles = ref(safeParseRoles());
const isAllowed = computed(() =>
  roles.value.some((r) =>
    ["TEACHER", "DIRECTOR", "ADMIN", "SUPER", "ACADEMIC"].some((k) =>
      r.includes(k)
    )
  )
);
const canEdit = computed(() => isAllowed.value);

/* ===== 科目維度（暫用常數；你也可由 API 取回） ===== */
const subjectOptions = [
  { label: "全部科目", value: "" },
  { label: "國文", value: "1" },
  { label: "英文", value: "2" },
  { label: "數學", value: "3" },
  { label: "自然", value: "4" },
  { label: "社會", value: "5" },
];
const subjectLabelMap = Object.fromEntries(
  subjectOptions.filter((s) => s.value).map((s) => [Number(s.value), s.label])
);
// 新增/編輯：傳「中文科目」給後端的 subjectName
const subjectNameOptions = subjectOptions
  .filter((s) => s.value)
  .map((s) => ({ label: s.label, value: s.label }));

/* ===== 題型選單：對應 DTO 的 type ===== */
const qTypeOptions = [
  { label: "單選題", value: "單選題" },
  { label: "多選題", value: "多選題" },
];

/* ===== 題庫列表 ===== */
const query = reactive({ subjectIdStr: "", keyword: "", size: 10 });
const qColumns = [
  { key: "select", label: "" },
  { key: "subjectName", label: "科目" },
  { key: "content", label: "題目" },
  { key: "points", label: "分數" },
  { key: "actions", label: "操作" },
];
const questions = ref([]);
const page = reactive({ number: 0, totalPages: 1, totalElements: 0 });

const selectedIds = ref([]);
const selectedSet = computed(() => new Set(selectedIds.value));
function toggleRow(row) {
  const set = new Set(selectedIds.value);
  set.has(row.id) ? set.delete(row.id) : set.add(row.id);
  selectedIds.value = Array.from(set);
}

const loading = reactive({
  q: false,
  build: false,
  answer: false,
  sheet: false,
  ansItems: false,
  save: false,
});

async function fetchQuestions(pageNo = 0) {
  if (!isAllowed.value) return; // 保險：未授權不打 API
  loading.q = true;
  try {
    const params = new URLSearchParams();
    if (query.subjectIdStr)
      params.set("subjectId", String(Number(query.subjectIdStr)));
    if (query.keyword?.trim()) params.set("q", query.keyword.trim());
    params.set("page", String(pageNo));
    params.set("size", String(query.size));

    const { data } = await api.get(
      `${basePath}/question-bank/questions?${params.toString()}`
    );
    const content = Array.isArray(data?.content) ? data.content : [];
    questions.value = content.map((q) => ({
      ...q,
      subjectName: subjectLabelMap[q.subjectId] || "-",
      content: q.stem || q.content || "",
      points: q.points ?? "",
    }));
    page.number = data?.number ?? pageNo;
    page.totalPages = data?.totalPages ?? 1;
    page.totalElements = data?.totalElements ?? content.length;
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取題庫失敗", "error");
  } finally {
    loading.q = false;
  }
}

/* ===== 單題預覽 ===== */
const preview = reactive({
  open: false,
  stem: "",
  options: [],
  answerLabel: "",
  answerText: "",
});
function parseOptions(optionsJson) {
  try {
    const obj = JSON.parse(optionsJson || "null");
    if (!obj) return [];
    if (Array.isArray(obj)) {
      const letters = ["A", "B", "C", "D", "E"];
      return obj.map((t, i) => ({
        key: letters[i] || String(i + 1),
        text: String(t ?? ""),
      }));
    }
    return Object.keys(obj).map((k) => ({
      key: String(k).toUpperCase(),
      text: String(obj[k] ?? ""),
    }));
  } catch {
    return [];
  }
}
function parseAnswer(answerJson) {
  try {
    const a = JSON.parse(answerJson || "null");
    if (!a) return { label: "", text: "" };
    let label =
      a.correct ||
      a.answer ||
      a.ans ||
      a.key ||
      (Array.isArray(a.answers) ? a.answers[0] : "") ||
      "";
    if (typeof label === "number") {
      const letters = ["A", "B", "C", "D", "E"];
      label = letters[label] || String(label);
    }
    return { label: String(label).toUpperCase(), text: "" };
  } catch {
    return { label: "", text: "" };
  }
}
async function previewQuestion(id) {
  try {
    const { data } = await api.get(`${basePath}/question-bank/questions/${id}`);
    const q = data?.question || data;
    const answerJson = data?.answerJson ?? q?.answerJson;

    const options = parseOptions(q?.optionsJson);
    const { label } = parseAnswer(answerJson);
    const ansOpt = options.find((o) => o.key === label);

    preview.stem = q?.stem || q?.content || "";
    preview.options = options;
    preview.answerLabel = label || "";
    preview.answerText = ansOpt?.text || "";
    preview.open = true;
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "無法取得題目詳情", "error");
  }
}

/* ===== Exam / Paper ===== */
const examsWithPapers = ref([]);
const chosenExamIdStr = ref("");
const chosenPaperIdStr = ref("");
const chosenPaperIdNumber = computed(() =>
  chosenPaperIdStr.value ? Number(chosenPaperIdStr.value) : null
);

const examSelectOptions = computed(() =>
  (examsWithPapers.value || []).map((e) => ({
    label: e.name,
    value: String(e.id),
  }))
);
const paperSelectOptions = computed(() => {
  const exam = (examsWithPapers.value || []).find(
    (e) => String(e.id) === chosenExamIdStr.value
  );
  const papers = exam?.papers || [];
  return papers.map((p) => ({ label: p.name, value: String(p.id) }));
});
function onExamChange() {
  chosenPaperIdStr.value = "";
}

const currentPaper = computed(() => {
  const ex = (examsWithPapers.value || []).find(
    (e) => String(e.id) === chosenExamIdStr.value
  );
  return (
    (ex?.papers || []).find((p) => String(p.id) === chosenPaperIdStr.value) ||
    null
  );
});

function recalcDefaultPointsBy(count) {
  if (!currentPaper.value) return;
  const total = Number(currentPaper.value.totalScore ?? 0);
  if (total > 0 && count > 0) {
    defaultPoints.value = Math.round(total / count);
  }
}

const defaultPoints = ref(0);
const canBuild = computed(
  () =>
    canEdit.value && !!chosenPaperIdStr.value && selectedIds.value.length > 0
);

async function buildQuestionSheet() {
  if (!canBuild.value) return;
  if ((qSheetItems.value?.length || 0) === 0) {
    recalcDefaultPointsBy(selectedIds.value.length);
  }
  loading.build = true;
  try {
    await api.post(
      `${basePath}/question-bank/exam-papers/${chosenPaperIdNumber.value}/question-sheet`,
      {
        questionIds: selectedIds.value,
        defaultPoints: Number(defaultPoints.value || 0),
      }
    );
    Swal.fire("完成", "題目卷已建立/覆寫", "success");
    await loadSheetItems();
  } catch (e) {
    console.error(e);
    Swal.fire("失敗", e.response?.data || "建立題目卷失敗", "error");
  } finally {
    loading.build = false;
  }
}
async function buildAnswerSheet() {
  if (!chosenPaperIdStr.value) return;
  loading.answer = true;
  try {
    await api.post(
      `${basePath}/question-bank/exam-papers/${chosenPaperIdNumber.value}/answer-sheet/build`
    );
    Swal.fire("完成", "已產生答案卷！", "success");
    await loadAnswerItems();
  } catch (e) {
    console.error(e);
    Swal.fire("失敗", e.response?.data || "產生答案卷失敗", "error");
  } finally {
    loading.answer = false;
  }
}

/* ===== 卷明細（最下方） ===== */
const qSheetItems = ref([]);
const ansItems = ref([]);
async function loadSheetItems() {
  if (!chosenPaperIdStr.value) return;
  loading.sheet = true;
  try {
    const { data } = await api.get(
      `${basePath}/question-bank/exam-papers/${chosenPaperIdNumber.value}/question-sheet/items`
    );
    qSheetItems.value = Array.isArray(data) ? data : [];
    recalcDefaultPointsBy(qSheetItems.value.length);
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取題目卷明細失敗", "error");
  } finally {
    loading.sheet = false;
  }
}
async function loadAnswerItems() {
  if (!chosenPaperIdStr.value) return;
  loading.ansItems = true;
  try {
    const { data } = await api.get(
      `${basePath}/question-bank/exam-papers/${chosenPaperIdNumber.value}/answer-sheet/items`
    );
    ansItems.value = Array.isArray(data) ? data : [];
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取答案卷明細失敗", "error");
  } finally {
    loading.ansItems = false;
  }
}

watch(chosenPaperIdStr, async () => {
  qSheetItems.value = [];
  ansItems.value = [];
  defaultPoints.value = 0;
  if (chosenPaperIdStr.value) {
    await loadSheetItems();
  }
});

watch(selectedIds, (val) => {
  if (!chosenPaperIdStr.value) return;
  if ((qSheetItems.value?.length || 0) === 0) {
    recalcDefaultPointsBy(val.length);
  }
});

/* ===== 新增 / 編輯 題庫 ===== */
const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
const answerOptions = computed(() =>
  letters
    .slice(0, edit.form.options.length)
    .map((L) => ({ label: L, value: L }))
);

const edit = reactive({
  open: false,
  mode: "create",
  id: null,
  form: {
    subjectName: "",
    type: "單選題",
    stem: "",
    points: 0,
    explanation: "",
    options: ["", "", "", ""],
    answerLabel: "A",
  },
});
function resetEditForm() {
  edit.id = null;
  edit.form = {
    subjectName: "",
    type: "單選題",
    stem: "",
    points: 0,
    explanation: "",
    options: ["", "", "", ""],
    answerLabel: "A",
  };
}
function openCreateModal() {
  edit.mode = "create";
  resetEditForm();
  edit.open = true;
}

async function openEditModal(id) {
  try {
    const { data } = await api.get(`${basePath}/question-bank/questions/${id}`);
    const q = data?.question || data;

    edit.mode = "edit";
    edit.id = id;
    edit.form.subjectName = subjectLabelMap[q.subjectId] || "";
    edit.form.type = q.type || "單選題";
    edit.form.stem = q.stem || "";
    edit.form.points = q.points ?? 0;

    let opts = [];
    try {
      const obj = JSON.parse(q.optionsJson || "null");
      if (obj && !Array.isArray(obj)) {
        opts = Object.keys(obj)
          .sort()
          .map((k) => obj[k] ?? "");
      } else if (Array.isArray(obj)) {
        opts = obj.map((x) => String(x ?? ""));
      }
    } catch {}
    if (opts.length < 4) while (opts.length < 4) opts.push("");
    edit.form.options = opts;

    const a = (() => {
      try {
        const parsed = JSON.parse(data?.answerJson || "null");
        const lab =
          parsed?.correct ||
          parsed?.answer ||
          parsed?.ans ||
          parsed?.key ||
          (Array.isArray(parsed?.answers) ? parsed.answers[0] : "");
        return String(lab || "A").toUpperCase();
      } catch {
        return "A";
      }
    })();
    edit.form.answerLabel = a;

    edit.open = true;
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取題目資料失敗", "error");
  }
}
function closeEditModal() {
  edit.open = false;
}

function addOption() {
  if (edit.form.options.length < letters.length) edit.form.options.push("");
}
function removeOption(idx) {
  if (edit.form.options.length <= 4) return;
  edit.form.options.splice(idx, 1);
  if (!answerOptions.value.find((x) => x.value === edit.form.answerLabel))
    edit.form.answerLabel = "A";
}

async function submitEdit() {
  const cleaned = edit.form.options
    .map((s) => (s || "").trim())
    .filter((s) => !!s);
  if (!edit.form.subjectName) return Swal.fire("提醒", "請選擇科目", "info");
  if (!edit.form.type) return Swal.fire("提醒", "請選擇題型", "info");
  if (!edit.form.stem?.trim()) return Swal.fire("提醒", "請輸入題幹", "info");
  if (cleaned.length < 4) return Swal.fire("提醒", "至少需要 4 個選項", "info");
  if (!edit.form.answerLabel) return Swal.fire("提醒", "請選擇正解", "info");

  const body = {
    subjectName: edit.form.subjectName,
    type: edit.form.type,
    stem: edit.form.stem.trim(),
    options: cleaned,
    answerLabel: edit.form.answerLabel,
    points: Number(edit.form.points || 0),
    explanation: edit.form.explanation?.trim() || null,
  };

  loading.save = true;
  try {
    if (edit.mode === "create") {
      await api.post(`${basePath}/question-bank/questions`, body);
      Swal.fire("完成", "已新增題目", "success");
      edit.open = false;
      await fetchQuestions(page.number);
    } else {
      await api.put(`${basePath}/question-bank/questions/${edit.id}`, body);
      Swal.fire("完成", "已更新題目", "success");
      edit.open = false;
      await fetchQuestions(page.number);
    }
  } catch (e) {
    console.error(e);
    Swal.fire("失敗", e.response?.data || "儲存失敗", "error");
  } finally {
    loading.save = false;
  }
}

async function confirmDelete(id) {
  const res = await Swal.fire({
    title: "確定刪除？",
    text: "此操作無法復原，若題目已被題目卷引用，可能刪除失敗。",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "刪除",
    cancelButtonText: "取消",
  });
  if (!res.isConfirmed) return;
  try {
    await api.delete(`${basePath}/question-bank/questions/${id}`);
    Swal.fire("完成", "已刪除", "success");
    await fetchQuestions(page.number);
  } catch (e) {
    console.error(e);
    Swal.fire("失敗", e.response?.data || "刪除失敗", "error");
  }
}

/* ===== 初始載入 ===== */
async function fetchExamsWithPapers() {
  if (!isAllowed.value) return; // 保險：未授權不打 API
  try {
    const { data } = await api.get(
      `${basePath}/exam-papers/exams/search-with-papers`
    );
    examsWithPapers.value = Array.isArray(data) ? data : [];

    const queryPaperId = route.query.paperId ? String(route.query.paperId) : "";
    if (queryPaperId) {
      for (const ex of examsWithPapers.value) {
        const hit = (ex.papers || []).find(
          (p) => String(p.id) === queryPaperId
        );
        if (hit) {
          chosenExamIdStr.value = String(ex.id);
          chosenPaperIdStr.value = String(hit.id);
          break;
        }
      }
    } else if (examsWithPapers.value.length > 0) {
      chosenExamIdStr.value = String(examsWithPapers.value[0].id);
      chosenPaperIdStr.value = String(
        examsWithPapers.value[0].papers?.[0]?.id || ""
      );
    }
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取考試/考卷清單失敗", "error");
  }
}

async function reloadAll() {
  await Promise.all([fetchQuestions(0), fetchExamsWithPapers()]);
  qSheetItems.value = [];
  ansItems.value = [];
}

onMounted(reloadAll);
</script>

<style scoped>
.qb-container {
  padding: 20px;
}

/* 未授權樣式 */
.no-access {
  display: grid;
  place-items: center;
  min-height: 60vh;
}
.no-access .card {
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 12px;
  padding: 24px 28px;
  text-align: center;
  max-width: 520px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
}
.no-access .icon {
  font-size: 36px;
  margin-bottom: 8px;
}
.no-access h2 {
  margin: 0 0 6px;
  color: #111827;
}
.no-access p {
  margin: 0;
  color: #6b7280;
}

.title-actions {
  display: flex;
  gap: 8px;
}

.grid {
  display: grid;
  grid-template-columns: 1.25fr 1fr;
  gap: 16px;
}
.panel {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 14px;
  min-height: 520px;
}
.panel-title {
  font-weight: 700;
  color: #111827;
  margin-bottom: 10px;
}
.filters {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.filters .spacer {
  flex: 1;
}
.q-content {
  max-width: 520px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
  color: #374151;
}

.builder .row {
  display: grid;
  grid-template-columns: 90px 1fr 1fr;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.builder label {
  color: #374151;
  font-weight: 600;
}
.divider {
  border: none;
  height: 1px;
  background: #e5e7eb;
  margin: 8px 0;
}
.big-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
}
.big-actions :deep(button) {
  font-size: 15px;
  padding: 10px 14px;
}

.sheet-sections {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}
.sheet-box {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 10px;
  background: #f9fafb;
}
.sheet-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}
.sheet-items {
  margin: 0 0 0 18px;
  padding: 0;
}
.item-content {
  font-weight: 500;
}
.muted {
  color: #6b7280;
}

.preview .pv-stem {
  font-weight: 700;
  margin-bottom: 6px;
}
.preview .pv-options {
  margin: 0 0 10px 16px;
  padding: 0;
}
.preview .pv-ans {
  color: #111827;
}

.form-grid {
  display: grid;
  gap: 10px;
}
.opt-list {
  display: grid;
  gap: 6px;
}
.opt-row {
  display: grid;
  grid-template-columns: 28px 1fr 60px;
  gap: 8px;
  align-items: center;
}
.opt-label {
  font-weight: 700;
  text-align: center;
}

:deep(.qb-row.is-active) {
  background: #fff9db;
}
.row-actions {
  display: flex;
  gap: 6px;
}
</style>
