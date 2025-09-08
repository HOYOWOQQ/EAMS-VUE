<template>
  <div class="notification-admin-page">
    <!-- 頁面標題 -->
    <PageTitleBar title="通知管理中心" subtitle="發送與管理系統通知">
      <template #actions>
        <BaseButton 
          variant="primary" 
          @click="showCreateModal = true"
        >
          + 發送通知
        </BaseButton>
        <BaseButton 
          variant="ghost" 
          @click="refreshData"
          :loading="loading.refresh"
        >
          重新整理
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- 統計卡片 -->
    <div class="stats-grid">
      <StatCard 
        :value="stats.totalSent" 
        label="總發送數" 
        color="blue" 
      />
      <StatCard 
        :value="stats.totalRead" 
        label="已讀數量" 
        color="green" 
      />
      <StatCard 
        :value="stats.totalFailed" 
        label="發送失敗" 
        color="red" 
      />
      <StatCard 
        :value="stats.readRate + '%'" 
        label="讀取率" 
        color="purple" 
      />
      <StatCard 
        :value="stats.todaySent" 
        label="今日發送" 
        color="yellow" 
      />
      <StatCard 
        :value="stats.weekSent" 
        label="本週發送" 
        color="gray" 
      />
    </div>

    <!-- 快速操作區域 -->
    <BaseSection>
      <template #header>
        <h3>系統管理</h3>
      </template>
      <div class="quick-actions-grid">
        <BaseButton 
          variant="secondary" 
          @click="retryFailedNotifications"
          :loading="loading.retry"
        >
          🔄 重試失敗通知
        </BaseButton>
        <BaseButton 
          variant="secondary" 
          @click="handleExpiredNotifications"
          :loading="loading.expired"
        >
          🗑️ 處理過期通知
        </BaseButton>
        <BaseButton 
          variant="ghost" 
          @click="showTestModal = true"
        >
          🧪 發送測試通知
        </BaseButton>
        <BaseButton 
          variant="ghost" 
          @click="loadStatistics"
          :loading="loading.stats"
        >
          📊 重新整理統計
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 通知分類統計 -->
    <BaseSection>
      <template #header>
        <h3>分類統計</h3>
      </template>
      <div class="category-stats">
        <div 
          v-for="category in categoryStats" 
          :key="category.name"
          class="category-item"
        >
          <div class="category-header">
            <span class="category-name">{{ category.label }}</span>
            <span class="category-count">{{ category.count }}</span>
          </div>
          <div class="category-bar">
            <div 
              class="category-progress" 
              :style="{ width: category.percentage + '%' }"
              :class="category.name"
            ></div>
          </div>
        </div>
      </div>
    </BaseSection>

    <!-- 發送通知彈窗 -->
    <BaseModal 
      :open="showCreateModal" 
      title="發送新通知"
      @close="closeCreateModal"
    >
      <div class="create-form">
        <!-- 基本資訊 -->
        <div class="form-section">
          <h4>基本資訊</h4>
          <div class="form-row">
            <label>標題 *</label>
            <BaseInput
              v-model="createForm.title"
              placeholder="請輸入通知標題"
              :state="createErrors.title ? 'error' : 'normal'"
              :message="createErrors.title"
            />
          </div>
          <div class="form-row">
            <label>內容 *</label>
            <textarea
              v-model="createForm.content"
              placeholder="請輸入通知內容"
              class="content-textarea"
              :class="{ error: createErrors.content }"
            ></textarea>
            <div v-if="createErrors.content" class="error-message">
              {{ createErrors.content }}
            </div>
          </div>
        </div>

        <!-- 通知屬性 -->
        <div class="form-section">
          <h4>通知屬性</h4>
          <div class="form-grid">
            <div class="form-row">
              <label>分類</label>
              <BaseSelect
                v-model="createForm.category"
                :options="categoryOptions.filter(opt => opt.value)"
                placeholder="選擇分類"
              />
            </div>
            <div class="form-row">
              <label>優先級</label>
              <BaseSelect
                v-model="createForm.priority"
                :options="priorityOptions.filter(opt => opt.value)"
                placeholder="選擇優先級"
              />
            </div>
            <div class="form-row">
              <label>通知類型</label>
              <BaseSelect
                v-model="createForm.notificationType"
                :options="typeOptions"
                placeholder="選擇類型"
              />
            </div>
          </div>
        </div>

        <!-- 圖片附件 -->
        <div class="form-section">
          <h4>圖片附件</h4>
          <div class="image-upload-area">
            <!-- 圖片預覽 -->
            <div v-if="createForm.imageFileId" class="image-preview">
              <img 
                :src="getImagePreviewUrl(createForm.imageFileId)" 
                alt="通知圖片"
                class="preview-image"
              />
              <div class="image-actions">
                <BaseButton 
                  variant="danger" 
                  size="sm"
                  @click="removeImage"
                >
                  移除圖片
                </BaseButton>
              </div>
            </div>
            
            <!-- 上傳區域 -->
            <div v-else class="upload-dropzone" @click="triggerImageUpload">
              <input 
                ref="imageInput"
                type="file" 
                accept="image/*"
                @change="handleImageUpload"
                style="display: none;"
              />
              <div class="upload-content">
                <div class="upload-icon">📸</div>
                <p class="upload-text">點擊上傳圖片</p>
                <p class="upload-hint">支援 JPG, PNG, GIF 格式，最大 5MB</p>
              </div>
            </div>
            
            <!-- 上傳進度 -->
            <div v-if="uploadProgress > 0 && uploadProgress < 100" class="upload-progress">
              <div class="progress-bar">
                <div 
                  class="progress-fill" 
                  :style="{ width: uploadProgress + '%' }"
                ></div>
              </div>
              <span class="progress-text">{{ uploadProgress }}%</span>
            </div>
          </div>
        </div>

        <!-- 目標用戶 -->
        <div class="form-section">
          <h4>目標用戶</h4>
          <div class="form-row">
            <label>發送對象</label>
            <BaseSelect
              v-model="createForm.targetType"
              :options="targetTypeOptions"
              placeholder="選擇發送對象"
              @change="onTargetTypeChange"
            />
          </div>
          
          <div v-if="createForm.targetType === 'user'" class="form-row">
            <label>目標用戶 ID</label>
            <BaseInput
              v-model="createForm.targetUserIds"
              placeholder="請輸入用戶ID，多個用逗號分隔，例如: 1,2,3"
              :state="createErrors.targetUserIds ? 'error' : 'normal'"
              :message="createErrors.targetUserIds"
            />
          </div>

          <div v-if="createForm.targetType === 'role'" class="form-row">
            <label>目標角色</label>
            <BaseInput
              v-model="createForm.targetRoles"
              placeholder="請輸入角色，多個用逗號分隔，例如: admin,user"
              :state="createErrors.targetRoles ? 'error' : 'normal'"
              :message="createErrors.targetRoles"
            />
          </div>
        </div>

        <!-- 發送方式 -->
        <div class="form-section">
          <h4>發送方式</h4>
          <div class="delivery-options">
            <label class="checkbox-item">
              <input 
                type="checkbox" 
                v-model="createForm.pushWebsocket"
              />
              <span class="checkmark"></span>
              <div class="option-content">
                <span class="option-title">WebSocket 即時推送</span>
                <span class="option-desc">用戶在線時立即收到通知</span>
              </div>
            </label>

            <label class="checkbox-item">
              <input 
                type="checkbox" 
                v-model="createForm.sendEmail"
              />
              <span class="checkmark"></span>
              <div class="option-content">
                <span class="option-title">郵件通知</span>
                <span class="option-desc">發送到用戶註冊郵箱</span>
              </div>
            </label>

            <label class="checkbox-item">
              <input 
                type="checkbox" 
                v-model="createForm.sendSms"
              />
              <span class="checkmark"></span>
              <div class="option-content">
                <span class="option-title">簡訊通知</span>
                <span class="option-desc">發送到用戶手機號碼</span>
              </div>
            </label>

            <label class="checkbox-item">
              <input 
                type="checkbox" 
                v-model="createForm.saveToInbox"
                checked
                disabled
              />
              <span class="checkmark"></span>
              <div class="option-content">
                <span class="option-title">站內信箱</span>
                <span class="option-desc">保存到用戶站內信箱（必選）</span>
              </div>
            </label>
          </div>
        </div>

        <!-- 高級設定 -->
        <div class="form-section">
          <h4>高級設定</h4>
          <div class="form-grid">
            <div class="form-row">
              <label>過期時間</label>
              <BaseInput
                v-model="createForm.expireAt"
                type="datetime-local"
                placeholder="選擇過期時間"
              />
            </div>
            <div class="form-row">
              <label>延遲發送</label>
              <BaseInput
                v-model="createForm.scheduleAt"
                type="datetime-local"
                placeholder="選擇發送時間"
              />
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="secondary" @click="closeCreateModal">
          取消
        </BaseButton>
        <BaseButton 
          variant="primary" 
          @click="createNotification"
          :loading="loading.create"
        >
          發送通知
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 測試通知彈窗 -->
    <BaseModal 
      :open="showTestModal" 
      title="發送測試通知"
      @close="showTestModal = false"
    >
      <div class="test-form">
        <div class="form-row">
          <label>目標用戶 ID *</label>
          <BaseInput
            v-model="testForm.targetUserId"
            placeholder="請輸入測試用戶ID"
            type="number"
          />
        </div>
        <div class="form-row">
          <label>標題</label>
          <BaseInput
            v-model="testForm.title"
            placeholder="測試通知"
          />
        </div>
        <div class="form-row">
          <label>內容</label>
          <BaseInput
            v-model="testForm.content"
            placeholder="這是一條測試通知"
          />
        </div>
      </div>
      <template #footer>
        <BaseButton variant="secondary" @click="showTestModal = false">
          取消
        </BaseButton>
        <BaseButton 
          variant="primary" 
          @click="sendTestNotification"
          :loading="loading.test"
        >
          發送測試
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 提示 -->
    <ToastHost 
      :messages="toastMessages" 
      @close="removeToast"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import axios from 'axios'
