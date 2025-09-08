<template>
  <div class="notification-chat-bridge">
    <!-- 觸發按鈕 -->
    <BaseButton 
      v-if="!showForm"
      variant="primary" 
      :disabled="loading || !canSendToChat"
      @click="openChatForm"
      class="trigger-btn"
    >
      <svg class="btn-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
      </svg>
      發送到聊天室
      <span v-if="unreadCount > 0" class="unread-badge">{{ unreadCount }}</span>
    </BaseButton>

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

    <!-- 發送表單 -->
    <BaseModal 
      :open="showForm" 
      title="📢 發送通知到聊天室"
      @close="closeChatForm"
      class="chat-bridge-modal"
    >
      <div class="form-content">
        <!-- 載入狀態 -->
        <div v-if="loading" class="loading-section">
          <div class="loading-content">
            <div class="loading-spinner"></div>
            <p>{{ loadingMessage }}</p>
          </div>
        </div>

        <!-- 表單內容 -->
        <div v-else class="form-section">
          <!-- 未讀用戶統計 -->
          <div class="unread-stats">
            <div class="stats-card">
              <div class="stats-icon">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div class="stats-content">
                <h4>未讀用戶</h4>
                <p class="stats-number">{{ unreadUsers.length }} 人</p>
                <p class="stats-desc">將被加入聊天室</p>
              </div>
            </div>
          </div>

          <!-- 聊天室設置 -->
          <div class="form-group">
            <label class="form-label">聊天室名稱</label>
            <BaseInput
              v-model="chatRoomName"
              placeholder="請輸入聊天室名稱（例如：重要通知討論室）"
              class="form-input"
            />
          </div>

          <!-- 消息內容 -->
          <div class="form-group">
            <label class="form-label">消息內容</label>
            <textarea
              v-model="customMessage"
              placeholder="請輸入要發送的消息內容..."
              rows="4"
              class="form-textarea"
            />
          </div>

          <!-- 預設消息模板 -->
          <div class="message-templates">
            <label class="form-label">快速模板</label>
            <div class="template-buttons">
              <button 
                v-for="template in messageTemplates" 
                :key="template.id"
                @click="useTemplate(template)"
                class="template-btn"
              >
                {{ template.name }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作按鈕 -->
      <template #footer>
        <div class="modal-actions">
          <BaseButton 
            variant="secondary" 
            @click="closeChatForm"
            :disabled="executing"
          >
            取消
          </BaseButton>
          <BaseButton 
            variant="primary" 
            @click="executeRoomCreation"
            :loading="executing"
            :disabled="!canExecute || executing"
          >
            {{ executing ? '執行中...' : '創建聊天室並發送' }}
          </BaseButton>
        </div>
      </template>
    </BaseModal>

    <!-- Toast 消息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import ToastHost from '@/components/base/ToastHost.vue'

// Props 定義
const props = defineProps({
  noticeId: {
    type: [Number, String],
    required: true
  },
  noticeTitle: {
    type: String,
    default: ''
  },
  autoFetch: {
    type: Boolean,
    default: true
  }
})

// Emits 定義
const emit = defineEmits(['success', 'error', 'progress'])

const router = useRouter()

// 狀態管理
const showForm = ref(false)
const loading = ref(false)
const executing = ref(false)
const loadingMessage = ref('')
const unreadUsers = ref([])
const chatRoomName = ref('')
const customMessage = ref('')

// JWT相關
const showJWTError = ref(false)
const jwtErrorMessage = ref('')

// Toast消息
const toastMessages = ref([])
const toastId = ref(0)

// 消息模板
const messageTemplates = ref([
  {
    id: 1,
    name: '緊急通知',
    content: '📢 重要通知：請大家注意查看最新發布的通知內容，如有疑問請在此聊天室討論。'
  },
  {
    id: 2,
    name: '作業提醒',
    content: '📝 作業提醒：請同學們注意作業截止時間，有任何問題可以在這裡提問。'
  },
  {
    id: 3,
    name: '課程討論',
    content: '💬 課程討論：歡迎大家在這個聊天室討論相關課程內容和問題。'
  },
  {
    id: 4,
    name: '自定義',
    content: ''
  }
])

// 計算屬性
const unreadCount = computed(() => unreadUsers.value.length)
const canSendToChat = computed(() => unreadCount.value > 0)
const canExecute = computed(() => {
  return chatRoomName.value.trim() && 
         customMessage.value.trim() && 
         unreadUsers.value.length > 0
})

// JWT工具函數
const getRawToken = () => localStorage.getItem('jwtToken')

const safeJWTValidation = (token) => {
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

  try {
    const decodeJWTPart = (str) => {
      let padded = str
      while (padded.length % 4 !== 0) {
        padded += '='
      }
      padded = padded.replace(/-/g, '+').replace(/_/g, '/')
      return atob(padded)
    }

    const payload = JSON.parse(decodeJWTPart(parts[1]))
    
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      return { valid: false, error: 'Token已過期', expired: true }
    }

    return { valid: true, token: token }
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

const authenticatedRequest = async (url, options = {}) => {
  const token = getJwtToken()
  
  if (!token) {
    throw new Error('No valid JWT token available')
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...options.headers
  }

  try {
    const response = await axios({
      url,
      method: options.method || 'GET',
      headers,
      data: options.data,
      ...options
    })

    return response
  } catch (error) {
    if (error.response?.status === 401) {
      showJWTErrorDialog('認證失敗', '伺服器返回401未授權錯誤，可能token已過期或無效')
      clearJwtToken()
      router.push('/login')
      throw new Error('Authentication failed - 401 Unauthorized')
    }
    throw error
  }
}

// JWT錯誤處理
const showJWTErrorDialog = (message, details) => {
  jwtErrorMessage.value = message
  showJWTError.value = true
}

const dismissJWTError = () => {
  showJWTError.value = false
  jwtErrorMessage.value = ''
}

const fixJWTAndRelogin = () => {
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
  localStorage.removeItem('refreshToken')
  dismissJWTError()
  router.push('/login')
}

// 獲取未讀用戶
const fetchUnreadUsers = async () => {
  try {
    loading.value = true
    loadingMessage.value = '獲取未讀用戶列表...'

    const response = await authenticatedRequest(
      `http://localhost:8080/EAMS/api/notices/${props.noticeId}/unread-users`
    )

    const result = response.data
    if (result.success) {
      unreadUsers.value = result.data || []
      
      // 自動設置聊天室名稱
      if (!chatRoomName.value && props.noticeTitle) {
        chatRoomName.value = `${props.noticeTitle} - 討論室`
      }
      
      console.log('✅ 成功獲取未讀用戶:', unreadUsers.value.length, '人')
    } else {
      throw new Error(result.message || '獲取未讀用戶失敗')
    }
  } catch (error) {
    console.error('❌ 獲取未讀用戶失敗:', error)
    showToast('獲取未讀用戶失敗：' + error.message, 'error')
    emit('error', error.message)
  } finally {
    loading.value = false
    loadingMessage.value = ''
  }
}

// 打開聊天表單
const openChatForm = async () => {
  showForm.value = true
  
  if (unreadUsers.value.length === 0) {
    await fetchUnreadUsers()
  }
}

// 關閉聊天表單
const closeChatForm = () => {
  if (executing.value) {
    if (!confirm('正在執行中，確定要取消嗎？')) {
      return
    }
  }
  
  showForm.value = false
}

// 使用消息模板
const useTemplate = (template) => {
  if (template.id === 4) {
    // 自定義模板，清空內容
    customMessage.value = ''
  } else {
    customMessage.value = template.content
  }
}

// 執行聊天室創建流程 - 簡化版本
const executeRoomCreation = async () => {
  try {
    executing.value = true
    loadingMessage.value = '正在創建聊天室...'

    let createdRoomId
    let sentMessageId

    // 步驟1: 獲取未讀用戶（如果還沒有）
    if (unreadUsers.value.length === 0) {
      loadingMessage.value = '獲取未讀用戶...'
      await fetchUnreadUsers()
    }

    // 步驟2: 創建聊天室
    loadingMessage.value = '創建聊天室...'
    const roomResponse = await authenticatedRequest('http://localhost:8080/EAMS/api/chat/rooms', {
      method: 'POST',
      data: {
        name: chatRoomName.value.trim(),
        type: 'group',
        description: `由通知系統自動創建 - ${props.noticeTitle}`,
        maxMembers: Math.max(50, unreadUsers.value.length + 10)
      }
    })

    if (!roomResponse.data.success) {
      throw new Error(roomResponse.data.message || '創建聊天室失敗')
    }

    createdRoomId = roomResponse.data.data.id
    console.log('✅ 聊天室創建成功，ID:', createdRoomId)

    // 步驟3: 批量邀請用戶
    loadingMessage.value = '邀請用戶加入...'
    const userIds = unreadUsers.value.map(user => user.userId)
    
    // 自動加入創建者
    const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
    if (userInfo.id && !userIds.includes(userInfo.id)) {
      userIds.push(userInfo.id)
    }

    const inviteResponse = await authenticatedRequest(
      `http://localhost:8080/EAMS/api/chat/rooms/${createdRoomId}/invite/batch`,
      {
        method: 'POST',
        data: userIds
      }
    )

    if (!inviteResponse.data.success) {
      throw new Error(inviteResponse.data.message || '邀請用戶失敗')
    }

    console.log('✅ 用戶邀請成功:', inviteResponse.data.successCount, '人')

    // 步驟4: 發送消息
    loadingMessage.value = '發送消息...'
    const messageResponse = await authenticatedRequest('http://localhost:8080/EAMS/api/chat/messages', {
      method: 'POST',
      data: {
        roomId: createdRoomId,
        content: customMessage.value.trim(),
        messageType: 'text'
      }
    })

    if (!messageResponse.data.success) {
      throw new Error(messageResponse.data.message || '發送消息失敗')
    }

    sentMessageId = messageResponse.data.data.id
    console.log('✅ 消息發送成功，ID:', sentMessageId)

    // 全部完成
    showToast('🎉 聊天室創建成功！已通知相關用戶', 'success')
    emit('success', { roomId: createdRoomId, messageId: sentMessageId })

    // 延遲關閉
    setTimeout(() => {
      closeChatForm()
    }, 1500)

  } catch (error) {
    console.error('❌ 執行失敗:', error)
    showToast('執行失敗：' + error.message, 'error')
    emit('error', error.message)
  } finally {
    executing.value = false
    loadingMessage.value = ''
  }
}

// Toast消息處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 組件掛載時初始化
onMounted(async () => {
  if (props.autoFetch) {
    await fetchUnreadUsers()
  }
})

// 暴露給父組件的方法
defineExpose({
  fetchUnreadUsers,
  openChatForm,
  unreadCount: computed(() => unreadCount.value)
})
</script>

<style scoped>
/* 組件主容器 */
.notification-chat-bridge {
  display: inline-block;
}

/* 觸發按鈕 */
.trigger-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
}

.btn-icon {
  width: 16px;
  height: 16px;
}

.unread-badge {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 10px;
  font-weight: bold;
  min-width: 18px;
  text-align: center;
}

/* JWT錯誤彈窗 */
.jwt-error-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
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

/* 模態框樣式 */
.chat-bridge-modal :deep(.modal-content) {
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
}

/* 載入狀態 */
.loading-section {
  padding: 40px 20px;
  text-align: center;
}

.loading-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  color: #6b7280;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top: 3px solid #3853a5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

/* 表單內容 */
.form-content {
  max-height: 70vh;
  overflow-y: auto;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

/* 未讀用戶統計 */
.unread-stats {
  margin-bottom: 24px;
}

.stats-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: linear-gradient(135deg, #eff6ff, #e0f2fe);
  border-radius: 12px;
  border: 2px solid #bae6fd;
}

.stats-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
}

.stats-icon svg {
  width: 24px;
  height: 24px;
}

.stats-content h4 {
  margin: 0 0 4px 0;
  font-size: 16px;
  font-weight: 600;
  color: #0c4a6e;
}

.stats-number {
  margin: 0 0 4px 0;
  font-size: 24px;
  font-weight: bold;
  color: #1d4ed8;
}

.stats-desc {
  margin: 0;
  font-size: 14px;
  color: #0f766e;
}

/* 表單組件 */
.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-weight: 600;
  color: #374151;
  font-size: 14px;
}

.form-input,
.form-textarea {
  padding: 12px;
  border: 2px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-textarea {
  resize: vertical;
  min-height: 100px;
  line-height: 1.5;
  font-family: inherit;
}

/* 消息模板 */
.message-templates {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.template-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.template-btn {
  padding: 8px 16px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
}

.template-btn:hover {
  background: #e5e7eb;
  border-color: #9ca3af;
}

/* 底部操作按鈕 */
.modal-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  padding: 0;
}

/* 動畫 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 響應式設計 */
@media (max-width: 768px) {
  .chat-bridge-modal :deep(.modal-content) {
    width: 95%;
    max-height: 95vh;
    margin: 0;
  }
  
  .stats-card {
    flex-direction: column;
    text-align: center;
  }
  
  .template-buttons {
    justify-content: center;
  }
  
  .modal-actions {
    flex-direction: column-reverse;
    gap: 8px;
  }
  
  .modal-actions button {
    width: 100%;
    justify-content: center;
  }
}
</style>