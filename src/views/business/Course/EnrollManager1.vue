<template>
  <div class="management-page">
    <!-- 頁面標題 -->
    <PageTitleBar 
      title="課程報名管理系統" 
      subtitle="管理學生報名申請與課程資訊"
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
        <BaseSection class="stat-card pending" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.pendingCount }}</div>
            <div class="stat-label">待審核申請</div>
            <div class="stat-trend">今日新增 +{{ stats.pendingToday }}</div>
          </div>
        </BaseSection>
        <BaseSection class="stat-card approved" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.approvedCount }}</div>
            <div class="stat-label">已核准報名</div>
            <div class="stat-trend">核准率 {{ stats.approvalRate }}%</div>
          </div>
        </BaseSection>
        <BaseSection class="stat-card rejected" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.rejectedCount }}</div>
            <div class="stat-label">已拒絕申請</div>
            <div class="stat-trend">拒絕率 {{ stats.rejectionRate }}%</div>
          </div>
        </BaseSection>
        <BaseSection class="stat-card revenue" shadow="sm" padding="md">
          <div class="stat-content">
            <div class="stat-number">{{ stats.monthlyRevenue.toLocaleString() }}</div>
            <div class="stat-label">本月營收</div>
            <div class="stat-trend">成長 {{ stats.revenueGrowth }}%</div>
          </div>
        </BaseSection>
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

          <div class="filter-group">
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
          </div>

          <div class="filter-group">
            <label class="form-label">學生類型</label>
            <BaseSelect
              v-model="filters.studentType"
              :options="typeOptions"
              placeholder="選擇類型"
              @update:model-value="applyFilters"
            />
          </div>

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
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <h3>快速操作</h3>
          </template>
          
          <div class="quick-actions">
            <BaseButton 
              class="action-btn pending" 
              variant="ghost"
              @click="quickFilter('PENDING')"
            >
              待審核 ({{ stats.pendingCount }})
            </BaseButton>
            <BaseButton 
              class="action-btn approved" 
              variant="ghost"
              @click="quickFilter('APPROVED')"
            >
              已核准 ({{ stats.approvedCount }})
            </BaseButton>
            <BaseButton 
              class="action-btn rejected" 
              variant="ghost"
              @click="quickFilter('REJECTED')"
            >
              已拒絕 ({{ stats.rejectedCount }})
            </BaseButton>
            <BaseButton 
              class="action-btn new-student" 
              variant="ghost"
              @click="quickFilter('new')"
            >
              新生申請 ({{ stats.newStudentCount }})
            </BaseButton>
          </div>
        </BaseSection>
      </div>

      <!-- 右側：報名列表 -->
      <div class="list-section">
        <BaseSection shadow="sm" padding="md">
          <template #header>
            <div class="list-header">
              <h3>報名申請列表</h3>
              <div class="list-controls">
                <BaseInput
                  v-model="searchKeyword"
                  placeholder="搜尋學生姓名、帳號..."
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
          
          <div v-else-if="paginatedRegistrations.length === 0" class="empty-state">
            <div class="empty-icon">📋</div>
            <div class="empty-text">暫無符合條件的報名記錄</div>
            <BaseButton variant="ghost" @click="clearFilters">
              清除篩選條件
            </BaseButton>
          </div>

          <div v-else class="registration-table">
            <!-- 表格標題 -->
            <div class="table-header">
              <div class="table-row header">
                <div class="table-cell">ID</div>
                <div class="table-cell">學生資訊</div>
                <div class="table-cell">課程</div>
                <div class="table-cell">類型</div>
                <div class="table-cell">狀態</div>
                <div class="table-cell">報名時間</div>
                <div class="table-cell">操作</div>
              </div>
            </div>

            <!-- 表格內容 -->
            <div class="table-body">
              <div 
                v-for="registration in paginatedRegistrations" 
                :key="registration.id"
                class="table-row"
                :class="{ 'highlighted': registration.status === 'PENDING' }"
              >
                <div class="table-cell">{{ registration.id }}</div>
                <div class="table-cell">
                  <div class="student-info">
                    <div class="name">{{ getDisplayStudentName(registration) }}</div>
                   
                    <div class="email">{{ getDisplayStudentEmail(registration) }}</div>
                  </div>
                </div>
                <div class="table-cell">
                  <div class="course-info">
                    <div class="course-name">{{ getDisplayCourseName(registration) }}</div>
                    <div class="course-type">{{ getDisplayCourseType(registration) }}</div>
                  </div>
                </div>
                <div class="table-cell">
                  <span class="type-badge" :class="isNewStudentApplication(registration) ? 'new' : 'existing'">
                    {{ isNewStudentApplication(registration) ? '新生申請' : '現有學生' }}
                  </span>
                </div>
                <div class="table-cell">
                  <span class="status-badge" :class="registration.status.toLowerCase()">
                    {{ getStatusText(registration.status) }}
                  </span>
                </div>
                <div class="table-cell">
                  <div class="date-info">
                    {{ formatDate(registration.registrationDate) }}
                  </div>
                </div>
                <div class="table-cell">
                  <div class="action-buttons">
                    <BaseButton 
                      size="sm" 
                      variant="ghost"
                      @click="viewDetail(registration)"
                    >
                      查看
                    </BaseButton>
                    <BaseButton 
                      v-if="registration.status === 'PENDING'"
                      size="sm" 
                      variant="primary"
                      @click="approveRegistration(registration)"
                    >
                      核准
                    </BaseButton>
                    <BaseButton 
                      v-if="registration.status === 'PENDING'"
                      size="sm" 
                      variant="danger"
                      @click="rejectRegistration(registration)"
                    >
                      拒絕
                    </BaseButton>
                    <BaseButton 
                      v-if="registration.status !== 'CANCELLED'"
                      size="sm" 
                      variant="secondary"
                      @click="cancelRegistration(registration)"
                    >
                      取消
                    </BaseButton>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 分頁 -->
          <template #footer>
            <div v-if="filteredRegistrations.length > 0" class="pagination">
              <BaseButton 
                variant="ghost"
                :disabled="currentPage === 1"
                @click="goToPage(currentPage - 1)"
              >
                上一頁
              </BaseButton>
              <span class="page-info">
                第 {{ currentPage }} 頁，共 {{ totalPages }} 頁 ({{ filteredRegistrations.length }} 筆資料)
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
      title="報名申請詳情"
      @close="closeDetailModal"
    >
      <div v-if="detailData" class="detail-content">
        <div class="detail-grid">
          <!-- 基本資訊 -->
          <div class="detail-section">
            <h4>基本資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>報名ID：</strong>{{ detailData.id }}
              </div>
              <div class="info-item">
                <strong>課程：</strong>{{ getDisplayCourseName(detailData) }}
              </div>
              <div class="info-item">
                <strong>狀態：</strong>
                <span class="status-badge" :class="detailData.status?.toLowerCase()">
                  {{ getStatusText(detailData.status) }}
                </span>
              </div>
              <div class="info-item">
                <strong>報名時間：</strong>{{ formatDate(detailData.registrationDate) }}
              </div>
            </div>
          </div>

          <!-- 學生資訊 -->
          <div class="detail-section">
            <h4>學生資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>姓名：</strong>{{ getDisplayStudentName(detailData) }}
              </div>
              <!-- <div class="info-item">
                <strong>帳號：</strong>{{ getDisplayStudentAccount(detailData) }}
              </div> -->
              <div class="info-item">
                <strong>Email：</strong>{{ getDisplayStudentEmail(detailData) }}
              </div>
              <div class="info-item">
                <strong>手機：</strong>{{ getDisplayStudentPhone(detailData) }}
              </div>
              <div v-if="isNewStudentApplication(detailData)" class="info-item">
                <strong>性別：</strong>{{ detailData.studentGender || '-' }}
              </div>
              <div v-else class="info-item">
                <strong>性別：</strong>{{ detailData.studentGenderFromDB || '-' }}
              </div>
              <div v-if="isNewStudentApplication(detailData)" class="info-item">
                <strong>生日：</strong>{{ detailData.studentBirthday || '-' }}
              </div>
              <div v-else class="info-item">
                <strong>生日：</strong>{{ detailData.studentBirthdayFromDB || '-' }}
              </div>
              <div v-if="isNewStudentApplication(detailData)" class="info-item">
                <strong>年級：</strong>{{ detailData.studentGrade || '-' }}
              </div>
              <div v-else class="info-item">
                <strong>年級：</strong>{{ detailData.studentGradeFromDB || '-' }}
              </div>
              <div v-if="isNewStudentApplication(detailData)" class="info-item">
                <strong>地址：</strong>{{ detailData.studentAddress || '-' }}
              </div>
              <div v-else class="info-item">
                <strong>地址：</strong>{{ detailData.studentAddressFromDB || '-' }}
              </div>
            </div>
          </div>

          <!-- 監護人資訊 -->
          <div class="detail-section">
            <h4>監護人資訊</h4>
            <div class="info-items">
              <div class="info-item">
                <strong>監護人姓名：</strong>{{ getDisplayGuardianName(detailData) }}
              </div>
              <div class="info-item">
                <strong>監護人電話：</strong>{{ getDisplayGuardianPhone(detailData) }}
              </div>
            </div>
          </div>

          <!-- 備註 -->
          <div v-if="detailData.remark" class="detail-section full-width">
            <h4>備註</h4>
            <div class="remark-content">{{ detailData.remark }}</div>
          </div>

          <!-- 審核資訊 -->
          <div v-if="detailData.reviewNote || detailData.reviewedBy" class="detail-section full-width">
            <h4>審核資訊</h4>
            <div class="info-items">
              <div v-if="detailData.reviewedBy" class="info-item">
                <strong>審核人：</strong>{{ detailData.reviewedBy }}
              </div>
              <div v-if="detailData.reviewedAt" class="info-item">
                <strong>審核時間：</strong>{{ formatDate(detailData.reviewedAt) }}
              </div>
              <div v-if="detailData.reviewNote" class="info-item">
                <strong>審核備註：</strong>{{ detailData.reviewNote }}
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
          v-if="detailData?.status === 'PENDING'"
          variant="primary" 
          @click="approveRegistration(detailData); closeDetailModal()"
        >
          核准
        </BaseButton>
        <BaseButton 
          v-if="detailData?.status === 'PENDING'"
          variant="danger" 
          @click="rejectRegistration(detailData); closeDetailModal()"
        >
          拒絕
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
        <div v-if="actionModal.type === 'reject'" class="form-group">
          <label class="form-label">拒絕原因：</label>
          <textarea 
            v-model="actionModal.reason" 
            class="form-textarea" 
            rows="3"
            placeholder="請輸入拒絕原因..."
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
const sortBy = ref('registrationDate')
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
  endDate: '',
  studentType: ''
})

