<script setup lang="ts">
defineProps<{
  modelValue: string | number
  options: Array<{ label: string, value: string | number }>
  placeholder?: string
  disabled?: boolean
}>()
const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <select
    class="base-select"
    :value="modelValue"
    :disabled="disabled"
    @change="emit('update:modelValue', $event.target.value)"
  >
    <option v-if="placeholder" disabled value="">{{ placeholder }}</option>
    <option v-for="opt in options" :key="opt.value" :value="opt.value">
      {{ opt.label }}
    </option>
  </select>
</template>

<style scoped>
.base-select {
  padding: 12px 16px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
  appearance: none;
}
.base-select:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px #0001;
}
</style>
