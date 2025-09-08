<!-- 更新的 ChatContent.vue - 整合檔案上傳功能 -->
<template>
  <div class="chat-main">
    <!-- 未選擇聊天室時的歡迎頁面 -->
    <div v-if="!selectedRoom" class="no-room-selected">
      <div class="welcome-content">
        <div class="welcome-icon">
          <svg width="64" height="64" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
          </svg>
        </div>
        <h3>歡迎使用聊天系統</h3>
        <p>選擇一個聊天室開始對話</p>
      </div>
    </div>

    <!-- 選擇聊天室後的聊天界面 -->
    <div v-else class="chat-content">
      <!-- 聊天室頭部 -->
      <div class="chat-header">
        <div class="chat-header-info">
          <h2 class="chat-title">{{ selectedRoom.name }}</h2>
          <p class="chat-description">{{ selectedRoom.description || '暫無描述' }}</p>
          <div class="chat-stats">
            <span class="stat-item">
              <svg class="stat-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              {{ selectedRoom.currentMembers || 0 }} 成員
            </span>
            <span class="stat-item online">
              <span class="online-dot"></span>
              {{ selectedRoom.onlineMembers || 0 }} 在線
            </span>
          </div>
        </div>

        <div class="chat-header-actions">
          <!-- 邀請成員按鈕 -->
          <button 
            v-if="selectedRoom.canManage" 
            class="action-btn invite-btn"
            @click="openInviteModal"
            title="邀請成員"
          >
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            邀請成員
          </button>

          <!-- 成員列表按鈕 -->
          <button 
            class="action-btn"
            @click="showMembersModal = true"
            title="查看成員"
          >
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
            成員
          </button>

          
        </div>
      </div>

      <!-- 消息域區 -->
      <div class="messages-container" ref="messagesContainer">
        <div v-if="loading" class="loading">
          <div class="loading-spinner"></div>
          <span>載入消息中...</span>
        </div>

        <div v-else-if="messages.length === 0" class="no-messages">
          <div class="no-messages-icon">
            <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <p>還沒有消息，開始對話吧！</p>
        </div>

        <div v-else class="messages-list">
          <div 
            v-for="message in sortedMessages" 
            :key="message.id"
            class="message-item"
            :class="{ 
              own: message.senderId === currentUserId,
              temporary: message.isTemporary 
            }"
          >
            <!-- 🔥 根據消息類型顯示不同內容 -->
            <div v-if="message.messageType === 'file'" class="file-message-wrapper">
              <div class="message-header">
                <span class="sender-name">{{ getSenderName(message) }}</span>
                <span class="message-time">{{ getMessageTime(message) }}</span>
                <span v-if="message.isTemporary" class="sending-indicator">
                  <svg class="sending-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  上傳中...
                </span>
              </div>
              
              <!-- 🔥 檔案消息組件 -->
              <FileMessage
                :attachment="message.attachment"
                :file-name="extractFileNameFromContent(message.content)"
                :current-user-id="currentUserId"
                :sender-id="message.senderId"
                :can-delete="message.senderId === currentUserId"
                @file-deleted="handleFileDeleted"
                @download-started="handleDownloadStarted"
                @download-completed="handleDownloadCompleted"
              />
            </div>
            
            <!-- 🔥 普通文字消息 -->
            <div v-else class="text-message-wrapper">
              <div class="message-header">
                <span class="sender-name">{{ getSenderName(message) }}</span>
                <span class="message-time">{{ getMessageTime(message) }}</span>
                <span v-if="message.isTemporary" class="sending-indicator">
                  <svg class="sending-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  發送中...
                </span>
              </div>
              <div class="message-content">{{ message.content }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 🔥 消息輸入區 - 添加檔案上傳功能 -->
      <div class="message-input-container">
        <div class="input-wrapper">
          <!-- 🔥 檔案上傳組件 -->
          <FileUpload
            :selected-room="selectedRoom"
            :max-file-size="50 * 1024 * 1024"
            accepted-file-types="*"
            @file-uploaded="handleFileUploaded"
            @upload-started="handleUploadStarted"
            @upload-progress="handleUploadProgress"
          />
          
          <textarea
            v-model="newMessage"
            placeholder="輸入消息..."
            class="message-input"
            rows="1"
            @keydown.enter.prevent="sendMessage"
            @input="autoResize"
          ></textarea>
          
          <button 
            class="send-btn"
            @click="sendMessage"
            :disabled="!newMessage.trim()"
          >
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        
        <!-- 🔥 上傳進度顯示 -->
        <div v-if="uploadingFiles.length > 0" class="uploading-files">
          <div v-for="file in uploadingFiles" :key="file.id" class="uploading-file">
            <span class="file-name">{{ file.name }}</span>
            <span class="upload-progress">{{ file.progress }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 邀請成員模態框 -->
    <div v-if="showInviteModal" class="modal-overlay" @click="closeInviteModal">
      <div class="modal-content invite-modal" @click.stop>
        <div class="modal-header">
          <h3>邀請成員到「{{ selectedRoom?.name }}」</h3>
          <button class="close-btn" @click="closeInviteModal">
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div class="modal-body">
          <!-- 搜索和篩選 -->
          <div class="search-filter-section">
            <div class="search-members">
              <svg class="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                v-model="inviteSearchKeyword"
                type="text"
                placeholder="搜索要邀請的成員..."
                class="search-input"
                @input="filterInvitableMembers"
              />
            </div>
            
            <div class="filter-options">
              <select v-model="selectedRoleFilter" @change="filterInvitableMembers" class="role-filter">
                <option value="">所有角色</option>
                <option value="student">學生</option>
                <option value="teacher">教師</option>
              </select>
              
              <select v-model="selectedGradeFilter" @change="filterInvitableMembers" class="grade-filter" v-if="selectedRoleFilter === 'student'">
                <option value="">所有年級</option>
                <option value="1">一年級</option>
                <option value="2">二年級</option>
                <option value="3">三年級</option>
              </select>
            </div>

            <div class="selection-info">
              <span>已選擇 {{ selectedMembers.length }} 人</span>
              <button v-if="selectedMembers.length > 0" @click="clearSelection" class="clear-btn">
                清除選擇
              </button>
            </div>
          </div>

          <!-- 載入狀態 -->
          <div v-if="loadingMembers" class="loading-members">
            <div class="loading-spinner"></div>
            <span>載入成員中...</span>
          </div>

          <!-- 成員列表 -->
          <div v-else class="members-section">
            <div v-if="filteredInvitableMembers.length === 0" class="no-members">
              <svg class="no-members-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p>沒有找到符合條件的成員</p>
            </div>

            <div v-else class="members-grid">
              <div 
                v-for="member in filteredInvitableMembers"
                :key="member.id"
                class="member-card"
                :class="{ 
                  selected: selectedMembers.includes(member.id), 
                  'in-room': member.isInRoom 
                }"
                @click="!member.isInRoom && toggleMemberSelection(member.id)"
              >
                <div class="member-checkbox" v-if="!member.isInRoom">
                  <input 
                    type="checkbox" 
                    :checked="selectedMembers.includes(member.id)"
                    @change="toggleMemberSelection(member.id)"
                  />
                </div>
                
                <div class="member-avatar">
                  <img :src="getMemberAvatar(member.id)" :alt="member.name" @error="handleAvatarError" />
                </div>
                
                <div class="member-info">
                  <h5 class="member-name">
                    {{ member.name }}
                    <span v-if="member.isInRoom" class="in-room-tag">已在聊天室</span>
                  </h5>
                  <div class="member-details">
                    <span class="member-account">{{ member.account }}</span>
                    <span class="member-role" :class="`role-${member.role}`">
                      {{ getRoleLabel(member.role) }}
                    </span>
                    <span v-if="member.grade" class="member-grade">{{ member.grade }}年級</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <div class="selected-count">
            將邀請 {{ selectedMembers.length }} 名成員加入聊天室
          </div>
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="closeInviteModal">
              取消
            </button>
            <button 
              class="btn btn-primary" 
              @click="inviteMembers"
              :disabled="selectedMembers.length === 0 || inviting"
            >
              <svg v-if="inviting" class="loading-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              {{ inviting ? '邀請中...' : `邀請 (${selectedMembers.length})` }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 成員列表模態框 -->
    <div v-if="showMembersModal" class="modal-overlay" @click="showMembersModal = false">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>聊天室成員</h3>
          <button class="close-btn" @click="showMembersModal = false">
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="members-list">
            <div v-for="member in roomMembers" :key="member.id" class="member-item">
              <div class="member-avatar">
                <img :src="getMemberAvatar(member.memberId)" :alt="member.memberName" />
                <span class="online-indicator" :class="member.onlineStatus"></span>
              </div>
              <div class="member-details">
                <h5>{{ member.memberName }}</h5>
                <span class="member-role">{{ member.memberRole }}</span>
                <span class="room-role">{{ member.roomRole === 'admin' ? '管理員' : '成員' }}</span>
              </div>
              <div class="member-status">
                <span class="join-time">{{ formatDate(member.joinedAt) }} 加入</span>
                <!-- 只有管理員可見 -->
                <button 
                  v-if="selectedRoom.canManage && member.roomRole !== 'admin'"
                  class="btn btn-secondary"
                  @click="removeMemberFromRoom(member.memberId)"
                >
                  移除
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  // ChatContent.vue - 完整的 script 部分
import { ref, computed, nextTick, watch } from 'vue'
import FileUpload from './FileUpload.vue'
import FileMessage from './FileMessage.vue'

// Props
const props = defineProps({
  selectedRoom: {
    type: Object,
    default: null
  },
  messages: {
    type: Array,
    default: () => []
  },
  loading: {
    type: Boolean,
    default: false
  },
  currentUserId: {
    type: Number,
    default: null
  },
  currentUserName: {
    type: String,
    default: ''
  },
  roomMembers: {
    type: Array,
    default: () => []
  }
})

// Emits
const emit = defineEmits(['message-sent', 'room-members-updated'])

// 本地狀態
const newMessage = ref('')
const messagesContainer = ref(null)

// 文件上傳相關狀態
const uploadingFiles = ref([])

// 邀請相關狀態
const showInviteModal = ref(false)
const showMembersModal = ref(false)
const showSettingsModal = ref(false)
const loadingMembers = ref(false)
const allMembers = ref([])
const invitableMembers = ref([])
const filteredInvitableMembers = ref([])
const selectedMembers = ref([])
const inviteSearchKeyword = ref('')
const selectedRoleFilter = ref('')
const selectedGradeFilter = ref('')
const inviting = ref(false)

// 雙軌 API 配置
const isDev = import.meta.env.DEV
const API_BASE_URL = isDev
  ? 'http://localhost:8080/EAMS'
  : 'https://campusplus.xyz/EAMS'

// 統一的 API 請求方法
const apiRequest = async (url, options = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}`
    
    console.log('🌐 API 請求:', fullUrl)
    
    const response = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    })
    
    console.log('📡 API 響應狀態:', response.status)
    
    if (response.status === 401) {
      console.warn('🔐 JWT Token 認證失敗')
      localStorage.removeItem('jwtToken')
      localStorage.removeItem('userInfo')
      throw new Error('UNAUTHORIZED')
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    console.log('📦 API 響應數據:', result)
    return result
    
  } catch (error) {
    console.error('❌ API 請求失敗:', error)
    throw error
  }
}

// 計算屬性
const sortedMessages = computed(() => {
  return props.messages
    .slice()
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
})

// 添加處理發送者姓名的方法
const getSenderName = (message) => {
  if (message.senderName) {
    return message.senderName
  }
  
  if (message.senderId === props.currentUserId) {
    return getCurrentUserName()
  }
  
  const member = props.roomMembers.find(m => 
    m.memberId === message.senderId || m.id === message.senderId
  )
  
  if (member) {
    return member.memberName || member.name
  }
  
  return `用戶${message.senderId}`
}

// 添加獲取當前用戶名的方法
const getCurrentUserName = () => {
  if (props.currentUserName) {
    return props.currentUserName
  }

  const cachedUserInfo = localStorage.getItem('userInfo')
  if (cachedUserInfo) {
    try {
      const userInfo = JSON.parse(cachedUserInfo)
      return userInfo.name || userInfo.username || '我'
    } catch (e) {
      // 忽略解析錯誤
    }
  }
  return '我'
}

// 修改時間格式化方法，添加後備方案
const getMessageTime = (message) => {
  if (!message.createdAt) {
    return '剛才'
  }
  
  try {
    const date = new Date(message.createdAt)
    
    if (isNaN(date.getTime())) {
      return '剛才'
    }
    
    return date.toLocaleTimeString('zh-TW', { 
      hour: '2-digit', 
      minute: '2-digit' 
    })
  } catch (error) {
    console.warn('時間格式化失敗:', error)
    return '剛才'
  }
}

// 提取檔案名稱的方法
const extractFileNameFromContent = (content) => {
  if (!content) return ''
  
  // 從 "[檔案] filename.ext (size)" 格式中提取檔案名
  const match = content.match(/\[檔案\]\s*(.+?)\s*\(/)
  return match ? match[1] : content
}

// 🔥 修復後的文件上傳事件處理
const handleFileUploaded = (uploadResult) => {
  console.log('📁 文件上傳完成:', uploadResult)
  
  // 創建文件消息對象
  const fileMessage = {
    id: uploadResult.messageId,
    content: `[檔案] ${uploadResult.file.name} (${formatFileSize(uploadResult.file.size)})`,
    senderId: props.currentUserId,
    senderName: getCurrentUserName(),
    roomId: props.selectedRoom.id,
    messageType: 'file',
    attachment: uploadResult.attachment,
    createdAt: new Date().toISOString(),
    isTemporary: false
  }
  
  // 🔥 通過 emit 事件讓父組件處理消息添加（不能直接修改 props.messages）
  emit('message-sent', {
    type: 'file-uploaded',
    messageId: uploadResult.messageId,
    roomId: props.selectedRoom.id,
    fileMessage: fileMessage
  })
  
  // 移除上傳狀態
  const index = uploadingFiles.value.findIndex(f => f.name === uploadResult.file.name)
  if (index > -1) {
    uploadingFiles.value.splice(index, 1)
  }
}

const handleUploadStarted = (file) => {
  console.log('📤 開始上傳檔案:', file.name)
  
  uploadingFiles.value.push({
    id: Date.now(),
    name: file.name,
    progress: 0
  })
}

const handleUploadProgress = (progress) => {
  if (uploadingFiles.value.length > 0) {
    uploadingFiles.value[uploadingFiles.value.length - 1].progress = progress
  }
}

// 文件相關事件處理
const handleFileDeleted = (attachment) => {
  console.log('🗑️ 文件已刪除:', attachment)
  // 可以選擇刷新消息列表或從本地移除
}

const handleDownloadStarted = (attachment) => {
  console.log('⬇️ 開始下載文件:', attachment.originalName)
}

const handleDownloadCompleted = (attachment) => {
  console.log('✅ 文件下載完成:', attachment.originalName)
}

// 格式化文件大小的工具函數
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 🔥 修復後的發送消息方法
const sendMessage = async () => {
  if (!newMessage.value.trim() || !props.selectedRoom) return
  
  const messageContent = newMessage.value.trim()
  newMessage.value = ''
  
  console.log('📤 ChatContent發送消息:', messageContent)
  
  // 🔥 只處理文本消息，文件消息通過 handleFileUploaded 處理
  emit('message-sent', {
    type: 'text-message',
    content: messageContent,
    roomId: props.selectedRoom.id
  })
  
  await nextTick()
  scrollToBottom()
}

// 邀請成員相關方法
const openInviteModal = async () => {
  showInviteModal.value = true
  await fetchAllMembers()
}

const closeInviteModal = () => {
  showInviteModal.value = false
  selectedMembers.value = []
  inviteSearchKeyword.value = ''
  selectedRoleFilter.value = ''
  selectedGradeFilter.value = ''
  allMembers.value = []
  invitableMembers.value = []
  filteredInvitableMembers.value = []
}

// 修改獲取所有成員的方法
const fetchAllMembers = async () => {
  loadingMembers.value = true
  try {
    const response = await apiRequest('/api/member/list')
    
    console.log('📥 獲取成員列表:', response)
    if (response.data) {
      allMembers.value = response.data || []
    } else {
      console.warn('獲取成員列表失敗:', response)
    }
    
    await processInvitableMembers()
  } catch (error) {
    console.error('❌ 載入成員列表失敗:', error)
    // 使用臨時模擬數據
    allMembers.value = [
      { id: 1, name: '測試用戶1', account: 'test1', role: 'student', grade: 1 },
      { id: 2, name: '測試用戶2', account: 'test2', role: 'teacher' },
    ]
    await processInvitableMembers()
  } finally {
    loadingMembers.value = false
  }
}

const processInvitableMembers = async () => {
  const roomMemberIds = props.roomMembers.map(member => String(member.memberId || member.id))
  
  invitableMembers.value = allMembers.value.map(member => ({
    ...member,
    isInRoom: roomMemberIds.includes(String(member.id))
  }))
  
  filterInvitableMembers()
}

const filterInvitableMembers = () => {
  let filtered = invitableMembers.value

  if (inviteSearchKeyword.value.trim()) {
    const keyword = inviteSearchKeyword.value.toLowerCase()
    filtered = filtered.filter(member => 
      member.name.toLowerCase().includes(keyword) ||
      member.account.toLowerCase().includes(keyword)
    )
  }

  if (selectedRoleFilter.value) {
    filtered = filtered.filter(member => member.role === selectedRoleFilter.value)
  }

  if (selectedRoleFilter.value === 'student' && selectedGradeFilter.value) {
    filtered = filtered.filter(member => String(member.grade) === String(selectedGradeFilter.value))
  }

  filteredInvitableMembers.value = filtered
}

const toggleMemberSelection = (memberId) => {
  const index = selectedMembers.value.indexOf(memberId)
  if (index > -1) {
    selectedMembers.value.splice(index, 1)
  } else {
    selectedMembers.value.push(memberId)
  }
}

const clearSelection = () => {
  selectedMembers.value = []
}

// 修改邀請成員的方法
const inviteMembers = async () => {
  if (selectedMembers.value.length === 0 || !props.selectedRoom) return
  
  inviting.value = true
  try {
    console.log('📨 邀請成員:', selectedMembers.value, '到聊天室:', props.selectedRoom.id)
    
    const response = await apiRequest(`/api/chat/rooms/${props.selectedRoom.id}/invite/batch`, {
      method: 'POST',
      body: JSON.stringify(selectedMembers.value)
    })
    
    if (response.success) {
      console.log('✅ 邀請成功:', response.successCount, '人')
      alert(`成功邀請 ${response.successCount} 人加入聊天室`)
      closeInviteModal()
      emit('room-members-updated')
    } else {
      console.error('❌ 邀請失敗:', response.message)
      alert(response.message || '邀請失敗')
    }
  } catch (error) {
    console.error('❌ 邀請成員失敗:', error)
    if (error.message.includes('JWT token expired')) {
      alert('登入已過期，請重新登入')
    } else {
      alert('邀請過程中發生錯誤')
    }
  } finally {
    inviting.value = false
  }
}

// 修改移除成員的方法
const removeMemberFromRoom = async (memberId) => {
  if (!props.selectedRoom) return
  if (!confirm('確定要將該成員移出聊天室嗎？')) return
  
  try {
    console.log('🗑️ 移除成員:', memberId, '從聊天室:', props.selectedRoom.id)
    
    const response = await apiRequest(`/api/chat/rooms/${props.selectedRoom.id}/members/${memberId}`, {
      method: 'DELETE'
    })
    
    if (response.success) {
      console.log('✅ 成員移除成功')
      emit('room-members-updated')
    } else {
      console.error('❌ 移除失敗:', response.message)
      alert(response.message || '移除失敗')
    }
  } catch (error) {
    console.error('❌ 移除成員失敗:', error)
    if (error.message.includes('JWT token expired')) {
      alert('登入已過期，請重新登入')
    } else {
      alert('移除過程中發生錯誤')
    }
  }
}

// 工具方法
const getMemberAvatar = (memberId) => {
  return `https://i.pravatar.cc/40?img=${memberId}`
}

