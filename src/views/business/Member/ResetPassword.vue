<template>
  <div class="reset-password-container">
    <div class="main-content">
      <!-- 頁面標題 -->
      <div class="page-header">
        <div class="header-content">
          <div class="header-icon">
            <i class="fas fa-key"></i>
          </div>
          <div class="header-text">
            <h1 class="header-title">重設密碼</h1>
            <p class="header-subtitle">設定一組安全且容易記住的新密碼</p>
          </div>
        </div>
      </div>

      <!-- 載入中狀態 -->
      <div v-if="loading" class="loading-container">
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <p class="loading-text">正在驗證重設連結...</p>
        </div>
      </div>

      <!-- 錯誤狀態 -->
      <div v-else-if="error" class="error-container">
        <div class="error-content">
          <div class="error-icon">
            <i class="fas fa-exclamation-triangle"></i>
          </div>
          <h3 class="error-title">驗證失敗</h3>
          <p class="error-message">{{ error }}</p>
          <div class="error-actions">
            <!-- <button @click="goToLogin" class="btn btn-secondary">
              <i class="fas fa-arrow-left"></i>
              返回登入
            </button> -->
            <button @click="retryVerification" class="btn btn-primary">
              <i class="fas fa-redo"></i>
              重試
            </button>
          </div>
        </div>
      </div>

      <!-- 重設密碼表單 -->
      <div v-else class="form-container">
        <!-- 會員資訊卡片 -->
        <div v-if="memberData" class="info-card">
          <div class="card-header">
            <div class="card-header-icon">
              <i class="fas fa-user"></i>
            </div>
            <h3 class="card-title">會員資訊</h3>
          </div>
          <div class="card-content">
            <div class="info-grid">
              <div class="info-item">
                <label class="info-label">帳號</label>
                <div class="info-value">{{ memberData.account }}</div>
              </div>
              <div class="info-item">
                <label class="info-label">姓名</label>
                <div class="info-value">{{ memberData.name }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 成功狀態 -->
        <div v-if="resetSuccess" class="success-card">
          <div class="success-content">
            <div class="success-icon">
              <i class="fas fa-check-circle"></i>
            </div>
            <h4 class="success-title">密碼已成功重設</h4>
            <p class="success-message">
              您的密碼已成功更新<br>
              請關閉此頁面並使用新密碼登入系統
            </p>
          </div>
        </div>

        <!-- 密碼設定表單 -->
        <form v-else @submit.prevent="handleSubmit" class="password-form">
          <div class="form-card">
            <div class="card-header">
              <div class="card-header-icon">
                <i class="fas fa-lock"></i>
              </div>
              <h3 class="card-title">設定新密碼</h3>
            </div>
            
            <div class="card-content">
              <!-- 新密碼 -->
              <div class="form-group">
                <label class="form-label">新密碼</label>
                <div class="input-wrapper">
                  <BaseInput
                    v-model="formData.newPassword"
                    :type="showNewPassword ? 'text' : 'password'"
                    placeholder="請輸入新密碼（至少8個字元）"
                    :state="passwordState"
                    @input="validatePasswords"
                    class="form-input"
                  />
                </div>

                <!-- 密碼要求 -->
                <div class="password-requirements">
                  <div 
                    v-for="req in passwordRequirements" 
                    :key="req.id" 
                    class="requirement-item"
                    :class="{ 'met': req.met }"
                  >
                    <i :class="req.met ? 'fas fa-check-circle' : 'far fa-circle'"></i>
                    <span>{{ req.text }}</span>
                  </div>
                </div>
              </div>

              <!-- 確認密碼 -->
              <div class="form-group">
                <label class="form-label">確認新密碼</label>
                <div class="input-wrapper">
                  <BaseInput
                    v-model="formData.confirmPassword"
                    :type="showConfirmPassword ? 'text' : 'password'"
                    placeholder="請再次輸入新密碼"
                    :state="confirmPasswordState"
                    :message="confirmPasswordError"
                    @input="validatePasswords"
                    class="form-input"
                  />
                </div>
              </div>
            </div>

            <!-- 操作按鈕 -->
            <div class="form-actions">
              <!-- <button @click="goToLogin" type="button" class="btn btn-secondary">
                <i class="fas fa-arrow-left"></i>
                返回登入
              </button> -->
              <button 
                type="submit" 
                class="btn btn-primary"
                :disabled="!isFormValid"
                :class="{ 'loading': submitting }"
              >
                <i v-if="submitting" class="fas fa-spinner fa-spin"></i>
                <i v-else class="fas fa-lock"></i>
                {{ submitting ? '處理中...' : '確定重設' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseInput from '@/components/base/BaseInput.vue'
import ToastHost from '@/components/base/ToastHost.vue'

// 引入API
import { verifyResetToken, confirmPasswordReset } from '@/api/member/member.js'

const route = useRoute()
const router = useRouter()

// 狀態管理
const loading = ref(true)
const error = ref(null)
const submitting = ref(false)
const memberData = ref(null)
const toastMessages = ref([])
const toastId = ref(0)
const resetSuccess = ref(false)

// 密碼顯示狀態
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// 表單數據
const formData = reactive({
  newPassword: '',
  confirmPassword: ''
})

// 密碼要求
const passwordRequirements = ref([
  { id: 'length', text: '至少8個字元', met: false },
  { id: 'letter', text: '包含英文字母', met: false },
  { id: 'number', text: '包含數字', met: false }
])

const confirmPasswordError = ref('')

// 計算屬性
const isFormValid = computed(() => {
  const passwordValid = passwordRequirements.value.every(req => req.met)
  const passwordsMatch = formData.newPassword === formData.confirmPassword && formData.confirmPassword.length > 0
  return passwordValid && passwordsMatch
})

const passwordState = computed(() => {
  if (formData.newPassword.length === 0) return 'normal'
  const allMet = passwordRequirements.value.every(req => req.met)
  return allMet ? 'success' : 'error'
})

const confirmPasswordState = computed(() => {
  if (formData.confirmPassword.length === 0) return 'normal'
  return confirmPasswordError.value ? 'error' : 'success'
})

// 驗證密碼
function validatePasswords() {
  const password = formData.newPassword
  passwordRequirements.value[0].met = password.length >= 8
  passwordRequirements.value[1].met = /[a-zA-Z]/.test(password)
  passwordRequirements.value[2].met = /\d/.test(password)

  if (formData.confirmPassword.length > 0) {
    if (formData.newPassword === formData.confirmPassword) {
      confirmPasswordError.value = ''
    } else {
      confirmPasswordError.value = '密碼確認不符'
    }
  } else {
    confirmPasswordError.value = ''
  }
}

// 驗證重設連結
async function verifyResetLink() {
  const token = route.query.token
  const id = route.query.id

  if (!token || !id) {
    error.value = '缺少必要的驗證參數'
    loading.value = false
    return
  }

  try {
    const data = await verifyResetToken(id, token)
    
    if (data.success && data.member) {
      memberData.value = data.member
    } else {
      error.value = data.message || '驗證連結無效或已過期'
    }
  } catch (err) {
    error.value = '驗證過程中發生錯誤，請稍後再試'
  } finally {
    loading.value = false
  }
}

// 重試驗證
function retryVerification() {
  loading.value = true
  error.value = null
  verifyResetLink()
}

// 提交表單
async function handleSubmit() {
  if (!isFormValid.value) {
    showToast('請檢查密碼格式', 'error')
    return
  }

  if (!confirm('確定要重設密碼嗎？\n重設後請使用新密碼登入')) {
    return
  }

  submitting.value = true

  try {
    const data = await confirmPasswordReset({
      id: route.query.id,
      token: route.query.token,
      newPassword: formData.newPassword,
      confirmPassword: formData.confirmPassword
    })

    if (data.success) {
      resetSuccess.value = true
    } else {
      showToast(data.message || '重設失敗', 'error')
    }
  } catch (err) {
    showToast(err.message || '重設失敗，請稍後再試', 'error')
  } finally {
    submitting.value = false
  }
}

// 導航
function goToLogin() {
  router.push('/login')
}

// Toast 處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({ id, text: message, type })
  setTimeout(() => removeToast(id), 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) toastMessages.value.splice(index, 1)
}

// 組件掛載
onMounted(() => {
  verifyResetLink()
})
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");

.reset-password-container {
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
  max-width: 680px;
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

/* 載入狀態 */
.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 4rem 2rem;
}

.loading-content {
  text-align: center;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top: 3px solid #06b6d4;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-text {
  color: #94a3b8;
  font-size: 0.9rem;
}

/* 錯誤狀態 */
.error-container {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem;
}

.error-content {
  text-align: center;
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid rgba(239, 68, 68, 0.2);
  border-radius: 16px;
  padding: 3rem 2rem;
  max-width: 480px;
}

.error-icon {
  font-size: 3rem;
  color: #ef4444;
  margin-bottom: 1rem;
}

.error-title {
  color: #ef4444;
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 1rem 0;
}

.error-message {
  color: #94a3b8;
  margin-bottom: 2rem;
  line-height: 1.6;
}

.error-actions {
  display: flex;
  justify-content: center;
  gap: 0.75rem;
}

/* 表單容器 */
.form-container {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

/* 卡片樣式 */
.info-card,
.form-card,
.success-card {
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
  backdrop-filter: blur(20px);
}

.card-header {
  padding: 1.5rem;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.card-header-icon {
  width: 32px;
  height: 32px;
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  color: white;
}

.card-title {
  font-size: 1.1rem;
  font-weight: 600;
  color: #f1f5f9;
  margin: 0;
}

.card-content {
  padding: 1.5rem;
}

/* 會員資訊 */
.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.info-label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #94a3b8;
}

.info-value {
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #e2e8f0;
  font-weight: 500;
}

/* 成功狀態 */
.success-content {
  text-align: center;
  padding: 3rem 2rem;
}

.success-icon {
  font-size: 3rem;
  color: #10b981;
  margin-bottom: 1.5rem;
}

.success-title {
  color: #10b981;
  font-size: 1.25rem;
  font-weight: 600;
  margin: 0 0 1rem 0;
}

.success-message {
  color: #94a3b8;
  line-height: 1.6;
  margin: 0;
}

/* 表單樣式 */
.form-group {
  margin-bottom: 1.5rem;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #e2e8f0;
  font-size: 0.9rem;
}

.input-wrapper {
  position: relative;
}

.form-input {
  width: 100%;
}

/* 密碼要求 */
.password-requirements {
  margin-top: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.requirement-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: #64748b;
  transition: color 0.2s ease;
}

.requirement-item.met {
  color: #10b981;
}

.requirement-item i {
  font-size: 0.75rem;
}

/* 按鈕樣式 */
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

/* 表單操作區 */
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  padding: 1.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.02);
}

/* 響應式設計 */
@media (max-width: 768px) {
  .reset-password-container {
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

  .info-grid {
    grid-template-columns: 1fr;
  }

  .form-actions {
    flex-direction: column;
    gap: 0.5rem;
  }

  .error-actions {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .main-content {
    max-width: 100%;
  }

  .card-content {
    padding: 1rem;
  }

  .form-actions {
    padding: 1rem;
  }
}
</style>