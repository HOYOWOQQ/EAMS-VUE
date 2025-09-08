<template>
  <div class="notice-list-page">
    <PageTitleBar 
      title="📋 通知列表"
      subtitle="查看和管理系統通知"
    >
      <template #actions>
        <BaseInput
        v-model="searchTerm"
        placeholder="🔍 搜索通知標題、內容..."
        @update:model-value="handleSearch"
        class="search-input"
        />

        <BaseButton v-if="isTeacher" variant="primary" @click="openCreateModal">
          ✏️ 發布新通知
        </BaseButton>
        
      </template>
    </PageTitleBar>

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

    <!-- 搜索區域 -->
    <!-- <BaseSection class="search-section">
      <BaseInput
        v-model="searchTerm"
        placeholder="🔍 搜索通知標題、內容..."
        @update:model-value="handleSearch"
        class="search-input"
      />
    </BaseSection> -->

    <!-- 載入狀態 -->
    <BaseSection v-if="loading" class="loading-section">
      <div class="loading-content">
        <p>載入中...</p>
        <Skeleton height="100px" />
        <Skeleton height="100px" />
        <Skeleton height="100px" />
      </div>
    </BaseSection>

    <!-- 通知列表 -->
    <BaseSection v-else-if="filteredNotices.length > 0" class="notices-section">
      <!-- 分頁信息 -->
      <div class="pagination-info">
        <span class="info-text">
          共 {{ filteredNotices.length }} 個通知，第 {{ currentPage }} / {{ totalPages }} 頁
        </span>
      </div>

      <div class="notices-grid">
        <div 
          v-for="notice in currentPageNotices" 
          :key="notice.noticeId"
          @click="viewNoticeDetail(notice.noticeId)"
          class="notice-card"
        >
          <!-- 通知標題區域 -->
          <div class="notice-header">
            <div class="notice-title-area">
              <h3 class="notice-title">
                <span>{{ notice.title }}</span>
                <span v-if="!notice.isRead" class="new-badge">NEW</span>
              </h3>
            </div>
            <span class="notice-date">{{ formatDateTime(notice.createdAt) }}</span>
          </div>

          <!-- 通知元信息 -->
          <div class="notice-meta">
            <span class="meta-tag">📚 課程：{{ notice.courseName || '未知課程' }}</span>
            <span class="meta-tag">👨‍🏫 發布者：{{ notice.teacherName || '未知教師' }}</span>
            <span class="meta-tag">💬 留言：{{ notice.commentCount || 0 }} 則</span>
            <!-- 已讀人數顯示 (只有教師可見) -->
            <span 
              v-if="isTeacher" 
              class="meta-tag read-count-tag"
              @click.stop="showReadersModal(notice.noticeId)"
            >
              👁️ 已讀：{{ notice.readCount || 0 }} 人
            </span>
            <!-- 未讀人數顯示 (只有教師可見) -->
            <span 
              v-if="isTeacher" 
              class="meta-tag unread-count-tag"
              @click.stop="showUnreadUsersModalFunction(notice.noticeId)"
            >
              📋 未讀：{{ notice.unreadCount || 0 }} 人
            </span>
            <!-- 總計顯示 (只有教師可見) -->
            <span 
              v-if="isTeacher && (notice.totalStudents || 0) > 0" 
              class="meta-tag total-count-tag"
            >
              👥 總計：{{ notice.totalStudents }} 人 ({{ (notice.readRate || 0).toFixed(1) }}%)
            </span>
          </div>

          <!-- 通知內容預覽 -->
          <div class="notice-preview">
            {{ notice.content.length > 150 ? notice.content.substring(0, 150) + '...' : notice.content }}
          </div>

          <!-- 操作按鈕（僅教師可見） -->
          <div v-if="isTeacher" @click.stop class="notice-actions">
            <BaseButton variant="ghost" size="sm" @click="openEditModal(notice.noticeId)">
              編輯
            </BaseButton>
            <BaseButton variant="danger" size="sm" @click="deleteNotice(notice.noticeId)">
              刪除
            </BaseButton>
          </div>
        </div>
      </div>

      <!-- 分頁控制 -->
      <div v-if="totalPages > 1" class="pagination-controls">
        <BaseButton 
          variant="ghost" 
          size="sm" 
          :disabled="currentPage === 1"
          @click="goToPage(1)"
          class="pagination-btn"
        >
          第一頁
        </BaseButton>
        
        <BaseButton 
          variant="ghost" 
          size="sm" 
          :disabled="currentPage === 1"
          @click="goToPage(currentPage - 1)"
          class="pagination-btn"
        >
          上一頁
        </BaseButton>

        <div class="page-numbers">
          <button
            v-for="page in visiblePages"
            :key="page"
            @click="goToPage(page)"
            :class="['page-number', { 'active': page === currentPage }]"
          >
            {{ page }}
          </button>
        </div>

        <BaseButton 
          variant="ghost" 
          size="sm" 
          :disabled="currentPage === totalPages"
          @click="goToPage(currentPage + 1)"
          class="pagination-btn"
        >
          下一頁
        </BaseButton>
        
        <BaseButton 
          variant="ghost" 
          size="sm" 
          :disabled="currentPage === totalPages"
          @click="goToPage(totalPages)"
          class="pagination-btn"
        >
          最後一頁
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 空數據狀態 -->
    <BaseSection v-else-if="!loading && notices.length === 0" class="empty-section">
      <div class="empty-content">
        <h3>目前沒有通知</h3>
        <p>暫時沒有任何通知。</p>
        <BaseButton v-if="isTeacher" variant="primary" @click="openCreateModal">
          發布第一個通知
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 搜索無結果狀態 -->
    <BaseSection v-else-if="!loading && searchTerm && filteredNotices.length === 0" class="no-results-section">
      <div class="no-results-content">
        <p>找不到符合條件的通知，請嘗試其他關鍵字。</p>
      </div>
    </BaseSection>

    <!-- 錯誤提示 -->
    <BaseSection v-if="error" class="error-section">
      <div class="error-content">
        <h3>載入失敗</h3>
        <p>{{ error }}</p>
        <BaseButton variant="primary" @click="retryLoad">
          重新載入
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 通知表單彈窗 -->
    <NoticeFormModal
      v-model:show="showFormModal"
      :mode="formMode"
      :notice-id="editingNoticeId"
      @success="handleFormSuccess"
      @close="handleFormClose"
    />

    <!-- 已讀人員列表彈窗 -->
    <BaseModal
      :open="showReadersListModal"
      title="👁️ 已讀人員列表"
      @close="closeReadersModal"
      class="readers-modal"
    >
      <!-- 載入狀態 -->
      <BaseSection v-if="loadingReaders" class="loading-readers">
        <div class="loading-content">
          <p>載入中...</p>
          <Skeleton height="60px" />
          <Skeleton height="60px" />
          <Skeleton height="60px" />
        </div>
      </BaseSection>

      <!-- 已讀人員列表 -->
      <BaseSection v-else-if="readersList.length > 0" class="readers-list-section">
        <div class="readers-stats">
          <p class="stats-text">
            共有 <strong>{{ readersList.length }}</strong> 人已讀此通知
          </p>
        </div>
        
        <div class="readers-grid">
          <div 
            v-for="reader in readersList" 
            :key="reader.userId"
            class="reader-item"
          >
            <div class="reader-info">
              <span class="reader-name">{{ reader.userName }}</span>
              <span class="reader-role" :class="{ 'teacher': reader.userRole === 'teacher' }">
                {{ reader.userRole === 'teacher' ? '教師' : '學生' }}
              </span>
            </div>
            <span class="read-time">{{ formatDateTime(reader.readAt) }}</span>
          </div>
        </div>
      </BaseSection>

      <!-- 無人已讀狀態 -->
      <BaseSection v-else class="no-readers-section">
        <div class="no-readers-content">
          <p>目前還沒有人閱讀此通知</p>
        </div>
      </BaseSection>

      <!-- 底部按鈕 -->
      <template #footer>
        <div class="modal-actions">
          <BaseButton variant="secondary" @click="closeReadersModal">
            關閉
          </BaseButton>
        </div>
      </template>
    </BaseModal>

    <!-- 未讀人員列表彈窗 -->
    <BaseModal
      :open="showUnreadUsersListModal"
      title="📋 未讀人員列表"
      @close="closeUnreadUsersModal"
      class="unread-users-modal"
    >
      <!-- 載入狀態 -->
      <BaseSection v-if="loadingUnreadUsers" class="loading-unread-users">
        <div class="loading-content">
          <p>載入中...</p>
          <Skeleton height="60px" />
          <Skeleton height="60px" />
          <Skeleton height="60px" />
        </div>
      </BaseSection>

      <!-- 未讀人員列表 -->
      <BaseSection v-else-if="unreadUsersList.length > 0" class="unread-users-list-section">
        <div class="unread-users-stats">
          <p class="stats-text">
            共有 <strong>{{ unreadUsersList.length }}</strong> 人尚未閱讀此通知
          </p>
        </div>
        
        <div class="unread-users-grid">
          <div 
            v-for="user in unreadUsersList" 
            :key="user.userId"
            class="unread-user-item"
          >
            <div class="user-info">
              <span class="user-name">{{ user.userName }}</span>
              <span class="user-role" :class="{ 'teacher': user.userRole === 'teacher' }">
                {{ user.userRole === 'teacher' ? '教師' : '學生' }}
              </span>
            </div>
            <span class="unread-status">{{ user.status || '未讀' }}</span>
          </div>
        </div>
      </BaseSection>

      <!-- 聊天橋接組件 -->
      <BaseSection v-if="unreadUsersList.length > 0 && currentNoticeId !== null" class="chat-bridge-section">
        <template #header>
          <h4 class="section-title">💬 發送到聊天室</h4>
        </template>
        
        <NotificationChatBridge 
          :notice-id="currentNoticeId"
          :notice-title="getCurrentNoticeTitle()"
          :auto-fetch="true"
          @success="handleChatBridgeSuccess"
          @error="handleChatBridgeError"
          @progress="handleChatBridgeProgress"
        />
      </BaseSection>

      <!-- 全部已讀狀態 -->
      <BaseSection v-else-if="unreadUsersList.length === 0" class="all-read-section">
        <div class="all-read-content">
          <p>🎉 太棒了！所有人都已經閱讀此通知</p>
        </div>
      </BaseSection>

      <!-- 底部按鈕 -->
      <template #footer>
        <div class="modal-actions">
          <BaseButton variant="secondary" @click="closeUnreadUsersModal">
            關閉
          </BaseButton>
        </div>
      </template>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import axios from 'axios'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import NoticeFormModal from '@/views/business/Notice/NoticeFormModal.vue'
