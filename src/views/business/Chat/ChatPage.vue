<!-- 完整修改版 ChatPage.vue - 支持WebSocket文件消息 -->
<template>
  <div class="chat-container">
    <!-- 左側聊天室列表 -->
    <ChatSidebar 
      :rooms="rooms"
      :selected-room="selectedRoom"
      :user-role="userRole"
      @room-selected="handleRoomSelected"
      @rooms-updated="fetchRooms"
    />

    <!-- 右側聊天內容區 -->
    <ChatContent
      :selected-room="selectedRoom"
      :messages="messages"
      :loading="loading"
      :current-user-id="currentUserId"
      :room-members="roomMembers"
      :current-user-name="currentUserName"
      @message-sent="handleSendMessage"
      @room-members-updated="fetchRoomMembers"
      ref="chatContentRef"
    />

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

    <!-- WebSocket 連接狀態提示 -->
    <div v-if="showConnectionStatus" class="connection-status-toast" :class="connectionStatus">
      <div class="toast-content">
        <svg v-if="connectionStatus === 'connecting'" class="status-icon spinning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <svg v-else-if="connectionStatus === 'connected'" class="status-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
        </svg>
        <svg v-else-if="connectionStatus === 'error'" class="status-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        </svg>
        
        <span class="status-text">{{ getConnectionStatusText() }}</span>
        
        <button v-if="connectionStatus === 'error'" @click="handleReconnect" class="reconnect-btn">
          重新連接
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, provide, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import ChatSidebar from './components/ChatSidebar.vue'
import ChatContent from './components/ChatContent.vue'
import { useWebSocket } from './composables/useWebSocket'
import { API_BASE_URL } from '@/config/api.js'

const router = useRouter()

// 基本狀態
const loading = ref(false)
const currentUserId = ref(null)
const currentUserName = ref('')
const userRole = ref('')
const selectedRoom = ref(null)
const messages = ref([])
const rooms = ref([])
const roomMembers = ref([])

// JWT錯誤相關
const showJWTError = ref(false)
const jwtErrorMessage = ref('')

// WebSocket 連接狀態提示
const showConnectionStatus = ref(false)
const statusToastTimeout = ref(null)

// 組件引用
const chatContentRef = ref()

// WebSocket 整合
const {
  isConnected,
  connectionStatus,
  connect,
  disconnect,
  reconnect,
  sendMessage: sendWebSocketMessage,
  broadcastFileMessage, // 🔥 新增：文件消息廣播方法
  subscribeToRoom,
  unsubscribeFromRoom,
  onMessageReceived,
  onUserStatusChanged,
  onError,
  onConnected,
  onDisconnected,
  getConnectionInfo
} = useWebSocket()

// 提供 WebSocket 實例給子組件
provide('webSocket', {
  isConnected,
  connectionStatus,
  sendMessage: sendWebSocketMessage,
  broadcastFileMessage, // 🔥 提供文件廣播方法
  subscribeToRoom,
  unsubscribeFromRoom,
  onMessageReceived,
  onUserStatusChanged,
  getConnectionInfo
})

// JWT工具函數
const getJwtToken = () => {
  const token = localStorage.getItem('jwtToken')
  if (!token) return null
  
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')))
    
    if (payload.exp && Date.now() >= payload.exp * 1000) {
      clearJwtToken()
      return null
    }
    
    return token
  } catch (error) {
    console.warn('JWT Token 無效:', error)
    clearJwtToken()
    return null
  }
}

const clearJwtToken = () => {
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
}

const isAuthenticated = () => {
  return !!getJwtToken()
}

