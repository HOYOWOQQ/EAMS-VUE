<script setup lang="ts">
defineProps<{ messages: Array<{ id: number, text: string, type?: string }> }>()
const emit = defineEmits(['close'])
</script>

<template>
  <div class="toast-host">
    <div
      v-for="msg in messages"
      :key="msg.id"
      class="toast-message"
      :data-type="msg.type || 'info'"
    >
      {{ msg.text }}
      <button class="toast-close" @click="emit('close', msg.id)">✕</button>
    </div>
  </div>
</template>

<style scoped>
.toast-host {
  position: fixed;
  top: 28px; right: 28px;
  z-index: 1000;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.toast-message {
  min-width: 210px;
  max-width: 350px;
  background: #fff;
  color: #374151;
  border-radius: 10px;
  box-shadow: 0 3px 16px #0002;
  padding: 18px 22px 18px 18px;
  font-size: 1.08rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-left: 6px solid var(--toast-color, #3b82f6);
  animation: toast-in 0.18s;
}
.toast-message[data-type="info"]    { --toast-color: #3b82f6; }
.toast-message[data-type="success"] { --toast-color: #22c55e; }
.toast-message[data-type="error"]   { --toast-color: #ef4444; }
.toast-message[data-type="warn"]    { --toast-color: #fbbf24; }

.toast-close {
  background: none;
  border: none;
  color: #9ca3af;
  font-size: 1.15rem;
  cursor: pointer;
  transition: color 0.12s;
}
.toast-close:hover { color: #ef4444; }

@keyframes toast-in {
  from { transform: translateY(-15px) scale(0.98); opacity: 0.4; }
  to   { transform: translateY(0) scale(1); opacity: 1; }
}
</style>