import NotificationChatBridge from '@/components/business/NotificationChatBridge.vue'

const router = useRouter()

// 狀態管理
const loading = ref(false)
const notices = ref([])
const searchTerm = ref('')
const toastMessages = ref([])
const toastId = ref(0)
const error = ref('')

// 分頁相關狀態
const currentPage = ref(1)
const itemsPerPage = 5

// JWT錯誤相關
const showJWTError = ref(false)
const jwtErrorMessage = ref('')

// 彈窗狀態
const showFormModal = ref(false)
const formMode = ref('create')
const editingNoticeId = ref(null)

// 已讀人員彈窗狀態
const showReadersListModal = ref(false)
const loadingReaders = ref(false)
const readersList = ref([])

// 未讀人員彈窗狀態
const showUnreadUsersListModal = ref(false)
const loadingUnreadUsers = ref(false)
const unreadUsersList = ref([])

const currentNoticeId = ref(null)

// 用戶角色
const isTeacher = ref(false)

// 聊天橋接方法
const getCurrentNoticeTitle = () => {
  if (currentNoticeId.value === null) {
    return '通知'
  }
  
  const notice = notices.value.find(n => n.noticeId === currentNoticeId.value)
  return notice?.title || '通知'
}

const handleChatBridgeSuccess = (data) => {
  console.log('✅ 聊天室創建成功:', data)
  showToast('🎉 已成功創建聊天室並通知相關學生！', 'success')
  
  // 重新獲取學生未讀用戶列表
  if (currentNoticeId.value) {
    showUnreadUsersModalFunction(currentNoticeId.value)
  }
}

