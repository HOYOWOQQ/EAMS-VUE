<template>
  <div class="page-container">
    <!-- Toast 提示 -->
    <ToastHost :messages="toastMessages" @close="closeToast" />
    
    <!-- 統計卡片區域 -->
    <div class="stats-grid">
      <StatCard 
        :value="statistics.todayOperations.toLocaleString()" 
        label="操作數" 
        color="red" 
      />
      <StatCard 
        :value="statistics.totalUsers.toLocaleString()" 
        label="累積用戶" 
        color="blue" 
      />
      <StatCard 
        :value="statistics.errorEvents" 
        label="異常事件" 
        color="yellow" 
      />
      <StatCard 
        :value="statistics.processingTasks" 
        label="處理中" 
        color="green" 
      />
    </div>

    <!-- 優化後的篩選區域 -->
    <div class="filter-section">
      <div class="filter-header">
        <h2>活動篩選</h2>
        <div class="filter-actions">
          <BaseButton variant="primary" @click="exportLogs">
            <span>📥</span> 匯出
          </BaseButton>
          <BaseButton variant="secondary" @click="refreshData" :loading="loading">
            <span>🔄</span> 重新整理
          </BaseButton>
        </div>
      </div>
      
      <!-- 緊湊的篩選條件 -->
      <div class="compact-filter-grid">
        <!-- 時間範圍選擇 -->
        <div class="filter-group">
          <label>時間範圍</label>
          <BaseSelect 
            v-model="filters.dateRange" 
            :options="dateRangeOptions"
            @update:model-value="applyFilters"
          />
        </div>

        <!-- 操作類型 -->
        <div class="filter-group">
          <label>操作類型</label>
          <BaseInput 
            v-model="filters.operationType" 
            placeholder="搜尋操作類型..."
            @update:model-value="debounceSearch"
          />
        </div>
        
        <!-- 狀態 -->
        <div class="filter-group">
          <label>狀態</label>
          <BaseSelect 
            v-model="filters.status" 
            :options="statusOptions"
            @update:model-value="applyFilters"
          />
        </div>
        
        <!-- 操作按鈕 -->
        <!-- 操作按鈕 -->
<div class="filter-group">
  <label>&nbsp;</label>
  <BaseButton 
    variant="ghost" 
    @click="clearFilters"
    style="width: 120px; min-width: 50px;"
  >
    <span>清除篩選</span>
  </BaseButton>
