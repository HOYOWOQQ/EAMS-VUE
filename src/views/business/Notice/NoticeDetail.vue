<template>
  <div class="notice-detail-page">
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
    <div v-if="loading" class="loading-container">
      <BaseSection>
        <div class="loading-content">
          <p>載入中...</p>
          <Skeleton height="200px" />
          <Skeleton height="300px" />
        </div>
      </BaseSection>
    </div>

    <!-- 通知詳情內容 -->
    <div v-else-if="currentNotice">
      <!-- 頁面標題 -->
      <PageTitleBar 
        :title="currentNotice.title"
        subtitle="通知詳情"
      >
        <template #actions>
          <BaseButton variant="secondary" @click="goBack">
            ← 返回列表
          </BaseButton>
          <div v-if="isTeacher" class="teacher-actions">
            <BaseButton variant="secondary" @click="openEditModal">
              編輯
            </BaseButton>
            <BaseButton variant="danger" @click="deleteNotice">
              刪除
            </BaseButton>
          </div>
        </template>
      </PageTitleBar>

      <!-- 通知元信息 -->
      <BaseSection class="notice-meta-section">
        <div class="notice-meta">
          <div class="meta-item">
            <span class="meta-label">📚 課程：</span>
            <span class="meta-value">{{ currentNotice.courseName || '未知課程' }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">👨‍🏫 發布者：</span>
            <span class="meta-value">{{ currentNotice.teacherName || '未知教師' }}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">🕒 發布時間：</span>
            <span class="meta-value">{{ formatDateTime(currentNotice.createdAt) }}</span>
          </div>
        </div>
      </BaseSection>

      <!-- 通知內容 -->
      <BaseSection class="notice-content-section">
        <template #header>
          <h3 class="section-title">📄 通知內容</h3>
        </template>
        <div class="notice-content">{{ currentNotice.content }}</div>
      </BaseSection>

      <!-- 留言區域 -->
      <BaseSection class="comments-section">
        <template #header>
          <h3 class="section-title">💬 留言區 ({{ comments.length }} 則留言)</h3>
        </template>
        
        <ToastHost :messages="toastMessages" @close="removeToast" />

        <!-- 留言列表 -->
        <div v-if="comments.length > 0" class="comments-list">
          <div v-for="comment in comments" :key="comment.commentId" class="comment-wrapper">
            <!-- 主留言 -->
            <div class="comment-item">
              <div class="comment-header">
                <div class="user-info">
                  <span class="user-name">{{ comment.userName || '未知用戶' }}</span>
                  <span class="user-role" :class="{ 'teacher': comment.userRole === 'teacher' }">
                    {{ comment.userRole === 'teacher' ? '教師' : '學生' }}
                  </span>
                </div>
                <span class="comment-time">{{ formatDateTime(comment.createdAt) }}</span>
              </div>

              <!-- 留言內容 -->
              <div v-if="!editingComments[comment.commentId]" class="comment-content">
                {{ comment.content }}
              </div>

              <!-- 編輯表單 -->
              <div v-else class="edit-form">
                <form @submit.prevent="updateComment(comment.commentId)">
                  <textarea
                    v-model="editingContent[comment.commentId]"
                    required
                    class="edit-textarea"
                  />
                  <div class="form-actions">
                    <BaseButton type="submit" variant="primary" size="sm">更新留言</BaseButton>
                    <BaseButton type="button" variant="secondary" size="sm" @click="cancelEdit(comment.commentId)">取消</BaseButton>
                  </div>
                </form>
              </div>

              <!-- 留言操作按鈕 -->
              <div class="comment-actions">
                <BaseButton variant="ghost" size="sm" @click="showReplyForm(comment.commentId)">
                  回復
                </BaseButton>
                
                <!-- 展開/收起回復按鈕 -->
                <BaseButton 
                  v-if="comment.replies && comment.replies.length > 0"
                  variant="ghost" 
                  size="sm" 
                  @click="toggleReplies(comment.commentId)"
                  class="toggle-replies-btn"
                >
                  <span class="arrow" :class="{ 'expanded': expandedReplies[comment.commentId] }">▼</span>
                  {{ expandedReplies[comment.commentId] ? comment.replies.length + ' 則回復' : '展開回復' }}
                </BaseButton>

                <!-- 只有留言作者才能編輯和刪除 -->
                <template v-if="isCommentAuthor(comment)">
                  <BaseButton variant="ghost" size="sm" @click="editComment(comment.commentId)">
                    編輯
                  </BaseButton>
                  <BaseButton variant="danger" size="sm" @click="deleteComment(comment.commentId)">
                    刪除
                  </BaseButton>
                </template>
              </div>

              <!-- 回復表單 -->
              <div v-if="showingReplyForms[comment.commentId]" class="reply-form">
                <form @submit.prevent="createReply(comment.commentId)">
                  <textarea
                    v-model="replyContent[comment.commentId]"
                    placeholder="請輸入回復內容..."
                    required
                    class="reply-textarea"
                  />
                  <div class="form-actions">
                    <BaseButton type="submit" variant="primary" size="sm">發布回復</BaseButton>
                    <BaseButton type="button" variant="secondary" size="sm" @click="hideReplyForm(comment.commentId)">取消</BaseButton>
                  </div>
                </form>
              </div>

              <!-- 回復列表 -->
              <div v-if="comment.replies && comment.replies.length > 0 && expandedReplies[comment.commentId]" class="replies-list">
                <div v-for="reply in comment.replies" :key="reply.commentId" class="reply-item">
                  <div class="comment-header">
                    <div class="user-info">
                      <span class="user-name">{{ reply.userName || '未知用戶' }}</span>
                      <span class="user-role" :class="{ 'teacher': reply.userRole === 'teacher' }">
                        {{ reply.userRole === 'teacher' ? '教師' : '學生' }}
                      </span>
                    </div>
                    <span class="comment-time">{{ formatDateTime(reply.createdAt) }}</span>
                  </div>

                  <!-- 回復內容 -->
                  <div v-if="!editingComments[reply.commentId]" class="comment-content">
                    {{ reply.content }}
                  </div>

                  <!-- 編輯表單 -->
                  <div v-else class="edit-form">
                    <form @submit.prevent="updateComment(reply.commentId)">
                      <textarea
                        v-model="editingContent[reply.commentId]"
                        required
                        class="edit-textarea"
                      />
                      <div class="form-actions">
                        <BaseButton type="submit" variant="primary" size="sm">更新留言</BaseButton>
                        <BaseButton type="button" variant="secondary" size="sm" @click="cancelEdit(reply.commentId)">取消</BaseButton>
                      </div>
                    </form>
                  </div>

                  <!-- 回復操作按鈕 -->
                  <div class="comment-actions">
                    <!-- 只有回復作者才能編輯和刪除 -->
                    <template v-if="isCommentAuthor(reply)">
                      <BaseButton variant="ghost" size="sm" @click="editComment(reply.commentId)">
                        編輯
                      </BaseButton>
                      <BaseButton variant="danger" size="sm" @click="deleteComment(reply.commentId)">
                        刪除
                      </BaseButton>
                    </template>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 無留言狀態 -->
        <div v-else class="no-comments">
          <p>目前沒有留言，成為第一個留言的人吧！</p>
        </div>

        <!-- 新增留言表單 -->
        <div class="new-comment-form">
          <h4 class="form-title">發表留言</h4>
          <form @submit.prevent="createComment">
            <textarea
              v-model="newCommentContent"
              placeholder="請輸入留言內容..."
              required
              class="new-comment-textarea"
            />
            <div class="form-actions">
              <BaseButton type="submit" variant="primary" :loading="submittingComment">
                發布留言
              </BaseButton>
              <BaseButton type="button" variant="secondary" @click="goBack">
                返回列表
              </BaseButton>
            </div>
          </form>
        </div>
      </BaseSection>
    </div>

    <!-- 錯誤狀態 -->
    <BaseSection v-else-if="error" class="error-section">
      <div class="error-content">
        <h3>載入失敗</h3>
        <p>{{ error }}</p>
        <BaseButton variant="primary" @click="loadNoticeDetail">
          重新載入
        </BaseButton>
      </div>
    </BaseSection>

    <!-- 編輯通知彈窗 -->
    <NoticeFormModal
      v-model:show="showEditModal"
      mode="edit"
      :notice-id="noticeId"
      @success="handleEditSuccess"
      @close="handleEditClose"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import axios from 'axios'
import BaseButton from '@/components/base/BaseButton.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import NoticeFormModal from '@/views/business/Notice/NoticeFormModal.vue'

const router = useRouter()
const route = useRoute()

// 狀態管理
const loading = ref(false)
const submittingComment = ref(false)
const currentNotice = ref(null)
const comments = ref([])
const toastMessages = ref([])
const toastId = ref(0)
const error = ref('')

// JWT錯誤相關
const showJWTError = ref(false)
const jwtErrorMessage = ref('')

// 編輯彈窗狀態
const showEditModal = ref(false)

// 表單狀態
const newCommentContent = ref('')
const editingComments = reactive({})
const editingContent = reactive({})
const showingReplyForms = reactive({})
const replyContent = reactive({})
const expandedReplies = reactive({})

// 通知ID
const noticeId = ref(route.params.id as string)

// 用戶角色和信息
const isTeacher = ref(false)
const currentUser = ref(null)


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

// 載入用戶角色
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
        currentUser.value = userInfo
        console.log('✅ 使用緩存的用戶信息:', userInfo)
        return userInfo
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
        const userInfo = {
          id: payload.userId || payload.sub || payload.id,
          name: payload.name || payload.username || '用戶',
          role: payload.role || payload.authorities?.[0] || 'user'
        }
        
        if (userInfo.id) {
          isTeacher.value = userInfo.role === 'teacher'
          currentUser.value = userInfo
          localStorage.setItem('userInfo', JSON.stringify(userInfo))
          console.log('✅ 從Token獲取用戶信息成功:', userInfo)
          return userInfo
        }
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
          currentUser.value = userData
          
          localStorage.setItem('userInfo', JSON.stringify(userData))
          console.log('✅ 載入用戶角色成功:', userData.role)
          return userData
        }
      } catch (error) {
        console.warn(`⚠️ ${endpoint} 失敗:`, error.message)
        continue
      }
    }

    console.warn('⚠️ 無法確定用戶信息')
    isTeacher.value = false
    currentUser.value = null
    
  } catch (error) {
    console.error('⚠ 載入用戶角色失敗:', error)
    isTeacher.value = false
    currentUser.value = null
  }
}

