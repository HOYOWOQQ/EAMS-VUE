<template>
  <div class="enroll-management-page">
    <!-- 頁面標題 -->
    <PageTitleBar 
      title="課程報名管理系統" 
      subtitle="管理學生課程報名記錄與狀態"
    >
      <template #actions>
        <BaseButton 
          variant="ghost" 
          :loading="loading.refresh"
          @click="refreshData"
        >
          刷新資料
        </BaseButton>
        <BaseButton 
          variant="secondary" 
          @click="showStats = !showStats"
        >
          {{ showStats ? '隱藏統計' : '顯示統計' }}
        </BaseButton>
        <BaseButton 
          variant="primary" 
          @click="exportData"
        >
          匯出報表
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- 統計卡片區域 -->
    <div v-if="showStats" class="stats-section">
      <div class="stats-grid">
        <!-- <BaseSection class="stat-card active" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.activeCount }}</div>
            <div class="stat-label">進行中報名</div>
            <div class="stat-trend">今日新增 +{{ stats.activeToday }}</div>
          </div>
        </BaseSection> -->
        <BaseSection class="stat-card revenue" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.totalStudents }}</div>
            <div class="stat-label">總報名學生</div>
            <!-- <div class="stat-trend">成長 {{ stats.studentGrowth }}%</div> -->
          </div>
        </BaseSection>
        <BaseSection class="stat-card active" shadow="sm" padding="md">
      <div class="stat-content">
        <div class="stat-number">{{ currentClassStudentCount }}</div>
        <div class="stat-label">
          {{ filters.courseId ? '本班級報名學生' : '全部班級報名學生' }}
        </div>
      </div>
    </BaseSection>
        <!-- <BaseSection class="stat-card completed" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.completedCount }}</div>
            <div class="stat-label">已完成課程</div>
            <div class="stat-trend">完成率 {{ stats.completionRate }}%</div>
          </div>
        </BaseSection>
        <BaseSection class="stat-card cancelled" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.cancelledCount }}</div>
            <div class="stat-label">已取消報名</div>
            <div class="stat-trend">取消率 {{ stats.cancellationRate }}%</div>
          </div>
        </BaseSection> -->
       
      </div>
    </div>

    <!-- 功能區塊 -->
    <div class="content-grid">
      <!-- 左側：篩選與快速操作 -->
      <div class="filter-section">
        <!-- 篩選條件 -->
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <h3>篩選條件</h3>
          </template>
          
          <div class="filter-group">
            <label class="form-label">報名狀態</label>
            <BaseSelect
              v-model="filters.status"
              :options="statusOptions"
              placeholder="選擇狀態"
              @update:model-value="applyFilters"
            />
          </div>

          <div class="filter-group">
            <label class="form-label">課程</label>
            <BaseSelect
              v-model="filters.courseId"
              :options="courseOptions"
              placeholder="選擇課程"
              @update:model-value="applyFilters"
            />
          </div>

          <!-- <div class="filter-group">
            <label class="form-label">報名日期</label>
            <div class="date-range">
              <BaseInput 
                v-model="filters.startDate" 
                type="date" 
                @update:model-value="applyFilters"
              />
              <span>至</span>
              <BaseInput 
                v-model="filters.endDate" 
                type="date" 
                @update:model-value="applyFilters"
              />
            </div>
          </div> -->

          <template #footer>
            <div class="filter-actions">
              <BaseButton variant="primary" @click="applyFilters">
                套用篩選
              </BaseButton>
              <BaseButton variant="ghost" @click="clearFilters">
                清除篩選
              </BaseButton>
            </div>
          </template>
        </BaseSection>

        <!-- 快速操作 -->
        <!-- <BaseSection shadow="sm" padding="md">
          <template #header>
            <h3>快速操作</h3>
          </template>
          
          <div class="quick-actions">
            <BaseButton 
              class="action-btn active" 
              variant="ghost"
              @click="quickFilter('ACTIVE')"
            >
              進行中 
              ({{ stats.activeCount }})
            </BaseButton>
            <BaseButton 
              class="action-btn completed" 
              variant="ghost"
              @click="quickFilter('COMPLETED')"
            >
              已完成 
              ({{ stats.completedCount }})
            </BaseButton>
            <BaseButton 
              class="action-btn cancelled" 
              variant="ghost"
              @click="quickFilter('CANCELLED')"
            >
              已取消
               ({{ stats.cancelledCount }})
            </BaseButton>
          </div>
        </BaseSection> -->
      </div>

      <!-- 右側：報名列表 -->
      <div class="list-section">
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <div class="list-header">
              <h3>課程報名列表</h3>
              <div class="list-controls">
                <BaseInput
                  v-model="searchKeyword"
                  placeholder="搜尋學生姓名、課程名稱..."
                  @update:model-value="handleSearch"
                />
                <BaseSelect
                  v-model="sortBy"
                  :options="sortOptions"
                  @update:model-value="applySorting"
                />
              </div>
            </div>
          </template>

          <!-- 表格內容 -->
          <div v-if="loading.list" class="loading-state">
            <Skeleton v-for="i in 5" :key="i" height="80px" />
          </div>
          
          <div v-else-if="paginatedEnrollments.length === 0" class="empty-state">
            <div class="empty-icon">📚</div>
            <div class="empty-text">暫無符合條件的報名記錄</div>
            <BaseButton variant="ghost" @click="clearFilters">
              清除篩選條件
            </BaseButton>
          </div>

          <div v-else class="enroll-table">
            <!-- 表格標題 -->
            <div class="table-header">
              <div class="table-row header">
                <div class="table-cell">報名ID</div>
                <div class="table-cell">學生姓名</div>
                <div class="table-cell">課程名稱</div>
                <div class="table-cell">狀態</div>
                <div class="table-cell">報名時間</div>
                <div class="table-cell">操作</div>
              </div>
            </div>

            <!-- 表格內容 -->
            <div class="table-body">
              <div 
                v-for="enrollment in paginatedEnrollments" 
                :key="enrollment.enrollId"
                class="table-row"
                :class="{ 'highlighted': enrollment.status === 'ACTIVE' }"
              >
                <div class="table-cell">{{ enrollment.enrollId }}</div>
                <div class="table-cell">
                  <div class="student-info">
                    <div class="name">{{ enrollment.studentName }}</div>
                    <div class="id">學生ID: {{ enrollment.studentId }}</div>
                  </div>
                </div>
                <div class="table-cell">
                  <div class="course-info">
                    <div class="course-name">{{ enrollment.courseName }}</div>
                    <div class="course-id">課程ID: {{ enrollment.courseId }}</div>
                  </div>
                </div>
                <div class="table-cell">
                  <span class="status-badge" :class="enrollment.status.toLowerCase()">
                    {{ getStatusText(enrollment.status) }}
                  </span>
                </div>
                <div class="table-cell">
                  <div class="date-info">
                    {{ formatDate(enrollment.enrolledAt) }}
                  </div>
                </div>
                <div class="table-cell">
                  <div class="action-buttons">
                    <BaseButton 
                      size="sm" 
                      variant="ghost"
                      @click="viewDetail(enrollment)"
                    >
                      查看
                    </BaseButton>
                    <BaseButton 
                      v-if="enrollment.status === 'ACTIVE'"
                      size="sm" 
                      variant="danger"
                      @click="cancelEnrollment(enrollment)"
                    >
                      取消報名
                    </BaseButton>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 分頁 -->
          <template #footer>
            <div v-if="filteredEnrollments.length > 0" class="pagination">
              <BaseButton 
                variant="ghost"
                :disabled="currentPage === 1"
                @click="goToPage(currentPage - 1)"
              >
                上一頁
              </BaseButton>
              <span class="page-info">
                第 {{ currentPage }} 頁，共 {{ totalPages }} 頁 ({{ filteredEnrollments.length }} 筆資料)
              </span>
              <BaseButton 
                variant="ghost"
                :disabled="currentPage === totalPages"
                @click="goToPage(currentPage + 1)"
              >
                下一頁
              </BaseButton>
            </div>
          </template>
        </BaseSection>
      </div>
    </div>

    <!-- 詳情彈窗 -->
    <BaseModal 
      :open="showDetailModal" 
      title="報名詳細資訊"
      @close="closeDetailModal"
    >
      <div v-if="detailData" class="detail-content">
        <div class="detail-grid">
          <!-- 報名資訊 -->
          <div class="detail-section">
            <h4>報名資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>報名ID：</strong>{{ detailData.enrollId }}
              </div>
              <div class="info-item">
                <strong>狀態：</strong>
                <span class="status-badge" :class="detailData.status?.toLowerCase()">
                  {{ getStatusText(detailData.status) }}
                </span>
              </div>
              <div class="info-item">
                <strong>報名時間：</strong>{{ formatDate(detailData.enrolledAt) }}
              </div>
            </div>
          </div>

          <!-- 學生資訊 -->
          <div class="detail-section">
            <h4>學生資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>學生ID：</strong>{{ detailData.studentId }}
              </div>
              <div class="info-item">
                <strong>姓名：</strong>{{ detailData.studentName }}
              </div>
            </div>
          </div>

          <!-- 課程資訊 -->
          <div class="detail-section">
            <h4>課程資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>課程ID：</strong>{{ detailData.courseId }}
              </div>
              <div class="info-item">
                <strong>課程名稱：</strong>{{ detailData.courseName }}
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeDetailModal">
          關閉
        </BaseButton>
        <BaseButton 
          v-if="detailData?.status === 'ACTIVE'"
          variant="danger" 
          @click="cancelEnrollment(detailData); closeDetailModal()"
        >
          取消報名
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 操作確認彈窗 -->
    <BaseModal 
      :open="showActionModal" 
      :title="actionModal.title"
      @close="closeActionModal"
    >
      <div class="action-modal-content">
        <p>{{ actionModal.message }}</p>
        <div v-if="actionModal.type === 'cancel'" class="form-group">
          <label class="form-label">取消原因（選填）：</label>
          <textarea 
            v-model="actionModal.reason" 
            class="form-textarea" 
            rows="3"
            placeholder="請輸入取消原因..."
          ></textarea>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeActionModal">
          取消
        </BaseButton>
        <BaseButton 
          :variant="actionModal.confirmVariant"
          @click="confirmAction"
        >
          {{ actionModal.confirmText }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import axios from 'axios'
import { API_BASE_URL } from '@/config/api.js'

// 導入基礎組件
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import ToastHost from '@/components/base/ToastHost.vue'

// 響應式數據
const showStats = ref(true)
const showDetailModal = ref(false)
const showActionModal = ref(false)
const detailData = ref(null)
const searchKeyword = ref('')
const sortBy = ref('enrolledAt')
const currentPage = ref(1)
const pageSize = 10
const toastMessages = ref([])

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

// 添加響應攔截器處理 401
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      showToast('登入已過期，請重新登入', 'error')
      localStorage.removeItem('jwtToken')
      localStorage.removeItem('userId')
      localStorage.removeItem('userRole')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// 載入狀態
const loading = reactive({
  list: false,
  refresh: false
})

// 篩選條件
const filters = reactive({
  status: '',
  courseId: '',
  startDate: '',
  endDate: ''
})

// 操作彈窗
const actionModal = reactive({
  title: '',
  message: '',
  type: '',
  confirmText: '',
  confirmVariant: '',
  reason: '',
  targetEnrollment: null
})

// 統計數據
const stats = reactive({
  activeCount: 0,
  completedCount: 0,
  cancelledCount: 0,
  totalStudents: 0,
  activeToday: 0,
  completionRate: 0,
  cancellationRate: 0,
  studentGrowth: 0
})

// 課程數據
const courses = ref([])

// 報名數據
const enrollments = ref([])
const allEnrollments = ref([])

// 選項數據
const statusOptions = [
  { label: '全部狀態', value: '' },
  { label: '進行中', value: 'enrolled' },
  { label: '已完成', value: 'completed' },
  { label: '已取消', value: 'cancelled' }
]

const sortOptions = [
  { label: '按報名時間', value: 'enrolledAt' },
  { label: '按學生姓名', value: 'studentName' },
  { label: '按課程名稱', value: 'courseName' },
  { label: '按狀態', value: 'status' }
]

// API 調用函數
const api = {
  // 獲取所有學生的報名記錄（需要先獲取所有學生，然後批量查詢）
  async getAllEnrollments() {
    try {
      // 這裡需要先獲取所有學生列表，然後批量查詢每個學生的報名記錄
      // 由於你的 API 是按學生ID查詢，我們需要調整這個方法
      // 暫時使用模擬數據結構，實際使用時需要根據你的後端 API 調整
      const response = await apiClient.get('/api/member/student/all')
      const students = response.data.data || []
      
      const allEnrollmentData = []
      
      for (const student of students) {
        try {
          const enrollResponse = await apiClient.get(`/api/course-enroll/student/${student.id}/all`)
          if (enrollResponse.data.success) {
            allEnrollmentData.push(...enrollResponse.data.data)
          }
        } catch (error) {
          console.error(`獲取學生 ${student.id} 報名記錄失敗:`, error)
        }
      }
      
      return { success: true, data: allEnrollmentData }
    } catch (error) {
      console.error('獲取報名記錄失敗:', error)
      throw error
    }
  },

  // 取消報名
  async cancelEnrollment(courseId, studentId) {
    try {
      const response = await apiClient.delete(`/api/course-enroll/cancel/${courseId}/${studentId}`)
      return response.data
    } catch (error) {
      console.error('取消報名失敗:', error)
      throw error
    }
  },

  // 獲取課程列表
  async getCourses() {
    try {
      const response = await apiClient.get('/api/course/all')
      return response.data
    } catch (error) {
      console.error('獲取課程列表失敗:', error)
      throw error
    }
  }
}

// 計算屬性
const courseOptions = computed(() => [
  { label: '全部課程', value: '' },
  ...courses.value.map(course => ({
    label: course.name,
    value: course.id
  }))
])

const filteredEnrollments = computed(() => {
  let filtered = [...allEnrollments.value]

  // 狀態篩選
  if (filters.status) {
    filtered = filtered.filter(enroll => enroll.status === filters.status)
  }

  // 課程篩選
  if (filters.courseId) {
    filtered = filtered.filter(enroll => enroll.courseId == filters.courseId)
  }

  // 日期篩選
  if (filters.startDate) {
    filtered = filtered.filter(enroll => 
      new Date(enroll.enrolledAt) >= new Date(filters.startDate)
    )
  }
  if (filters.endDate) {
    filtered = filtered.filter(enroll => 
      new Date(enroll.enrolledAt) <= new Date(filters.endDate + 'T23:59:59')
    )
  }

  // 搜尋關鍵字
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    filtered = filtered.filter(enroll => {
      const studentName = enroll.studentName.toLowerCase()
      const courseName = enroll.courseName.toLowerCase()
      
      return studentName.includes(keyword) || courseName.includes(keyword)
    })
  }

  // 排序
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'enrolledAt':
        return new Date(b.enrolledAt) - new Date(a.enrolledAt)
      case 'studentName':
        return a.studentName.localeCompare(b.studentName)
      case 'courseName':
        return a.courseName.localeCompare(b.courseName)
      case 'status':
        return a.status.localeCompare(b.status)
      default:
        return 0
    }
  })

  return filtered
})

