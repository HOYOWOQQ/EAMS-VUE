<!-- StatCard.vue -->
<script setup lang="ts">
defineProps<{
  value: string | number    // 主數字
  label: string             // 標題
  color?: string            // 主色（如 'blue', 'green', 'red'）
  unit?: string             // (可選) 單位或百分比符號
}>()
</script>

<template>
  <div class="stat-card" :data-color="color || 'gray'">
    <div class="stat-value">
      <span>{{ value }}</span><span v-if="unit">{{ unit }}</span>
    </div>
    <div class="stat-label">{{ label }}</div>
  </div>
</template>

<style scoped>
.stat-card {
  position: relative;
  background: #fff;
  border-radius: 12px;                /* 16px → 12px */
  box-shadow: 0 1px 6px rgba(0,0,0,0.1); /* 更輕的陰影 */
  padding: 20px 16px 16px 20px;       /* 32px 24px 24px 28px → 20px 16px 16px 20px */
  min-width: 180px;                   /* 260px → 180px */
  min-height: 80px;                   /* 120px → 80px */
  display: flex;
  flex-direction: column;
  justify-content: center;
  margin: 4px;                        /* 8px → 4px */
  transition: box-shadow 0.15s;
  margin-bottom: 20px;                /* 40px → 20px */
}

.stat-card:hover {
  box-shadow: 0 2px 12px rgba(0,0,0,0.15);
  transform: translateY(-1px);
}

.stat-card::before {
  content: "";
  position: absolute;
  left: 0; 
  top: 8px;                          /* 12px → 8px */
  bottom: 8px;                       /* 12px → 8px */
  width: 4px;                        /* 6px → 4px */
  border-radius: 4px;                /* 6px → 4px */
  background: var(--stat-color, #e0e0e0);
  transition: background 0.2s;
}

.stat-card[data-color="blue"] { --stat-color: #4285f4; }
.stat-card[data-color="green"] { --stat-color: #34a853; }
.stat-card[data-color="red"] { --stat-color: #ea4335; }
.stat-card[data-color="yellow"] { --stat-color: #fbbc04; }  /* 新增黃色 */
.stat-card[data-color="purple"] { --stat-color: #9c27b0; }  /* 新增紫色 */
.stat-card[data-color="gray"] { --stat-color: #9e9e9e; }

.stat-value {
  font-size: 2.8rem;                 /* 原本 2.2rem，放大 */
  font-weight: 700;
  color: var(--stat-color, #333);
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label {
  margin-top: 8px;
  font-size: 1.1rem;                 /* 原本 0.9rem，放大 */
  color: #6b7280;
  font-weight: 500;
  line-height: 1.2;
}

/* 響應式調整 */
@media (max-width: 768px) {
  .stat-card {
    min-width: 140px;                /* 更小螢幕時進一步縮小 */
    min-height: 70px;
    padding: 16px 12px 12px 16px;
  }
  
  .stat-value {
    font-size: 1.8rem;              /* 手機版更小字體 */
  }
  
  .stat-label {
    font-size: 0.8rem;
    margin-top: 6px;
  }
}

@media (max-width: 480px) {
  .stat-card {
    min-width: 120px;
    min-height: 60px;
    padding: 12px 10px 10px 14px;
    margin: 2px;
  }
  
  .stat-value {
    font-size: 1.6rem;
  }
  
  .stat-label {
    font-size: 0.75rem;
    margin-top: 4px;
  }
  
  .stat-card::before {
    width: 3px;
    top: 6px;
    bottom: 6px;
  }
}
</style>