// 操作彈窗
const actionModal = reactive({
  title: '',
  message: '',
  type: '',
  confirmText: '',
  confirmVariant: '',
  reason: '',
  targetRegistration: null
})

// 統計數據
const stats = reactive({
  pendingCount: 0,
  approvedCount: 0,
  rejectedCount: 0,
  newStudentCount: 0,
  pendingToday: 0,
  approvalRate: 0,
  rejectionRate: 0,
  monthlyRevenue: 0,
  revenueGrowth: 0
})

// 課程數據
const courses = ref([])

// 報名數據
const registrations = ref([])
const allRegistrations = ref([])

// 選項數據
const statusOptions = [
  { label: '全部狀態', value: '' },
  { label: '待審核', value: 'PENDING' },
  { label: '已核准', value: 'APPROVED' },
  { label: '已拒絕', value: 'REJECTED' },
  { label: '已取消', value: 'CANCELLED' }
]

const typeOptions = [
  { label: '全部類型', value: '' },
  { label: '新生申請', value: 'new' },
  { label: '現有學生', value: 'existing' }
]

const sortOptions = [
  { label: '按報名時間', value: 'registrationDate' },
  { label: '按學生姓名', value: 'studentName' },
  { label: '按課程', value: 'courseId' },
  { label: '按狀態', value: 'status' }
]

