<!-- <template>
  <div style="max-width: 800px; margin: 0 auto; padding: 16px;">
    <div style="background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(10px); border-radius: 20px; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1); padding: 32px; animation: fadeIn 0.5s ease forwards; position: relative;">
      <!-- 頂部裝飾條 -->
      <div style="position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(135deg, #feca57, #ff9ff3); border-radius: 20px 20px 0 0;"></div>
      
      <h2 style="font-size: 24px; font-weight: 700; color: #333; margin-bottom: 16px; text-align: center; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
        ✏️ 編輯通知
      </h2>
      
      <!-- 警告提示 -->
      <div style="background: linear-gradient(135deg, #feca57, #ff9ff3); color: white; padding: 16px 24px; border-radius: 15px; margin-bottom: 32px; text-align: center; font-weight: 600; box-shadow: 0 4px 15px rgba(254, 202, 87, 0.3);">
        <p>⚠️ 編輯通知將會更新所有學生看到的內容，請確認修改後再提交</p>
      </div>
      
      <ToastHost :messages="toastMessages" @close="removeToast" />

      <!-- 載入狀態 -->
      <div v-if="loading" style="text-align: center; padding: 48px; color: #667eea;">
        <p>載入中...</p>
        <Skeleton height="60px" style="margin-bottom: 16px;" />
        <Skeleton height="60px" style="margin-bottom: 16px;" />
        <Skeleton height="200px" />
      </div>

      <!-- 表單 -->
      <form v-else @submit.prevent="updateNotice" style="animation: fadeIn 0.5s ease forwards;">
        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #333; font-size: 16px;">
            課程：
          </label>
          <select 
            v-model="form.courseId" 
            required
            style="width: 100%; padding: 15px 20px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 15px; font-size: 16px; background: white; transition: all 0.3s ease; font-family: inherit; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);"
            @focus="$event.target.style.borderColor = '#667eea'; $event.target.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.2)'; $event.target.style.transform = 'translateY(-1px)'"
            @blur="$event.target.style.borderColor = 'rgba(102, 126, 234, 0.2)'; $event.target.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'; $event.target.style.transform = 'translateY(0)'"
            @change="checkFormChanges"
          >
            <option value="">請選擇課程</option>
            <option v-for="course in courses" :key="course.id" :value="course.id">
              {{ course.name }}
            </option>
          </select>
        </div>

        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #333; font-size: 16px;">
            通知標題：
          </label>
          <BaseInput
            v-model="form.title"
            placeholder="請輸入通知標題"
            :maxlength="200"
            required
            @input="checkFormChanges"
          />
        </div>

        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #333; font-size: 16px;">
            通知內容：
          </label>
          <textarea
            v-model="form.content"
            placeholder="請輸入通知內容"
            required
            :rows="12"
            style="width: 100%; padding: 15px 20px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 15px; font-size: 16px; background: white; transition: all 0.3s ease; font-family: inherit; resize: vertical; line-height: 1.6; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);"
            @focus="$event.target.style.borderColor = '#667eea'; $event.target.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.2)'; $event.target.style.transform = 'translateY(-1px)'"
            @blur="$event.target.style.borderColor = 'rgba(102, 126, 234, 0.2)'; $event.target.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'; $event.target.style.transform = 'translateY(0)'"
            @input="autoResize; checkFormChanges()"
          />
        </div>

        <div style="display: flex; gap: 24px; justify-content: center; margin-top: 40px; padding-top: 24px; border-top: 2px solid rgba(102, 126, 234, 0.1);">
          <BaseButton 
            type="submit" 
            variant="primary" 
            :loading="submitting"
            :disabled="submitting"
            style="min-width: 140px; position: relative; overflow: hidden;"
          >
            <span style="position: relative; z-index: 1;">
              {{ submitting ? '更新中...' : '更新通知' }}
            </span>
          </BaseButton>
          <BaseButton variant="secondary" @click="handleCancel" style="min-width: 140px;">
            取消
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter, useRoute, onBeforeRouteLeave } from 'vue-router'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'

const router = useRouter()
const route = useRoute()

// 狀態管理
const loading = ref(false)
const submitting = ref(false)
const courses = ref([])
const toastMessages = ref([])
const toastId = ref(0)
const isFormChanged = ref(false)
const originalData = ref({})

// 表單數據
const form = ref({
  courseId: '',
  title: '',
  content: ''
})

// 通知ID
const noticeId = ref(route.params.id as string)

// API基礎URL
const API_BASE_URL = '/EAMS'

// 通用API請求方法
const apiRequest = async (url: string, options: RequestInit = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${url}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        ...options.headers
      }
    })

    const contentType = response.headers.get('content-type')
    if (!response.ok) {
      let errorMsg = `HTTP ${response.status}`
      if (contentType && contentType.includes('application/json')) {
        const errJson = await response.json()
        errorMsg = errJson.message || errorMsg
      }
      throw new Error(errorMsg)
    }
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error(`期待JSON響應，但收到: ${contentType}`)
    }

    const result = await response.json()
    return result
  } catch (error) {
    console.error('API請求失敗:', error)
    throw error
  }
}

