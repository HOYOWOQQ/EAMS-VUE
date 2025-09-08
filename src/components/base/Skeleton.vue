<script setup lang="ts">
defineProps<{ width?: string, height?: string }>()
</script>

<template>
  <div
    class="base-skeleton"
    :style="{ width: width || '100%', height: height || '20px' }"
  ></div>
</template>

<style scoped>
.base-skeleton {
  display: inline-block;
  border-radius: 8px;
  background: linear-gradient(90deg, #f1f5f9 25%, #e0e7ef 37%, #f1f5f9 63%);
  background-size: 400% 100%;
  animation: skeleton-wave 1.4s ease-in-out infinite;
}
@keyframes skeleton-wave {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}
</style>