// ===== 數據處理工具函數（匹配 RegistrationDTO） =====

// 獲取顯示用的學生姓名（優先使用現有學生資料）
const getDisplayStudentName = (registration) => {
  return registration.memberName || registration.studentName || '-'
}

// 獲取顯示用的學生帳號
const getDisplayStudentAccount = (registration) => {
  return registration.memberAccount || registration.studentAccount || '-'
}

// 獲取顯示用的學生Email
const getDisplayStudentEmail = (registration) => {
  return registration.memberEmail || registration.studentEmail || '-'
}

// 獲取顯示用的學生電話
const getDisplayStudentPhone = (registration) => {
  return registration.memberPhone || registration.studentPhone || '-'
}

// 獲取顯示用的監護人姓名
const getDisplayGuardianName = (registration) => {
  return registration.guardianNameFromDB || registration.guardianName || '-'
}

// 獲取顯示用的監護人電話
const getDisplayGuardianPhone = (registration) => {
  return registration.guardianPhoneFromDB || registration.guardianPhone || '-'
}

// 獲取顯示用的課程名稱
const getDisplayCourseName = (registration) => {
  return registration.courseName || getCourse(registration.courseId)?.name || `課程 ${registration.courseId}`
}

// 獲取顯示用的課程類型
const getDisplayCourseType = (registration) => {
  return registration.courseType || getCourse(registration.courseId)?.type || '-'
}

