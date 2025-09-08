<script setup lang="ts">
defineProps<{
  type?: 'button'|'submit'|'reset'
  variant?: 'primary'|'secondary'|'danger'|'ghost'
  size?: 'sm'|'md'|'lg'
  disabled?: boolean
  loading?: boolean
}>()
</script>

<template>
  <button
    :type="type || 'button'"
    class="base-btn"
    :data-variant="variant || 'primary'"
    :data-size="size || 'md'"
    :disabled="disabled || loading"
  >
    <span v-if="loading" class="btn-spinner"></span>
    <slot />
  </button>
</template>

<style scoped>
.base-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  outline: none;
  transition: background 0.12s, box-shadow 0.12s;
  box-shadow: 0 1px 3px #0001;
  padding: 0 20px;
  height: 40px;
  font-size: 1rem;
  background: #3b82f6;
  color: #fff;
}
.base-btn[data-variant="primary"] {
  background: #3b82f6;
  color: #fff;
}
.base-btn[data-variant="secondary"] {
  background: #f3f4f6;
  color: #374151;
}
.base-btn[data-variant="danger"] {
  background: #ef4444;
  color: #fff;
}
.base-btn[data-variant="ghost"] {
  background: transparent;
  color: #3b82f6;
  border: 1px solid #e5e7eb;
}
.base-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.base-btn:hover:not(:disabled) {
  filter: brightness(0.96);
  box-shadow: 0 2px 8px #0001;
}
.base-btn[data-size="sm"] { height: 32px; font-size: 0.95rem; padding: 0 14px; }
.base-btn[data-size="lg"] { height: 48px; font-size: 1.1rem; padding: 0 28px; }
.btn-spinner {
  border: 2px solid #e5e7eb;
  border-top: 2px solid #fff;
  border-radius: 50%;
  width: 18px; height: 18px;
  margin-right: 8px;
  animation: spin 1s linear infinite;
  display: inline-block;
  vertical-align: middle;
}
@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
</style>
