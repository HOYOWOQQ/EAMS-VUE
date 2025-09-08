<template>
  <div class="pagination">
    <div class="pagination-info">
      顯示第 {{ startItem }} - {{ endItem }} 項，共 {{ total }} 項
    </div>
    
    <div class="pagination-controls">
      <button 
        class="pagination-btn"
        :disabled="page <= 1"
        @click="$emit('update:page', page - 1)"
      >
        上一頁
      </button>
      
      <div class="pagination-pages">
        <button
          v-for="pageNum in visiblePages"
          :key="pageNum"
          class="pagination-page"
          :class="{ active: pageNum === page }"
          @click="$emit('update:page', pageNum)"
        >
          {{ pageNum }}
        </button>
      </div>
      
      <button 
        class="pagination-btn"
        :disabled="page >= totalPages"
        @click="$emit('update:page', page + 1)"
      >
        下一頁
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

// Props 定義
const props = defineProps<{
  page: number
  pageSize: number
  total: number
}>()

// Emits 定義
defineEmits<{
  'update:page': [page: number]
}>()

// 計算屬性
const totalPages = computed(() => {
  return Math.ceil(props.total / props.pageSize)
})

const startItem = computed(() => {
  return (props.page - 1) * props.pageSize + 1
})

const endItem = computed(() => {
  return Math.min(props.page * props.pageSize, props.total)
})

const visiblePages = computed(() => {
  const pages = []
  const start = Math.max(1, props.page - 2)
  const end = Math.min(totalPages.value, props.page + 2)
  
  for (let i = start; i <= end; i++) {
    pages.push(i)
  }
  
  return pages
})
</script>

<style scoped>
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 0;
  margin-top: 24px;
}

.pagination-info {
  color: #6b7280;
  font-size: 0.875rem;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-btn {
  padding: 8px 16px;
  border: 1px solid #d1d5db;
  background: white;
  color: #374151;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: all 0.2s;
}

.pagination-btn:hover:not(:disabled) {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-pages {
  display: flex;
  gap: 4px;
}

.pagination-page {
  width: 36px;
  height: 36px;
  border: 1px solid #d1d5db;
  background: white;
  color: #374151;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.875rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.pagination-page:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.pagination-page.active {
  background: #3b82f6;
  border-color: #3b82f6;
  color: white;
}

@media (max-width: 768px) {
  .pagination {
    flex-direction: column;
    gap: 16px;
  }
  
  .pagination-info {
    text-align: center;
  }
}
</style>