// 載入通知詳情
const loadNoticeDetail = async () => {
  if (!noticeId.value) {
    router.push('/notices')
    return
  }

  try {
    loading.value = true
    error.value = ''

    if (!isAuthenticated()) {
      console.warn('⚠️ Token無效，跳轉登入頁面')
      router.push('/login')
      return
    }

    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId.value}`)
    const result = response.data

    if (result.success) {
      currentNotice.value = result.data
      comments.value = result.data.comments || []
      
      // 初始化回復展開狀態
      comments.value.forEach(comment => {
        if (comment.replies && comment.replies.length > 0) {
          expandedReplies[comment.commentId] = true
        }
      })
    } else {
      throw new Error(result.message || '載入通知詳情失敗')
    }
  } catch (err) {
    console.error('載入通知詳情失敗:', err)
    error.value = err.message || '載入通知詳情失敗'
    showToast('載入通知詳情失敗：' + error.value, 'error')
    
    if (err.message?.includes('401')) {
      router.push('/login')
    } else if (err.message?.includes('403') || err.message?.includes('404')) {
      setTimeout(() => {
        router.push('/notices')
      }, 2000)
    }
  } finally {
    loading.value = false
  }
}

// 創建留言
const createComment = async () => {
  const content = newCommentContent.value.trim()
  
  if (!content) {
    showToast('留言內容不能為空', 'error')
    return
  }

  try {
    submittingComment.value = true

    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/comments`, {
      method: 'POST',
      data: {
        noticeId: parseInt(noticeId.value),
        content: content
      }
    })

    const result = response.data

    if (result.success) {
      showToast('留言發布成功', 'success')
      newCommentContent.value = ''
      loadNoticeDetail() // 重新載入通知詳情
    } else {
      throw new Error(result.message || '發布留言失敗')
    }
  } catch (error) {
    console.error('創建留言失敗:', error)
    showToast('創建留言失敗：' + error.message, 'error')
  } finally {
    submittingComment.value = false
  }
}

