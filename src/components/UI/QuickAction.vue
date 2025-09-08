<template>
  <button :class="['quick-action', color]">
    <span class="icon">{{ icon }}</span>
    <span class="text">{{ title }}</span>
  </button>
</template>
<script setup>
defineProps(['icon', 'title', 'color'])
</script>
<style scoped>
.quick-action {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #f4f7fb;
  border: none;
  border-radius: 16px;
  box-shadow: 0 2px 8px rgba(102,126,234,.08);
  min-width: 120px;
  padding: 22px 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: 0.18s;
  margin-bottom: 6px;
}
.quick-action:hover { filter: brightness(0.97); transform: translateY(-3px);}
.icon { font-size: 2.1rem; margin-bottom: 5px;}
.quick-action.primary { color: #2962ff;}
.quick-action.success { color: #26a65b;}
.quick-action.warning { color: #ffb300;}
.quick-action.danger { color: #e74c3c;}
.quick-action.purple { color: #8e44ad;}
.quick-action.teal { color: #1abc9c;}
</style>