const handleChatBridgeError = (error) => {
  console.error('❌ 聊天橋接錯誤:', error)
  showToast('創建聊天室失敗：' + error, 'error')
}

const handleChatBridgeProgress = (step) => {
  console.log('📊 執行進度:', step)
}

// 計算屬性
const filteredNotices = computed(() => {
  if (!searchTerm.value.trim()) {
    return notices.value
  }

  const term = searchTerm.value.toLowerCase()
  return notices.value.filter(notice => {
    const searchableText = (
      notice.title + ' ' +
      notice.content + ' ' +
      (notice.courseName || '') + ' ' +
      (notice.teacherName || '')
    ).toLowerCase()
    return searchableText.includes(term)
  })
})

// 分頁計算屬性
const totalPages = computed(() => {
  return Math.ceil(filteredNotices.value.length / itemsPerPage)
})

const currentPageNotices = computed(() => {
  const start = (currentPage.value - 1) * itemsPerPage
  const end = start + itemsPerPage
  return filteredNotices.value.slice(start, end)
})

const visiblePages = computed(() => {
  const total = totalPages.value
  const current = currentPage.value
  const pages = []

  const range = 2
  let start = Math.max(1, current - range)
  let end = Math.min(total, current + range)

  if (end - start < 4) {
    if (start === 1) {
      end = Math.min(total, start + 4)
    } else if (end === total) {
      start = Math.max(1, end - 4)
    }
  }

  for (let i = start; i <= end; i++) {
    pages.push(i)
  }

  return pages
})

