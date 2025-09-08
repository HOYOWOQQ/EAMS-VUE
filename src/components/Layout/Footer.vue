<template>
  <footer class="modern-footer">
    <!-- 主要內容區塊 -->
    <div class="footer-content">
      <div class="footer-container">
        <!-- 系統資訊區塊 -->
        <div class="footer-section system-info">
          <div class="section-header">
            <div class="section-icon">
              <i class="fas fa-graduation-cap"></i>
            </div>
            <h3 class="section-title">{{ systemName }}</h3>
          </div>
          <p class="system-description">智慧校務管理系統提供完整的學生、教師、課程管理解決方案</p>
          <div class="system-version">
            <i class="fas fa-code-branch"></i>
            <span>系統版本：v2.1.0</span>
          </div>
        </div>

        <!-- 技術資訊區塊 -->
        <div class="footer-section tech-info">
          <h4 class="section-title">技術資訊</h4>
          <div class="tech-items">
            <div class="tech-item">
              <div class="tech-icon">
                <i class="fas fa-globe"></i>
              </div>
              <div class="tech-details">
                <span class="tech-label">建議瀏覽器</span>
                <span class="tech-value">Chrome 90+, Firefox 88+, Safari 14+</span>
              </div>
            </div>
            <div class="tech-item">
              <div class="tech-icon">
                <i class="fas fa-shield-alt"></i>
              </div>
              <div class="tech-details">
                <span class="tech-label">安全協議</span>
                <span class="tech-value">HTTPS / TLS 1.3</span>
              </div>
            </div>
            <div class="tech-item">
              <div class="tech-icon">
                <i class="fas fa-database"></i>
              </div>
              <div class="tech-details">
                <span class="tech-label">資料備份</span>
                <span class="tech-value">每日自動備份 02:00</span>
              </div>
            </div>
            <div class="tech-item">
              <div class="tech-icon">
                <i class="fas fa-universal-access"></i>
              </div>
              <div class="tech-details">
                <span class="tech-label">無障礙支援</span>
                <span class="tech-value">WCAG 2.1 AA 標準</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 聯絡資訊區塊 -->
        <div class="footer-section contact-info">
          <h4 class="section-title">聯絡資訊</h4>
          <div class="contact-items">
            <div class="contact-item">
              <div class="contact-icon">
                <i class="fas fa-phone-alt"></i>
              </div>
              <div class="contact-details">
                <span class="contact-label">技術支援</span>
                <span class="contact-value">(02) 1234-5678</span>
              </div>
            </div>
            <div class="contact-item">
              <div class="contact-icon">
                <i class="fas fa-envelope"></i>
              </div>
              <div class="contact-details">
                <span class="contact-label">電子信箱</span>
                <span class="contact-value">support@school.edu.tw</span>
              </div>
            </div>
            <div class="contact-item">
              <div class="contact-icon">
                <i class="fas fa-map-marker-alt"></i>
              </div>
              <div class="contact-details">
                <span class="contact-label">服務時間</span>
                <span class="contact-value">週一至週五 08:00-17:00</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 幫助與支援區塊 -->
        <div class="footer-section help-support">
          <h4 class="section-title">幫助與支援</h4>
          <div class="help-items">
            <a href="#" class="help-link" @click.prevent="openHelp('faq')">
              <i class="fas fa-question-circle"></i>
              <span>常見問題</span>
            </a>
            <a href="#" class="help-link" @click.prevent="openHelp('manual')">
              <i class="fas fa-book-open"></i>
              <span>使用手冊</span>
            </a>
            <a href="#" class="help-link" @click.prevent="openHelp('feedback')">
              <i class="fas fa-comment-dots"></i>
              <span>意見反饋</span>
            </a>
            <a href="#" class="help-link" @click.prevent="openHelp('update')">
              <i class="fas fa-bell"></i>
              <span>更新公告</span>
            </a>
          </div>
        </div>
      </div>
    </div>

    <!-- 頁腳底部 -->
    <div class="footer-bottom">
      <div class="footer-container">
        <div class="footer-bottom-content">
          <!-- 版權資訊 -->
          <div class="copyright-info">
            <div class="copyright-text">
              <span>&copy; {{ currentYear }} {{ systemName }}. 保留所有權利</span>
            </div>
            <div class="build-info">
              <span>構建時間：{{ buildTime }}</span>
              <span class="divider">|</span>
              <span>最後更新：{{ lastUpdateTime }}</span>
            </div>
          </div>

          <!-- 系統狀態 -->
          <div class="system-status">
            <div class="status-item" :class="systemStatus.class">
              <div class="status-indicator"></div>
              <span class="status-text">{{ systemStatus.text }}</span>
            </div>
            <div class="online-users" v-if="onlineUsersCount > 0">
              <i class="fas fa-users"></i>
              <span>{{ onlineUsersCount }} 人在線</span>
            </div>
          </div>

          <!-- 法律連結 -->
          <div class="legal-links">
            <a href="#" class="legal-link" @click.prevent="openLegal('privacy')">隱私權政策</a>
            <span class="divider">|</span>
            <a href="#" class="legal-link" @click.prevent="openLegal('terms')">使用條款</a>
            <span class="divider">|</span>
            <a href="#" class="legal-link" @click.prevent="openLegal('security')">資安政策</a>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'