// 改進的fetch函數
const authenticatedFetch = async (url, options = {}) => {
  const token = getJwtToken()
  
  if (!token) {
    throw new Error('No valid JWT token available')
  }

  const fullUrl = `${API_BASE_URL}${url}`
   
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
    ...options.headers
  }

  try {
    const response = await fetch(fullUrl, {
      ...options,
      headers
    })

    if (response.status === 401) {
      showJWTErrorDialog('認證失敗', '服務器返回401未授權錯誤，可能token已過期或無效')
      clearJwtToken()
      router.push('/login')
      throw new Error('Authentication failed - 401 Unauthorized')
    }

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`HTTP Error: ${response.status} - ${errorText}`)
    }

    return response

  } catch (error) {
    console.error('請求失敗:', error)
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

// 改進的用戶會話獲取
const fetchUserSession = async () => {
  try {
    if (!isAuthenticated()) {
      router.push('/login')
      return
    }

    const cachedUserInfo = localStorage.getItem('userInfo')
    if (cachedUserInfo) {
      try {
        const userInfo = JSON.parse(cachedUserInfo)
        currentUserId.value = userInfo.id
        currentUserName.value = userInfo.name || userInfo.username || '用戶'
        userRole.value = userInfo.role || ''
        return userInfo
      } catch (e) {
        localStorage.removeItem('userInfo')
      }
    }

    const token = getJwtToken()
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
        const userInfo = {
          id: payload.userId || payload.sub || payload.id,
          name: payload.name || payload.username || '用戶',
          role: payload.role || (payload.authorities && payload.authorities[0]) || 'user'
        }
        
        if (userInfo.id) {
          currentUserId.value = userInfo.id
          currentUserName.value = userInfo.name
          userRole.value = userInfo.role
          localStorage.setItem('userInfo', JSON.stringify(userInfo))
          return userInfo
        }
      } catch (e) {
        // 忽略解析錯誤，繼續嘗試API
      }
    }

    const apiEndpoints = [
      '/api/getsession',
      '/api/user/current', 
      '/api/auth/me'
    ]

    for (const endpoint of apiEndpoints) {
      try {
        const response = await authenticatedFetch(endpoint)
        
        if (response.ok) {
          const result = await response.json()
          const sessionData = result.data || result
          
          currentUserId.value = sessionData.id
          currentUserName.value = sessionData.name || sessionData.username || '用戶'
          userRole.value = sessionData.role || ''
          
          localStorage.setItem('userInfo', JSON.stringify(sessionData))
          return sessionData
        }
      } catch (error) {
        continue
      }
    }

    throw new Error('無法獲取用戶會話信息')

  } catch (error) {
    console.error('獲取用戶會話失敗:', error)
    
    if (error.message.includes('Authentication') || error.message.includes('401')) {
      showJWTErrorDialog('用戶會話獲取失敗')
      clearJwtToken()
      router.push('/login')
    }
    
    throw error
  }
}

// API調用方法
const fetchRooms = async () => {
  try {
    const response = await authenticatedFetch('/api/chat/rooms')
    
    if (response.ok) {
      const result = await response.json()
      if (result.success) {
        rooms.value = result.data || []
        
        if (selectedRoom.value) {
          await refreshCurrentRoomData()
        }
      }
    }
  } catch (error) {
    console.error('獲取聊天室列表失敗:', error)
  }
}

const refreshCurrentRoomData = async () => {
  if (!selectedRoom.value) return
  
  try {
    const updatedRoom = rooms.value.find(room => room.id === selectedRoom.value.id)
    if (updatedRoom) {
      selectedRoom.value = { ...selectedRoom.value, ...updatedRoom }
    }
  } catch (error) {
    console.error('刷新房間數據失敗:', error)
  }
}

const fetchRoomMembers = async () => {
  if (!selectedRoom.value) return
  
  try {
    const response = await authenticatedFetch(`/api/chat/rooms/${selectedRoom.value.id}/members`)
    
    if (response.ok) {
      const result = await response.json()
      if (result.success) {
        roomMembers.value = result.data || []
      }
    }
  } catch (error) {
    console.error('獲取聊天室成員失敗:', error)
  }
}

const fetchMessages = async (roomId) => {
  loading.value = true
  try {
    const response = await authenticatedFetch(`/api/chat/messages/room/${roomId}?page=0&size=50`)
    
    if (response.ok) {
      const result = await response.json()
      if (result.success) {
        messages.value = await processMessages(result.messages || [])
        
        await nextTick()
        chatContentRef.value?.scrollToBottom()
      }
    }
  } catch (error) {
    console.error('獲取消息失敗:', error)
  } finally {
    loading.value = false
  }
}

// 處理消息，包括文件附件
const processMessages = async (messageList) => {
  const processedMessages = []
  
  for (const message of messageList) {
    if (message.messageType === 'file' && message.id) {
      try {
        const response = await authenticatedFetch(`/api/chat/files/message/${message.id}`)
        if (response.ok) {
          const result = await response.json()
          if (result.success && result.data && result.data.length > 0) {
            message.attachment = result.data[0]
          }
        }
      } catch (error) {
        console.warn('獲取文件附件失敗:', error)
      }
    }
    
    processedMessages.push(message)
  }
  
  return processedMessages
}