</div>
      </div>

      <!-- 自訂日期範圍 -->
      <div v-if="filters.dateRange === 'custom'" class="custom-date-section">
        <div class="date-range-row">
          <!-- 日期輸入 -->
          <div class="date-input-group">
            <label>開始日期</label>
            <BaseInput 
              v-model="customDateRange.startDate" 
              type="date"
              @update:model-value="onCustomDateChange"
            />
          </div>
          <div class="date-separator">至</div>
          <div class="date-input-group">
            <label>結束日期</label>
            <BaseInput 
              v-model="customDateRange.endDate" 
              type="date"
              @update:model-value="onCustomDateChange"
            />
          </div>
          
          
        </div>
      </div>
    </div>

    <!-- 資料表格 -->
    <DataTable 
      :columns="tableColumns" 
      :rows="paginatedLogs" 
      :loading="loading"
      empty-message="暫無操作記錄"
    >
      <!-- 時間欄位 -->
      <template #createdAt="{ row }">
        <div class="time-cell">
          {{ formatDate(row.createdAt) }}
        </div>
      </template>

      <!-- 用戶欄位 -->
      <template #username="{ row }">
        <div class="user-cell">
          <strong>{{ row.username }}</strong>
        </div>
      </template>

      <!-- 角色欄位 -->
      <template #userRole="{ row }">
        <span class="role-badge" :data-role="row.userRole">
          {{ getRoleLabel(row.userRole) }}
        </span>
      </template>

      <!-- 操作內容欄位 -->
      <template #operation="{ row }">
        <div class="operation-cell">
          <span class="operation-type" :data-type="row.operationType">
            {{ getOperationTypeLabel(row.operationType) }}
          </span>
          <div class="operation-name">{{ row.operationName }}</div>
        </div>
      </template>

      <!-- 目標對象欄位 -->
      <template #targetName="{ row }">
        <div class="target-cell">
          {{ row.targetName || '-' }}
        </div>
      </template>

      <!-- IP位址欄位 -->
      <template #requestIp="{ row }">
        <div class="ip-cell">
          <span>🌐</span> {{ row.requestIp }}
        </div>
      </template>

      <!-- 設備欄位 -->
      <template #userAgent="{ row }">
        <div class="device-cell">
          <span>{{ getDeviceIcon(row.userAgent) }}</span>
          {{ getBrowserName(row.userAgent) }}
        </div>
      </template>

      <!-- 狀態欄位 -->
      <template #operationStatus="{ row }">
        <div class="status-cell">
          <span class="status-icon">{{ row.operationStatus === 'SUCCESS' ? '✅' : '❌' }}</span>
          <span class="status-badge" :data-status="row.operationStatus">
            {{ row.operationStatus === 'SUCCESS' ? '成功' : '失敗' }}
          </span>
        </div>
      </template>

      <!-- 操作欄位 -->
      <template #actions="{ row }">
        <BaseButton size="sm" variant="ghost" @click="viewDetail(row)">
          <span>👁️</span> 詳細
        </BaseButton>
      </template>
    </DataTable>

    <!-- 分頁 -->
    <Pagination 
      :page="currentPage" 
      :page-size="pageSize" 
      :total="totalRecords"
      @update:page="currentPage = $event"
    />

    <!-- 詳細資訊彈窗 -->
    <BaseModal :open="showDetailModal" title="操作詳細資訊" @close="showDetailModal = false">
      <div v-if="selectedLog" class="detail-content">
        <div class="detail-grid">
          <div class="detail-item">
            <label>操作ID</label>
            <p>{{ selectedLog.logId }}</p>
          </div>
          <div class="detail-item">
            <label>操作時間</label>
            <p>{{ formatDate(selectedLog.createdAt) }}</p>
          </div>
          <div class="detail-item">
            <label>操作用戶</label>
            <p>{{ selectedLog.username }} ({{ getRoleLabel(selectedLog.userRole) }})</p>
          </div>
          <div class="detail-item">
            <label>執行時間</label>
            <p>{{ selectedLog.executionTime }}ms</p>
          </div>
          <div class="detail-item">
            <label>操作類型</label>
            <p>{{ getOperationTypeLabel(selectedLog.operationType) }}</p>
          </div>
          <div class="detail-item">
            <label>請求方法</label>
            <p>{{ selectedLog.requestMethod }}</p>
          </div>
          <div class="detail-item">
            <label>目標類型</label>
            <p>{{ selectedLog.targetType }}</p>
          </div>
          <div class="detail-item full-width">
            <label>操作描述</label>
            <p>{{ selectedLog.operationName }}</p>
          </div>
          <div class="detail-item full-width">
            <label>請求URL</label>
            <p class="url-text">{{ selectedLog.requestUrl }}</p>
          </div>
          <div v-if="selectedLog.errorMessage" class="detail-item full-width">
            <label>錯誤訊息</label>
            <p class="error-text">{{ selectedLog.errorMessage }}</p>
          </div>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="secondary" @click="showDetailModal = false">
          關閉
        </BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Pagination from '@/components/base/Pagination.vue'
import { API_BASE_URL } from '@/config/api' // ✅ 導入 API 配置

// ===== 資料狀態 =====
const loading = ref(false)
const logs = ref([])
const filteredLogs = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecordsCount = ref(0)
const showDetailModal = ref(false)
const selectedLog = ref(null)
const toastMessages = ref([])

// ===== 篩選狀態 =====
const filters = ref({
  dateRange: 'today',
  operationType: '',
  status: '',
  username: ''
})

// 自訂日期範圍狀態
const customDateRange = ref({
  startDate: '',
  endDate: ''
})

// ===== 統計資料 =====
const statistics = ref({
  todayOperations: 0,
  totalUsers: 0,
  errorEvents: 0,
  processingTasks: 0
})

// ===== 選項資料 =====
const dateRangeOptions = [
  { label: '今天', value: 'today' },
  { label: '本週', value: 'week' },
  { label: '本月', value: 'month' },
  { label: '自訂範圍', value: 'custom' }
]

const statusOptions = [
  { label: '全部狀態', value: '' },
  { label: '成功', value: 'SUCCESS' },
  { label: '失敗', value: 'FAILED' }
]