import { API_BASE_URL } from '@/config/api.js'

// 導入基礎組件
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import StatCard from '@/components/UI/StatCard.vue'

// 響應式數據
const showCreateModal = ref(false)
const showTestModal = ref(false)
const toastMessages = ref([])
const imageInput = ref(null)
const uploadProgress = ref(0)

// Toast 相關方法
let toastIdCounter = 0
const showToast = (text, type = 'info') => {
  const id = ++toastIdCounter
  toastMessages.value.push({ id, text, type })
  setTimeout(() => removeToast(id), 5000)
}
const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) toastMessages.value.splice(index, 1)
}

// 創建配置好的 axios 實例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 添加 JWT Token 攔截器
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwtToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// 載入狀態
const loading = reactive({
  refresh: false,
  create: false,
  test: false,
  retry: false,
  expired: false,
  stats: false
})

// 統計數據
const stats = reactive({
  totalSent: 0,
  totalRead: 0,
  totalFailed: 0,
  readRate: 0,
  todaySent: 0,
  weekSent: 0,
  monthSent: 0
})

// 分類統計
const categoryStats = ref([])

// 創建表單
const createForm = reactive({
  title: '',
  content: '',
  category: 'info',
  priority: 'normal',
  notificationType: 'announcement',
  targetType: 'all',
  targetUserIds: '',
  targetRoles: '',
  
  // ⭐ 推送方式（保持前端原始名稱）
  pushWebsocket: true,
  sendEmail: false,        // 前端用 sendEmail
  sendSms: false,          // 前端用 sendSms
  saveToInbox: true,
  
  // ⭐ 時間設定（保持前端原始名稱）
  expireAt: '',            // 前端用 expireAt
  scheduleAt: '',          // 前端用 scheduleAt
  
  imageFileId: null
})