const totalPages = computed(() => 
  Math.ceil(filteredEnrollments.value.length / pageSize)
)

const paginatedEnrollments = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return filteredEnrollments.value.slice(start, end)
})

// 工具函數
const getStatusText = (status) => {
  const statusMap = {
    'ACTIVE': '進行中',
    'COMPLETED': '已完成',
    'CANCELLED': '已取消'
  }
  return statusMap[status] || status
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleDateString('zh-TW') + ' ' + date.toLocaleTimeString('zh-TW', { 
    hour12: false, 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

// 統計計算函數
const calculateStats = (enrollments) => {
  const newStats = {
    activeCount: 0,
    completedCount: 0,
    cancelledCount: 0,
    totalStudents: 0,
    activeToday: 0,
    completionRate: 0,
    cancellationRate: 0,
    studentGrowth: 0
  }
  
  const today = new Date().toDateString()
  const uniqueStudents = new Set()
  
  enrollments.forEach(enroll => {
    // 狀態統計
    switch(enroll.status) {
      case 'ACTIVE':
        newStats.activeCount++
        // 今日新增
        if (new Date(enroll.enrolledAt).toDateString() === today) {
          newStats.activeToday++
        }
        break
      case 'COMPLETED':
        newStats.completedCount++
        break
      case 'CANCELLED':
        newStats.cancelledCount++
        break
    }
    
    // 統計唯一學生數
    uniqueStudents.add(enroll.studentId)
  })
  
  newStats.totalStudents = uniqueStudents.size
  
  // 計算比率
  const total = enrollments.length
  if (total > 0) {
    newStats.completionRate = Math.round((newStats.completedCount / total) * 100)
    newStats.cancellationRate = Math.round((newStats.cancelledCount / total) * 100)
  }
  
  // 更新統計數據
  Object.assign(stats, newStats)
}

// 方法
const fetchEnrollments = async () => {
  loading.list = true
  try {
    const result = await api.getAllEnrollments()
    if (result.success) {
      allEnrollments.value = result.data
      calculateStats(result.data)
    }
  } catch (error) {
    showToast('獲取報名記錄失敗', 'error')
  } finally {
    loading.list = false
  }
}

const fetchCourses = async () => {
  try {
    const result = await api.getCourses()
    if (result.data) {
      courses.value = result.data
    }
  } catch (error) {
    console.error('獲取課程列表失敗:', error)
  }
}

const refreshData = async () => {
  loading.refresh = true
  try {
    await Promise.all([
      fetchEnrollments(),
      fetchCourses()
    ])
    showToast('資料已更新', 'success')
  } catch (error) {
    showToast('更新失敗', 'error')
  } finally {
    loading.refresh = false
  }
}

const exportData = () => {
  showToast('匯出功能開發中...', 'info')
}

const applyFilters = () => {
  currentPage.value = 1
}

const clearFilters = () => {
  Object.keys(filters).forEach(key => {
    filters[key] = ''
  })
  searchKeyword.value = ''
  currentPage.value = 1
}

const quickFilter = (filterValue) => {
  clearFilters()
  filters.status = filterValue
  applyFilters()
}

const handleSearch = () => {
  currentPage.value = 1
}

const applySorting = () => {
  currentPage.value = 1
}

const goToPage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
  }
}

const viewDetail = (enrollment) => {
  detailData.value = enrollment
  showDetailModal.value = true
}

const closeDetailModal = () => {
  showDetailModal.value = false
  detailData.value = null
}

const cancelEnrollment = (enrollment) => {
  actionModal.title = '取消報名'
  actionModal.message = `確定要取消 ${enrollment.studentName} 對課程「${enrollment.courseName}」的報名嗎？`
  actionModal.type = 'cancel'
  actionModal.confirmText = '確認取消'
  actionModal.confirmVariant = 'danger'
  actionModal.targetEnrollment = enrollment
  actionModal.reason = ''
  showActionModal.value = true
}

const closeActionModal = () => {
  showActionModal.value = false
  Object.keys(actionModal).forEach(key => {
    if (key !== 'targetEnrollment') {
      actionModal[key] = ''
    } else {
      actionModal[key] = null
    }
  })
}

const confirmAction = async () => {
  const enrollment = actionModal.targetEnrollment
  
  try {
    if (actionModal.type === 'cancel') {
      await api.cancelEnrollment(enrollment.courseId, enrollment.studentId)
      showToast(`已取消 ${enrollment.studentName} 的課程報名`, 'success')
    }
    
    closeActionModal()
    await fetchEnrollments() // 重新獲取數據以更新狀態
  } catch (error) {
    showToast('操作失敗，請稍後再試', 'error')
  }
}

const totalStudentCount = computed(() => {
  // 只算唯一學生
  const uniqueStudents = new Set(allEnrollments.value.map(e => e.studentId))
  return uniqueStudents.size
})


const currentClassStudentCount = computed(() => {
  if (!filters.courseId) return totalStudentCount.value
  const filtered = allEnrollments.value.filter(e => e.courseId == filters.courseId)
  const uniqueStudents = new Set(filtered.map(e => e.studentId))
  return uniqueStudents.size
})

// 生命週期
onMounted(async () => {
  await refreshData()
})
</script>

<style scoped>
/* 基礎樣式 */
.enroll-management-page {
  font-family: 'Microsoft JhengHei', sans-serif;
  background: #f5f7fa;
  line-height: 1.6;
  color: #333;
  max-width: 95vw;
  width: 100%;
  margin: 0 auto;
  padding: 20px;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 統計卡片 */
.stats-section {
  margin-bottom: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-card.active {
  border-left: 4px solid #10b981;
}

.stat-card.completed {
  border-left: 4px solid #3b82f6;
}

.stat-card.cancelled {
  border-left: 4px solid #ef4444;
}

.stat-card.revenue {
  border-left: 4px solid #8b5cf6;
}

.stat-content {
  text-align: center;
}

.stat-number {
  font-size: 2rem;
  font-weight: bold;
  color: #007bff;
  margin-bottom: 5px;
}

.stat-label {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 4px;
}

.stat-trend {
  font-size: 0.8rem;
  color: #10b981;
  font-weight: 500;
}

/* 佈局 */
.content-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 24px;
}

/* 篩選區域 */
.filter-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.filter-group {
  margin-bottom: 16px;
}

.form-label {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
  color: #374151;
  font-size: 0.9rem;
}

.date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.date-range span {
  font-size: 0.9rem;
  color: #666;
}

.filter-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  justify-content: flex-start;
  text-align: left;
  transition: all 0.3s ease;
}

.action-btn:hover {
  transform: translateX(4px);
}

.action-btn.active {
  background: #d1fae5;
  color: #065f46;
}

.action-btn.completed {
  background: #dbeafe;
  color: #1d4ed8;
}

.action-btn.cancelled {
  background: #fee2e2;
  color: #991b1b;
}

/* 列表區域 */
.list-section {
  min-height: 600px;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.list-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #111827;
}

.list-controls {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

/* 表格樣式 */
.enroll-table {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.table-header {
  background: #f8f9fa;
}

.table-row {
  display: grid;
  grid-template-columns: 80px 2fr 2fr 100px 150px 120px;
  align-items: center;
  min-height: 60px;
}

.table-row.header {
  font-weight: 600;
  background: #f8f9fa;
  color: #374151;
}

.table-row:not(.header) {
  border-bottom: 1px solid #f3f4f6;
  transition: background 0.3s ease;
}

.table-row:not(.header):hover {
  background: #f8fafc;
}

.table-row.highlighted {
  background: #d1fae5;
}

.table-cell {
  padding: 12px 16px;
  font-size: 0.9rem;
  overflow: hidden;
}

.student-info .name {
  font-weight: 600;
  color: #374151;
  margin-bottom: 2px;
}

.student-info .id {
  font-size: 0.8rem;
  color: #6b7280;
}

.course-info .course-name {
  font-weight: 500;
  color: #374151;
  margin-bottom: 2px;
}

.course-info .course-id {
  font-size: 0.8rem;
  color: #6b7280;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}

.status-badge.active {
  background: #10b981;
  color: #fff;
}

.status-badge.completed {
  background: #3b82f6;
  color: #fff;
}

.status-badge.cancelled {
  background: #ef4444;
  color: #fff;
}

.date-info {
  font-size: 0.8rem;
  color: #6b7280;
}

.action-buttons {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

/* 狀態樣式 */
.loading-state {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #6b7280;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-text {
  font-size: 1.1rem;
  margin-bottom: 20px;
}

/* 分頁樣式 */
.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 0;
  border-top: 1px solid #e5e7eb;
  margin-top: 20px;
}

.page-info {
  font-size: 0.9rem;
  color: #6b7280;
}

/* 詳情內容 */
.detail-content {
  max-height: 60vh;
  overflow-y: auto;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.detail-section h4 {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.info-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.info-item {
  font-size: 14px;
  line-height: 1.5;
}

/* 操作彈窗 */
.action-modal-content {
  margin-bottom: 20px;
}

.form-group {
  margin-bottom: 16px;
}

.form-textarea {
  padding: 12px 16px;
  border: 1.5px solid #e5e7eb;
  border-radius: 8px;
  font-size: 1rem;
  outline: none;
  background: #f8fafc;
  color: #374151;
  transition: border 0.12s, box-shadow 0.12s;
  width: 100%;
  resize: vertical;
  font-family: inherit;
}

.form-textarea:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .content-grid {
    grid-template-columns: 280px 1fr;
  }
  
  .table-row {
    grid-template-columns: 70px 1.5fr 1.5fr 90px 130px 110px;
  }
}

@media (max-width: 1024px) {
  .enroll-management-page {
    padding: 20px;
  }
  
  .content-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  
  .filter-section {
    order: 2;
  }
  
  .list-section {
    order: 1;
  }
  
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .table-row {
    grid-template-columns: 1fr;
    gap: 8px;
    padding: 16px;
    border-bottom: 2px solid #e5e7eb;
  }
  
  .table-row.header {
    display: none;
  }
  
  .table-cell {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 0;
  }
  
  .table-cell::before {
    content: attr(data-label);
    font-weight: 600;
    color: #374151;
    width: 30%;
    flex-shrink: 0;
  }
  
  .table-cell:nth-child(1)::before { content: "報名ID："; }
  .table-cell:nth-child(2)::before { content: "學生："; }
  .table-cell:nth-child(3)::before { content: "課程："; }
  .table-cell:nth-child(4)::before { content: "狀態："; }
  .table-cell:nth-child(5)::before { content: "報名時間："; }
  .table-cell:nth-child(6)::before { content: "操作："; }
  
  .list-header {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .list-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .action-buttons {
    justify-content: center;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .pagination {
    flex-direction: column;
    gap: 12px;
  }
}

@media (max-width: 480px) {
  .enroll-management-page {
    padding: 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .filter-actions {
    margin-top: 16px;
  }
  
  .date-range {
    flex-direction: column;
    gap: 8px;
    align-items: stretch;
  }
  
  .date-range span {
    text-align: center;
  }
}
</style>