// 載入通知數據
const loadNoticeData = async () => {
  if (!noticeId.value) {
    showToast('無效的通知ID', 'error')
    setTimeout(() => {
      router.push('/notices')
    }, 2000)
    return
  }

  try {
    loading.value = true

    // 同時載入通知詳情和課程列表
    const [noticeResponse, coursesResponse] = await Promise.all([
      apiRequest(`/api/notices/${noticeId.value}`),
      apiRequest('/api/notices/courses')
    ])

    // 適配實際的 API 響應格式
    const noticeSuccess = (noticeResponse.success !== false && noticeResponse.data) || 
                         (noticeResponse.message && noticeResponse.data)
    const coursesSuccess = (coursesResponse.success !== false && coursesResponse.data) || 
                          (coursesResponse.message && coursesResponse.data)

    if (noticeSuccess && coursesSuccess) {
      const notice = noticeResponse.data
      const coursesList = coursesResponse.data

      populateForm(notice, coursesList)
    } else {
      throw new Error(noticeResponse.message || coursesResponse.message || '載入數據失敗')
    }
  } catch (error) {
    console.error('載入數據失敗:', error)
    showToast('載入數據失敗：' + error.message, 'error')
    
    if (error.message?.includes('401')) {
      router.push('/login')
    } else if (error.message?.includes('403') || error.message?.includes('404')) {
      setTimeout(() => {
        router.push('/notices')
      }, 2000)
    }
  } finally {
    loading.value = false
  }
}

// 填充表單
const populateForm = (notice: any, coursesList: any[]) => {
  // 填充課程選項
  courses.value = coursesList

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

  // 重置變更標記
  isFormChanged.value = false
}

// 檢查表單變化
const checkFormChanges = () => {
  const currentData = {
    courseId: form.value.courseId ? parseInt(form.value.courseId) : null,
    title: form.value.title,
    content: form.value.content
  }

  isFormChanged.value = 
    currentData.courseId !== originalData.value.courseId ||
    currentData.title !== originalData.value.title ||
    currentData.content !== originalData.value.content
}

// 更新通知
const updateNotice = async () => {
  // 前端驗證
  if (!validateForm()) {
    return
  }

  // 確認更新
  if (!confirm('確定要儲存對此通知的修改嗎？')) {
    return
  }

  try {
    submitting.value = true

    const formData = {
      courseId: form.value.courseId ? parseInt(form.value.courseId) : null,
      title: form.value.title.trim(),
      content: form.value.content.trim()
    }

    console.log('原始資料:', originalData.value)
    console.log('提交的表單資料:', formData)

    const result = await apiRequest(`/api/notices/${noticeId.value}`, {
      method: 'PUT',
      body: JSON.stringify(formData)
    })

    if (result.success) {
      showToast('通知更新成功！正在跳轉...', 'success')
      isFormChanged.value = false // 清除變更標記
      
      // 跳轉到通知詳情頁面
      setTimeout(() => {
        router.push(`/notice/${noticeId.value}`)
      }, 1000)
    } else {
      throw new Error(result.message || '更新失敗')
    }
  } catch (error) {
    console.error('更新通知失敗:', error)
    showToast('更新通知失敗：' + error.message, 'error')
  } finally {
    submitting.value = false
  }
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

// 自動調整textarea高度
const autoResize = (event: Event) => {
  const target = event.target as HTMLTextAreaElement
  target.style.height = 'auto'
  target.style.height = target.scrollHeight + 'px'
}

// 處理取消按鈕
const handleCancel = () => {
  if (isFormChanged.value) {
    if (confirm('您有未儲存的修改，確定要離開嗎？')) {
      goBack()
    }
  } else {
    goBack()
  }
}

// 返回上一頁
const goBack = () => {
  router.push(`/notice/${noticeId.value}`)
}

// 路由守衛 - 防止意外離開頁面
onBeforeRouteLeave((to, from, next) => {
  if (isFormChanged.value) {
    const answer = confirm('您有未儲存的修改，確定要離開嗎？')
    if (answer) {
      next()
    } else {
      next(false)
    }
  } else {
    next()
  }
})

// 瀏覽器刷新/關閉事件處理
const handleBeforeUnload = (e: BeforeUnloadEvent) => {
  if (isFormChanged.value) {
    e.preventDefault()
    e.returnValue = '您有未儲存的修改，確定要離開嗎？'
  }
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

// 組件掛載時初始化
onMounted(async () => {
  await loadNoticeData()
  // 添加瀏覽器關閉事件監聽
  window.addEventListener('beforeunload', handleBeforeUnload)
})

// 組件卸載時清理
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload)
})
</script>

<style scoped>
@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (max-width: 768px) {
  .form-actions {
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  
  .form-actions > * {
    width: 100%;
    max-width: 300px;
  }
}
</style> -->