const createErrors = reactive({
  title: '',
  content: '',
  targetUserIds: '',
  targetRoles: ''
})

// 測試表單
const testForm = reactive({
  targetUserId: '',
  title: '測試通知',
  content: '這是一條測試通知'
})

// 選項數據
const categoryOptions = [
  { label: '系統', value: 'system' },
  { label: '安全', value: 'security' },
  { label: '更新', value: 'update' },
  { label: '提醒', value: 'reminder' },
  { label: '公告', value: 'announcement' },
  { label: '警報', value: 'alert' },
  { label: '資訊', value: 'info' },
  { label: '警告', value: 'warning' }
]

const priorityOptions = [
  { label: '低', value: 'low' },
  { label: '正常', value: 'normal' },
  { label: '高', value: 'high' },
  { label: '緊急', value: 'urgent' }
]

const typeOptions = [
  { label: '系統通知', value: 'system' },
  { label: '安全提醒', value: 'security' },
  { label: '功能更新', value: 'update' },
  { label: '活動提醒', value: 'reminder' },
  { label: '重要公告', value: 'announcement' },
  { label: '緊急警報', value: 'alert' },
  { label: '一般資訊', value: 'info' },
  { label: '操作警告', value: 'warning' },
  { label: '測試通知', value: 'test' }
]