const handleRoomSelected = async (room) => {
  if (selectedRoom.value && isConnected.value) {
    unsubscribeFromRoom(selectedRoom.value.id)
  }
  
  selectedRoom.value = room
  await fetchMessages(room.id)
  await fetchRoomMembers()
  
  if (isConnected.value) {
    subscribeToRoom(room.id)
  }
}

// 🔥 修復後的消息發送處理 - 支持文件消息WebSocket廣播
const handleSendMessage = async (messageData) => {
  if (!selectedRoom.value) return

  if (typeof messageData === 'object') {
    
    // 🔥 處理文件上傳完成事件 - 使用WebSocket廣播
    if (messageData.type === 'file-uploaded') {
      console.log('📁 處理文件上傳事件:', messageData)
      
      // 首先將文件消息添加到本地消息列表（臨時狀態）
      const tempFileMessage = {
        ...messageData.fileMessage,
        isTemporary: true
      }
      messages.value.push(tempFileMessage)
      
      // 滾動到底部
      await nextTick()
      chatContentRef.value?.scrollToBottom()
      
      // 🔥 關鍵：使用WebSocket廣播完整的文件消息
      if (isConnected.value) {
        try {
          console.log('📡 使用WebSocket廣播文件消息:', messageData.messageId)
          
          // 使用broadcastFileMessage方法廣播文件消息
          const success = broadcastFileMessage(selectedRoom.value.id, messageData.messageId)
          
          if (success) {
            console.log('✅ 文件消息WebSocket廣播成功')
          } else {
            console.warn('⚠️ 文件消息WebSocket廣播失敗，保持本地消息')
            // 如果廣播失敗，移除臨時狀態
            const messageIndex = messages.value.findIndex(m => m.id === tempFileMessage.id)
            if (messageIndex > -1) {
              messages.value[messageIndex].isTemporary = false
            }
          }
        } catch (error) {
          console.warn('❌ WebSocket 文件消息廣播失敗:', error)
          // 廣播失敗時，保持本地消息但移除臨時狀態
          const messageIndex = messages.value.findIndex(m => m.id === tempFileMessage.id)
          if (messageIndex > -1) {
            messages.value[messageIndex].isTemporary = false
          }
        }
      } else {
        console.warn('⚠️ WebSocket未連接，文件消息僅保存在本地')
        // WebSocket未連接時，移除臨時狀態
        const messageIndex = messages.value.findIndex(m => m.id === tempFileMessage.id)
        if (messageIndex > -1) {
          messages.value[messageIndex].isTemporary = false
        }
      }
      
      return
    }
    
    // 🔥 處理普通文本消息事件
    if (messageData.type === 'text-message') {
      const messageContent = messageData.content
      
      const tempMessage = {
        id: `temp_${Date.now()}`,
        content: messageContent.trim(),
        senderId: currentUserId.value,
        senderName: currentUserName.value || '我',
        roomId: selectedRoom.value.id,
        messageType: 'text',
        createdAt: new Date().toISOString(),
        isTemporary: true
      }

      messages.value.push(tempMessage)
      
      await nextTick()
      chatContentRef.value?.scrollToBottom()

      try {
        if (isConnected.value) {
          sendWebSocketMessage(selectedRoom.value.id, {
            content: messageContent.trim(),
            messageType: 'text'
          })
        } else {
          await sendMessageViaREST(messageContent, tempMessage)
        }
      } catch (error) {
        console.error('WebSocket 發送失敗:', error)
        await sendMessageViaREST(messageContent, tempMessage)
      }
      
      return
    }
  }

  // 兼容舊格式 - 如果直接傳遞字符串
  if (typeof messageData === 'string') {
    const messageContent = messageData.trim()
    if (!messageContent) return

    const tempMessage = {
      id: `temp_${Date.now()}`,
      content: messageContent,
      senderId: currentUserId.value,
      senderName: currentUserName.value || '我',
      roomId: selectedRoom.value.id,
      messageType: 'text',
      createdAt: new Date().toISOString(),
      isTemporary: true
    }

    messages.value.push(tempMessage)
    
    await nextTick()
    chatContentRef.value?.scrollToBottom()

    try {
      if (isConnected.value) {
        sendWebSocketMessage(selectedRoom.value.id, {
          content: messageContent,
          messageType: 'text'
        })
      } else {
        await sendMessageViaREST(messageContent, tempMessage)
      }
    } catch (error) {
      console.error('WebSocket 發送失敗:', error)
      await sendMessageViaREST(messageContent, tempMessage)
    }
  }
}