// ===== 表格欄位定義 =====
const tableColumns = [
  { key: 'createdAt', label: '時間' },
  { key: 'username', label: '用戶' },
  { key: 'userRole', label: '角色' },
  { key: 'operation', label: '操作內容' },
  { key: 'targetName', label: '目標對象' },
  { key: 'requestIp', label: 'IP位址' },
  { key: 'userAgent', label: '設備' },
  { key: 'operationStatus', label: '狀態' },
  { key: 'actions', label: '操作' }
]

// ===== 計算屬性 =====
const paginatedLogs = computed(() => {
  return filteredLogs.value
})

const totalRecords = computed(() => {
  return totalRecordsCount.value
})

// ===== API 函數 =====
const fetchLogs = async () => {
  loading.value = true
  try {
    const token = localStorage.getItem('jwtToken')
    const dateParams = getDateRangeParams(filters.value.dateRange)
    
    const filterParams = {}
    
    // 只發送狀態和用戶名稱給後端
    if (filters.value.status) {
      filterParams.operationStatus = filters.value.status
    }
    
    if (filters.value.username) {
      filterParams.username = filters.value.username
    }
    
    const params = new URLSearchParams({
      page: (currentPage.value - 1).toString(),
      size: pageSize.value.toString(),
      ...dateParams,
      ...filterParams
    })

    console.log('查詢參數:', params.toString())
    console.log('使用 API 地址:', `${API_BASE_URL}/api/admin/logs`) // ✅ 顯示當前 API 地址
    
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/admin/logs?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    console.log('日誌資料:', data)
    
    // 純前端進行操作類型的包含匹配篩選
    let filteredData = data.content || []
    if (filters.value.operationType && filters.value.operationType.trim()) {
      const searchTerm = filters.value.operationType.toLowerCase().trim()
      filteredData = filteredData.filter(log => {
        const operationType = getOperationTypeLabel(log.operationType).toLowerCase()
        const operationName = (log.operationName || '').toLowerCase()
        return operationType.includes(searchTerm) || operationName.includes(searchTerm)
      })
    }
    
    logs.value = data.content || []
    filteredLogs.value = filteredData
    totalRecordsCount.value = data.totalElements || 0
    
    statistics.value.todayOperations = data.totalElements
    
    showToast('資料載入成功', 'success')
  } catch (error) {
    console.error('載入日誌失敗:', error)
    showToast(`載入資料失敗: ${error.message}`, 'error')
    
    logs.value = []
    filteredLogs.value = []
    totalRecordsCount.value = 0
  } finally {
    loading.value = false
  }
}

const fetchStatistics = async () => {
  try {
    const token = localStorage.getItem('jwtToken')
    
    console.log('載入統計資料，使用 API 地址:', `${API_BASE_URL}/api/admin/logs/statistics`) // ✅ 顯示當前 API 地址
    
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/admin/logs/statistics`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}:${response.statusText}`)
    }
    
    const data = await response.json()
    
    statistics.value = {
      todayOperations: data.todayOperations || 0,
      totalUsers: data.totalUsers || 0,
      errorEvents: data.errorEvents || 0,
      processingTasks: data.processingTasks || 0,
      operationsByType: data.operationsByType || [],
      ...data
    }
    
    console.log('統計數據載入成功:', statistics.value)
  } catch (error) {
    console.error('載入統計資料失敗:', error)
    showToast('統計資料載入失敗', 'error')
    
    statistics.value = {
      todayOperations: 0,
      totalUsers: 0,
      errorEvents: 0,
      processingTasks: 0
    }
  }
}