// 創建回復
const createReply = async (parentCommentId: number) => {
  const content = replyContent[parentCommentId]?.trim()
  
  if (!content) {
    showToast('回復內容不能為空', 'error')
    return
  }

  try {
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/comments`, {
      method: 'POST',
      data: {
        noticeId: parseInt(noticeId.value),
        content: content,
        parentCommentId: parentCommentId
      }
    })

    const result = response.data

    if (result.success) {
      showToast('回復發布成功', 'success')
      hideReplyForm(parentCommentId)
      loadNoticeDetail() // 重新載入通知詳情
    } else {
      throw new Error(result.message || '發布回復失敗')
    }
  } catch (error) {
    console.error('創建回復失敗:', error)
    showToast('創建回復失敗：' + error.message, 'error')
  }
}

// 更新留言
const updateComment = async (commentId: number) => {
  const content = editingContent[commentId]?.trim()
  
  if (!content) {
    showToast('留言內容不能為空', 'error')
    return
  }

  try {
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/comments/${commentId}`, {
      method: 'PUT',
      data: {
        content: content
      }
    })

    const result = response.data

    if (result.success) {
      showToast('留言更新成功', 'success')
      cancelEdit(commentId)
      loadNoticeDetail() // 重新載入通知詳情
    } else {
      throw new Error(result.message || '更新留言失敗')
    }
  } catch (error) {
    console.error('更新留言失敗:', error)
    showToast('更新留言失敗：' + error.message, 'error')
  }
}

