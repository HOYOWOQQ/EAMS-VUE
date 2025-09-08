<script setup lang="ts">
defineProps<{
  columns: Array<{ key: string, label: string }>
  rows: Array<Record<string, any>>
  loading?: boolean
  emptyMessage?: string
}>()
</script>

<template>
  <div class="data-table-container">
    <!-- 載入狀態 -->
    <div v-if="loading" class="loading-state">
      <div class="loading-spinner"></div>
      <p>載入中...</p>
    </div>

    <!-- 空資料狀態 -->
    <div v-else-if="!rows || rows.length === 0" class="empty-state">
      <div class="empty-icon">📋</div>
      <p>{{ emptyMessage || '暫無資料' }}</p>
    </div>

    <!-- 資料表格 -->
    <div v-else class="table-wrapper">
      <table class="data-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col.key">
              {{ col.label }}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rIdx) in rows" :key="rIdx">
            <td v-for="col in columns" :key="col.key">
              <slot :name="col.key" :row="row">
                {{ row[col.key] || '-' }}
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.data-table-container {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
}

.table-wrapper {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 16px; /* 放大表格字體 */
}

.data-table thead {
  background: #f8fafc;
}

.data-table th {
  padding: 16px 20px;
  text-align: left;
  font-weight: 600;
  color: #374151;
  border-bottom: 2px solid #e5e7eb;
  white-space: nowrap;
  font-size: 17px; /* 標題再大一點 */
}

.data-table td {
  padding: 16px 20px;
  border-bottom: 1px solid #f1f5f9;
  color: #6b7280;
  vertical-align: middle;
  font-size: 18px; /* 內容字體 */
}

.data-table tbody tr:hover {
  background: #f8fafc;
}

.data-table tbody tr:last-child td {
  border-bottom: none;
}

/* 載入狀態 */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #6b7280;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid #e5e7eb;
  border-top: 3px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 空資料狀態 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #6b7280;
}

.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  margin: 0;
  font-size: 16px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .data-table th,
  .data-table td {
    padding: 12px 16px;
    font-size: 13px;
  }

  .data-table th {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .data-table th,
  .data-table td {
    padding: 8px 12px;
    font-size: 12px;
  }

  .loading-state,
  .empty-state {
    padding: 40px 16px;
  }

  .empty-icon {
    font-size: 36px;
  }
}
</style>