const checkSystemStatus = async () => {
  try {
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/debug/system-status`)
    if (response.ok) {
      const data = await response.json()
      if (data.overall !== 'HEALTHY') {
        showToast('系統檢測到問題，請檢查後端服務', 'warn')
      }
    }
  } catch (error) {
    console.error('系統狀態檢查失敗:', error)
    showToast('無法連接到後端服務', 'warn')
  }
}

// ===== 事件處理函數 =====
const viewDetail = async (log: any) => {
  try {
    const token = localStorage.getItem('jwtToken')
    
    console.log('載入日誌詳情，使用 API 地址:', `${API_BASE_URL}/api/admin/logs/${log.logId}`) // ✅ 顯示當前 API 地址
    
    // ✅ 使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/admin/logs/${log.logId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })
    
    if (response.ok) {
      const detailData = await response.json()
      selectedLog.value = detailData
    } else {
      selectedLog.value = log
    }
  } catch (error) {
    console.error('獲取日誌詳情失敗:', error)
    selectedLog.value = log
  }
  showDetailModal.value = true
}

// ===== 其他原有函數保持不變 =====
const formatLocalDateTime = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}`
}

const getDateRangeParams = (dateRange: string) => {
  const now = new Date()
  const params: Record<string, string> = {}
  
  switch (dateRange) {
    case 'today':
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      const todayEnd = new Date(today)
      todayEnd.setHours(23, 59, 59, 999)
      
      params.startTime = formatLocalDateTime(today)
      params.endTime = formatLocalDateTime(todayEnd)
      break
      
    case 'week':
      const weekStart = new Date(now)
      const day = weekStart.getDay()
      const diff = weekStart.getDate() - day + (day === 0 ? -6 : 1)
      weekStart.setDate(diff)
      weekStart.setHours(0, 0, 0, 0)
      
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekStart.getDate() + 6)
      weekEnd.setHours(23, 59, 59, 999)
      
      params.startTime = formatLocalDateTime(weekStart)
      params.endTime = formatLocalDateTime(weekEnd)
      break
      
    case 'month':
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
      monthStart.setHours(0, 0, 0, 0)
      
      const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      monthEnd.setHours(23, 59, 59, 999)
      
      params.startTime = formatLocalDateTime(monthStart)
      params.endTime = formatLocalDateTime(monthEnd)
      break
      
    case 'custom':
      if (customDateRange.value.startDate && customDateRange.value.endDate) {
        const startDate = new Date(customDateRange.value.startDate)
        startDate.setHours(0, 0, 0, 0)
        
        const endDate = new Date(customDateRange.value.endDate)
        endDate.setHours(23, 59, 59, 999)
        
        params.startTime = formatLocalDateTime(startDate)
        params.endTime = formatLocalDateTime(endDate)
      }
      break
      
    default:
      break
  }
  
  console.log('生成的日期參數:', params)
  return params
}

const onCustomDateChange = async () => {
  if (customDateRange.value.startDate && customDateRange.value.endDate) {
    const start = new Date(customDateRange.value.startDate)
    const end = new Date(customDateRange.value.endDate)
    
    if (start > end) {
      showToast('開始日期不能晚於結束日期', 'error')
      return
    }
    
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    
    if (diffDays > 365) {
      showToast('日期範圍不能超過1年', 'error')
      return
    }
    
    await applyFilters()
  }
}

const clearFilters = async () => {
  filters.value = {
    dateRange: 'today',
    operationType: '',
    status: '',
    username: ''
  }
  
  customDateRange.value = {
    startDate: '',
    endDate: ''
  }
  
  currentPage.value = 1
  await fetchLogs()
  showToast('篩選條件已清除', 'info')
}

const setQuickDateRange = (days: number) => {
  const end = new Date()
  const start = new Date()
  
  if (days === 1) {
    start.setDate(end.getDate())
  } else {
    start.setDate(end.getDate() - days + 1)
  }
  
  customDateRange.value = {
    startDate: start.toISOString().split('T')[0],
    endDate: end.toISOString().split('T')[0]
  }
  
  applyFilters()
}

// ===== 工具函數 =====
const formatDate = (dateStr: string) => {
  if (!dateStr) return '-'
  try {
    const date = new Date(dateStr)
    return date.toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    })
  } catch {
    return dateStr
  }
}

const getRoleLabel = (role: string) => {
  const roleLabels = {
    'ADMIN': '管理員',
    'TEACHER': '教師',
    'STUDENT': '學生',
    'PARENT': '家長',
    'USER': '用戶'
  }
  return roleLabels[role] || role
}

const getOperationTypeLabel = (type: string) => {
  const typeLabels = {
    'COURSE_CREATE': '建立課程',
    'COURSE_UPDATE': '更新課程',
    'COURSE_DELETE': '刪除課程',
    'COURSE_SCHEDULE': '課程排程',
    'STUDENT_CREATE': '建立學生',
    'STUDENT_UPDATE': '更新學生',
    'STUDENT_DELETE': '刪除學生',
    'STUDENT_ENROLL': '學生註冊',
    'USER_LOGIN': '用戶登入',
    'USER_LOGOUT': '用戶登出',
    'USER_CREATE': '建立用戶',
    'USER_UPDATE': '更新用戶',
    'DATA_EXPORT': '資料匯出',
    'DATA_IMPORT': '資料匯入',
    'SYSTEM_CONFIG': '系統配置',
    'CREATE': '新增',
    'UPDATE': '修改',
    'DELETE': '刪除',
    'VIEW': '查看',
    'LOGIN': '登入'
  }
  return typeLabels[type] || type
}