// 響應式數據
const systemName = ref('智慧校務系統')
const onlineUsersCount = ref(0)
const buildTime = ref('2024-01-15 14:30:00')
const lastUpdateTime = ref('')

// 計算屬性
const currentYear = computed(() => {
  return new Date().getFullYear()
})

const systemStatus = computed(() => {
  // 這裡可以根據實際系統狀態進行判斷
  return {
    class: 'status-online',
    text: '系統運行正常'
  }
})

// 方法
const openHelp = (type) => {
  const helpUrls = {
    faq: '/help/faq',
    manual: '/help/manual',
    feedback: '/help/feedback',
    update: '/help/updates'
  }
  
  // 可以打開新窗口或導航到相應頁面
  console.log(`Opening help: ${type}`)
  // window.open(helpUrls[type], '_blank')
}

const openLegal = (type) => {
  const legalUrls = {
    privacy: '/legal/privacy',
    terms: '/legal/terms',
    security: '/legal/security'
  }
  
  console.log(`Opening legal: ${type}`)
  // window.open(legalUrls[type], '_blank')
}

const updateLastUpdateTime = () => {
  const now = new Date()
  lastUpdateTime.value = now.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const fetchSystemInfo = async () => {
  try {
    // 這裡可以調用API獲取系統資訊
    // const response = await apiRequest('/api/system/info')
    // systemName.value = response.systemName
    // onlineUsersCount.value = response.onlineUsers
    
    // 模擬數據
    onlineUsersCount.value = Math.floor(Math.random() * 50) + 10
  } catch (error) {
    console.error('獲取系統資訊失敗:', error)
  }
}

// 生命週期
onMounted(() => {
  updateLastUpdateTime()
  fetchSystemInfo()
  
  // 定期更新在線用戶數
  setInterval(() => {
    fetchSystemInfo()
  }, 60000) // 每分鐘更新一次
})
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

.modern-footer {
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  color: white;
  margin-top: auto;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

/* Footer Content */
.footer-content {
  padding: 3rem 0 2rem;
}

.footer-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 2rem;
}

.footer-content .footer-container {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: 3rem;
}

/* Footer Sections */
.footer-section {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 1rem;
}

.section-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
}

.section-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #f1f5f9;
  margin: 0;
  line-height: 1.2;
}

.footer-section h4.section-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #e2e8f0;
  margin: 0 0 1rem 0;
  padding-bottom: 0.5rem;
  border-bottom: 2px solid rgba(6, 182, 212, 0.3);
  display: inline-block;
}

/* System Info Section */
.system-description {
  color: #cbd5e1;
  font-size: 0.9rem;
  line-height: 1.6;
  margin: 0;
}

.system-version {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: #94a3b8;
  font-size: 0.85rem;
  font-weight: 500;
  padding: 0.5rem 0.75rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  width: fit-content;
}

.system-version i {
  color: #06b6d4;
}

/* Tech Info Section */
.tech-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.tech-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.3s ease;
}

.tech-item:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
}

