<template>
  <div class="verify-result-container">
    <div class="main-content">
      <!-- 頁面標題 -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-icon">
            <i class="fas fa-envelope-open-text"></i>
          </div>
          <div class="header-text">
            <h1 class="header-title">Email 驗證</h1>
            <p class="header-subtitle">確認您的電子郵件地址</p>
          </div>
        </div>
      </div>

      <!-- 載入中狀態 -->
      <div v-if="loading" class="loading-card">
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <h2 class="loading-title">驗證處理中...</h2>
          <p class="loading-text">請稍候，我們正在驗證您的帳號</p>
        </div>
      </div>

      <!-- 驗證成功 -->
      <div v-else-if="result.success" class="result-card success-card">
        <div class="result-content">
          <div class="result-icon success-icon">
            <i class="fas fa-check-circle"></i>
          </div>
          
          <h2 class="result-title success-title">驗證成功！</h2>
          
          <!-- 會員資訊 -->
          <div v-if="result.member" class="member-info">
            <div class="member-info-header">
              <i class="fas fa-user"></i>
              <span>會員資訊</span>
            </div>
            <div class="member-details">
              <div class="detail-item">
                <span class="detail-label">帳號：</span>
                <span class="detail-value">{{ result.member.account }}</span>
              </div>
              <div class="detail-item">
                <span class="detail-label">姓名：</span>
                <span class="detail-value">{{ result.member.name }}</span>
              </div>
            </div>
          </div>
          
          <p class="result-message">{{ result.message }}</p>
          
          <div class="result-actions">
            <!-- <button @click="goToLogin" class="btn btn-primary">
              <i class="fas fa-sign-in-alt"></i>
              前往登入
            </button> -->
          </div>
        </div>
      </div>

      <!-- 驗證失敗 -->
      <div v-else class="result-card error-card">
        <div class="result-content">
          <div class="result-icon error-icon">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          
          <h2 class="result-title error-title">驗證失敗</h2>
          
          <div class="error-message">
            <div class="error-message-content">
              <i class="fas fa-info-circle"></i>
              <p>{{ result.message }}</p>
            </div>
          </div>
          
          <div class="result-actions">
            <button 
              @click="requestNewVerification" 
              class="btn btn-secondary"
              :disabled="resendLoading"
              :class="{ 'loading': resendLoading }"
            >
              <i v-if="resendLoading" class="fas fa-spinner fa-spin"></i>
              <i v-else class="fas fa-envelope"></i>
              {{ resendLoading ? '發送中...' : '重新發送驗證信' }}
            </button>
            <button @click="goToLogin" class="btn btn-primary">
              <i class="fas fa-arrow-left"></i>
              返回登入
            </button>
          </div>
        </div>
      </div>

      <!-- Toast 訊息 -->
      <ToastHost :messages="toastMessages" @close="removeToast" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import ToastHost from '@/components/base/ToastHost.vue'
import { confirmEmailVerification, requestEmailVerification } from '@/api/member/member.js'

const router = useRouter()
const route = useRoute()

// 狀態管理
const loading = ref(true)
const resendLoading = ref(false)
const toastMessages = ref([])
const toastId = ref(0)

// 驗證結果
const result = reactive({
  success: false,
  message: '',
  member: null
})

// Toast 訊息處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 執行驗證
const performVerification = async () => {
  const { id, token } = route.query

  if (!id || !token) {
    result.success = false
    result.message = '無效的驗證連結！缺少必要參數。'
    loading.value = false
    return
  }

  try {
    console.log('開始驗證，ID:', id, 'Token:', token)
    
    const response = await confirmEmailVerification(id, token)
    
    console.log('驗證結果:', response)
    
    if (response.success) {
      result.success = true
      result.message = response.message || '信箱驗證成功，請重新登入！'
      result.member = response.member
      showToast('驗證成功！', 'success')
    } else {
      result.success = false
      result.message = response.message || '驗證失敗，請重新嘗試。'
      showToast('驗證失敗', 'error')
    }
  } catch (error) {
    console.error('驗證過程發生錯誤:', error)
    result.success = false
    result.message = '驗證過程發生錯誤，請稍後再試或聯絡管理員。'
    showToast('系統錯誤', 'error')
  } finally {
    loading.value = false
  }
}

// 重新發送驗證信
const requestNewVerification = async () => {
  if (!result.member?.account) {
    showToast('無法取得帳號資訊，請返回登入頁面重新申請', 'error')
    return
  }

  resendLoading.value = true

  try {
    const response = await requestEmailVerification({
      account: result.member.account
    })

    if (response.success) {
      showToast('驗證信已重新發送！', 'success')
    } else {
      showToast(response.message || '發送失敗', 'error')
    }
  } catch (error) {
    console.error('重新發送驗證信失敗:', error)
    showToast('發送失敗，請稍後再試', 'error')
  } finally {
    resendLoading.value = false
  }
}