const handleAvatarError = (event) => {
  const img = event.target
  img.src = 'https://i.pravatar.cc/40?img=' + Math.floor(Math.random() * 70)
}

const formatDate = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-TW')
}

const getRoleLabel = (role) => {
  switch (role) {
    case 'student': return '學生'
    case 'teacher': return '教師'
    case 'admin': return '管理員'
    default: return role
  }
}

const scrollToBottom = () => {
  if (messagesContainer.value) {
    nextTick(() => {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    })
  }
}

const autoResize = (event) => {
  const textarea = event.target
  textarea.style.height = 'auto'
  textarea.style.height = textarea.scrollHeight + 'px'
}

// 監聽消息變化，確保滾動到底部
watch(() => props.messages, (newMessages) => {
  if (newMessages && newMessages.length > 0) {
    nextTick(() => {
      scrollToBottom()
    })
  }
}, { deep: true, immediate: true })

// 暴露給父組件的方法
defineExpose({
  scrollToBottom
})
</script>

<style scoped>
/* 🎨 主要佈局樣式 */
.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
  height: 100%;
  overflow: hidden;
}

/* 🏠 未選擇聊天室的歡迎頁面 */
.no-room-selected {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  background: #f8fafc;
}

.welcome-content {
  text-align: center;
  color: #6b7280;
}

