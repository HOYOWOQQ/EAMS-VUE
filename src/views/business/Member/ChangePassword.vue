<template>
  <div>
    <div>
      <!-- 載入中狀態 -->
      <div v-if="loading" style="text-align: center; padding: 60px 20px;">
        <Skeleton width="40px" height="40px" />
        <p style="margin-top: 16px; color: #6b7280;">正在載入密碼設定頁面...</p>
      </div>

      <!-- 主要內容 -->
      <div v-else>
        <!-- 頁面標題 - 更簡潔直接 -->
        <PageTitleBar 
          title="設定新密碼" 
          subtitle="為保護您的帳號安全，請設定一個強密碼"
        />

        <!-- 卡片式雙欄佈局 -->
        <div :style="getLayoutStyle()">
          
          <!-- 左側輔助資訊欄 (30% 寬度) -->
          <div :style="getSidebarStyle()">
            
            <!-- 安全資訊卡片 -->
            <BaseSection style="margin-bottom: 20px;">
              <template #header>
                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">📊 帳號安全狀態</h3>
              </template>
              
              <div style="space-y: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px; background: #fef3c7; border-radius: 6px; margin-bottom: 12px;">
                  <div>
                    <div style="font-weight: 500; color: #92400e; font-size: 14px;">上次更新密碼時間</div>
                    <div style="font-size: 13px; color: #a16207;">{{ lastChangeTimeText }}</div>
                  </div>
                  <div style="font-size: 24px;">🕰️</div>
                </div>
              </div>
            </BaseSection>

            <!-- 安全建議卡片 -->
            <BaseSection>
              <template #header>
                <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #374151;">🛡️ 密碼安全建議</h3>
              </template>
              
              <div style="space-y: 12px;">
                <div style="display: flex; align-items: flex-start; padding: 8px 0;">
                  <span style="color: #10b981; margin-right: 8px; margin-top: 2px;">✓</span>
                  <div>
                    <div style="font-weight: 500; color: #374151; font-size: 13px;">定期更新</div>
                    <div style="color: #6b7280; font-size: 12px;">建議定期更換密碼</div>
                  </div>
                </div>
                
                <div style="display: flex; align-items: flex-start; padding: 8px 0;">
                  <span style="color: #10b981; margin-right: 8px; margin-top: 2px;">✓</span>
                  <div>
                    <div style="font-weight: 500; color: #374151; font-size: 13px;">複雜組合</div>
                    <div style="color: #6b7280; font-size: 12px;">使用英文、數字混合</div>
                  </div>
                </div>
                
                <div style="display: flex; align-items: flex-start; padding: 8px 0;">
                  <span style="color: #10b981; margin-right: 8px; margin-top: 2px;">✓</span>
                  <div>
                    <div style="font-weight: 500; color: #374151; font-size: 13px;">不同密碼</div>
                    <div style="color: #6b7280; font-size: 12px;">不要在多個網站使用相同密碼</div>
                  </div>
                </div>
                
                <div style="display: flex; align-items: flex-start; padding: 8px 0;">
                  <span style="color: #f59e0b; margin-right: 8px; margin-top: 2px;">✘</span>
                  <div>
                    <div style="font-weight: 500; color: #374151; font-size: 13px;">避免使用</div>
                    <div style="color: #6b7280; font-size: 12px;">生日、姓名或常見密碼</div>
                  </div>
                </div>
              </div>
            </BaseSection>
          </div>

          <!-- 右側主表單：密碼設定表單 (70% 寬度) -->
          <div style="min-width: 0;">
            <form @submit.prevent="handleSubmit">
              <BaseSection style="margin-bottom: 24px;">
                <template #header>
                  <h3 style="margin: 0; font-size: 20px; font-weight: 600; color: #1f2937;">🔧 密碼設定</h3>
                  <p style="margin: 6px 0 0 0; color: #6b7280; font-size: 14px;">請依序填入密碼資訊</p>
                </template>
                
                <div style="display: grid; gap: 18px; margin-top: 16px;">
                  <!-- 步驟 1：舊密碼 -->
                  <div>
                    <label style="display: block; margin-bottom: 6px; font-weight: 600; color: #374151; font-size: 15px;">
                      <span style="color: #6366f1; margin-right: 8px;">1.</span>
                      輸入目前密碼 <span style="color: #ef4444;">*</span>
                    </label>
                    <div style="position: relative;">
                      <BaseInput
                        v-model="formData.oldPassword"
                        :type="showOldPassword ? 'text' : 'password'"
                        placeholder="請輸入您目前使用的密碼"
                        autocomplete="current-password"
                        @input="validateForm"
                        style="font-size: 16px; padding: 12px;"
                      />
                    </div>
                  </div>

                  <!-- 步驟 2：新密碼 -->
                  <div>
                    <label style="display: block; margin-bottom: 6px; font-weight: 600; color: #374151; font-size: 15px;">
                      <span style="color: #6366f1; margin-right: 8px;">2.</span>
                      設定新密碼 <span style="color: #ef4444;">*</span>
                    </label>
                    <div style="position: relative;">
                      <BaseInput
                        v-model="formData.newPassword"
                        :type="showNewPassword ? 'text' : 'password'"
                        placeholder="請建立一個安全性高的新密碼"
                        autocomplete="new-password"
                        :state="getNewPasswordInputState()"
                        @input="handleNewPasswordChange"
                        @blur="handleNewPasswordBlur"
                        style="font-size: 16px; padding: 12px;"
                      />
                    </div>

                    <!-- 密碼強度指示器 -->
                    <div v-if="formData.newPassword.length > 0" style="margin-top: 8px;">
                      <div style="height: 4px; background: #e5e7eb; border-radius: 2px; overflow: hidden; margin-bottom: 6px;">
                        <div :style="{ ...getStrengthFillStyle(), height: '100%', transition: 'all 0.3s ease' }"></div>
                      </div>
                      <div :style="{ ...getStrengthTextStyle(), fontSize: '13px', fontWeight: '500' }">
                        密碼強度：{{ getStrengthText() }}
                      </div>
                    </div>

                    <!-- 密碼要求 -->
                    <div style="margin-top: 8px;">
                      <div v-for="req in passwordRequirements" :key="req.id" :style="{ color: req.met ? '#10b981' : '#64748b', fontSize: '13px', marginBottom: '3px' }">
                        <span>{{ req.met ? '✓' : '○' }}</span>
                        {{ req.text }}
                      </div>
                    </div>
                  </div>

                  <!-- 步驟 3：確認密碼 -->
                  <div>
                    <label style="display: block; margin-bottom: 6px; font-weight: 600; color: #374151; font-size: 15px;">
                      <span style="color: #6366f1; margin-right: 8px;">3.</span>
                      確認新密碼 <span style="color: #ef4444;">*</span>
                    </label>
                    <div style="position: relative;">
                      <BaseInput
                        v-model="formData.confirmPassword"
                        :type="showConfirmPassword ? 'text' : 'password'"
                        placeholder="請再次輸入新密碼進行確認"
                        autocomplete="new-password"
                        :state="getConfirmPasswordInputState()"
                        :message="confirmPasswordError"
                        @input="validateForm"
                        style="font-size: 16px; padding: 12px;"
                      />
                    </div>
                  </div>
                </div>

                <!-- 操作按鈕區域 -->
                <div style="margin-top: 28px; padding-top: 20px; border-top: 2px solid #f1f5f9;">
                  <BaseButton 
                    type="submit" 
                    variant="primary" 
                    :disabled="!isFormValid"
                    :loading="submitting"
                    style="width: 100%; padding: 16px; font-size: 16px; font-weight: 600;"
                  >
                    修改密碼
                  </BaseButton>
                </div>
              </BaseSection>
            </form>
          </div>
        </div>
      </div>
    </div>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />

    <!-- 成功跳轉彈窗 -->
    <BaseModal :open="showSuccessModal" @close="() => {}">
      <div style="text-align: center; padding: 32px;">
        <h3 style="margin-bottom: 16px; font-size: 20px; color: #1f2937;">
          密碼更新成功！
        </h3>
        
        <p style="color: #6b7280; margin-bottom: 12px; line-height: 1.5;">
          您的密碼已安全更新完成<br>
          系統將在 <span style="color: #ef4444; font-weight: 700; font-size: 18px;">{{ countdown }}</span> 秒後自動跳轉至登入頁面
        </p>
        
        <p style="color: #6b7280; margin-bottom: 32px; font-size: 14px;">
          請使用新密碼重新登入您的帳號
        </p>
        
        <BaseButton @click="redirectNow" variant="primary" style="padding: 12px 24px; font-weight: 600;">
          點擊前往登入
        </BaseButton>
      </div>
    </BaseModal>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'