const getDeviceIcon = (userAgent: string) => {
  if (!userAgent) return '💻'
  const ua = userAgent.toLowerCase()
  if (ua.includes('mobile') || ua.includes('iphone') || ua.includes('android')) {
    return '📱'
  }
  return '💻'
}

const getBrowserName = (userAgent: string) => {
  if (!userAgent) return 'Unknown'
  return userAgent.split('/')[0] || userAgent
}

const showToast = (text: string, type: string = 'info') => {
  const id = Date.now()
  toastMessages.value.push({ id, text, type })
  
  setTimeout(() => {
    closeToast(id)
  }, 3000)
}

const closeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

const applyFilters = async () => {
  await fetchLogs()
}

const refreshData = async () => {
  await Promise.all([fetchLogs(), fetchStatistics()])
}

const exportLogs = async () => {
  try {
    showToast('開始匯出資料...', 'info')
    
    if (!filteredLogs.value.length) {
      showToast('沒有資料可供匯出', 'warn')
      return
    }
    
    const csvContent = convertToCSV(filteredLogs.value)
    const fileName = generateFileName()
    
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', fileName)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    showToast(`成功匯出 ${filteredLogs.value.length} 筆記錄`, 'success')
  } catch (error) {
    console.error('匯出失敗:', error)
    showToast('匯出失敗', 'error')
  }
}

const generateFileName = () => {
  const today = new Date().toISOString().split('T')[0]
  let fileName = `operation_logs_${today}`
  
  const filterInfo = []
  
  if (filters.value.dateRange !== 'today') {
    filterInfo.push(filters.value.dateRange)
  }
  
  if (filters.value.operationType) {
    filterInfo.push(`操作類型_${filters.value.operationType}`)
  }
  
  if (filters.value.status) {
    filterInfo.push(`狀態_${filters.value.status}`)
  }
  
  if (filters.value.username) {
    filterInfo.push(`用戶_${filters.value.username}`)
  }
  
  if (filterInfo.length > 0) {
    fileName += `_${filterInfo.join('_')}`
  }
  
  return `${fileName}.csv`
}

const convertToCSV = (data: any[]) => {
  if (!data.length) return ''
  
  const headers = [
    '日誌ID', '操作時間', '用戶名稱', '用戶角色', '操作類型', 
    '操作名稱', '目標類型', '目標名稱', 'IP位址', 
    '瀏覽器', '請求URL', '請求方法', '執行狀態', '執行時間(ms)'
  ]
  
  const csvRows = [
    headers.join(','),
    ...data.map(row => [
      row.logId,
      `"${formatDate(row.createdAt)}"`,
      `"${row.username}"`,
      `"${getRoleLabel(row.userRole)}"`,
      `"${getOperationTypeLabel(row.operationType)}"`,
      `"${row.operationName || ''}"`,
      `"${row.targetType || ''}"`,
      `"${row.targetName || ''}"`,
      `"${row.requestIp || ''}"`,
      `"${getBrowserName(row.userAgent || '')}"`,
      `"${row.requestUrl || ''}"`,
      `"${row.requestMethod || ''}"`,
      `"${row.operationStatus === 'SUCCESS' ? '成功' : '失敗'}"`,
      row.executionTime || ''
    ].join(','))
  ]
  
  return csvRows.join('\n')
}

let searchTimeout: NodeJS.Timeout
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
}

// ===== 生命周期 =====
onMounted(async () => {
  console.log('日誌頁面初始化')
  console.log('當前環境:', import.meta.env.DEV ? '開發環境' : '生產環境')
  console.log('API 基礎地址:', API_BASE_URL) // ✅ 顯示當前使用的 API 地址
  
  await checkSystemStatus()
  await Promise.all([fetchLogs(), fetchStatistics()])
})

// ===== 監聽器 =====
watch(() => currentPage.value, async () => {
  await fetchLogs()
})

