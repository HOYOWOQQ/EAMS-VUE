<script setup lang="ts">
defineProps<{
  modelValue: string | number;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  state?: "normal" | "error" | "success";
  message?: string;
}>();
const emit = defineEmits(["update:modelValue"]);
</script>

<template>
  <div class="base-input-wrapper" :data-state="state || 'normal'">
    <input
      class="base-input"
      :type="type || 'text'"
      :placeholder="placeholder"
      :value="modelValue"
      :disabled="disabled"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <div v-if="message" class="input-message">{{ message }}</div>
  </div>
</template>

<style scoped>
.base-input-wrapper {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.base-input {
  padding: 12px 16px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
}
.base-input:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px #0001;
}
.base-input-wrapper[data-state="error"] .base-input {
  border-color: #ef4444;
}
.base-input-wrapper[data-state="success"] .base-input {
  border-color: #22c55e;
}
.input-message {
  font-size: 0.96rem;
  color: #ef4444;
  margin-top: 2px;
  min-height: 18px;
}
</style>
