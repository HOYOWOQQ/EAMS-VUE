<template>
  <div class="welcome-page">
    <!-- 頁面標題 -->
    <PageTitleBar 
      title="歡迎使用教育管理系統"
      subtitle="Education Management System"
    />

    

    <!-- 主要功能 -->
    <BaseSection>
      <template #header>
        <h2>主要功能</h2>
      </template>
      
      <div class="feature-grid">
        <div v-for="feature in features" :key="feature.title" class="feature-card">
          <div class="feature-icon">{{ feature.icon }}</div>
          <h3>{{ feature.title }}</h3>
          <p>{{ feature.desc }}</p>
        </div>
      </div>
    </BaseSection>

    <!-- 快速開始 -->
    <BaseSection>
      <template #header>
        <h2>快速開始</h2>
      </template>
      
      <div class="steps-grid">
        <div v-for="(step, index) in quickSteps" :key="step.title" class="step-item">
          <div class="step-number">{{ index + 1 }}</div>
          <div class="step-content">
            <h4>{{ step.title }}</h4>
            <p>{{ step.desc }}</p>
          </div>
        </div>
      </div>
    </BaseSection>

    <!-- 快捷操作 -->
    <BaseSection>
      <template #header>
        <h2>快捷操作</h2>
      </template>
      
      <div class="action-buttons">
        <BaseButton 
          v-for="action in quickActions" 
          :key="action.title"
          :variant="action.variant"
          @click="handleAction(action.title)"
        >
          {{ action.icon }} {{ action.title }}
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 系統資訊 -->
    <div class="footer-info">
      <p>如有任何問題或需要協助，請聯絡系統管理員</p>
      <p class="version">系統版本：v1.0.0 | 最後更新：{{ getCurrentDate() }}</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseButton from '@/components/base/BaseButton.vue'

// 主要功能資料
const features = ref([
  { 
    icon: '👥', 
    title: '用戶管理', 
    desc: '管理學生、教師、家長等用戶資料，分配角色與權限' 
  },
  { 
    icon: '📚', 
    title: '課程管理', 
    desc: '建立課程、安排課表、管理班級和教學資源' 
  },
  { 
    icon: '📊', 
    title: '成績管理', 
    desc: '記錄學生成績、生成報表、追蹤學習進度' 
  },
  { 
    icon: '💰', 
    title: '收費管理', 
    desc: '處理學費繳納、生成收據、財務報表統計' 
  },
  { 
    icon: '📋', 
    title: '出席管理', 
    desc: '點名簽到、缺勤統計、出席率分析' 
  },
  
  { 
    icon: '📝', 
    title: '通知公告', 
    desc: '發布學校通知、公告、活動信息，支持多渠道推送' 
  },
  { 
    icon: '⚙️', 
    title: '系統設定', 
    desc: '系統參數配置、權限設定、資料備份' 
  }
])

// 快速開始步驟
const quickSteps = ref([
  { 
    title: '設定基本資料', 
    desc: '首先設定學校基本資訊、學年度和班級資料' 
  },
  { 
    title: '新增用戶', 
    desc: '建立教師、學生和家長帳號，分配適當的權限' 
  },
  { 
    title: '建立課程', 
    desc: '設定課程資訊、安排課表和分配任課教師' 
  },
  { 
    title: '開始使用', 
    desc: '進行日常的教務管理工作，如點名、成績登錄等' 
  }
])

// 快捷操作按鈕
const quickActions = ref([
  { icon: '🗓️', title: '今日點名', variant: 'primary' },
  { icon: '✅', title: '輸入成績', variant: 'secondary' },
  { icon: '📅', title: '登錄課表', variant: 'secondary' },
  { icon: '💰', title: '收費記錄', variant: 'secondary' },
  { icon: '📋', title: '查看課表', variant: 'secondary' },
  { icon: '🧑‍🎓', title: '新增學生', variant: 'secondary' }
])

// 獲取當前日期
function getCurrentDate() {
  return new Date().toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

// 處理操作點擊
function handleAction(title) {
  console.log('點擊了:', title)
  // 這裡可以加入路由跳轉或其他操作
}
</script>

<style scoped>
.welcome-page {
  min-height: 100vh;
  background: #f8fafc;
  padding: 24px;
}

/* 歡迎區域 */
.welcome-banner {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border-radius: 12px;
  margin-bottom: 24px;
}

.welcome-content {
  text-align: center;
  padding: 40px 20px;
}

.welcome-icon {
  font-size: 4rem;
  margin-bottom: 20px;
}

.description {
  font-size: 1.1rem;
  line-height: 1.6;
  max-width: 500px;
  margin: 0 auto;
  opacity: 0.9;
}

/* 功能卡片網格 */
.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}

.feature-card {
  background: white;
  border-radius: 8px;
  padding: 24px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
  border: 1px solid #e5e7eb;
  transition: transform 0.2s;
}

.feature-card:hover {
  transform: translateY(-2px);
}

.feature-icon {
  font-size: 2.5rem;
  margin-bottom: 12px;
}

.feature-card h3 {
  font-size: 1.2rem;
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 8px;
}

.feature-card p {
  color: #6b7280;
  line-height: 1.5;
  font-size: 0.95rem;
}

/* 快速開始步驟 */
.steps-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.step-item {
  display: flex;
  align-items: center;
  gap: 16px;
  background: #f8fafc;
  padding: 20px;
  border-radius: 8px;
  border-left: 4px solid #3b82f6;
}

.step-number {
  background: #3b82f6;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  flex-shrink: 0;
}

.step-content h4 {
  color: #1f2937;
  font-weight: 600;
  margin-bottom: 4px;
  font-size: 1rem;
}

.step-content p {
  color: #6b7280;
  font-size: 0.9rem;
  line-height: 1.4;
  margin: 0;
}

/* 操作按鈕區域 */
.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

/* 頁腳資訊 */
.footer-info {
  background: white;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  margin-top: 24px;
  border: 1px solid #e5e7eb;
}

.footer-info p {
  margin: 8px 0;
  color: #6b7280;
}

.version {
  font-size: 0.9rem;
  opacity: 0.8;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .welcome-page {
    padding: 16px;
  }
  
  .feature-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .steps-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .step-item {
    flex-direction: column;
    text-align: center;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .action-buttons button {
    width: 100%;
  }
}
</style>