// 判斷是否為新生申請
const isNewStudentApplication = (registration) => {
  return registration.studentId == null || registration.studentId === undefined
}

// API 調用函數
const api = {
  // 獲取報名記錄
  async getRegistrations(params) {
    try {
      const response = await apiClient.get('/api/registration/search', { params })
      return response.data
    } catch (error) {
      console.error('獲取報名記錄失敗:', error)
      throw error
    }
  },

  // 審核報名
  async reviewRegistration(id, data) {
    try {
      const response = await apiClient.put(`/api/registration/${id}/review`, data)
      return response.data
    } catch (error) {
      console.error('審核報名失敗:', error)
      throw error
    }
  },

  // 取消報名
  async cancelRegistration(id, requesterId) {
    try {
      const response = await apiClient.put(`/api/registration/${id}/cancel?requesterId=${requesterId}`)
      return response.data
    } catch (error) {
      console.error('取消報名失敗:', error)
      throw error
    }
  },

  // 獲取統計資料
  async getOverallStats() {
    try {
      const response = await apiClient.get('/api/registration/stats/overall')
      return response.data
    } catch (error) {
      console.error('獲取統計資料失敗:', error)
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

const filteredRegistrations = computed(() => {
  let filtered = [...allRegistrations.value]

  // 狀態篩選
  if (filters.status) {
    filtered = filtered.filter(reg => reg.status === filters.status)
  }

  // 課程篩選
  if (filters.courseId) {
    filtered = filtered.filter(reg => reg.courseId == filters.courseId)
  }

  // 日期篩選
  if (filters.startDate) {
    filtered = filtered.filter(reg => 
      new Date(reg.registrationDate) >= new Date(filters.startDate)
    )
  }
  if (filters.endDate) {
    filtered = filtered.filter(reg => 
      new Date(reg.registrationDate) <= new Date(filters.endDate + 'T23:59:59')
    )
  }

  // 學生類型篩選
  if (filters.studentType) {
    if (filters.studentType === 'new') {
      filtered = filtered.filter(reg => isNewStudentApplication(reg))
    } else if (filters.studentType === 'existing') {
      filtered = filtered.filter(reg => !isNewStudentApplication(reg))
    }
  }

  // 搜尋關鍵字
  if (searchKeyword.value) {
    const keyword = searchKeyword.value.toLowerCase()
    filtered = filtered.filter(reg => {
      const name = getDisplayStudentName(reg).toLowerCase()
      const account = getDisplayStudentAccount(reg).toLowerCase()
      const email = getDisplayStudentEmail(reg).toLowerCase()
      
      return name.includes(keyword) || 
             account.includes(keyword) || 
             email.includes(keyword)
    })
  }

  // 排序
  filtered.sort((a, b) => {
    switch (sortBy.value) {
      case 'registrationDate':
        return new Date(b.registrationDate) - new Date(a.registrationDate)
      case 'studentName':
        return getDisplayStudentName(a).localeCompare(getDisplayStudentName(b))
      case 'courseId':
        return a.courseId - b.courseId
      case 'status':
        return a.status.localeCompare(b.status)
      default:
        return 0
    }
  })

  return filtered
})

const totalPages = computed(() => 
  Math.ceil(filteredRegistrations.value.length / pageSize)
)

const paginatedRegistrations = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  const end = start + pageSize
  return filteredRegistrations.value.slice(start, end)
})

// 工具函數
const getCourse = (courseId) => {
  return courses.value.find(course => course.id === courseId)
}

const getStatusText = (status) => {
  const statusMap = {
    'PENDING': '待審核',
    'APPROVED': '已核准',
    'REJECTED': '已拒絕',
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
const calculateStats = (registrations) => {
  const newStats = {
    pendingCount: 0,
    approvedCount: 0,
    rejectedCount: 0,
    cancelledCount: 0,
    newStudentCount: 0,
    pendingToday: 0,
    approvalRate: 0,
    rejectionRate: 0,
    monthlyRevenue: 0,
    revenueGrowth: 0
  }
  
  const today = new Date().toDateString()
  
  registrations.forEach(reg => {
    // 狀態統計
    switch(reg.status) {
      case 'PENDING':
        newStats.pendingCount++
        // 今日新增
        if (new Date(reg.registrationDate).toDateString() === today) {
          newStats.pendingToday++
        }
        break
      case 'APPROVED':
        newStats.approvedCount++
        break
      case 'REJECTED':
        newStats.rejectedCount++
        break
      case 'CANCELLED':
        newStats.cancelledCount++
        break
    }
    
    // 學生類型統計
    if (isNewStudentApplication(reg)) {
      newStats.newStudentCount++
    }
  })
  
  // 計算比率
  const total = registrations.length
  if (total > 0) {
    newStats.approvalRate = Math.round((newStats.approvedCount / total) * 100)
    newStats.rejectionRate = Math.round((newStats.rejectedCount / total) * 100)
  }
  
  // 更新統計數據
  Object.assign(stats, newStats)
}

// 方法
const fetchRegistrations = async () => {
  loading.list = true
  try {
    const params = {
      page: 0, // 獲取所有數據用於前端篩選
      size: 1000, // 大數值獲取所有數據
      sortBy: 'registrationDate',
      sortDir: 'desc'
    }

    const result = await api.getRegistrations(params)
    if (result.success) {
      allRegistrations.value = result.data
      calculateStats(result.data)
    }
  } catch (error) {
    showToast('獲取報名記錄失敗', 'error')
  } finally {
    loading.list = false
  }
}

const fetchStats = async () => {
  try {
    const result = await api.getOverallStats()
    if (result.success) {
      // 如果後端提供統計數據，使用後端的；否則使用前端計算的
      if (result.data && Object.keys(result.data).length > 0) {
        Object.assign(stats, result.data)
      }
    }
  } catch (error) {
    console.error('獲取統計資料失敗:', error)
  }
}

const fetchCourses = async () => {
  try {
    const result = await api.getCourses()
    if (result.success) {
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
      fetchRegistrations(),
      fetchStats(),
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
  if (filterValue === 'new') {
    filters.studentType = 'new'
  } else {
    filters.status = filterValue
  }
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

const viewDetail = (registration) => {
  detailData.value = registration
  showDetailModal.value = true
}

const closeDetailModal = () => {
  showDetailModal.value = false
  detailData.value = null
}

const approveRegistration = (registration) => {
  actionModal.title = '核准報名申請'
  actionModal.message = `確定要核准 ${getDisplayStudentName(registration)} 的報名申請嗎？`
  actionModal.type = 'approve'
  actionModal.confirmText = '確認核准'
  actionModal.confirmVariant = 'primary'
  actionModal.targetRegistration = registration
  actionModal.reason = ''
  showActionModal.value = true
}

const rejectRegistration = (registration) => {
  actionModal.title = '拒絕報名申請'
  actionModal.message = `確定要拒絕 ${getDisplayStudentName(registration)} 的報名申請嗎？`
  actionModal.type = 'reject'
  actionModal.confirmText = '確認拒絕'
  actionModal.confirmVariant = 'danger'
  actionModal.targetRegistration = registration
  actionModal.reason = ''
  showActionModal.value = true
}

const cancelRegistration = (registration) => {
  actionModal.title = '取消報名'
  actionModal.message = `確定要取消 ${getDisplayStudentName(registration)} 的報名嗎？`
  actionModal.type = 'cancel'
  actionModal.confirmText = '確認取消'
  actionModal.confirmVariant = 'secondary'
  actionModal.targetRegistration = registration
  actionModal.reason = ''
  showActionModal.value = true
}

const closeActionModal = () => {
  showActionModal.value = false
  Object.keys(actionModal).forEach(key => {
    if (key !== 'targetRegistration') {
      actionModal[key] = ''
    } else {
      actionModal[key] = null
    }
  })
}

const confirmAction = async () => {
  const registration = actionModal.targetRegistration
  
  try {
    switch (actionModal.type) {
      case 'approve':
        await api.reviewRegistration(registration.id, {
          status: 'APPROVED',
          reviewNote: '核准通過',
          reviewerId: 1 // 假設當前用戶ID為1
        })
        showToast(`已核准 ${getDisplayStudentName(registration)} 的報名申請`, 'success')
        break
        
      case 'reject':
        if (!actionModal.reason.trim()) {
          showToast('請填寫拒絕原因', 'error')
          return
        }
        await api.reviewRegistration(registration.id, {
          status: 'REJECTED',
          reviewNote: actionModal.reason,
          reviewerId: 1
        })
        showToast(`已拒絕 ${getDisplayStudentName(registration)} 的報名申請`, 'success')
        break
        
      case 'cancel':
        await api.cancelRegistration(registration.id, 1)
        showToast(`已取消 ${getDisplayStudentName(registration)} 的報名`, 'success')
        break
    }
    
    closeActionModal()
    await fetchRegistrations() // 重新獲取數據以更新狀態
  } catch (error) {
    showToast('操作失敗，請稍後再試', 'error')
  }
}

// 生命週期
onMounted(async () => {
  await refreshData()
})
</script>

<style scoped>
/* 基礎樣式 */
.management-page {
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

.stat-card.pending {
  border-left: 4px solid #fbbf24;
}

.stat-card.approved {
  border-left: 4px solid #10b981;
}

.stat-card.rejected {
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

.action-btn.pending {
  background: #fef3c7;
  color: #d97706;
}

.action-btn.approved {
  background: #d1fae5;
  color: #065f46;
}

.action-btn.rejected {
  background: #fee2e2;
  color: #991b1b;
}

.action-btn.new-student {
  background: #e0e7ff;
  color: #3730a3;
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
.registration-table {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.table-header {
  background: #f8f9fa;
}

.table-row {
  display: grid;
  grid-template-columns: 60px 2fr 1.5fr 100px 100px 150px 120px;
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
  background: #fef3c7;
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

.student-info .account {
  font-size: 0.8rem;
  color: #6b7280;
  margin-bottom: 2px;
}

.student-info .email {
  font-size: 0.8rem;
  color: #6b7280;
}

.course-info .course-name {
  font-weight: 500;
  color: #374151;
  margin-bottom: 2px;
}

.course-info .course-type {
  font-size: 0.8rem;
  color: #6b7280;
}

.type-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}

.type-badge.existing {
  background: #dbeafe;
  color: #1d4ed8;
}

.type-badge.new {
  background: #fef3c7;
  color: #d97706;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
}

.status-badge.pending {
  background: #fbbf24;
  color: #fff;
}

.status-badge.approved {
  background: #10b981;
  color: #fff;
}

.status-badge.rejected {
  background: #ef4444;
  color: #fff;
}

.status-badge.cancelled {
  background: #6b7280;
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

.detail-section.full-width {
  grid-column: 1 / -1;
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

.remark-content {
  background: #f8fafc;
  padding: 12px;
  border-radius: 6px;
  color: #6b7280;
  line-height: 1.5;
  font-size: 0.9rem;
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
    grid-template-columns: 50px 1.5fr 1fr 80px 80px 120px 100px;
  }
}

@media (max-width: 1024px) {
  .management-page {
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
  .management-page {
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