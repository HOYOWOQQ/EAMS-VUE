<template>
  <BaseModal
    :open="showModal"
    :title="isEditMode ? '✏️ 編輯通知' : '✏️ 發布新通知'"
    @close="handleModalClose"
    class="notice-form-modal"
  >
    <!-- 編輯模式警告 -->
    <BaseSection v-if="isEditMode" class="warning-section" shadow="none" padding="sm">
      <div class="edit-warning">
        <p>⚠️ 編輯通知將會更新所有學生看到的內容，請確認修改後再提交</p>
      </div>
    </BaseSection>

    <ToastHost :messages="toastMessages" @close="removeToast" />

    <!-- JWT錯誤提示 -->
    <div v-if="showJWTError" class="jwt-error-modal">
      <div class="jwt-error-content">
        <div class="jwt-error-header">
          <h3>⚠️ 認證錯誤</h3>
        </div>
        <div class="jwt-error-body">
          <p>{{ jwtErrorMessage }}</p>
        </div>
        <div class="jwt-error-actions">
          <button @click="fixJWTAndRelogin" class="btn btn-primary">
            重新登入
          </button>
          <button @click="dismissJWTError" class="btn btn-secondary">
            關閉
          </button>
        </div>
      </div>
    </div>

    <!-- 載入狀態 -->
    <BaseSection v-if="loading" class="loading-section">
      <div class="loading-content">
        <p>{{ isEditMode ? '載入通知資料中...' : '正在載入課程列表...' }}</p>
        <Skeleton height="60px" />
        <Skeleton height="60px" />
        <Skeleton height="200px" />
      </div>
    </BaseSection>

    <!-- 表單 -->
    <BaseSection v-else class="form-section">
      <form @submit.prevent="handleSubmit" class="notice-form">
        <div class="form-group">
          <label class="form-label">選擇課程：</label>
          <BaseSelect
            v-model="form.courseId"
            :options="courseOptions"
            placeholder="請選擇課程"
            @update:model-value="checkFormChanges"
            class="form-select"
          />
        </div>

        <div class="form-group">
          <label class="form-label">通知標題：</label>
          <BaseInput
            v-model="form.title"
            placeholder="請輸入通知標題"
            @update:model-value="checkFormChanges"
            class="form-input"
          />
        </div>

        <div class="form-group">
          <label class="form-label">通知內容：</label>
          <textarea
            v-model="form.content"
            :placeholder="isEditMode ? '請輸入通知內容' : '請輸入通知內容，可以包含課程重點、作業要求、考試資訊等...'"
            required
            :rows="12"
            @input="autoResize; checkFormChanges()"
            class="form-textarea"
          />
        </div>

        <!-- 使用幫助指南（僅創建模式顯示） -->
        <BaseSection v-if="!isEditMode" class="guide-section" shadow="none" padding="sm">
          <template #header>
            <h4 class="guide-title">💡 發布指南</h4>
          </template>
          <ul class="guide-list">
            <li>• 標題應該簡潔明瞭，讓學生一目了然</li>
            <li>• 內容可以包含課程公告、作業說明、考試資訊等</li>
            <li>• 發布後學生將能在通知列表中看到您的通知</li>
          </ul>
        </BaseSection>
      </form>
    </BaseSection>

    <!-- 底部按鈕 -->
    <template #footer>
      <div class="modal-actions">
        <BaseButton 
          variant="secondary" 
          @click="handleCancel" 
          :disabled="submitting"
        >
          取消
        </BaseButton>
        <BaseButton 
          variant="primary" 
          @click="handleSubmit"
          :loading="submitting"
          :disabled="submitting || loading"
        >
          {{ isEditMode ? '更新通知' : '發布通知' }}
        </BaseButton>
      </div>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import BaseSection from '@/components/base/BaseSection.vue'

const router = useRouter()

interface Props {
  show: boolean
  mode: 'create' | 'edit'
  noticeId?: string | number
}