.welcome-icon {
  margin: 0 auto 24px;
  color: #9ca3af;
}

.welcome-content h3 {
  font-size: 1.5rem;
  font-weight: 600;
  color: #374151;
  margin: 0 0 8px 0;
}

.welcome-content p {
  font-size: 1rem;
  color: #6b7280;
  margin: 0;
}

/* 💬 聊天內容域域 */
.chat-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

/* 📋 聊天室頭部 */
.chat-header {
  padding: 20px 24px;
  border-bottom: 1px solid #e5eaf3;
  background: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-shrink: 0;
}

.chat-header-info {
  flex: 1;
}

.chat-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0 0 4px 0;
}

.chat-description {
  font-size: 0.875rem;
  color: #6b7280;
  margin: 0 0 8px 0;
}

.chat-stats {
  display: flex;
  gap: 16px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.875rem;
  color: #6b7280;
}

.stat-icon {
  width: 16px;
  height: 16px;
}

.online-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #10b981;
}

.chat-header-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover {
  background: #e5e7eb;
}

.invite-btn {
  background: #3853a5;
  color: white;
  border-color: #3853a5;
}

.invite-btn:hover {
  background: #2d4085;
}

/* 💬 消息域區 */
.messages-container {
  flex: 1;
  overflow-y: auto;
  padding: 16px 24px;
  background: #f8fafc;
}

.loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6b7280;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top: 3px solid #3853a5;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 12px;
}

.no-messages {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6b7280;
}

.no-messages-icon {
  margin-bottom: 16px;
  color: #9ca3af;
}

.messages-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.message-item {
  display: flex;
  flex-direction: column;
  max-width: 40%;
}

.message-item.own {
  align-self: flex-end;
  align-items: flex-end;
}

/* 🔥 消息包裝器樣式 */
.file-message-wrapper,
.text-message-wrapper {
  background: white;
  border-radius: 8px;
  padding: 8px 12px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.message-item.own .file-message-wrapper,
.message-item.own .text-message-wrapper {
  background: #eff6ff;
}

/* 🔥 添加臨時消息樣式 */
.message-item.temporary .file-message-wrapper,
.message-item.temporary .text-message-wrapper {
  opacity: 0.7;
}

.message-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
  gap: 6px;
}

.sender-name {
  font-weight: 500;
  color: #374151;
  font-size: 0.875rem;
  flex: 1;
}

.message-time {
  font-size: 0.75rem;
  color: #9ca3af;
  flex-shrink: 0;
}

.sending-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.75rem;
  color: #6b7280;
  font-style: italic;
}

.sending-icon {
  width: 12px;
  height: 12px;
  animation: spin 1s linear infinite;
}