const targetTypeOptions = [
  { label: '全體用戶', value: 'all' },
  { label: '指定用戶', value: 'user' },
  { label: '指定角色', value: 'role' }
]

// API 調用函數
const api = {
  // 創建並發送通知
  // ✅ API 方法添加詳細日誌
async createNotification(data) {
  try {
    console.log('📤 發送通知 API 請求:', {
      url: '/api/notifications',
      method: 'POST',
      data: data
    })
    
    const response = await apiClient.post('/api/notifications', data)
    
    console.log('📥 通知 API 回應:', {
      status: response.status,
      statusText: response.statusText,
      data: response.data
    })
    
    return response.data
  } catch (error) {
    console.error('❌ 創建通知 API 錯誤:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      config: error.config
    })
    throw error
  }
},

  // 上傳圖片文件
  async uploadImage(file) {
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('category', 'notification')
      formData.append('uploadedBy', localStorage.getItem('userId') || '1')
      
      const response = await apiClient.post('/api/files/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        onUploadProgress: (progressEvent) => {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          uploadProgress.value = progress
        }
      })
      return response.data
    } catch (error) {
      console.error('上傳圖片失敗:', error)
      throw error
    }
  },

  // 獲取系統統計
  async getSystemStatistics() {
    try {
      const response = await apiClient.get('/api/notifications/admin/statistics')
      return response.data
    } catch (error) {
      console.error('獲取系統統計失敗:', error)
      throw error
    }
  },

  // 重試失敗通知
  async retryFailedNotifications() {
    try {
      const response = await apiClient.post('/api/notifications/admin/retry-failed')
      return response.data
    } catch (error) {
      console.error('重試失敗通知失敗:', error)
      throw error
    }
  },

  // 處理過期通知
  async handleExpiredNotifications() {
    try {
      const response = await apiClient.post('/api/notifications/admin/handle-expired')
      return response.data
    } catch (error) {
      console.error('處理過期通知失敗:', error)
      throw error
    }
  },

  // 發送測試通知
  async sendTestNotification(data) {
    try {
      const response = await apiClient.post('/api/notifications/admin/test', null, { params: data })
      return response.data
    } catch (error) {
      console.error('發送測試通知失敗:', error)
      throw error
    }
  },

  // 獲取通知分類
  async getNotificationCategories() {
    try {
      const response = await apiClient.get('/api/notifications/categories')
      return response.data
    } catch (error) {
      console.error('獲取通知分類失敗:', error)
      throw error
    }
  }
}

// 業務邏輯方法
const loadStatistics = async () => {
  loading.stats = true
  try {
    const result = await api.getSystemStatistics()
    if (result.success) {
      Object.assign(stats, result.data)
      generateCategoryStats()
    }
  } catch (error) {
    showToast('載入統計數據失敗: ' + error.message, 'error')
  } finally {
    loading.stats = false
  }
}

const generateCategoryStats = () => {
  // 模擬分類統計數據，實際應從後端獲取
  const categories = [
    { name: 'system', label: '系統', count: 150 },
    { name: 'security', label: '安全', count: 89 },
    { name: 'announcement', label: '公告', count: 234 },
    { name: 'update', label: '更新', count: 67 },
    { name: 'reminder', label: '提醒', count: 123 },
    { name: 'alert', label: '警報', count: 45 }
  ]
  
  const total = categories.reduce((sum, cat) => sum + cat.count, 0)
  categoryStats.value = categories.map(cat => ({
    ...cat,
    percentage: total > 0 ? Math.round((cat.count / total) * 100) : 0
  }))
}

const refreshData = async () => {
  loading.refresh = true
  try {
    await loadStatistics()
    showToast('資料重新整理成功', 'success')
  } catch (error) {
    showToast('重新整理失敗', 'error')
  } finally {
    loading.refresh = false
  }
}