// 分頁函數
const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

// 監聽搜索變化，重置到第一頁
watch(searchTerm, () => {
  currentPage.value = 1
})

// 監聽過濾結果變化，確保當前頁有效
watch(filteredNotices, () => {
  if (currentPage.value > totalPages.value && totalPages.value > 0) {
    currentPage.value = totalPages.value
  }
})

// JWT 工具函數
const getRawToken = () => {
  return localStorage.getItem('jwtToken')
}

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

  const base64Regex = /^[A-Za-z0-9+/\-_]*={0,2}$/
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i] || !base64Regex.test(parts[i])) {
      return { valid: false, error: `JWT第${i + 1}部分包含無效字符` }
    }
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

// 改進的axios函數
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

  console.log(`🚀 發送安全請求到: ${url}`)

  try {
    const response = await axios({
      url,
      method: options.method || 'GET',
      headers,
      data: options.data,
      ...options
    })

    console.log(`📥 響應狀態: ${response.status}`)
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
  console.log('🔧 修復JWT並重新登入...')
  
  localStorage.removeItem('jwtToken')
  localStorage.removeItem('userInfo')
  localStorage.removeItem('refreshToken')
  
  dismissJWTError()
  router.push('/login')
}

// 載入用戶角色信息
const loadUserRole = async () => {
  try {
    if (!isAuthenticated()) {
      console.warn('⚠️ Token無效，跳轉登入頁面')
      router.push('/login')
      return
    }

    // 優先從localStorage獲取緩存的用戶信息
    const cachedUserInfo = localStorage.getItem('userInfo')
    if (cachedUserInfo) {
      try {
        const userInfo = JSON.parse(cachedUserInfo)
        isTeacher.value = userInfo.role === 'teacher'
        console.log('✅ 使用緩存的用戶角色:', userInfo.role)
        return
      } catch (e) {
        localStorage.removeItem('userInfo')
      }
    }

    // 嘗試從JWT token中提取用戶信息
    const token = getRawToken()
    if (token) {
      const validation = safeJWTValidation(token)
      if (validation.valid) {
        const payload = validation.payload
        const userRole = payload.role || payload.authorities?.[0] || 'user'
        isTeacher.value = userRole === 'teacher'
        console.log('✅ 從Token獲取用戶角色成功:', userRole)
        return
      }
    }

    // 嘗試API端點
    const apiEndpoints = [
      'http://localhost:8080/EAMS/api/member/profile',
      'http://localhost:8080/EAMS/api/getsession',
      'http://localhost:8080/EAMS/api/user/current'
    ]

    for (const endpoint of apiEndpoints) {
      try {
        console.log(`🧪 嘗試端點: ${endpoint}`)
        const response = await authenticatedRequest(endpoint)
        
        const result = response.data
        const userData = result.member || result.data || result
        
        if (userData && userData.role) {
          isTeacher.value = userData.role === 'teacher'
          console.log('✅ 載入用戶角色成功:', userData.role)
          
          // 緩存用戶信息
          localStorage.setItem('userInfo', JSON.stringify({
            id: userData.id,
            name: userData.name || userData.username,
            role: userData.role
          }))
          return
        }
      } catch (error) {
        console.warn(`⚠️ ${endpoint} 失敗:`, error.message)
        continue
      }
    }

    console.warn('⚠️ 無法確定用戶角色，設置為學生')
    isTeacher.value = false
    
  } catch (error) {
    console.error('⚠ 載入用戶角色失敗:', error)
    isTeacher.value = false
  }
}