.message-content {
  color: #1f2937;
  line-height: 1.5;
  white-space: pre-wrap;
}

/* ✏️ 消息輸入區 */
.message-input-container {
  padding: 16px 24px;
  background: white;
  border-top: 1px solid #e5eaf3;
  flex-shrink: 0;
}

.input-wrapper {
  display: flex;
  gap: 12px;
  align-items: flex-end;
}

.message-input {
  flex: 1;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 0.875rem;
  resize: none;
  outline: none;
  transition: border-color 0.2s;
  min-height: 40px;
  max-height: 120px;
}

.message-input:focus {
  border-color: #3853a5;
}

.send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: #3853a5;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.send-btn:hover:not(:disabled) {
  background: #2d4085;
}

.send-btn:disabled {
  background: #d1d5db;
  cursor: not-allowed;
}

/* 🔥 上傳進度顯示 */
.uploading-files {
  margin-top: 12px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.uploading-file {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #e5e7eb;
}

.uploading-file:last-child {
  border-bottom: none;
}

.file-name {
  font-size: 14px;
  color: #374151;
  font-weight: 500;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.upload-progress {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

/* 📮 模態框樣式 */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.invite-modal {
  max-width: 800px;
}

.modal-header {
  padding: 24px 24px 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e5eaf3;
  flex-shrink: 0;
}

.modal-header h3 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
}

.close-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  background: none;
  border: none;
  border-radius: 6px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.close-btn:hover {
  background: #f3f4f6;
  color: #374151;
}

.modal-body {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.modal-footer {
  padding: 16px 24px 24px 24px;
  border-top: 1px solid #e5eaf3;
  flex-shrink: 0;
}

.modal-actions {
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

.btn-secondary {
  background: #f9fafb;
  color: #374151;
  border: 1px solid #d1d5db;
}

.btn-secondary:hover {
  background: #f3f4f6;
}

.btn-primary {
  background: #3853a5;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2d4085;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* 🔍 搜索和篩選區域 */
.search-filter-section {
  margin-bottom: 24px;
}

.search-members {
  position: relative;
  margin-bottom: 16px;
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  color: #6b7280;
}

.search-input {
  width: 100%;
  padding: 10px 12px 10px 36px;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: #3853a5;
}

.filter-options {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.role-filter,
.grade-filter {
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.role-filter:focus,
.grade-filter:focus {
  border-color: #3853a5;
}

.selection-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  color: #6b7280;
}

.clear-btn {
  padding: 4px 8px;
  background: none;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.clear-btn:hover {
  background: #f3f4f6;
}

/* 👥 成員列表樣式 */
.loading-members {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6b7280;
}

.no-members {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #6b7280;
}

.no-members-icon {
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  color: #9ca3af;
}

.members-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.member-card {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 12px;
}

.member-card:hover:not(.in-room) {
  border-color: #3853a5;
  background: #f8fafc;
}

.member-card.selected {
  border-color: #3853a5;
  background: #eff6ff;
}

.member-card.in-room {
  background: #f9fafb;
  cursor: not-allowed;
  opacity: 0.6;
}

.member-checkbox {
  flex-shrink: 0;
}

.member-avatar {
  flex-shrink: 0;
  position: relative;
}

.member-avatar img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
}

.member-info {
  flex: 1;
  min-width: 0;
}

.member-name {
  font-size: 14px;
  font-weight: 500;
  color: #1f2937;
  margin: 0 0 4px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.in-room-tag {
  font-size: 11px;
  padding: 2px 6px;
  background: #f3f4f6;
  color: #6b7280;
  border-radius: 4px;
  font-weight: normal;
}

.member-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.member-account,
.member-role,
.member-grade {
  font-size: 12px;
  color: #6b7280;
}

.member-role {
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
  align-self: flex-start;
}

.role-student {
  background: #eff6ff;
  color: #1d4ed8;
}

.role-teacher {
  background: #f0fdf4;
  color: #15803d;
}

.role-admin {
  background: #fef2f2;
  color: #dc2626;
}

.members-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.member-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.online-indicator {
  position: absolute;
  bottom: -2px;
  right: -2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid white;
}

.online-indicator.online {
  background: #10b981;
}

.online-indicator.offline {
  background: #6b7280;
}

.member-status {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.join-time {
  font-size: 12px;
  color: #6b7280;
}

.selected-count {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 16px;
}

.icon {
  width: 16px;
  height: 16px;
}

.loading-icon {
  width: 16px;
  height: 16px;
  animation: spin 1s linear infinite;
}

/* 🎬 動畫 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 📱 響應式設計 */
@media (max-width: 768px) {
  .chat-header {
    padding: 16px;
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .chat-header-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .messages-container {
    padding: 12px 16px;
  }

  .message-input-container {
    padding: 12px 16px;
  }

  .modal-content {
    margin: 10px;
    width: auto;
  }

  .members-grid {
    grid-template-columns: 1fr;
  }

  .member-card {
    padding: 12px;
  }

  .filter-options {
    flex-direction: column;
  }

  .modal-actions {
    flex-direction: column;
  }

  .btn {
    width: 100%;
  }
  
  .message-item {
    max-width: 90%;
  }

  .message-item.own {
    max-width: 85%;
  }
}

@media (max-width: 480px) {
  .chat-title {
    font-size: 1.125rem;
  }

  .message-item {
    max-width: 95%;
  }

  .message-item.own {
    max-width: 90%;
  }
}
</style>
<!-- 123 -->