// 圖片處理方法
const triggerImageUpload = () => {
  if (imageInput.value) {
    imageInput.value.click()
  }
}

const handleImageUpload = async (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  // 檢查文件類型
  if (!file.type.startsWith('image/')) {
    showToast('請選擇圖片文件', 'error')
    return
  }
  
  // 檢查文件大小 (5MB)
  if (file.size > 5 * 1024 * 1024) {
    showToast('圖片大小不能超過 5MB', 'error')
    return
  }
  
  try {
    uploadProgress.value = 0
    const result = await api.uploadImage(file)
    
    if (result.message === '文件上傳成功') {
      createForm.imageFileId = result.data.fileId
      uploadProgress.value = 100
      showToast('圖片上傳成功', 'success')
      
      // 重置進度條
      setTimeout(() => {
        uploadProgress.value = 0
      }, 1000)
    } else {
      showToast('圖片上傳失敗: ' + result.message, 'error')
      uploadProgress.value = 0
    }
  } catch (error) {
    showToast('圖片上傳失敗: ' + error.message, 'error')
    uploadProgress.value = 0
  }
  
  // 清除文件輸入框
  event.target.value = ''
}

const removeImage = () => {
  createForm.imageFileId = null
}

const getImagePreviewUrl = (fileId) => {
  if (!fileId) return ''
  return `${API_BASE_URL}/api/files/${fileId}/preview?userId=${localStorage.getItem('userId') || '1'}`
}

// 表單處理方法
const validateCreateForm = () => {
  // 重置錯誤
  Object.keys(createErrors).forEach(key => {
    createErrors[key] = ''
  })
  
  let isValid = true
  
  if (!createForm.title.trim()) {
    createErrors.title = '標題不能為空'
    isValid = false
  }
  
  if (!createForm.content.trim()) {
    createErrors.content = '內容不能為空'
    isValid = false
  }
  
  if (createForm.targetType === 'user' && !createForm.targetUserIds.trim()) {
    createErrors.targetUserIds = '請輸入目標用戶ID'
    isValid = false
  }
  
  if (createForm.targetType === 'role' && !createForm.targetRoles.trim()) {
    createErrors.targetRoles = '請輸入目標角色'
    isValid = false
  }
  
  // 至少選擇一種發送方式
  if (!createForm.pushWebsocket && !createForm.sendEmail && !createForm.sendSms) {
    showToast('請至少選擇一種發送方式', 'warning')
    isValid = false
  }
  
  return isValid
}

const onTargetTypeChange = () => {
  // 清除目標用戶相關錯誤
  createErrors.targetUserIds = ''
  createErrors.targetRoles = ''
}