// 新增：更新通知卡片中的已讀數量顯示
const updateNoticeReadCount = (noticeId, studentReadCount) => {
  const notice = notices.value.find(n => n.noticeId === noticeId)
  if (notice) {
    // 更新為學生專用的計數
    notice.readCount = studentReadCount
    notice.studentReadCount = studentReadCount // 備用欄位
    
    // 重新計算閱讀率（基於學生總數）
    if (notice.totalStudents > 0) {
      notice.readRate = (studentReadCount / notice.totalStudents) * 100
    }
  }
}

// 新增：更新通知卡片中的未讀數量顯示
const updateNoticeUnreadCount = (noticeId, studentUnreadCount) => {
  const notice = notices.value.find(n => n.noticeId === noticeId)
  if (notice) {
    notice.unreadCount = studentUnreadCount
    notice.studentUnreadCount = studentUnreadCount // 備用欄位
  }
}

// 新增：計算單個通知的學生統計數據
const calculateStudentStats = async (notice) => {
  try {
    // 如果已經有學生專用數據，就不重複計算
    if (notice.studentReadCount !== undefined) {
      return
    }

    // 獲取已讀學生數據
    const readersResponse = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${notice.noticeId}/readers`)
    if (readersResponse.data.success) {
      const allReaders = readersResponse.data.data || []
      const studentReaders = allReaders.filter(reader => 
        reader.userRole === 'student' || 
        reader.userRole === '學生' ||
        (reader.userRole !== 'teacher' && reader.userRole !== '教師')
      )
      notice.readCount = studentReaders.length
      notice.studentReadCount = studentReaders.length
    }

    // 獲取未讀學生數據
    const unreadResponse = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${notice.noticeId}/unread-users`)
    if (unreadResponse.data.success) {
      const allUnreadUsers = unreadResponse.data.data || []
      const studentUnreadUsers = allUnreadUsers.filter(user => 
        user.userRole === 'student' || 
        user.userRole === '學生' ||
        (user.userRole !== 'teacher' && user.userRole !== '教師')
      )
      notice.unreadCount = studentUnreadUsers.length
      notice.studentUnreadCount = studentUnreadUsers.length
    }

    // 計算學生總數和閱讀率
    const totalStudents = notice.readCount + notice.unreadCount
    notice.totalStudents = totalStudents
    notice.readRate = totalStudents > 0 ? (notice.readCount / totalStudents) * 100 : 0

    console.log(`📊 通知 ${notice.noticeId} 學生統計 - 已讀: ${notice.readCount}, 未讀: ${notice.unreadCount}, 總計: ${totalStudents}`)

  } catch (error) {
    console.warn(`⚠️ 計算通知 ${notice.noticeId} 的學生統計失敗:`, error.message)
    // 如果計算失敗，保持原始數據
  }
}

