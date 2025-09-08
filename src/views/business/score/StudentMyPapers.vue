<template>
  <div class="page">
    <!-- 非學生/家長：顯示無權限 -->
    <div v-if="checked && !isStudentOrParent" class="forbidden">
      <div class="card">
        <h2>你不是學生</h2>
        <p>此頁僅提供「學生」或「家長」查詢可作答的考卷。</p>
        <div class="actions">
          <BaseButton variant="primary" @click="goHome">回首頁</BaseButton>
        </div>
      </div>
    </div>

    <!-- 學生/家長：正常內容 -->
    <template v-else>
      <PageTitleBar title="可作答的考卷">
        <template #actions>
          <BaseInput
            v-model="q"
            placeholder="搜尋（考卷 / 課程 / 考試名稱）"
            style="min-width: 280px"
            @keydown.enter="fetchList"
          />
          <BaseButton variant="primary" :loading="loading" @click="fetchList">
            搜尋
          </BaseButton>
        </template>
      </PageTitleBar>

      <div class="cards">
        <div v-for="p in papers" :key="p.id" class="paper-card">
          <div class="paper-head">
            <div class="name" :title="p.name">{{ p.name }}</div>
            <div class="meta">
              <span class="tag">{{ p.courseName || "-" }}</span>
              <span class="tag">{{ p.examName || "-" }}</span>
            </div>
          </div>

          <div class="paper-body">
            <div class="row">
              <span>題數</span>
              <strong>{{ p.totalQuestions ?? "-" }}</strong>
            </div>
            <div class="row">
              <span>配分總分</span>
              <strong>{{ p.totalPoints ?? "-" }}</strong>
            </div>
            <div class="row" v-if="latestByPaper[p.id]">
              <span>我的狀態</span>
              <strong>
                <template v-if="latestByPaper[p.id].status === '已提交'">
                  已提交
                </template>
                <template v-else> 未提交（已開始） </template>
              </strong>
            </div>
          </div>

          <div class="actions">
            <!-- 未作答 & 有題目卷：可以開始 -->
            <BaseButton
              v-if="!latestByPaper[p.id] && canStart(p)"
              variant="primary"
              :disabled="!canStart(p)"
              @click="goAttempt(p.id)"
            >
              開始作答
            </BaseButton>

            <!-- 未作答 & 沒題目卷：顯示 disabled -->
            <BaseButton
              v-else-if="!latestByPaper[p.id] && !canStart(p)"
              variant="ghost"
              disabled
              title="該考卷尚未建立題目卷"
            >
              尚未建立題目卷
            </BaseButton>

            <!-- 已開始但未提交：可以繼續 -->
            <BaseButton
              v-else-if="latestByPaper[p.id]?.status !== '已提交'"
              variant="secondary"
              @click="goAttempt(p.id)"
            >
              繼續作答
            </BaseButton>

            <!-- 已提交：固定灰掉 -->
            <BaseButton
              v-else
              variant="ghost"
              disabled
              title="已提交，無法再作答"
            >
              已提交
            </BaseButton>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import { useRouter } from "vue-router";
import Swal from "sweetalert2";

import PageTitleBar from "@/components/base/PageTitleBar.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseInput from "@/components/base/BaseInput.vue";
import { api } from "@/api/member/member.js";

const router = useRouter();

/* ========= 角色判斷：僅 student / parent 可看 ========= */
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
function parseJwtUser() {
  try {
    const raw =
      localStorage.getItem("jwtToken") ||
      localStorage.getItem("token") ||
      localStorage.getItem("access_token") ||
      "";
    const token = raw.replace(/^Bearer\s+/i, "");
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const payload = JSON.parse(b64urlToUtf8(parts[1]));
    return payload?.user ?? payload ?? null;
  } catch {
    return null;
  }
}

const me = ref(null);
const checked = ref(false);
const role = computed(() => (me.value?.role || "").toLowerCase());
const isStudentOrParent = computed(
  () => role.value === "student" || role.value === "parent"
);

/* ========= 原本頁面資料 ========= */
const q = ref("");
const papers = ref([]);
const latestByPaper = ref({}); // { [paperId]: ExamAttemptDTO | null }
const loading = ref(false);

// 有沒有題目卷：用 hasQuestionSheet + totalQuestions > 0 判斷
const canStart = (p) =>
  Boolean(p?.hasQuestionSheet) && Number(p?.totalQuestions || 0) > 0;

async function fetchList() {
  if (!isStudentOrParent.value) return; // 再保險：即使模板不渲染，也不打 API
  loading.value = true;
  try {
    const { data } = await api.get("/api/exam-papers/student/my-papers", {
      params: { q: q.value || undefined },
    });
    papers.value = Array.isArray(data) ? data : [];

    // 查我在每張卷「最新一次作答」
    const pairs = await Promise.all(
      papers.value.map((p) =>
        api
          .get("/api/exam-attempt/me/latest", { params: { paperId: p.id } })
          .then((r) => [p.id, r?.data || null])
          .catch(() => [p.id, null])
      )
    );
    latestByPaper.value = Object.fromEntries(pairs);
  } catch (e) {
    console.error(e);
    Swal.fire("錯誤", "讀取考卷清單失敗", "error");
  } finally {
    loading.value = false;
  }
}

function goAttempt(paperId) {
  router.push({ path: "/exam/attempt", query: { paperId } });
}
function goHome() {
  router.push("/");
}

/* ========= init ========= */
onMounted(async () => {
  me.value = parseJwtUser();
  checked.value = true; // 角色判斷完成

  if (isStudentOrParent.value) {
    await fetchList(); // 只有學生/家長才載入
  }
});
</script>

<style scoped>
.page {
  padding: 16px;
}

/* 無權限畫面 */
.forbidden {
  min-height: 40vh;
  display: grid;
  place-items: center;
}
.forbidden .card {
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 12px;
  padding: 24px;
  max-width: 520px;
  text-align: center;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.06);
}
.forbidden h2 {
  margin: 0 0 6px;
  font-size: 20px;
  color: #111827;
}
.forbidden p {
  margin: 0 0 14px;
  color: #4b5563;
}
.forbidden .actions {
  display: flex;
  justify-content: center;
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.paper-card {
  border: 1px solid #e5e7eb;
  background: #fff;
  border-radius: 12px;
  padding: 12px;
  display: grid;
  gap: 8px;
}
.paper-head .name {
  font-weight: 700;
  font-size: 16px;
  color: #111827;
}
.meta {
  display: flex;
  gap: 6px;
  margin-top: 4px;
}
.tag {
  background: #f3f4f6;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 12px;
  color: #374151;
}
.paper-body {
  display: grid;
  gap: 6px;
  color: #374151;
}
.row {
  display: flex;
  justify-content: space-between;
}
.actions {
  display: flex;
  gap: 8px;
  margin-top: 4px;
}
</style>