// 引入API
import { getChangePasswordData, changePassword } from '@/api/member/member.js'

const router = useRouter()

// 狀態管理
const loading = ref(true)
const submitting = ref(false)
const lastChangeTime = ref(null)
const toastMessages = ref([])
const toastId = ref(0)
const showSuccessModal = ref(false)
const countdown = ref(5)
let countdownTimer = null

// 密碼顯示狀態
const showOldPassword = ref(false)
const showNewPassword = ref(false)
const showConfirmPassword = ref(false)

// 表單數據
const formData = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 密碼要求狀態
const passwordRequirements = ref([
  { id: 'length', text: '至少8個字元', met: false },
  { id: 'letter', text: '包含英文字母', met: false },
  { id: 'number', text: '包含數字', met: false }
])

// 確認密碼錯誤訊息
const confirmPasswordError = ref('')

// 防止重複提交
let isSubmitting = false

// 計算屬性
const isFormValid = computed(() => {
  const hasOldPassword = formData.oldPassword.length > 0
  const passwordValid = passwordRequirements.value.every(req => req.met)
  const passwordsMatch = formData.newPassword === formData.confirmPassword && formData.confirmPassword.length > 0
  return hasOldPassword && passwordValid && passwordsMatch
})

const lastChangeTimeText = computed(() => {
  if (!lastChangeTime.value) {
    return '尚未變更過'
  }
  return new Date(lastChangeTime.value).toLocaleString('zh-TW')
})

