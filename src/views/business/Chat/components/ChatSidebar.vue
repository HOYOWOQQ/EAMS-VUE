<!-- ChatSidebar.vue - 雙軌模式版本 -->
<template>
  <div class="chat-sidebar">
    <div class="sidebar-header">
      <h2 class="sidebar-title">聊天室</h2>
      <!-- 創建聊天室按鈕 - 根據權限顯示 -->
      <button 
        v-if="canCreateRoom" 
        class="create-room-btn"
        @click="showCreateRoomModal = true"
        title="創建聊天室"
      >
        <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>

    <!-- 搜索框 -->
    <div class="search-box">
      <input
        v-model="searchKeyword"
        type="text"
        placeholder="搜索聊天室..."
        class="search-input"
        @input="searchRooms"
      />
      <svg class="search-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
    </div>

    <!-- 聊天室列表 -->
    <div class="room-list">
      <div 
        v-for="room in filteredRooms" 
        :key="room.id"
        class="room-item"
        :class="{ active: selectedRoom?.id === room.id }"
        @click="selectRoom(room)"
      >
        <div class="room-info">
          <div class="room-header">
            <h3 class="room-name">{{ room.name }}</h3>
            <span v-if="room.unreadCount > 0" class="unread-count">
              {{ room.unreadCount > 99 ? '99+' : room.unreadCount }}
            </span>
            <!-- 刪除聊天室按鈕（僅管理員可見） -->
            <button 
              v-if="room.canManage"
              class="delete-room-btn"
              @click.stop="deleteRoom(room.id)"
              title="刪除聊天室"
            >
              <svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <div class="room-meta">
            <span class="room-type" :class="`type-${room.type}`">
              {{ getRoomTypeText(room.type) }}
            </span>
            <!-- 🔥 優化在線狀態顯示 -->
            <span class="member-count" :class="{ 'has-online': getOnlineCount(room) > 0 }">
              <svg class="meta-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
              </svg>
              <!-- 🔥 改進在線成員數顯示邏輯 -->
              <span class="online-count">{{ getOnlineCount(room) }}</span>/<span class="total-count">{{ getTotalCount(room) }}</span>
              <span class="online-label">在線</span>
            </span>
          </div>
          <p v-if="room.lastMessageContent" class="last-message">
            <span class="message-sender">{{ room.lastMessageSenderName }}:</span>
            {{ room.lastMessageContent }}
          </p>
        </div>
      </div>
      
      <!-- 🔥 如果沒有聊天室，顯示提示 -->
      <div v-if="filteredRooms.length === 0" class="no-rooms">
        <div class="no-rooms-icon">
          <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 3.582-8 8-8s8 3.582 8 8z" />
          </svg>
        </div>
        <p>{{ searchKeyword ? '沒有找到匹配的聊天室' : '還沒有聊天室' }}</p>
      </div>
    </div>

    <!-- 創建聊天室模態框 -->
    <div v-if="showCreateRoomModal" class="modal-overlay" @click="showCreateRoomModal = false">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>創建聊天室</h3>
          <button class="close-btn" @click="showCreateRoomModal = false">
            <svg class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="createRoom">
            <div class="form-group">
              <label>聊天室名稱</label>
              <input v-model="newRoom.name" type="text" required maxlength="100" />
            </div>
            <div class="form-group">
              <label>類型</label>
              <select v-model="newRoom.type">
                <option value="group">群組聊天</option>
                <option value="course">課程討論</option>
              </select>
            </div>
            <div class="form-group">
              <label>描述</label>
              <textarea v-model="newRoom.description" maxlength="255"></textarea>
            </div>
            <div class="form-group">
              <label>最大成員數</label>
              <input v-model.number="newRoom.maxMembers" type="number" min="2" max="500" />
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <div class="modal-actions">
            <button class="btn btn-secondary" @click="showCreateRoomModal = false">取消</button>
            <button class="btn btn-primary" @click="createRoom" :disabled="creating">
              {{ creating ? '創建中...' : '創建' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// Props
const props = defineProps({
  rooms: {
    type: Array,
    default: () => []
  },
  selectedRoom: {
    type: Object,
    default: null
  },
  userRole: {
    type: String,
    default: ''
  }
})

// Emits
const emit = defineEmits(['room-selected', 'rooms-updated'])

// 本地狀態
const searchKeyword = ref('')
const showCreateRoomModal = ref(false)
const creating = ref(false)
const newRoom = ref({
  name: '',
  type: 'group',
  description: '',
  maxMembers: 50
})

// ✅ 雙軌 API 配置
const isDev = import.meta.env.DEV
const API_BASE_URL = isDev
  ? 'http://localhost:8080/EAMS'
  : 'https://campusplus.xyz/EAMS'

// ✅ 統一的 API 請求方法（與 ChatContent 一致）
const apiRequest = async (url, options = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}`
    
    console.log('🌐 Sidebar API 請求:', fullUrl)  // 調試用
    
    const response = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    })
    
    console.log('📡 Sidebar API 響應狀態:', response.status)  // 調試用
    
    // ✅ 不要直接跳轉，讓調用方處理
    if (response.status === 401) {
      console.warn('🔐 Sidebar JWT Token 認證失敗')
      localStorage.removeItem('jwtToken')
      localStorage.removeItem('userInfo')
      throw new Error('UNAUTHORIZED')  // 拋出特殊錯誤
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }

    const result = await response.json()
    console.log('📦 Sidebar API 響應數據:', result)  // 調試用
    return result
    
  } catch (error) {
    console.error('❌ Sidebar API 請求失敗:', error)
    throw error
  }
}

// 計算屬性
const canCreateRoom = computed(() => {
  return props.userRole !== 'student'
})

const filteredRooms = computed(() => {
  if (!searchKeyword.value) return props.rooms
  return props.rooms.filter(room => 
    room.name.toLowerCase().includes(searchKeyword.value.toLowerCase())
  )
})

// 🔥 新增：安全獲取在線人數
const getOnlineCount = (room) => {
  // 確保返回數字類型，避免顯示NaN或undefined
  const count = room?.onlineMembers
  return typeof count === 'number' ? Math.max(0, count) : 0
}

// 🔥 新增：安全獲取總人數
const getTotalCount = (room) => {
  const count = room?.currentMembers
  return typeof count === 'number' ? Math.max(0, count) : 0
}

// 方法
const selectRoom = (room) => {
  console.log('🏠 選擇聊天室:', room.name, `(在線: ${getOnlineCount(room)}/${getTotalCount(room)})`)
  emit('room-selected', room)
}

const searchRooms = () => {
  // 搜索邏輯已在 computed 中處理
  console.log('🔍 搜索聊天室:', searchKeyword.value)
}

const getRoomTypeText = (type) => {
  switch (type) {
    case 'private': return '私人'
    case 'group': return '群組'
    case 'course': return '課程'
    default: return type
  }
}

// ✅ 修改創建聊天室方法 - 雙軌模式
const createRoom = async () => {
  if (!newRoom.value.name.trim()) return
  
  creating.value = true
  try {
    console.log('🗠️ 創建聊天室:', newRoom.value)
    
    const response = await apiRequest('/api/chat/rooms', {
      method: 'POST',
      body: JSON.stringify(newRoom.value)
    })
    
    if (response.success) {
      console.log('✅ 聊天室創建成功:', response.data)
      showCreateRoomModal.value = false
      newRoom.value = { name: '', type: 'group', description: '', maxMembers: 50 }
      emit('rooms-updated')
    } else {
      console.error('❌ 創建聊天室失敗:', response.message)
      alert(response.message || '創建聊天室失敗')
    }
  } catch (error) {
    console.error('❌ 創建聊天室失敗:', error)
    
    // ✅ 統一錯誤處理
    if (error.message === 'UNAUTHORIZED') {
      alert('登入已過期，請重新登入')
      // 可以選擇跳轉到登入頁面或觸發父組件處理
      window.location.href = '/login'
    } else {
      alert('創建過程中發生錯誤')
    }
  } finally {
    creating.value = false
  }
}

// ✅ 修改刪除聊天室方法 - 雙軌模式
const deleteRoom = async (roomId) => {
  if (!confirm('確定要刪除這個聊天室嗎？')) return
  
  try {
    console.log('🗑️ 刪除聊天室:', roomId)
    
    const response = await apiRequest(`/api/chat/rooms/${roomId}`, {
      method: 'DELETE'
    })
    
    if (response.success) {
      console.log('✅ 聊天室刪除成功')
      emit('rooms-updated')
    } else {
      console.error('❌ 刪除聊天室失敗:', response.message)
      alert(response.message || '刪除失敗')
    }
  } catch (error) {
    console.error('❌ 刪除聊天室失敗:', error)
    
    // ✅ 統一錯誤處理
    if (error.message === 'UNAUTHORIZED') {
      alert('登入已過期，請重新登入')
      // 可以選擇跳轉到登入頁面或觸發父組件處理
      window.location.href = '/login'
    } else {
      alert('刪除過程中發生錯誤')
    }
  }
}
</script>

<style scoped>
.chat-sidebar {
  width: 320px;
  background: white;
  border-right: 1px solid #e5eaf3;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 20px;
  border-bottom: 1px solid #e5eaf3;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.sidebar-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.create-room-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: #3853a5;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.create-room-btn:hover {
  background: #2d4085;
  transform: scale(1.05);
}

.search-box {
  padding: 16px 20px;
  border-bottom: 1px solid #e5eaf3;
  position: relative;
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

.search-icon {
  position: absolute;
  left: 28px;
  top: 26px;
  width: 16px;
  height: 16px;
  color: #6b7280;
}

.room-list {
  flex: 1;
  overflow-y: auto;
}

.room-item {
  padding: 16px 20px;
  border-bottom: 1px solid #f3f4f6;
  cursor: pointer;
  transition: background-color 0.2s;
}

.room-item:hover {
  background: #f8fafc;
}

.room-item.active {
  background: #eff6ff;
  border-right: 3px solid #3853a5;
}

.room-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.room-name {
  font-size: 15px;
  font-weight: 500;
  color: #1f2937;
  margin: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.unread-count {
  background: #ef4444;
  color: white;
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
  margin-left: 8px;
}

.delete-room-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: none;
  border: none;
  border-radius: 4px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
  margin-left: 8px;
}

.delete-room-btn:hover {
  background: #fef2f2;
  color: #dc2626;
}

.room-meta {
  display: flex;
  gap: 12px;
  margin-bottom: 4px;
  align-items: center;
}

.room-type {
  font-size: 12px;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 500;
}

.room-type.type-group {
  background: #eff6ff;
  color: #1d4ed8;
}

.room-type.type-course {
  background: #f0fdf4;
  color: #15803d;
}

.room-type.type-private {
  background: #fef2f2;
  color: #dc2626;
}

/* 🔥 優化在線狀態顯示樣式 */
.member-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #6b7280;
  transition: color 0.2s;
}

.member-count.has-online {
  color: #059669;
}

.member-count .online-count {
  font-weight: 600;
  color: #059669;
}

.member-count .total-count {
  color: #6b7280;
}

.member-count .online-label {
  font-size: 11px;
  color: #6b7280;
  margin-left: 2px;
}

.meta-icon {
  width: 12px;
  height: 12px;
}

.last-message {
  font-size: 13px;
  color: #6b7280;
  margin: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.message-sender {
  font-weight: 500;
  color: #374151;
}

/* 🔥 沒有聊天室時的提示 */
.no-rooms {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #6b7280;
  text-align: center;
}

.no-rooms-icon {
  margin-bottom: 16px;
  color: #9ca3af;
}

.no-rooms p {
  margin: 0;
  font-size: 14px;
}

/* 模態框樣式 */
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
}

.modal-content {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  padding: 24px 24px 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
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

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 500;
  color: #374151;
}

.form-group input,
.form-group select,
.form-group textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.form-group input:focus,
.form-group select:focus,
.form-group textarea:focus {
  border-color: #3853a5;
}

.form-group textarea {
  resize: vertical;
  min-height: 80px;
}

.icon {
  width: 16px;
  height: 16px;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .chat-sidebar {
    width: 100%;
  }
}
</style>