watch(() => filters.value.dateRange, async () => {
  if (filters.value.dateRange) {
    await applyFilters()
  }
})

watch(() => filters.value.status, async () => {
  await applyFilters()
})
</script>

<style scoped>
.page-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
  background: #f8fafc;
  min-height: 100vh;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.filter-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.filter-header h2 {
  font-size: 1.25rem;
  font-weight: 600;
  color: #1f2937;
  margin: 0;
}

.filter-actions {
  display: flex;
  gap: 12px;
}

/* 新的緊湊篩選布局 */
.compact-filter-grid {
  display: grid;
  grid-template-columns: 200px 300px 150px auto;
  gap: 16px;
  align-items: end;
  margin-bottom: 16px;
}

.filter-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.filter-group label {
  font-size: 0.875rem;
  font-weight: 500;
  color: #374151;
}

/* 自訂日期範圍區域 */
.custom-date-section {
  border-top: 1px solid #e5e7eb;
  padding-top: 16px;
  margin-top: 16px;
}

.date-range-row {
  display: flex;
  align-items: end;
  gap: 12px;
  flex-wrap: wrap;
}

.date-input-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 140px;
}

.date-input-group label {
  font-size: 0.75rem;
  color: #6b7280;
  font-weight: 500;
}

.date-separator {
  padding: 0 8px;
  color: #6b7280;
  font-weight: 500;
  margin-bottom: 8px;
}

.quick-select-buttons {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}

.quick-select-buttons button {
  font-size: 0.75rem;
  padding: 4px 8px;
  white-space: nowrap;
}

/* 表格內的樣式 */
.time-cell {
  font-family: monospace;
  font-size: 0.875rem;
}

.user-cell strong {
  color: #1f2937;
}

.role-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.role-badge[data-role="ADMIN"] {
  background: #fee2e2;
  color: #dc2626;
}

.role-badge[data-role="TEACHER"] {
  background: #dbeafe;
  color: #2563eb;
}

.role-badge[data-role="STUDENT"] {
  background: #dcfce7;
  color: #16a34a;
}

.role-badge[data-role="PARENT"] {
  background: #f3e8ff;
  color: #9333ea;
}

.operation-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.operation-type {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.operation-type[data-type="CREATE"] {
  background: #dcfce7;
  color: #16a34a;
}

.operation-type[data-type="UPDATE"] {
  background: #dbeafe;
  color: #2563eb;
}

.operation-type[data-type="DELETE"] {
  background: #fee2e2;
  color: #dc2626;
}

.operation-type[data-type="VIEW"] {
  background: #f3e8ff;
  color: #9333ea;
}

.operation-type[data-type="LOGIN"] {
  background: #fef3c7;
  color: #d97706;
}

.operation-name {
  font-size: 0.875rem;
  color: #4b5563;
}

.ip-cell,
.device-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.875rem;
}

.status-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}

.status-badge[data-status="SUCCESS"] {
  background: #dcfce7;
  color: #16a34a;
}

.status-badge[data-status="FAILED"] {
  background: #fee2e2;
  color: #dc2626;
}

/* 彈窗內容樣式 */
.detail-content {
  max-width: 600px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.detail-item {
  display: flex;
  flex-direction: column;
}

.detail-item.full-width {
  grid-column: 1 / -1;
}

.detail-item label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
  margin-bottom: 4px;
}

.detail-item p {
  margin: 0;
  color: #6b7280;
  word-break: break-all;
}

.url-text {
  font-family: monospace;
  font-size: 0.875rem;
}

.error-text {
  color: #dc2626 !important;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .compact-filter-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .date-range-row {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
  
  .quick-select-buttons {
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .page-container {
    padding: 16px;
  }
  
  .filter-header {
    flex-direction: column;
    gap: 16px;
    align-items: stretch;
  }
  
  .filter-actions {
    justify-content: center;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .date-input-group {
    min-width: auto;
  }
  
  .quick-select-buttons {
    gap: 4px;
  }
  
  .quick-select-buttons button {
    font-size: 0.7rem;
    padding: 3px 6px;
  }
}

/* 日期輸入框樣式優化 */
.date-input-group input[type="date"] {
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 0.875rem;
  transition: border-color 0.2s;
}

.date-input-group input[type="date"]:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.date-input-group input[type="date"]:invalid {
  border-color: #ef4444;
}
</style>