interface Emits {
  (e: 'update:show', value: boolean): void
  (e: 'success', data: any): void
  (e: 'close'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 狀態管理
const loading = ref(false)
const submitting = ref(false)
const courses = ref([])
const toastMessages = ref([])
const toastId = ref(0)
const originalData = ref({})
const hasUnsavedChanges = ref(false)

// JWT錯誤相關
const showJWTError = ref(false)
const jwtErrorMessage = ref('')

// 表單數據
const form = ref({
  courseId: '',
  title: '',
  content: ''
})

// 計算屬性
const isEditMode = computed(() => props.mode === 'edit')
const showModal = computed({
  get: () => props.show,
  set: (value) => emit('update:show', value)
})

// 將課程數據轉換為 BaseSelect 需要的格式
const courseOptions = computed(() => {
  return courses.value.map(course => ({
    label: course.name,
    value: course.id.toString()
  }))
})

// 🔍 JWT 工具函數
const getRawToken = () => {
  return localStorage.getItem('jwtToken')
}

const safeJWTValidation = (token: string) => {
  if (!token || typeof token !== 'string') {
    return { valid: false, error: 'Token為空或格式錯誤' }
  }

  token = token.trim()
  if (token.startsWith('Bearer ')) {
    token = token.substring(7)
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return { valid: false, error: `JWT格式錯誤，部分數: ${parts.length}` }
  }

  const base64Regex = /^[A-Za-z0-9+/\-_]*={0,2}$/
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || !base64Regex.test(parts[i])) {
      return { valid: false, error: `JWT第${i + 1}部分包含無效字符` }
    }
  }

  try {
    const decodeJWTPart = (str: string) => {
      let padded = str
      while (padded.length % 4 !== 0) {
        padded += '='
      }
      padded = padded.replace(/-/g, '+').replace(/_/g, '/')
      return atob(padded)
    }

    const headerStr = decodeJWTPart(parts[0])
    const payloadStr = decodeJWTPart(parts[1])

    const header = JSON.parse(headerStr)
    const payload = JSON.parse(payloadStr)

    if (payload.exp) {
      const isExpired = Date.now() >= payload.exp * 1000
      if (isExpired) {
        return { valid: false, error: 'Token已過期', expired: true }
      }
    }

    return { 
      valid: true, 
      header, 
      payload,
      token: token
    }

  } catch (error) {
    return { valid: false, error: `JWT解碼失敗: ${error.message}` }
  }
}

const getJwtToken = () => {
  const token = getRawToken()
  if (!token) return null

  const validation = safeJWTValidation(token)
  if (!validation.valid) {
    console.warn('⚠️ JWT Token無效:', validation.error)
    showJWTErrorDialog(validation.error)
    clearJwtToken()
    return null
  }

  return validation.token
}

const clearJwtToken = () => {
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
}

const isAuthenticated = () => {
  const token = getJwtToken()
  return !!token
}

// 🔍 改進的axios函數
const authenticatedRequest = async (url: string, options: any = {}) => {
  const token = getJwtToken()
  
  if (!token) {
    throw new Error('No valid JWT token available')
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...options.headers
  }

  console.log(`🚀 發送安全請求到: ${url}`)

  try {
    const response = await axios({
      url,
      method: options.method || 'GET',
      headers,
      data: options.data,
      ...options
    })

    console.log(`🔥 響應狀態: ${response.status}`)
    return response

  } catch (error) {
    console.error('⚠ 請求失敗:', error)

    if (error.response?.status === 401) {
      console.error('⚠ 401未授權錯誤')
      showJWTErrorDialog('認證失敗', '伺服器返回401未授權錯誤，可能token已過期或無效')
      clearJwtToken()
      router.push('/login')
      throw new Error('Authentication failed - 401 Unauthorized')
    }

    throw error
  }
}

// 🔍 JWT錯誤處理
const showJWTErrorDialog = (message: string, details?: string) => {
  jwtErrorMessage.value = message
  showJWTError.value = true
}

const dismissJWTError = () => {
  showJWTError.value = false
  jwtErrorMessage.value = ''
}

const fixJWTAndRelogin = () => {
  console.log('🔧 修復JWT並重新登入...')
  
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
  localStorage.removeItem('refreshToken')
  
  dismissJWTError()
  router.push('/login')
}