// REST API 後備方法
const sendMessageViaREST = async (messageContent, tempMessage) => {
  try {
    const response = await authenticatedFetch('/api/chat/messages', {
      method: 'POST',
      body: JSON.stringify({
        roomId: selectedRoom.value.id,
        content: messageContent.trim(),
        messageType: 'text'
      })
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success) {
        if (tempMessage && result.data) {
          const messageIndex = messages.value.findIndex(m => m.id === tempMessage.id)
          if (messageIndex > -1) {
            messages.value[messageIndex] = {
              ...messages.value[messageIndex],
              id: result.data.id,
              isTemporary: false,
              createdAt: result.data.createdAt || tempMessage.createdAt
            }
          }
        }
      }
    }
  } catch (error) {
    console.error('REST API 發送消息失敗:', error)
    
    if (tempMessage) {
      const messageIndex = messages.value.findIndex(m => m.id === tempMessage.id)
      if (messageIndex > -1) {
        messages.value.splice(messageIndex, 1)
      }
    }
  }
}

// 更新在線狀態
const updateOnlineStatus = async (status) => {
  try {
    await authenticatedFetch('/api/chat/online/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `status=${status}`
    })
    
    await fetchRooms()
  } catch (error) {
    console.error('更新在線狀態失敗:', error)
  }
}

// 🔥 WebSocket事件處理 - 增強文件消息支持
const setupWebSocketHandlers = () => {
  onMessageReceived(async (message) => {
    console.log('📨 收到 WebSocket 消息:', message)
    
    if (message.roomId === selectedRoom.value?.id) {
      
      // 🔥 專門處理文件消息
      if (message.messageType === 'file') {
        console.log('📁 收到文件消息:', message)
        
        // 檢查是否已存在（避免重複）
        const existingIndex = messages.value.findIndex(m => {
          // 檢查相同ID
          if (m.id === message.id) return true
          
          // 檢查臨時消息匹配（基於發送者、時間等）
          if (m.isTemporary && 
              m.senderId === message.senderId && 
              m.messageType === 'file' && 
              Math.abs(new Date(m.createdAt) - new Date(message.createdAt || message.timestamp)) < 10000) {
            return true
          }
          
          return false
        })
        
        if (existingIndex > -1) {
          // 更新現有消息（如果是臨時消息）
          if (messages.value[existingIndex].isTemporary) {
            messages.value[existingIndex] = {
              ...message,
              senderName: message.sender || message.senderName || `用戶${message.senderId}`,
              isTemporary: false,
              createdAt: message.createdAt || message.timestamp
            }
            console.log('🔄 更新臨時文件消息為正式消息:', message.id)
          } else {
            console.log('⚠️ 文件消息已存在，跳過:', message.id)
          }
          return
        }
        
        // 添加新的文件消息
        const processedMessage = {
          ...message,
          senderName: message.sender || message.senderName || `用戶${message.senderId}`,
          isTemporary: false,
          createdAt: message.createdAt || message.timestamp
        }
        
        messages.value.push(processedMessage)
        console.log('➕ 添加新文件消息到列表:', message.id)
        
        nextTick(() => {
          chatContentRef.value?.scrollToBottom()
        })
        
        return
      }
      
      // 🔥 過濾系統通知消息
      if (message.messageType === 'system' || 
          (message.content && message.content.includes('NOTIFICATION:'))) {
        console.log('🚫 過濾系統通知訊息:', message.content)
        return
      }
      
      // 🔥 處理普通消息的去重邏輯
      const existingMessageIndex = messages.value.findIndex(m => {
        // 檢查相同 ID
        if (m.id === message.id) return true
        
        // 檢查臨時消息匹配
        if (m.isTemporary && 
            m.senderId === message.senderId && 
            m.content === message.content &&
            m.messageType === message.messageType) {
          return true
        }
        
        return false
      })
      
      if (existingMessageIndex > -1) {
        // 更新臨時消息為正式消息
        if (messages.value[existingMessageIndex].isTemporary) {
          messages.value[existingMessageIndex] = {
            ...message,
            senderName: message.sender || message.senderName,
            isTemporary: false
          }
          console.log('🔄 更新臨時消息為正式消息:', message.id)
        }
        return
      }
      
      // 添加新消息
      messages.value.push({
        ...message,
        senderName: message.senderName || message.sender || `用戶${message.senderId}`,
        isTemporary: false
      })
      
      console.log('➕ 添加新消息到列表:', message.id)
      
      nextTick(() => {
        chatContentRef.value?.scrollToBottom()
      })
    }
  })

  onUserStatusChanged((statusUpdate) => {
    const member = roomMembers.value.find(m => m.memberId === statusUpdate.userId)
    if (member) {
      member.onlineStatus = statusUpdate.status
    }
    
    fetchRooms()
  })

  onError((error) => {
    console.error('WebSocket 錯誤:', error)
    showConnectionStatusToast('error')
  })

  onConnected(() => {
    showConnectionStatusToast('connected')
    
    if (selectedRoom.value) {
      subscribeToRoom(selectedRoom.value.id)
    }
    
    fetchRooms()
  })

  onDisconnected(() => {
    showConnectionStatusToast('disconnected')
  })
}

