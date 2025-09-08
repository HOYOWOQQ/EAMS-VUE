<template>
  <div class="kpi" :class="{ emphasis }">
    <div class="kpi-label">{{ label }}</div>
    <div class="kpi-value">{{ value }}</div>
    <div class="kpi-delta" v-if="delta !== null && delta !== undefined">
      <span :class="{ up: delta > 0, down: delta < 0 }">
        {{ (delta > 0 ? "+" : "") + (delta || 0).toFixed(1) }}%
      </span>
      <small>較上期111111111</small>
    </div>
  </div>
</template>

<script setup>
defineProps({
  label: String,
  value: [String, Number],
  delta: Number,
  positive: Boolean,
  emphasis: Boolean,
});

</script>

<style scoped>
.kpi {
  border: 1px solid #eef2f7;
  border-radius: 14px;
  padding: 16px;
  background: #fff;
  display: grid;
  gap: 6px;
}
.kpi.emphasis {
  border-color: #dbeafe;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.08);
}
.kpi-label {
  color: #64748b;
  font-size: 13px;
}
.kpi-value {
  font-size: 22px;
  font-weight: 800;
}
.kpi-delta {
  font-size: 12px;
  color: #6b7280;
}
.kpi-delta .up {
  color: #16a34a;
  font-weight: 700;
  margin-right: 6px;
}
.kpi-delta .down {
  color: #dc2626;
  font-weight: 700;
  margin-right: 6px;
}
</style>