// 前往登入頁面
const goToLogin = () => {
  router.push('/login')
}

// 組件掛載時執行驗證
onMounted(() => {
  performVerification()
})
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");

.verify-result-container {
  min-height: 100vh;
  background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
  color: #e2e8f0;
  padding: 2rem 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.main-content {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
}

/* 頁面標題 */
.page-header {
  margin-bottom: 2rem;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.header-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: white;
  box-shadow: 0 4px 12px rgba(6, 182, 212, 0.3);
}

.header-title {
  font-size: 1.5rem;
  font-weight: 700;
  color: #f1f5f9;
  margin: 0 0 0.25rem 0;
}

.header-subtitle {
  font-size: 0.9rem;
  color: #94a3b8;
  margin: 0;
}

/* 載入卡片 */
.loading-card {
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(20px);
}

.loading-content {
  text-align: center;
  padding: 3rem 2rem;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top: 3px solid #06b6d4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1.5rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #f1f5f9;
  margin: 0 0 0.5rem 0;
}

.loading-text {
  color: #94a3b8;
  margin: 0;
  font-size: 0.9rem;
}

/* 結果卡片 */
.result-card {
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(20px);
}

.success-card {
  border-color: rgba(16, 185, 129, 0.3);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(16, 185, 129, 0.1);
}

.error-card {
  border-color: rgba(239, 68, 68, 0.3);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3), 0 0 20px rgba(239, 68, 68, 0.1);
}

.result-content {
  text-align: center;
  padding: 3rem 2rem;
}

/* 結果圖標 */
.result-icon {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2.5rem;
  margin: 0 auto 1.5rem;
  position: relative;
}

.success-icon {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  box-shadow: 0 8px 25px rgba(16, 185, 129, 0.3);
}

.success-icon::before {
  content: '';
  position: absolute;
  inset: -4px;
  background: linear-gradient(135deg, #10b981, #059669);
  border-radius: 50%;
  z-index: -1;
  opacity: 0.3;
  animation: pulse 2s infinite;
}

.error-icon {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  box-shadow: 0 8px 25px rgba(239, 68, 68, 0.3);
}

@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 0.3; }
  50% { transform: scale(1.1); opacity: 0.1; }
}

/* 結果標題 */
.result-title {
  font-size: 1.5rem;
  font-weight: 700;
  margin: 0 0 1.5rem 0;
}

.success-title {
  color: #10b981;
}

.error-title {
  color: #ef4444;
}

/* 會員資訊 */
.member-info {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.2);
  border-radius: 12px;
  padding: 1.5rem;
  margin: 1.5rem 0;
  text-align: left;
}

.member-info-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
  font-weight: 600;
  color: #10b981;
  font-size: 0.9rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.member-details {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.detail-label {
  font-weight: 500;
  color: #94a3b8;
  min-width: 60px;
}

.detail-value {
  color: #f1f5f9;
  font-weight: 500;
  flex: 1;
}

/* 錯誤訊息 */
.error-message {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 12px;
  padding: 1.5rem;
  margin: 1.5rem 0;
}

.error-message-content {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  text-align: left;
}

.error-message-content i {
  color: #ef4444;
  font-size: 1.1rem;
  margin-top: 0.1rem;
  flex-shrink: 0;
}

.error-message-content p {
  color: #f1f5f9;
  margin: 0;
  line-height: 1.5;
}

/* 結果訊息 */
.result-message {
  color: #94a3b8;
  font-size: 1rem;
  line-height: 1.6;
  margin: 1.5rem 0 2rem 0;
}

/* 操作按鈕 */
.result-actions {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 12px;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  text-decoration: none;
  min-height: 44px;
  min-width: 140px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(6, 182, 212, 0.3);
}

.btn-primary:hover:not(:disabled) {
  background: linear-gradient(135deg, #0891b2 0%, #0e7490 100%);
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(6, 182, 212, 0.4);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.btn-secondary:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.3);
  transform: translateY(-1px);
}

.btn.loading {
  pointer-events: none;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .verify-result-container {
    padding: 1rem 0.5rem;
  }

  .header-content {
    padding: 1rem;
  }

  .header-icon {
    width: 40px;
    height: 40px;
    font-size: 1.25rem;
  }

  .header-title {
    font-size: 1.25rem;
  }

  .result-content {
    padding: 2rem 1.5rem;
  }

  .result-icon {
    width: 64px;
    height: 64px;
    font-size: 2rem;
  }

  .result-title {
    font-size: 1.25rem;
  }

  .result-actions {
    flex-direction: column;
    align-items: center;
  }

  .btn {
    width: 100%;
    max-width: 280px;
  }

  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .detail-label {
    min-width: auto;
  }
}

@media (max-width: 480px) {
  .main-content {
    max-width: 100%;
  }

  .member-info,
  .error-message {
    padding: 1rem;
  }

  .loading-content {
    padding: 2rem 1rem;
  }
}
</style>