const createNotification = async () => {
  if (!validateCreateForm()) return
  
  loading.create = true
  try {
    // ✅ 獲取當前用戶資訊
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
    const userId = userInfo.userId || userInfo.id
    const userName = userInfo.name || userInfo.username
    
    const requestData = {
      title: createForm.title.trim(),
      content: createForm.content.trim(),
      notificationType: createForm.notificationType,
      category: createForm.category,
      priority: createForm.priority,
      
      // ⭐ 發送者資訊
      senderId: userId,
      senderName: userName,
      createdBy: userId,
      
      // ⭐ 目標設定
      targetType: createForm.targetType,
      
      // ⭐ 推送方式（配合後端 DTO 名稱）
      pushWebsocket: createForm.pushWebsocket,
      pushEmail: createForm.sendEmail,        // sendEmail -> pushEmail
      pushSms: createForm.sendSms,            // sendSms -> pushSms
      pushBrowser: true,                      // 新增：瀏覽器推送
      pushMobile: false,                      // 新增：手機推送
      
      // ⭐ 其他必要欄位
      actionRequired: false,
      relatedTable: null,
      relatedId: null,
      actionUrl: null,
      templateId: null,
      extraData: null
    }
    
    // ⭐ 目標用戶處理
    if (createForm.targetType === 'user' && createForm.targetUserIds) {
      requestData.targetUserIds = createForm.targetUserIds
        .split(',')
        .map(id => parseInt(id.trim()))
        .filter(id => !isNaN(id) && id > 0)
    }
    
    if (createForm.targetType === 'role' && createForm.targetRoles) {
      requestData.targetRoles = createForm.targetRoles
        .split(',')
        .map(role => role.trim())
        .filter(role => role.length > 0)
    }
    
    // ⭐ 圖片文件ID（配合後端 DTO）
    if (createForm.imageFileId) {
      requestData.imageFileId = parseInt(createForm.imageFileId)  // 確保為數字
    }
    
    // ⭐ 時間設定（配合後端 DTO）
    if (createForm.expireAt) {
      requestData.expiresAt = new Date(createForm.expireAt).toISOString()  // expireAt -> expiresAt
    }
    
    if (createForm.scheduleAt) {
      requestData.scheduledAt = new Date(createForm.scheduleAt).toISOString()  // scheduleAt -> scheduledAt
    }
    
    console.log('🚀 發送通知請求參數:', requestData)
    
    const result = await api.createNotification(requestData)
    
    console.log('✅ 通知發送結果:', result)
    
    // ⭐ 更靈活的成功判斷
    if ( result.message === '通知創建成功') {
      showToast('通知發送成功', 'success')
      closeCreateModal()
      refreshData()
    } else {
      const errorMsg = result?.message || result?.error || '發送失敗'
      showToast('發送失敗: ' + errorMsg, 'error')
    }
  } catch (error) {
    console.error('❌ 發送通知異常:', error)
    
    let errorMessage = '發送失敗'
    if (error.response?.data?.message) {
      errorMessage += ': ' + error.response.data.message
    } else if (error.response?.data?.error) {
      errorMessage += ': ' + error.response.data.error
    } else if (error.message) {
      errorMessage += ': ' + error.message
    }
    
    showToast(errorMessage, 'error')
  } finally {
    loading.create = false
  }
}

const closeCreateModal = () => {
  showCreateModal.value = false
  
  // ✅ 重置表單（更新所有欄位）
  Object.assign(createForm, {
    title: '',
    content: '',
    category: 'info',
    priority: 'normal',
    notificationType: 'announcement',
    targetType: 'all',
    targetUserIds: '',
    targetRoles: '',
    
    // ⭐ 推送方式重置
    pushWebsocket: true,
    sendEmail: false,        // 保持前端名稱
    sendSms: false,          // 保持前端名稱
    saveToInbox: true,
    
    // ⭐ 時間設定重置
    expireAt: '',            // 保持前端名稱
    scheduleAt: '',          // 保持前端名稱
    
    imageFileId: null
  })
  
  // 重置錯誤
  Object.keys(createErrors).forEach(key => {
    createErrors[key] = ''
  })
  
  // 重置上傳進度
  uploadProgress.value = 0
  
  // ✅ 清除文件輸入框
  if (imageInput.value) {
    imageInput.value.value = ''
  }
}

// 系統管理方法
const retryFailedNotifications = async () => {
  loading.retry = true
  try {
    const result = await api.retryFailedNotifications()
    if (result.success) {
      showToast('重試任務已啟動', 'success')
      setTimeout(() => refreshData(), 2000) // 2秒後重新整理數據
    }
  } catch (error) {
    showToast('重試失敗: ' + error.message, 'error')
  } finally {
    loading.retry = false
  }
}

const handleExpiredNotifications = async () => {
  loading.expired = true
  try {
    const result = await api.handleExpiredNotifications()
    if (result.success) {
      showToast('過期通知處理完成', 'success')
      refreshData()
    }
  } catch (error) {
    showToast('處理失敗: ' + error.message, 'error')
  } finally {
    loading.expired = false
  }
}

const sendTestNotification = async () => {
  if (!testForm.targetUserId) {
    showToast('請輸入目標用戶ID', 'warning')
    return
  }
  
  loading.test = true
  try {
    const result = await api.sendTestNotification({
      targetUserId: parseInt(testForm.targetUserId),
      title: testForm.title,
      content: testForm.content
    })
    
    if (result.success) {
      showToast('測試通知發送成功', 'success')
      showTestModal.value = false
    }
  } catch (error) {
    showToast('測試通知發送失敗: ' + error.message, 'error')
  } finally {
    loading.test = false
  }
}

// 生命周期
onMounted(() => {
  refreshData()
})
</script>