.tech-icon {
  width: 24px;
  height: 24px;
  background: rgba(6, 182, 212, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #06b6d4;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.tech-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.tech-label {
  font-size: 0.75rem;
  color: #94a3b8;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.tech-value {
  font-size: 0.85rem;
  color: #e2e8f0;
  font-weight: 500;
  word-break: break-word;
}

/* Contact Info Section */
.contact-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.contact-item {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 0.75rem;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.3s ease;
}

.contact-item:hover {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
}

.contact-icon {
  width: 24px;
  height: 24px;
  background: rgba(6, 182, 212, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #06b6d4;
  font-size: 0.85rem;
  flex-shrink: 0;
}

.contact-details {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.contact-label {
  font-size: 0.75rem;
  color: #94a3b8;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.contact-value {
  font-size: 0.85rem;
  color: #e2e8f0;
  font-weight: 500;
}

/* Help Support Section */
.help-items {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.help-link {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: #cbd5e1;
  text-decoration: none;
  font-size: 0.85rem;
  font-weight: 500;
  padding: 0.75rem;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  transition: all 0.3s ease;
}

.help-link:hover {
  color: white;
  background: rgba(6, 182, 212, 0.2);
  border-color: rgba(6, 182, 212, 0.3);
  transform: translateY(-2px);
}

.help-link i {
  width: 16px;
  text-align: center;
  color: #06b6d4;
}

/* Footer Bottom */
.footer-bottom {
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  padding: 1.5rem 0;
}

.footer-bottom-content {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 2rem;
}

/* Copyright Info */
.copyright-info {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.copyright-text {
  font-size: 0.9rem;
  color: #e2e8f0;
  font-weight: 500;
}

.build-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  font-size: 0.75rem;
  color: #94a3b8;
}

.divider {
  color: #64748b;
}

/* System Status */
.system-status {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
  border: 1px solid;
}

.status-item.status-online {
  background: rgba(16, 185, 129, 0.2);
  border-color: rgba(16, 185, 129, 0.3);
  color: #10b981;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  animation: pulse 2s infinite;
}

.online-users {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: #cbd5e1;
}

.online-users i {
  color: #06b6d4;
}

/* Legal Links */
.legal-links {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
  font-size: 0.8rem;
}

.legal-link {
  color: #cbd5e1;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s ease;
}

.legal-link:hover {
  color: #06b6d4;
}

/* Animations */
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* Responsive Design */
@media (max-width: 1200px) {
  .footer-content .footer-container {
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
  }
  
  .footer-bottom-content {
    grid-template-columns: 1fr;
    text-align: center;
    gap: 1rem;
  }
  
  .legal-links {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .footer-container {
    padding: 0 1rem;
  }
  
  .footer-content {
    padding: 2rem 0 1.5rem;
  }
  
  .footer-content .footer-container {
    grid-template-columns: 1fr;
    gap: 2rem;
  }
  
  .section-header {
    justify-content: center;
    text-align: center;
  }
  
  .link-groups {
    grid-template-columns: 1fr;
  }
  
  .build-info {
    flex-direction: column;
    gap: 0.25rem;
  }
  
  .legal-links {
    flex-direction: column;
    gap: 0.5rem;
  }
}

@media (max-width: 480px) {
  .footer-content {
    padding: 1.5rem 0 1rem;
  }
  
  .footer-bottom {
    padding: 1rem 0;
  }
  
  .section-icon {
    width: 32px;
    height: 32px;
    font-size: 1rem;
  }
  
  .section-title {
    font-size: 1rem;
  }
  
  .contact-item {
    padding: 0.5rem;
  }
  
  .help-link {
    padding: 0.5rem;
  }
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
  .modern-footer {
    background: linear-gradient(135deg, #020617 0%, #0c0a09 100%);
  }
}

/* Print Styles */
@media print {
  .modern-footer {
    background: white !important;
    color: black !important;
    border-top: 2px solid #000 !important;
  }
  
  .footer-link,
  .help-link,
  .legal-link {
    color: #333 !important;
  }
  
  .section-icon {
    background: #f0f0f0 !important;
    color: #333 !important;
  }
}

/* High Contrast Mode */
@media (prefers-contrast: high) {
  .modern-footer {
    background: #000;
    border-top: 3px solid #fff;
  }
  
  .footer-link:hover,
  .help-link:hover,
  .legal-link:hover {
    background: #fff;
    color: #000;
  }
}
</style>