// 修正：載入通知列表 - 在初始載入時就過濾學生數據
const loadNotices = async () => {
  try {
    loading.value = true
    error.value = ''
    
    if (!isAuthenticated()) {
      console.warn('⚠️ Token無效，跳轉登入頁面')
      router.push('/login')
      return
    }
    
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices`)
    const result = response.data

    if (result.success) {
      notices.value = result.data || []
      
      // 🔥 關鍵修改：為每個通知計算學生專用的統計數據
      for (const notice of notices.value) {
        await calculateStudentStats(notice)
      }
      
    } else {
      throw new Error(result.message || '載入通知失敗')
    }
  } catch (err) {
    console.error('載入通知失敗:', err)
    error.value = err.message || '載入通知失敗，請檢查網路連接'
    showToast('載入通知失敗：' + error.value, 'error')
    
    if (err.message?.includes('401') || err.message?.includes('未登入')) {
      router.push('/login')
    }
  } finally {
    loading.value = false
  }
}

// 修正：顯示已讀人員彈窗 - 只載入和顯示學生
const showReadersModal = async (noticeId) => {
  if (!isTeacher.value) {
    showToast('只有教師可以查看已讀狀態', 'error')
    return
  }

  currentNoticeId.value = noticeId
  showReadersListModal.value = true
  
  try {
    loadingReaders.value = true
    readersList.value = []

    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId}/readers`)
    const result = response.data

    if (result.success) {
      // 🔥 關鍵修改：只保留學生的閱讀記錄
      const allReaders = result.data || []
      readersList.value = allReaders.filter(reader => 
        reader.userRole === 'student' || 
        reader.userRole === '學生' ||
        (reader.userRole !== 'teacher' && reader.userRole !== '教師')
      )
      
      console.log(`📊 原始閱讀人數: ${allReaders.length}, 過濾後學生人數: ${readersList.value.length}`)
      
      // 更新通知卡片中的顯示數據
      updateNoticeReadCount(noticeId, readersList.value.length)
    } else {
      throw new Error(result.message || '載入已讀人員失敗')
    }
  } catch (error) {
    console.error('載入已讀人員失敗:', error)
    showToast('載入已讀人員失敗：' + error.message, 'error')
    showReadersListModal.value = false
  } finally {
    loadingReaders.value = false
  }
}

// 修正：顯示未讀人員彈窗 - 只載入和顯示學生
const showUnreadUsersModalFunction = async (noticeId) => {
  if (!isTeacher.value) {
    showToast('只有教師可以查看未讀狀態', 'error')
    return
  }

  currentNoticeId.value = noticeId
  showUnreadUsersListModal.value = true
  
  try {
    loadingUnreadUsers.value = true
    unreadUsersList.value = []

    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId}/unread-users`)
    const result = response.data

    if (result.success) {
      // 🔥 關鍵修改：只保留學生的未讀記錄
      const allUnreadUsers = result.data || []
      unreadUsersList.value = allUnreadUsers.filter(user => 
        user.userRole === 'student' || 
        user.userRole === '學生' ||
        (user.userRole !== 'teacher' && user.userRole !== '教師')
      )
      
      console.log(`📊 原始未讀人數: ${allUnreadUsers.length}, 過濾後學生人數: ${unreadUsersList.value.length}`)
      
      // 更新通知卡片中的顯示數據
      updateNoticeUnreadCount(noticeId, unreadUsersList.value.length)
    } else {
      throw new Error(result.message || '載入未讀人員失敗')
    }
  } catch (error) {
    console.error('載入未讀人員失敗:', error)
    showToast('載入未讀人員失敗：' + error.message, 'error')
    showUnreadUsersListModal.value = false
  } finally {
    loadingUnreadUsers.value = false
  }
}

// 關閉已讀人員彈窗
const closeReadersModal = () => {
  showReadersListModal.value = false
  currentNoticeId.value = null
  readersList.value = []
}

// 關閉未讀人員彈窗
const closeUnreadUsersModal = () => {
  showUnreadUsersListModal.value = false
  currentNoticeId.value = null
  unreadUsersList.value = []
}

// 重新載入
const retryLoad = async () => {
  await loadUserRole()
  await loadNotices()
}

// 搜索處理
const handleSearch = () => {
  // 本地篩選，不需特殊處理
}

// 查看通知詳情
const viewNoticeDetail = (noticeId) => {
  router.push(`/notice/${noticeId}`)
  // 🔥 新增：觸發 Header 更新通知計數
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent('notification-read'))
  }, 500) // 延遲500ms確保頁面跳轉完成
}

// 打開創建彈窗
const openCreateModal = () => {
  if (!isTeacher.value) {
    showToast('您沒有權限創建通知', 'error')
    return
  }
  formMode.value = 'create'
  editingNoticeId.value = null
  showFormModal.value = true
}

// 打開編輯彈窗
const openEditModal = (noticeId) => {
  if (!isTeacher.value) {
    showToast('您沒有權限編輯通知', 'error')
    return
  }
  formMode.value = 'edit'
  editingNoticeId.value = noticeId
  showFormModal.value = true
}

// 處理表單成功
const handleFormSuccess = (data) => {
  loadNotices()
  showToast(
    formMode.value === 'create' ? '通知發布成功！' : '通知更新成功！',
    'success'
  )
  
  // 🔥 新增：如果是創建新通知，觸發 Header 更新
  if (formMode.value === 'create') {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('new-notification-created'))
    }, 1000)
  }
}

//  新增：通知已讀狀態變更函數（如果你的 API 支持標記已讀）
const markNoticeAsRead = async (noticeId) => {
  try {
    await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId}/read`, {
      method: 'POST'
    })
    
    // 更新本地狀態
    const notice = notices.value.find(n => n.noticeId === noticeId)
    if (notice) {
      notice.isRead = true
    }
    
    // 觸發 Header 更新
    window.dispatchEvent(new CustomEvent('notification-read'))
    
  } catch (error) {
    console.error('標記通知已讀失敗:', error)
  }
}