<style scoped>
.notification-admin-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
}

/* 統計卡片網格 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

/* 快速操作 */
.quick-actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

/* 分類統計 */
.category-stats {
  display: grid;
  gap: 16px;
}

.category-item {
  background: #f8fafc;
  padding: 16px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.category-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.category-name {
  font-weight: 600;
  color: #374151;
}

.category-count {
  font-weight: 700;
  color: #1f2937;
}

.category-bar {
  height: 8px;
  background: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
}

.category-progress {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.category-progress.system { background: #6b7280; }
.category-progress.security { background: #dc2626; }
.category-progress.announcement { background: #059669; }
.category-progress.update { background: #2563eb; }
.category-progress.reminder { background: #d97706; }
.category-progress.alert { background: #dc2626; }

/* 創建表單 */
.create-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-height: none;
  width: 800px;
  padding-right: 8px;
}

.form-section {
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 20px;
}

.form-section:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.form-section h4 {
  margin: 0 0 16px 0;
  color: #374151;
  font-size: 16px;
  font-weight: 600;
  padding-bottom: 8px;
  border-bottom: 2px solid #e5e7eb;
}

.form-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.form-row label {
  font-weight: 600;
  color: #374151;
  font-size: 14px;
}

.content-textarea {
  min-height: 120px;
  padding: 12px 16px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  font-family: inherit;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
  resize: vertical;
}

.content-textarea:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.content-textarea.error {
  border-color: #ef4444;
}

.error-message {
  font-size: 0.875rem;
  color: #ef4444;
  margin-top: 4px;
}

/* 發送方式選項 */
.delivery-options {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.checkbox-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: #f8fafc;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.checkbox-item:hover {
  background: #f1f5f9;
  border-color: #d1d5db;
}

.checkbox-item input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin: 0;
  cursor: pointer;
}

.checkbox-item:has(input:disabled) {
  opacity: 0.7;
  cursor: not-allowed;
}


/* .checkmark {
  width: 18px;
  height: 18px;
  border: 2px solid #d1d5db;
  border-radius: 4px;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
} */

.option-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.option-title {
  font-weight: 600;
  color: #374151;
  font-size: 14px;
}

.option-desc {
  font-size: 12px;
  color: #6b7280;
  line-height: 1.4;
}

/* 圖片上傳區域 */
.image-upload-area {
  width: 100%;
}

.upload-dropzone {
  border: 2px dashed #d1d5db;
  border-radius: 12px;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  background: #f9fafb;
}

.upload-dropzone:hover {
  border-color: #3b82f6;
  background: #f0f9ff;
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.upload-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.upload-text {
  font-weight: 600;
  color: #374151;
  margin: 0;
  font-size: 16px;
}

.upload-hint {
  font-size: 14px;
  color: #6b7280;
  margin: 0;
}

/* 圖片預覽 */
.image-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  background: white;
}

.preview-image {
  max-width: 100%;
  max-height: 200px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  object-fit: contain;
}

.image-actions {
  display: flex;
  gap: 12px;
}

/* 上傳進度 */
.upload-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 16px;
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: #e5e7eb;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #1d4ed8);
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 12px;
  font-weight: 600;
  color: #3b82f6;
  min-width: 35px;
}

/* 測試表單 */
.test-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .notification-admin-page {
    padding: 16px;
  }

  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
  }

  .form-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .quick-actions-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .delivery-options {
    gap: 12px;
  }

  .checkbox-item {
    padding: 12px;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .upload-dropzone {
    padding: 30px 16px;
  }

  .upload-icon {
    font-size: 28px;
  }

  .preview-image {
    max-height: 150px;
  }
}

@media (max-width: 480px) {
  .notification-admin-page {
    padding: 12px;
  }

  .stats-grid {
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }

  .create-form {
    gap: 16px;
  }

  .form-section {
    padding-bottom: 16px;
  }

  .form-section h4 {
    font-size: 14px;
    margin-bottom: 12px;
  }

  .upload-dropzone {
    padding: 20px 12px;
  }

  .upload-text {
    font-size: 14px;
  }

  .upload-hint {
    font-size: 12px;
  }

  .option-title {
    font-size: 13px;
  }

  .option-desc {
    font-size: 11px;
  }
}

</style>