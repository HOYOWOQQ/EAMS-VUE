<!-- <template>
  <div style="max-width: 800px; margin: 0 auto; padding: 16px;">
    <div style="background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(10px); border-radius: 20px; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1); padding: 32px; animation: fadeIn 0.5s ease forwards;">
      <h2 style="font-size: 24px; font-weight: 700; color: #333; margin-bottom: 32px; text-align: center; background: linear-gradient(135deg, #667eea, #764ba2); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
        ✏️ 發布新通知
      </h2>
      
      <ToastHost :messages="toastMessages" @close="removeToast" />

      <!-- 載入狀態 -->
      <div v-if="loading" style="text-align: center; padding: 32px; color: #667eea;">
        <p>正在載入課程列表...</p>
        <Skeleton height="60px" style="margin-bottom: 16px;" />
        <Skeleton height="60px" style="margin-bottom: 16px;" />
        <Skeleton height="200px" />
      </div>

      <!-- 表單 -->
      <form v-else @submit.prevent="createNotice" style="animation: fadeIn 0.5s ease forwards;">
        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #333; font-size: 16px;">
            選擇課程：
          </label>
          <select 
            v-model="form.courseId" 
            required
            style="width: 100%; padding: 15px 20px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 15px; font-size: 16px; background: white; transition: all 0.3s ease; font-family: inherit; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);"
            @focus="$event.target.style.borderColor = '#667eea'; $event.target.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.2)'; $event.target.style.transform = 'translateY(-1px)'"
            @blur="$event.target.style.borderColor = 'rgba(102, 126, 234, 0.2)'; $event.target.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'; $event.target.style.transform = 'translateY(0)'"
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
          />
        </div>

        <div style="margin-bottom: 24px;">
          <label style="display: block; margin-bottom: 8px; font-weight: 600; color: #333; font-size: 16px;">
            通知內容：
          </label>
          <textarea
            v-model="form.content"
            placeholder="請輸入通知內容，可以包含課程重點、作業要求、考試資訊等..."
            required
            :rows="12"
            style="width: 100%; padding: 15px 20px; border: 2px solid rgba(102, 126, 234, 0.2); border-radius: 15px; font-size: 16px; background: white; transition: all 0.3s ease; font-family: inherit; resize: vertical; line-height: 1.6; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);"
            @focus="$event.target.style.borderColor = '#667eea'; $event.target.style.boxShadow = '0 4px 20px rgba(102, 126, 234, 0.2)'; $event.target.style.transform = 'translateY(-1px)'"
            @blur="$event.target.style.borderColor = 'rgba(102, 126, 234, 0.2)'; $event.target.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'; $event.target.style.transform = 'translateY(0)'"
            @input="autoResize"
          />
        </div>

        <div style="display: flex; gap: 16px; justify-content: center; margin-top: 32px;">
          <BaseButton 
            type="submit" 
            variant="primary" 
            :loading="submitting"
            :disabled="submitting"
          >
            {{ submitting ? '發布中...' : '發布通知' }}
          </BaseButton>
          <BaseButton variant="secondary" @click="goBack">
            取消
          </BaseButton>
        </div>
      </form>
    </div>

    <!-- 幫助說明 -->
    <div style="background: rgba(255, 255, 255, 0.98); backdrop-filter: blur(10px); border-radius: 20px; box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1); padding: 32px; margin-top: 32px; border-left: 4px solid #667eea;">
      <h3 style="color: #333; margin-bottom: 16px; font-size: 20px; font-weight: 600;">
        📋 通知發布指南
      </h3>
      <ul style="list-style: none; padding: 0;">
        <li style="padding: 12px 0; color: #666; position: relative; padding-left: 32px; font-size: 15px; line-height: 1.6;">
          <span style="position: absolute; left: 0; top: 12px;">💡</span>
          選擇您要發布通知的課程
        </li>
        <li style="padding: 12px 0; color: #666; position: relative; padding-left: 32px; font-size: 15px; line-height: 1.6;">
          <span style="position: absolute; left: 0; top: 12px;">💡</span>
          標題應該簡潔明瞭，讓學生一目了然
        </li>
        <li style="padding: 12px 0; color: #666; position: relative; padding-left: 32px; font-size: 15px; line-height: 1.6;">
          <span style="position: absolute; left: 0; top: 12px;">💡</span>
          內容可以包含課程公告、作業說明、考試資訊等
        </li>
        <li style="padding: 12px 0; color: #666; position: relative; padding-left: 32px; font-size: 15px; line-height: 1.6;">
          <span style="position: absolute; left: 0; top: 12px;">💡</span>
          發布後學生將能在通知列表中看到您的通知
        </li>
        <li style="padding: 12px 0; color: #666; position: relative; padding-left: 32px; font-size: 15px; line-height: 1.6;">
          <span style="position: absolute; left: 0; top: 12px;">💡</span>
          您可以隨時編輯或刪除已發布的通知
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'

const router = useRouter()

// 狀態管理
const loading = ref(false)
const submitting = ref(false)
const courses = ref([])
const toastMessages = ref([])
const toastId = ref(0)

// 表單數據
const form = ref({
  courseId: '',
  title: '',
  content: ''
})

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

// 載入課程列表
const loadCourses = async () => {
  try {
    loading.value = true
    console.log('開始載入課程列表...')
    
    const result = await apiRequest('/api/notices/courses')
    console.log('API 響應結果:', result)

    if ((result.success !== false && result.data) || (result.message && result.data)) {
      courses.value = result.data || []
      console.log('獲取到課程數據:', courses.value)
    } else {
      console.error('API 返回失敗:', result)
      showToast(result.message || '獲取課程列表失敗', 'error')
      
      // 即使API格式不符，如果有data就使用
      if (result.data && Array.isArray(result.data)) {
        courses.value = result.data
      }
    }
  } catch (error) {
    console.error('載入課程失敗:', error)
    showToast('載入課程列表失敗，但您仍可以嘗試發布通知', 'error')
    
    // 如果是認證錯誤，跳轉到登入頁面
    if (error.message?.includes('401')) {
      router.push('/login')
      return
    }
    
    courses.value = []
  } finally {
    loading.value = false
    console.log('載入課程流程結束')
  }
}

// 創建通知
const createNotice = async () => {
  // 前端驗證
  if (!validateForm()) {
    return
  }

  try {
    submitting.value = true

    const formData = {
      courseId: parseInt(form.value.courseId),
      title: form.value.title.trim(),
      content: form.value.content.trim()
    }

    console.log('提交表單數據:', formData)

    const result = await apiRequest('/api/notices', {
      method: 'POST',
      body: JSON.stringify(formData)
    })

    if (result.success) {
      showToast('通知發布成功！正在跳轉...', 'success')
      // 延遲跳轉讓用戶看到成功訊息
      setTimeout(() => {
        router.push('/notices')
      }, 1000)
    } else {
      throw new Error(result.message || '發布失敗')
    }
  } catch (error) {
    console.error('發布通知失敗:', error)
    showToast('發布通知失敗：' + error.message, 'error')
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

  if (form.value.title.trim().length < 5) {
    showToast('通知標題至少需要5個字符', 'error')
    return false
  }

  if (form.value.title.trim().length > 200) {
    showToast('通知標題不能超過200個字符', 'error')
    return false
  }

  if (form.value.content.trim().length < 10) {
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

// 返回上一頁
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

// 組件掛載時初始化
onMounted(async () => {
  await loadCourses()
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
  }
  
  .form-actions > * {
    width: 100%;
    max-width: 300px;
  }
}
</style> -->