// 響應式佈局樣式
const getLayoutStyle = () => {
  if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
    return {
      display: 'grid',
      gridTemplateColumns: '1fr',
      gap: '24px',
      alignItems: 'start'
    }
  }
  return {
    display: 'grid',
    gridTemplateColumns: '30% 1fr',
    gap: '32px',
    alignItems: 'start'
  }
}

const getSidebarStyle = () => {
  if (typeof window !== 'undefined' && window.innerWidth <= 1024) {
    return { position: 'static' }
  }
  return { position: 'sticky', top: '20px' }
}

// 密碼強度檢測 - 保留原邏輯
function checkPasswordStrength(password) {
  let score = 0
  const requirements = {
    length: password.length >= 8,
    letter: /[a-zA-Z]/.test(password),
    number: /\d/.test(password)
  }

  // 更新要求指示器
  passwordRequirements.value.forEach(req => {
    req.met = requirements[req.id] || false
    if (req.met) score++
  })

  return { score, requirements }
}

// 更新密碼強度顯示 - 保留原邏輯
function updatePasswordStrength(password) {
  const { score } = checkPasswordStrength(password)
  return { score }
}

// 檢查密碼是否符合要則並顯示提示 - 保留原邏輯
function checkPasswordAndShowAlert(password) {
  const { requirements } = checkPasswordStrength(password)

  const failedRequirements = []
  if (!requirements.length) failedRequirements.push('• 至少8個字元')
  if (!requirements.letter) failedRequirements.push('• 包含英文字母')
  if (!requirements.number) failedRequirements.push('• 包含數字')

  if (failedRequirements.length > 0) {
    const message = '密碼必須符合以下條件：\n\n' + failedRequirements.join('\n')
    showToast('密碼不符合要則\n' + message, 'error')
    return false
  }
  return true
}

// 驗證表單 - 保留原邏輯
function validateForm() {
  const { score, requirements } = checkPasswordStrength(formData.newPassword)
  const passwordsMatch = formData.newPassword === formData.confirmPassword && formData.confirmPassword.length > 0
  const passwordValid = score === 3 && requirements.length && requirements.letter && requirements.number

  // 更新確認密碼狀態
  if (formData.confirmPassword.length > 0) {
    if (passwordsMatch) {
      confirmPasswordError.value = ''
    } else {
      confirmPasswordError.value = '密碼確認不符'
    }
  } else {
    confirmPasswordError.value = ''
  }
}

// 表單處理函數
function handleNewPasswordChange() {
  updatePasswordStrength(formData.newPassword)
  validateForm()
}

function handleNewPasswordBlur() {
  if (formData.newPassword.length > 0) {
    checkPasswordAndShowAlert(formData.newPassword)
  }
}

// 樣式計算
function getNewPasswordInputState() {
  if (formData.newPassword.length === 0) return 'normal'
  const { score } = updatePasswordStrength(formData.newPassword)
  return score === 3 ? 'success' : 'error'
}

function getConfirmPasswordInputState() {
  if (formData.confirmPassword.length === 0) return 'normal'
  return confirmPasswordError.value ? 'error' : 'success'
}