// 處理表單關閉
const handleFormClose = () => {
  editingNoticeId.value = null
}

// 刪除通知
const deleteNotice = async (noticeId) => {
  if (!isTeacher.value) {
    showToast('您沒有權限刪除通知', 'error')
    return
  }

  if (!confirm('確定要刪除此通知嗎？此操作無法復原，相關留言也會一併刪除。')) {
    return
  }

  try {
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId}`, {
      method: 'DELETE'
    })

    const result = response.data

    if (result.success) {
      showToast('通知刪除成功', 'success')
      loadNotices()
    } else {
      throw new Error(result.message || '刪除失敗')
    }
  } catch (error) {
    console.error('刪除通知失敗:', error)
    showToast('刪除通知失敗：' + error.message, 'error')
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
  setTimeout(() => removeToast(id), 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 格式化日期時間
const formatDateTime = (dateTimeStr) => {
  const date = new Date(dateTimeStr)
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 新增：快速重新計算所有通知的學生統計（可選功能）
const recalculateAllStudentStats = async () => {
  console.log('🔄 重新計算所有通知的學生統計...')
  for (const notice of notices.value) {
    await calculateStudentStats(notice)
  }
  console.log('✅ 學生統計重新計算完成')
}

// 組件掛載時初始化
onMounted(async () => {
  await retryLoad()
  
  // 🔥 新增：監聽來自 Header 的刷新請求
  window.addEventListener('refresh-notice-list', () => {
    console.log('收到 Header 的刷新請求')
    loadNotices()
  })
})



// 暴露重新計算方法（調試用）
defineExpose({
  recalculateAllStudentStats
})
</script>

<style scoped>
.notice-list-page {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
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

.search-section {
  margin-bottom: 20px;
}

.search-input {
  position: relative;
  max-width: 400px;
  width: 300px;
  z-index: 10;
  margin-right: 230px;
}

.loading-section,
.empty-section,
.no-results-section,
.error-section {
  margin-bottom: 20px;
}

.loading-content,
.empty-content,
.no-results-content,
.error-content {
  text-align: center;
  padding: 40px 20px;
}

/* 分頁信息樣式 */
.pagination-info {
  margin-bottom: 16px;
  text-align: center;
}

.info-text {
  color: #6b7280;
  font-size: 14px;
  font-weight: 500;
}

.notices-grid {
  display: grid;
  gap: 16px;
  margin-bottom: 24px;
}

.notice-card {
  padding: 20px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: white;
}

.notice-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  border-color: #d1d5db;
}

.notice-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
  gap: 16px;
}

.notice-title-area {
  flex: 1;
}

.notice-title {
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.new-badge {
  font-size: 12px;
  padding: 2px 8px;
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  border-radius: 12px;
  font-weight: bold;
}

.notice-date {
  font-size: 14px;
  color: #6b7280;
  white-space: nowrap;
}

.notice-meta {
  display: flex;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.meta-tag {
  font-size: 14px;
  padding: 4px 8px;
  background: #f3f4f6;
  color: #4b5563;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
}

/* 已讀人數標籤樣式 */
.read-count-tag {
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 600;
}

.read-count-tag:hover {
  background: linear-gradient(135deg, #059669, #047857);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(16, 185, 129, 0.3);
}

.notice-preview {
  color: #4b5563;
  line-height: 1.6;
  margin-bottom: 16px;
  font-size: 15px;
}

.notice-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f3f4f6;
}

/* 未讀人數標籤樣式 */
.unread-count-tag {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 600;
}

.unread-count-tag:hover {
  background: linear-gradient(135deg, #dc2626, #b91c1c);
  transform: translateY(-1px);
  box-shadow: 0 2px 4px rgba(239, 68, 68, 0.3);
}

/* 總計標籤樣式 */
.total-count-tag {
  background: linear-gradient(135deg, #6366f1, #4f46e5);
  color: white;
  font-weight: 600;
}

/* 分頁控制樣式 */
.pagination-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 24px;
  padding: 20px 0;
  flex-wrap: wrap;
}

.pagination-btn {
  min-width: 80px;
}

.page-numbers {
  display: flex;
  gap: 4px;
  margin: 0 12px;
}

.page-number {
  width: 40px;
  height: 40px;
  border: 1px solid #d1d5db;
  background: white;
  color: #374151;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.page-number:hover {
  background: #f3f4f6;
  border-color: #9ca3af;
}

.page-number.active {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
  border-color: #1d4ed8;
  font-weight: 600;
}

.page-number.active:hover {
  background: linear-gradient(135deg, #1d4ed8, #1e40af);
}

/* 已讀人員彈窗樣式 */
.readers-modal :deep(.modal-content) {
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
}

/* 未讀人員彈窗樣式 */
.unread-users-modal :deep(.modal-content) {
  max-width: 600px;
  width: 90%;
  max-height: 80vh;
}

.loading-unread-users {
  margin-bottom: 16px;
}

.unread-users-stats {
  margin-bottom: 20px;
  padding: 16px;
  background: linear-gradient(135deg, #fef2f2, #fee2e2);
  border-radius: 8px;
  border: 1px solid #fecaca;
}

.unread-users-grid {
  display: grid;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.unread-user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #fef2f2;
  border-radius: 8px;
  border: 1px solid #fecaca;
  transition: background-color 0.2s ease;
}

.unread-user-item:hover {
  background: #fee2e2;
}

.unread-status {
  font-size: 13px;
  color: #dc2626;
  font-weight: 600;
  padding: 4px 8px;
  background: #fecaca;
  border-radius: 12px;
}

.all-read-section {
  margin-bottom: 16px;
}

.all-read-content {
  text-align: center;
  padding: 40px 20px;
  color: #059669;
  font-size: 16px;
  font-weight: 600;
}

.loading-readers {
  margin-bottom: 16px;
}

.readers-stats {
  margin-bottom: 20px;
  padding: 16px;
  background: linear-gradient(135deg, #f0f9ff, #e0f2fe);
  border-radius: 8px;
  border: 1px solid #bae6fd;
}

.stats-text {
  margin: 0;
  color: #0c4a6e;
  font-size: 16px;
  text-align: center;
}

.readers-grid {
  display: grid;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.reader-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  transition: background-color 0.2s ease;
}

.reader-item:hover {
  background: #f3f4f6;
}

.reader-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.reader-name {
  font-weight: 600;
  color: #1f2937;
  font-size: 15px;
}

.reader-role {
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 12px;
  font-weight: 600;
  background: #e5e7eb;
  color: #6b7280;
}

.reader-role.teacher {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
}

.read-time {
  font-size: 13px;
  color: #9ca3af;
}

.no-readers-section {
  margin-bottom: 16px;
}

.no-readers-content {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
  font-style: italic;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  padding: 0;
}

/* 聊天橋接相關樣式 */
.chat-bridge-section {
  margin-top: 16px;
  border-top: 1px solid #e5e7eb;
  padding-top: 16px;
}

.section-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .notice-list-page {
    padding: 16px;
  }
  
  .notice-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .notice-date {
    white-space: normal;
  }
  
  .notice-meta {
    flex-direction: column;
    gap: 8px;
  }
  
  .notice-actions {
    justify-content: center;
  }

  .pagination-controls {
    flex-direction: column;
    gap: 16px;
  }

  .page-numbers {
    margin: 0;
  }

  .readers-modal :deep(.modal-content) {
    width: 95%;
    max-height: 90vh;
  }

  .reader-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .read-time {
    align-self: flex-end;
  }
  
  .jwt-error-content {
    margin: 20px;
    width: auto;
  }
}
</style>