const showConnectionStatusToast = (status) => {
  showConnectionStatus.value = true
  
  if (statusToastTimeout.value) {
    clearTimeout(statusToastTimeout.value)
  }
  
  if (status !== 'error') {
    statusToastTimeout.value = setTimeout(() => {
      showConnectionStatus.value = false
    }, 3000)
  }
}

const handleReconnect = async () => {
  showConnectionStatus.value = false
  
  if (currentUserId.value && isAuthenticated()) {
    await reconnect()
  } else {
    try {
      await fetchUserSession()
      if (currentUserId.value) {
        await connect(currentUserId.value, userRole.value)
      }
    } catch (error) {
      console.error('重新連接失敗:', error)
    }
  }
}

const getConnectionStatusText = () => {
  switch (connectionStatus.value) {
    case 'connecting': return 'WebSocket 連接中...'
    case 'connected': return 'WebSocket 已連接'
    case 'disconnected': return 'WebSocket 已斷開'
    case 'error': return 'WebSocket 連接錯誤'
    default: return '未知狀態'
  }
}

// 生命週期
onMounted(async () => {
  if (!isAuthenticated()) {
    router.push('/login')
    return
  }
  
  try {
    await fetchUserSession()
    
    if (!currentUserId.value) {
      router.push('/login')
      return
    }
    
    await fetchRooms()
    setupWebSocketHandlers()
    
    const connected = await connect(currentUserId.value, userRole.value)
    if (!connected) {
      console.warn('WebSocket 連接失敗，將使用 REST API 模式')
    }
    
    await updateOnlineStatus('online')
    
  } catch (error) {
    console.error('ChatPage 初始化失敗:', error)
  }
})

onUnmounted(() => {
  if (currentUserId.value) {
    updateOnlineStatus('offline').catch(error => {
      console.warn('設置離線狀態失敗:', error)
    })
  }
  
  disconnect()
  
  if (statusToastTimeout.value) {
    clearTimeout(statusToastTimeout.value)
  }
})
</script>

<style scoped>
.chat-container {
  display: flex;
  height: calc(100vh - 60px);
  background: #f8fafc;
  position: relative;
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

/* WebSocket 連接狀態提示樣式 */
.connection-status-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 1001;
  border-radius: 8px;
  padding: 12px 16px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  transition: all 0.3s ease;
  animation: slideDown 0.3s ease-out;
}

.connection-status-toast.connecting {
  background: #fef3c7;
  color: #92400e;
  border: 1px solid #f59e0b;
}

.connection-status-toast.connected {
  background: #dcfce7;
  color: #166534;
  border: 1px solid #10b981;
}

.connection-status-toast.disconnected {
  background: #f3f4f6;
  color: #374151;
  border: 1px solid #9ca3af;
}

.connection-status-toast.error {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #ef4444;
}

.toast-content {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.status-icon.spinning {
  animation: spin 1s linear infinite;
}

.status-text {
  font-size: 14px;
  font-weight: 500;
}

.reconnect-btn {
  padding: 4px 8px;
  background: #dc2626;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s;
}

.reconnect-btn:hover {
  background: #b91c1c;
}

/* 動畫 */
@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 響應式設計 */
@media (max-width: 768px) {
  .chat-container {
    flex-direction: column;
  }
  
  .connection-status-toast {
    left: 20px;
    right: 20px;
    transform: none;
  }
  
  .jwt-error-content {
    margin: 20px;
    width: auto;
  }
}
</style>