// 刪除留言
const deleteComment = async (commentId: number) => {
  if (!confirm('確定要刪除此留言嗎？此操作無法復原。')) {
    return
  }

  try {
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/comments/${commentId}`, {
      method: 'DELETE'
    })

    const result = response.data

    if (result.success) {
      showToast('留言刪除成功', 'success')
      loadNoticeDetail() // 重新載入通知詳情
    } else {
      throw new Error(result.message || '刪除留言失敗')
    }
  } catch (error) {
    console.error('刪除留言失敗:', error)
    showToast('刪除留言失敗：' + error.message, 'error')
  }
}

// 打開編輯彈窗
const openEditModal = () => {
  if (!isTeacher.value) {
    showToast('您沒有權限編輯通知', 'error')
    return
  }
  showEditModal.value = true
}

// 處理編輯成功
const handleEditSuccess = (data: any) => {
  // 重新載入通知詳情
  loadNoticeDetail()
  showToast('通知更新成功！', 'success')
}

// 處理編輯關閉
const handleEditClose = () => {
  // 可以在這裡處理一些清理工作
}

// 刪除通知
const deleteNotice = async () => {
  if (!confirm('確定要刪除此通知嗎？此操作無法復原，相關留言也會一併刪除。')) {
    return
  }

  try {
    const response = await authenticatedRequest(`http://localhost:8080/EAMS/api/notices/${noticeId.value}`, {
      method: 'DELETE'
    })

    const result = response.data

    if (result.success) {
      showToast('通知刪除成功', 'success')
      setTimeout(() => {
        router.push('/notices')
      }, 1000)
    } else {
      throw new Error(result.message || '刪除通知失敗')
    }
  } catch (error) {
    console.error('刪除通知失敗:', error)
    showToast('刪除通知失敗：' + error.message, 'error')
  }
}

// 檢查是否為留言作者
const isCommentAuthor = (comment) => {
  console.log('currentUser:', currentUser.value)
  console.log('comment:', comment)
  if (!currentUser.value || !comment) return false
  // 比對 id（型別轉成字串比較最保險）
  return String(currentUser.value.id) === String(comment.userId)
}

// 編輯留言
const editComment = (commentId: number) => {
  hideAllForms()
  editingComments[commentId] = true
  
  // 找到對應的留言內容
  const findComment = (comments) => {
    for (const comment of comments) {
      if (comment.commentId === commentId) {
        return comment
      }
      if (comment.replies) {
        const found = findComment(comment.replies)
        if (found) return found
      }
    }
    return null
  }
  
  const comment = findComment(comments.value)
  if (comment) {
    editingContent[commentId] = comment.content
  }
}

// 取消編輯
const cancelEdit = (commentId: number) => {
  editingComments[commentId] = false
  delete editingContent[commentId]
}

// 顯示回復表單
const showReplyForm = (commentId: number) => {
  hideAllForms()
  showingReplyForms[commentId] = true
  replyContent[commentId] = ''
}

// 隱藏回復表單
const hideReplyForm = (commentId: number) => {
  showingReplyForms[commentId] = false
  delete replyContent[commentId]
}

