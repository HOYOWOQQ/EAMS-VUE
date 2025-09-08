<template>
  <div class="card" @click="$emit('select', exam)">
    <div class="title">{{ exam.name }}</div>
    <div class="meta">
      <span>類型：{{ exam.type ?? "—" }}</span>
      <span>日期：{{ formatDate(exam.examDate) }}</span>
    </div>
    <div class="count">
      考卷數：{{ (exam.papers && exam.papers.length) || 0 }}
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  exam: { type: Object, required: true },
});

function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("zh-TW");
}
</script>

<style scoped>
.card {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 14px;
  cursor: pointer;
  transition: transform 0.1s ease, box-shadow 0.1s ease;
  background: #fff;
}
.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 14px #00000012;
}
.title {
  font-weight: 700;
  margin-bottom: 6px;
}
.meta {
  color: #6b7280;
  font-size: 13px;
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}
.count {
  color: #111827;
  font-size: 13px;
}
</style>
