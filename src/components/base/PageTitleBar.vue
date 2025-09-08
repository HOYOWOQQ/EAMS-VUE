<template>
  <div class="page-header">
    <div class="header-content">
      <div class="title-section">
        <div class="icon-wrapper" v-if="icon">
          <component :is="icon" class="header-icon" />
        </div>
        <div class="title-text">
          <h1 class="main-title">{{ title }}</h1>
          <p class="sub-title" v-if="subtitle">{{ subtitle }}</p>
        </div>
      </div>
      <div class="actions-section">
        <slot name="actions"></slot>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PageHeader',
  props: {
    title: {
      type: String,
      required: true
    },
    subtitle: {
      type: String,
      default: ''
    },
    icon: {
      type: [String, Object],
      default: null
    }
  }
}
</script>

<style scoped>
.page-header {
  background: white;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  padding: 20px;
  margin-bottom: 24px;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 48px; /* 確保有最小高度 */
}

.title-section {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1; /* 讓標題區域佔據剩餘空間 */
  justify-content: center; /* ⭐ 標題置中 */
}

/* 當有 actions 時，標題靠左對齊 */
.actions-section:not(:empty) ~ .title-section,
.header-content:has(.actions-section:not(:empty)) .title-section {
  justify-content: flex-start; /* ⭐ 有按鈕時標題靠左 */
}

.icon-wrapper {
  flex-shrink: 0; /* 圖標不縮放 */
}

.header-icon {
  width: 24px;
  height: 24px;
  color: #6b7280;
}

.title-text {
  text-align: center; /* ⭐ 文字置中 */
}

/* 當有 actions 時，文字靠左對齊 */
.actions-section:not(:empty) ~ .title-section .title-text,
.header-content:has(.actions-section:not(:empty)) .title-text {
  text-align: left; /* ⭐ 有按鈕時文字靠左 */
}

.main-title {
  font-size: 20px;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.sub-title {
  font-size: 14px;
  color: #6b7280;
  margin: 4px 0 0 0;
}

.actions-section {
  display: flex;
  gap: 12px;
  flex-shrink: 0; /* 按鈕區域不縮放 */
}

/* 響應式調整 */
@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .title-section {
    justify-content: center !important; /* 手機版始終置中 */
  }
  
  .title-text {
    text-align: center !important; /* 手機版始終置中 */
  }
  
  .actions-section {
    justify-content: center;
  }
}
</style>