// 展開/收起回復
const toggleReplies = (commentId: number) => {
  expandedReplies[commentId] = !expandedReplies[commentId]
}

// 隱藏所有表單
const hideAllForms = () => {
  Object.keys(editingComments).forEach(key => {
    editingComments[key] = false
  })
  Object.keys(showingReplyForms).forEach(key => {
    showingReplyForms[key] = false
  })
}

// 返回列表
const goBack = () => {
  router.push('/notices')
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

// 格式化日期時間
const formatDateTime = (dateTimeStr: string) => {
  const date = new Date(dateTimeStr)
  return date.toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 組件掛載時初始化
onMounted(async () => {
  await loadUserRole()
  await loadNoticeDetail()
  // 自動標記為已讀
  if (noticeDetail.value && !noticeDetail.value.isRead) {
    await markNoticeAsRead(noticeDetail.value.noticeId)
  }
})
</script>

<style scoped>
.notice-detail-page {
  padding: 20px;
  max-width: 1000px;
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

.loading-container {
  margin-bottom: 20px;
}

.loading-content {
  text-align: center;
  padding: 40px 20px;
}

.teacher-actions {
  display: flex;
  gap: 8px;
}

.notice-meta-section {
  margin-bottom: 20px;
}

.notice-meta {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.meta-label {
  font-weight: 600;
  color: #374151;
  margin-right: 8px;
}

.meta-value {
  color: #6b7280;
}

.notice-content-section {
  margin-bottom: 20px;
}

.section-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #1f2937;
}

.notice-content {
  line-height: 1.8;
  color: #374151;
  white-space: pre-line;
  font-size: 16px;
}

.comments-section {
  margin-bottom: 20px;
}

.comments-list {
  margin-bottom: 30px;
}

.comment-wrapper {
  margin-bottom: 20px;
}

.comment-item,
.reply-item {
  padding: 20px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  background: white;
}

.reply-item {
  background: #f9fafb;
  margin-left: 20px;
  margin-bottom: 12px;
}

.comment-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #f3f4f6;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-name {
  font-weight: 600;
  color: #1f2937;
}

.user-role {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 600;
  background: #e5e7eb;
  color: #6b7280;
}

.user-role.teacher {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
}

.comment-time {
  font-size: 14px;
  color: #9ca3af;
}

.comment-content {
  margin-bottom: 12px;
  line-height: 1.6;
  color: #374151;
  white-space: pre-line;
}

.comment-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.toggle-replies-btn .arrow {
  transition: transform 0.3s ease;
  display: inline-block;
  margin-right: 4px;
}

.toggle-replies-btn .arrow.expanded {
  transform: rotate(0deg);
}

.toggle-replies-btn .arrow:not(.expanded) {
  transform: rotate(-90deg);
}

.edit-form,
.reply-form {
  margin: 16px 0;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.edit-textarea,
.reply-textarea,
.new-comment-textarea {
  width: 100%;
  min-height: 100px;
  padding: 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-family: inherit;
  font-size: 14px;
  resize: vertical;
  margin-bottom: 12px;
}

.edit-textarea:focus,
.reply-textarea:focus,
.new-comment-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.replies-list {
  margin-top: 16px;
  padding-left: 20px;
  border-left: 3px solid #e5e7eb;
}

.no-comments {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
  font-style: italic;
}

.new-comment-form {
  margin-top: 30px;
  padding: 20px;
  background: #f9fafb;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.form-title {
  margin: 0 0 16px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1f2937;
}

.new-comment-textarea {
  min-height: 120px;
}

.error-section {
  margin-bottom: 20px;
}

.error-content {
  text-align: center;
  padding: 40px 20px;
  color: #dc2626;
}

/* 響應式設計 */
@media (max-width: 768px) {
  .notice-detail-page {
    padding: 16px;
  }
  
  .notice-meta {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .comment-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .replies-list {
    padding-left: 12px;
    margin-left: 0;
  }
  
  .reply-item {
    margin-left: 0;
  }
  
  .teacher-actions {
    flex-direction: column;
    width: 100%;
    gap: 8px;
  }
  
  .form-actions {
    justify-content: center;
  }
  
  .jwt-error-content {
    margin: 20px;
    width: auto;
  }
}
</style>