function getStrengthFillStyle() {
  const { score } = updatePasswordStrength(formData.newPassword)
  
  if (score < 2) {
    return { width: '33%', background: '#ef4444' }
  } else if (score < 3) {
    return { width: '66%', background: '#f59e0b' }
  } else {
    return { width: '100%', background: '#10b981' }
  }
}

function getStrengthTextStyle() {
  const { score } = updatePasswordStrength(formData.newPassword)
  
  if (score < 2) {
    return { color: '#ef4444' }
  } else if (score < 3) {
    return { color: '#f59e0b' }
  } else {
    return { color: '#10b981' }
  }
}

function getStrengthText() {
  const { score } = updatePasswordStrength(formData.newPassword)
  
  if (score < 2) return '弱'
  if (score < 3) return '中等'
  return '強'
}

// 載入頁面資料 - 保留原邏輯
async function loadPageData() {
  console.log('[ChangePassword] 開始載入頁面資料')

  try {
    const data = await getChangePasswordData()
    console.log('[ChangePassword] 頁面資料載入成功:', data)

    // 更新上次修改時間
    lastChangeTime.value = data.lastPwdChange

    loading.value = false
  } catch (error) {
    console.error('[ChangePassword] 載入頁面資料失敗:', error)
    
    if (error.response?.status === 401) {
      router.push('/login')
      return
    }

    showToast('載入失敗\n無法載入頁面資料，請重新整理頁面', 'error')
    setTimeout(() => {
      window.location.reload()
    }, 3000)
  }
}

// 提交表單 - 保留原邏輯
async function submitForm() {
  // 防止重複提交 - 保留原邏輯
  if (isSubmitting) return
  isSubmitting = true

  setTimeout(() => {
    isSubmitting = false
  }, 3000)

  submitting.value = true

  console.log('[ChangePassword] 提交密碼修改')

  try {
    const data = await changePassword(formData)
    console.log('[ChangePassword] 密碼修改成功:', data)

    startCountdown()

  } catch (error) {
    console.error('[ChangePassword] 密碼修改失敗:', error)
    showToast('密碼更新失敗！\n' + (error.response?.data?.error || error.message || '請稍後再試'), 'error')
  } finally {
    submitting.value = false
  }
}

// 表單提交處理 - 保留原邏輯
function handleSubmit() {
  const newPassword = formData.newPassword

  // 最終檢查密碼要則
  if (!checkPasswordAndShowAlert(newPassword)) {
    return
  }

  const { score } = checkPasswordStrength(newPassword)

  if (score < 3) {
    if (confirm('密碼強度不足\n建議使用更強的密碼以保護您的帳號安全\n\n是否仍要使用此密碼？')) {
      submitConfirmation()
    }
  } else {
    submitConfirmation()
  }
}

function submitConfirmation() {
  if (confirm('確定要更新密碼嗎？\n更新後請使用新密碼登入')) {
    submitForm()
  }
}

// 鍵盤快捷鍵支援 - 保留原邏輯
function handleKeyDown(e) {
  // Ctrl+Enter 提交表單
  if (e.key === 'Enter' && e.ctrlKey) {
    e.preventDefault()
    if (isFormValid.value && !submitting.value) {
      handleSubmit()
    }
  }

  // Escape 返回首頁
  if (e.key === 'Escape') {
    router.push('/')
  }
}

// Toast 訊息處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), type === 'error' ? 5000 : (type === 'success' ? 8000 : 3000))
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 立即跳轉函數
function redirectNow() {
  clearInterval(countdownTimer)
  showSuccessModal.value = false
  router.push('/login')
}

// 開始倒數計時
function startCountdown() {
  countdown.value = 5
  showSuccessModal.value = true
  
  countdownTimer = setInterval(() => {
    countdown.value--
    
    if (countdown.value <= 0) {
      clearInterval(countdownTimer)
      showSuccessModal.value = false
      router.push('/login')
    }
  }, 1000)
}

// 組件掛載
onMounted(() => {
  console.log('[ChangePassword] 頁面載入完成，開始初始化')
  
  // 載入頁面資料
  loadPageData()
  
  // 添加鍵盤監聽器
  document.addEventListener('keydown', handleKeyDown)
})

// 組件卸載時清理
onUnmounted(() => {
  document.removeEventListener('keydown', handleKeyDown)
  if (countdownTimer) {
    clearInterval(countdownTimer)
  }
})
</script>