// 初始化數據
const initializeData = async () => {
  try {
    if (!isAuthenticated()) {
      console.warn('⚠️ Token無效，跳轉登入頁面')
      router.push('/login')
      return
    }

    loading.value = true

    if (isEditMode.value && props.noticeId) {
      // 編輯模式：同時載入通知詳情和課程列表
      const [noticeResponse, coursesResponse] = await Promise.all([
        authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${props.noticeId}`),
        authenticatedRequest(`http://localhost:8080/EAMS/api/notices/courses`)
      ])

      const noticeResult = noticeResponse.data
      const coursesResult = coursesResponse.data

      if (noticeResult.success && coursesResult.success) {
        const notice = noticeResult.data
        courses.value = coursesResult.data

        // 填充表單數據
        form.value = {
          courseId: notice.courseId?.toString() || '',
          title: notice.title || '',
          content: notice.content || ''
        }

        // 保存原始數據
        originalData.value = {
          courseId: notice.courseId,
          title: notice.title,
          content: notice.content
        }

        // 初始調整textarea高度
        nextTick(() => {
          const textarea = document.querySelector('textarea')
          if (textarea) {
            textarea.style.height = 'auto'
            textarea.style.height = textarea.scrollHeight + 'px'
          }
        })

        hasUnsavedChanges.value = false
      } else {
        throw new Error(noticeResult.message || coursesResult.message || '載入數據失敗')
      }
    } else {
      // 創建模式：只載入課程列表
      const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/courses`)
      const result = response.data

      if (result.success) {
        courses.value = result.data || []
        
        // 重置表單
        form.value = {
          courseId: '',
          title: '',
          content: ''
        }
        
        originalData.value = {}
        hasUnsavedChanges.value = false
      } else {
        throw new Error(result.message || '獲取課程列表失敗')
      }
    }
  } catch (error) {
    console.error('初始化數據失敗:', error)
    showToast('載入數據失敗：' + error.message, 'error')
  } finally {
    loading.value = false
  }
}

// 檢查表單變化
const checkFormChanges = () => {
  if (!isEditMode.value) {
    // 創建模式下，只要有內容就認為有變化
    hasUnsavedChanges.value = !!(form.value.courseId || form.value.title || form.value.content)
    return
  }

  // 編輯模式下，比較與原始數據的差異
  const currentData = {
    courseId: form.value.courseId ? parseInt(form.value.courseId) : null,
    title: form.value.title,
    content: form.value.content
  }

  hasUnsavedChanges.value = 
    currentData.courseId !== originalData.value.courseId ||
    currentData.title !== originalData.value.title ||
    currentData.content !== originalData.value.content
}

// 表單驗證
const validateForm = () => {
  if (!form.value.courseId) {
    showToast('請選擇課程', 'error')
    return false
  }

  if (!form.value.title || form.value.title.trim().length < 5) {
    showToast('通知標題至少需要5個字符', 'error')
    return false
  }

  if (form.value.title.trim().length > 200) {
    showToast('通知標題不能超過200個字符', 'error')
    return false
  }

  if (!form.value.content || form.value.content.trim().length < 10) {
    showToast('通知內容至少需要10個字符', 'error')
    return false
  }

  return true
}

// 提交表單
const handleSubmit = async () => {
  if (!validateForm()) {
    return
  }

  // 編輯模式需要確認
  if (isEditMode.value && !confirm('確定要儲存對此通知的修改嗎？')) {
    return
  }

  try {
    submitting.value = true

    const formData = {
      courseId: parseInt(form.value.courseId),
      title: form.value.title.trim(),
      content: form.value.content.trim()
    }

    let response
    if (isEditMode.value) {
      response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${props.noticeId}`, {
        method: 'PUT',
        data: formData
      })
    } else {
      response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices`, {
        method: 'POST',
        data: formData
      })
    }

    const result = response.data

    if (result.success) {
      showToast(
        isEditMode.value ? '通知更新成功！' : '通知發布成功！', 
        'success'
      )
      hasUnsavedChanges.value = false
      
      // 延遲關閉，讓用戶看到成功訊息
      setTimeout(() => {
        emit('success', result.data)
        emit('update:show', false)
      }, 1000)
    } else {
      throw new Error(result.message || (isEditMode.value ? '更新失敗' : '發布失敗'))
    }
  } catch (error) {
    console.error('提交失敗:', error)
    showToast(
      (isEditMode.value ? '更新通知失敗：' : '發布通知失敗：') + error.message, 
      'error'
    )
  } finally {
    submitting.value = false
  }
}

// 處理取消
const handleCancel = () => {
  if (hasUnsavedChanges.value) {
    if (confirm('您有未儲存的修改，確定要關閉嗎？')) {
      handleModalClose()
    }
  } else {
    handleModalClose()
  }
}

// 處理彈窗關閉
const handleModalClose = () => {
  if (hasUnsavedChanges.value && !confirm('您有未儲存的修改，確定要關閉嗎？')) {
    return
  }
  
  // 重置表單
  form.value = {
    courseId: '',
    title: '',
    content: ''
  }
  hasUnsavedChanges.value = false
  emit('close')
  emit('update:show', false)
}

// 自動調整textarea高度
const autoResize = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  target.style.height = 'auto'
  target.style.height = target.scrollHeight + 'px'
}

// Toast 訊息處理
const showToast = (message: string, type: string = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 監聽彈窗顯示狀態，初始化數據
watch(() => props.show, (newShow) => {
  if (newShow) {
    initializeData()
  }
})
</script>

<style scoped>
/* 將這段 CSS 替換到 NoticeFormModal.vue 中的 style 部分 */

/* 彈窗置中和基本樣式 - 修正版本 */
.notice-form-modal {
  display: flex;
  align-items: flex-start; /* 改為 flex-start，避免完全居中 */
  justify-content: center;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
  padding: 2rem 1rem; /* 添加內邊距，確保有足夠空間 */
  overflow-y: auto; /* 允許滾動，防止內容被截斷 */
}

/* JWT錯誤彈窗樣式 */
.jwt-error-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center; /* JWT 錯誤彈窗保持居中 */
  justify-content: center;
  z-index: 2000;
}

.jwt-error-content {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow: auto;
}

.jwt-error-header {
  padding: 24px 24px 0 24px;
  border-bottom: 1px solid #e5eaf3;
}

.jwt-error-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #dc2626;
}

.jwt-error-body {
  padding: 24px;
}

.jwt-error-body p {
  margin: 0 0 16px 0;
  color: #374151;
  line-height: 1.5;
}

.jwt-error-actions {
  padding: 16px 24px 24px 24px;
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.btn {
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}

.btn-primary {
  background: #dc2626;
  color: white;
}

.btn-primary:hover {
  background: #b91c1c;
}

.btn-secondary {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #d1d5db;
}

.btn-secondary:hover {
  background: #f3f4f6;
}

/* 彈窗內容區域 - 修正版本 */
.notice-form-modal :deep(.modal-content) {
  max-width: 700px;
  width: 90%;
  max-height: calc(100vh - 4rem); /* 確保不會超出視窗高度 */
  margin: 1rem auto 2rem; /* 上邊距較小，下邊距較大 */
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  position: relative;
  transform: translateY(0); /* 確保不會有額外的位移 */
}

/* 編輯警告區域 */
.warning-section {
  margin-bottom: 16px;
}

.edit-warning {
  padding: 12px 16px;
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
  color: white;
  border-radius: 8px;
  text-align: center;
  font-weight: 600;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
}

/* 載入狀態 */
.loading-section {
  margin-bottom: 16px;
}

.loading-content {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
}

/* 表單區域 */
.form-section {
  margin-bottom: 16px;
}

.notice-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-weight: 600;
  color: #374151;
  font-size: 16px;
}

.form-select,
.form-input {
  border-radius: 8px;
  border: 2px solid #e5e7eb;
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}

.form-select:focus,
.form-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-textarea {
  width: 100%;
  padding: 12px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 16px;
  font-family: inherit;
  resize: vertical;
  line-height: 1.6;
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
  background: white;
}

.form-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-textarea::placeholder {
  color: #9ca3af;
}

/* 指南區域 */
.guide-section {
  background: linear-gradient(135deg, #f0f9ff, #e0f2fe);
  border: 2px solid #bae6fd;
  border-radius: 10px;
  margin-top: 8px;
}

.guide-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #0c4a6e;
}

.guide-list {
  margin: 0;
  padding: 0;
  list-style: none;
  color: #0f766e;
  font-size: 14px;
  line-height: 1.6;
}

.guide-list li {
  padding: 4px 0;
}

/* 底部按鈕區域 */
.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 0;
}

/* 響應式設計 - 修正版本 */
@media (max-width: 768px) {
  .notice-form-modal {
    padding: 1rem 0.5rem; /* 減少行動裝置上的內邊距 */
    align-items: flex-start; /* 確保在小螢幕上也靠上對齊 */
  }
  
  .notice-form-modal :deep(.modal-content) {
    width: 95%;
    max-height: calc(100vh - 2rem); /* 調整最大高度 */
    margin: 0.5rem auto 1rem; /* 調整邊距 */
  }
  
  .modal-actions {
    flex-direction: column-reverse;
    gap: 8px;
  }
  
  .modal-actions button {
    width: 100%;
    justify-content: center;
  }
  
  .form-textarea {
    font-size: 16px; /* 防止iOS自動縮放 */
    min-height: 120px;
  }
  
  .form-group {
    gap: 6px;
  }
  
  .form-label {
    font-size: 15px;
  }
  
  .jwt-error-content {
    margin: 20px;
    width: auto;
  }
}

@media (max-width: 480px) {
  .notice-form-modal {
    padding: 0.5rem; /* 更小的內邊距 */
  }
  
  .notice-form-modal :deep(.modal-content) {
    width: 100%;
    height: auto;
    max-height: calc(100vh - 1rem); /* 幾乎全屏，但留一點邊距 */
    margin: 0.5rem auto;
    border-radius: 8px; /* 小螢幕上使用較小的圓角 */
  }
  
  .form-textarea {
    min-height: 100px;
  }
}

/* 新增：確保彈窗背景遮罩樣式 */
.notice-form-modal::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: -1;
}
</style>