<template>
  <div class="page">
    <PageTitleBar title="線上測驗">
      <template #actions>
        <div class="timer">
          <span v-if="paused">⏸ 已暫停</span>
          <span v-else>⏱ {{ hhmmss }}</span>
          <BaseButton size="sm" variant="secondary" @click="togglePause">
            {{ paused ? "繼續" : "暫停" }}
          </BaseButton>
          <BaseButton size="sm" variant="ghost" @click="back">返回</BaseButton>
        </div>
      </template>
    </PageTitleBar>

    <div v-if="loading" class="muted">載入中…</div>
    <div v-else>
      <div class="paper-meta">
        <div class="name">{{ sheet?.examPaperName || "-" }}</div>
        <div class="lite">題數 {{ items.length }}｜總分 {{ totalPoints }}</div>
      </div>

      <div class="q-list">
        <div v-for="(it, idx) in items" :key="it.id || idx" class="q-card">
          <div class="stem">
            <span class="no">{{ idx + 1 }}.</span>
            <span>{{ it.stem || it.question?.stem || "(無題幹)" }}</span>
            <span class="pts">（{{ it.points ?? 0 }} 分）</span>
          </div>

          <ol class="opts">
            <li
              v-for="opt in normalizedOptions(it)"
              :key="opt.key"
              :class="{ chosen: chosen(it.seqNo) === opt.key }"
              @click="choose(it.seqNo, opt.key)"
            >
              <strong>{{ opt.key }}.</strong> {{ opt.text }}
            </li>
          </ol>
        </div>
      </div>

      <div class="submit-bar">
        <BaseButton variant="primary" :loading="submitting" @click="submit">
          送出交卷
        </BaseButton>
      </div>
    </div>
  </div>
</template>

<script setup>
import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import Swal from "sweetalert2";
import { api } from "@/api/member/member.js";
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

const paperId = computed(() => Number(route.query.paperId || 0));
const loading = ref(true);
const submitting = ref(false);

const sheet = ref(null); // QuestionSheetDTO
const items = ref([]); // sheet items
const totalPoints = computed(() =>
  items.value.reduce((s, it) => s + Number(it.points || 0), 0)
);

// attempt
const attemptId = ref(null);
const answers = ref(new Map()); // seqNo -> 'A'/'B'...
function chosen(seqNo) {
  return answers.value.get(seqNo) || "";
}

// 計時器（前端）
const elapsed = ref(0);
const paused = ref(false);
let timer = null;

const hhmmss = computed(() => {
  const s = Math.max(0, Math.floor(elapsed.value));
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${ss}`;
});
function startTicker() {
  stopTicker();
  timer = setInterval(() => {
    if (!paused.value) elapsed.value += 1;
  }, 1000);
}
function stopTicker() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
function togglePause() {
  paused.value = !paused.value;
}

function back() {
  router.push("/student/my-papers");
}

// normalize options
function normalizedOptions(it) {
  try {
    const raw = it.optionsJson || it.question?.optionsJson;
    const obj = JSON.parse(raw || "null");
    if (!obj) return [];
    if (Array.isArray(obj)) {
      const letters = ["A", "B", "C", "D", "E", "F", "G", "H"];
      return obj.map((t, i) => ({
        key: letters[i] || String(i + 1),
        text: String(t ?? ""),
      }));
    }
    return Object.keys(obj).map((k) => ({
      key: k.toUpperCase(),
      text: String(obj[k] ?? ""),
    }));
  } catch {
    return [];
  }
}

async function loadSheet() {
  const { data } = await api.get(
    `/api/exam-papers/${paperId.value}/question-sheet-for-student`
  );
  sheet.value = data || null;
  items.value = Array.isArray(data?.items)
    ? data.items.map((x, i) => ({ ...x, seqNo: x.seqNo ?? i + 1 }))
    : [];
}

async function ensureAttempt() {
  // 先看我是否已有最新一次作答
  const { data: latest } = await api.get("/api/exam-attempt/me/latest", {
    params: { paperId: paperId.value },
  });
  if (latest && latest.status === "已提交") {
    await Swal.fire("提醒", "這張考卷你已提交，無法再作答。", "info");
    back();
    return;
  }
  if (latest && latest.id) {
    attemptId.value = latest.id;
    // 回填答案
    try {
      const { data: ans } = await api.get(
        `/api/exam-attempt/${attemptId.value}/answers`
      );
      for (const a of ans || []) {
        if (a.seqNo && a.selectedOption)
          answers.value.set(a.seqNo, a.selectedOption);
      }
    } catch {}
    return;
  }

  // 沒有作答 → 建立
  const startBody = { examPaperId: paperId.value };
  const { data: started } = await api.post(
    "/api/exam-attempt/start",
    startBody
  );
  attemptId.value = started?.attemptId;
}

let saveTimer = null;
function scheduleSave(seqNo, opt) {
  // 簡單 debounce，避免瘋狂打 API
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await api.post(`/api/exam-attempt/${attemptId.value}/answer`, {
        seqNo,
        selectedOption: opt,
      });
    } catch (e) {
      console.error(e);
      Swal.fire("錯誤", "儲存答案失敗", "error");
    }
  }, 250);
}

function choose(seqNo, opt) {
  if (!attemptId.value) return;
  answers.value.set(seqNo, opt);
  scheduleSave(seqNo, opt);
}

async function submit() {
  if (!attemptId.value) return;
  const ok = await Swal.fire({
    title: "確定交卷？",
    text: "交卷後將自動計分，且無法再修改。",
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "送出",
    cancelButtonText: "取消",
  });
  if (!ok.isConfirmed) return;

  submitting.value = true;
  try {
    const { data } = await api.post(
      `/api/exam-attempt/${attemptId.value}/submit`
    );
    await Swal.fire(
      "完成",
      `已提交！本次得分：${data?.totalScore ?? "-"} 分`,
      "success"
    );
    router.push("/student/my-papers");
  } catch (e) {
    console.error(e);
    Swal.fire("失敗", e.response?.data || "提交失敗", "error");
  } finally {
    submitting.value = false;
  }
}

onMounted(async () => {
  try {
    loading.value = true;
    await loadSheet();
    await ensureAttempt();
    startTicker();
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", e.response?.data || "載入失敗", "error");
  } finally {
    loading.value = false;
  }
});
onBeforeUnmount(stopTicker);
</script>

<style scoped>
.page {
  padding: 16px;
}
.timer {
  display: flex;
  align-items: center;
  gap: 8px;
}
.paper-meta {
  margin: 10px 0 12px;
}
.paper-meta .name {
  font-weight: 700;
  font-size: 18px;
  color: #111827;
}
.paper-meta .lite {
  color: #6b7280;
}
.q-list {
  display: grid;
  gap: 10px;
}
.q-card {
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 10px;
  padding: 10px;
}
.stem {
  font-weight: 600;
  margin-bottom: 8px;
}
.stem .no {
  margin-right: 6px;
}
.stem .pts {
  color: #6b7280;
  margin-left: 6px;
  font-weight: 400;
}
.opts {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
}
.opts li {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 8px;
  cursor: pointer;
}
.opts li.chosen {
  border-color: #2563eb;
  background: #eff6ff;
}
.submit-bar {
  display: flex;
  justify-content: center;
  margin-top: 14px;
}
.muted {
  color: #6b7280;
}
</style>
