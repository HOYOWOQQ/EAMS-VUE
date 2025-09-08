<template>
  <div class="user-logs-system">
    <!-- 頁面標題和統計面板 -->
    <div class="page-header">
      <h1 class="page-title">我的操作記錄</h1>
      
      <!-- ✅ 修改：為 StatCard 添加 class -->
      <!-- <div class="stats-grid">
        <StatCard 
          :value="auditStats.pendingApproval || 0" 
          label="待審核操作" 
          color="yellow"
          
          class="stat-card"
        />
        <StatCard 
          :value="approvalSummary.pending || 0" 
          label="待批准申請" 
          color="blue"
          
          class="stat-card"
        />
        <StatCard 
          :value="auditStats.expiringSoon || 0" 
          label="即將過期" 
          color="red"
          
          class="stat-card"
        />
        <StatCard 
          :value="approvalSummary.approved || 0" 
          label="本月通過" 
          color="green"
          class="stat-card"
        />
      </div> -->
    </div>

    <!-- Tab 切換區域 -->
    <div class="tab-navigation">
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'audit' }"
        @click="switchTab('audit')"
      >
        <span class="tab-icon">📋</span>
        <span>我的操作記錄</span>
        <span class="tab-description">已執行的操作及審核狀態</span>
        <span class="tab-badge" v-if="auditStats.pendingApproval > 0">{{ auditStats.pendingApproval }}</span>
      </div>
      <div 
        class="tab-item" 
        :class="{ active: activeTab === 'approval' }"
        @click="switchTab('approval')"
      >
        <span class="tab-icon">⏳</span>
        <span>我的申請狀態</span>
        <span class="tab-description">等待批准的操作申請</span>
        <span class="tab-badge" v-if="approvalSummary.pending > 0">{{ approvalSummary.pending }}</span>
      </div>
    </div>

    <!-- 篩選區域 -->
    <div class="filter-section">
      <div class="filter-row">
        <BaseSelect
          v-model="filters.dateRange"
          :options="dateRangeOptions"
          placeholder="選擇時間範圍"
          @update:model-value="applyFilters"
          class="filter-select"
        />
        <BaseSelect
          v-if="activeTab === 'audit'"
          v-model="filters.approvalStatus"
          :options="auditStatusOptions"
          placeholder="審核狀態"
          @update:model-value="applyFilters"
          class="filter-select"
        />
        <BaseSelect
          v-if="activeTab === 'approval'"
          v-model="filters.requestStatus"
          :options="requestStatusOptions"
          placeholder="申請狀態"
          @update:model-value="applyFilters"
          class="filter-select"
        />
        <BaseInput
          v-model="filters.operationType"
          placeholder="搜索操作類型..."
          @update:model-value="debounceSearch"
          class="filter-input"
        />
        <BaseButton @click="clearFilters" variant="ghost" class="filter-button">
          重置
        </BaseButton>
      </div>
      
      <!-- ✅ 修改：為自訂日期組件添加 class -->
      <div v-if="filters.dateRange === 'custom'" class="custom-date-section">
        <div class="date-range-row">
          <BaseInput 
            v-model="customDateRange.startDate" 
            type="date"
            label="開始日期"
            @update:model-value="onCustomDateChange"
            class="date-input"
          />
          <span class="date-separator">至</span>
          <BaseInput 
            v-model="customDateRange.endDate" 
            type="date"
            label="結束日期"
            @update:model-value="onCustomDateChange"
            class="date-input"
          />
        </div>
      </div>
    </div>

    <!-- 重要提醒區域 -->
    <div v-if="urgentItems.length > 0" class="urgent-alerts">
      <div class="alert-header">
        <span class="alert-icon">⚠️</span>
        <span class="alert-title">需要關注</span>
      </div>
      <div class="alert-items">
        <div 
          v-for="item in urgentItems" 
          :key="`${activeTab}-${getRowId(item)}`"
          class="alert-item"
          :class="getAlertClass(item)"
          @click="viewDetail(item)"
        >
          <div class="alert-content">
            <div class="alert-message">{{ getAlertMessage(item) }}</div>
            <div class="alert-time">{{ formatDateTime(getItemTime(item)) }}</div>
          </div>
          <!-- ✅ 修改：為 BaseButton 添加 class -->
          <BaseButton size="sm" variant="ghost" class="alert-button">查看</BaseButton>
        </div>
      </div>
    </div>

    <!-- ✅ 修改：為 DataTable 添加 class -->
    <DataTable
      :columns="currentTableColumns"
      :rows="currentData"
      :loading="loading"
      :empty-message="activeTab === 'audit' ? '暫無操作記錄' : '暫無申請記錄'"
      class="data-table"
    >
      <!-- 操作信息列 -->
      <template #operation_info="{ row }">
        <div class="operation-info">
          <div class="operation-name">{{ row.operationName }}</div>
          <div class="operation-desc">{{ row.operationDesc }}</div>
          <span class="operation-type">{{ row.operationType }}</span>
        </div>
      </template>

      <!-- 目標對象列 -->
      <template #target_info="{ row }">
        <div class="target-info">
          <div class="target-name">{{ row.targetName || '-' }}</div>
          <div class="target-type">{{ row.targetType }}</div>
        </div>
      </template>

      <!-- 狀態列 -->
      <template #status="{ row }">
        <span 
          class="status-badge" 
          :data-status="getStatus(row)"
        >
          {{ getStatusText(row) }}
        </span>
      </template>

      <!-- 優先級列 -->
      <template #priority="{ row }">
        <span 
          class="priority-badge" 
          :data-priority="row.priority"
        >
          {{ getPriorityText(row.priority) }}
        </span>
      </template>

      <!-- 時間信息列 -->
      <template #time_info="{ row }">
        <div class="time-info">
          <div class="primary-time">{{ formatDateTime(getItemTime(row)) }}</div>
          <div v-if="activeTab === 'approval' && row.expiresAt" class="expires-time">
            過期: {{ formatDateTime(row.expiresAt) }}
          </div>
          <div v-if="activeTab === 'approval' && row.remainingHours !== undefined" class="remaining-time">
            剩餘: {{ row.remainingHours }}小時
          </div>
          <div v-if="activeTab === 'approval' && row.executedAt" class="executed-time">
            執行: {{ formatDateTime(row.executedAt) }}
          </div>
        </div>
      </template>

      <!-- 操作列 -->
      <template #actions="{ row }">
        <div class="action-buttons">
          <!-- ✅ 修改：為操作按鈕添加 class -->
          <BaseButton 
            size="sm" 
            variant="primary"
            @click="viewDetail(row)"
            class="action-button detail-button"
          >
            詳情
          </BaseButton>
          <BaseButton 
            v-if="activeTab === 'approval' && canCancelRequest(row)"
            size="sm" 
            variant="warning"
            @click="showCancelModal(row)"
            class="action-button cancel-button"
          >
            取消
          </BaseButton>
        </div>
      </template>
    </DataTable>

    <!-- ✅ 修改：為 Pagination 添加 class -->
    <Pagination
      v-model:page="currentPage"
      :page-size="pageSize"
      :total="totalCount"
      @update:page="handlePageChange"
      class="pagination-component"
    />

    <!-- ✅ 修改：為 Modal 添加 class -->
    <BaseModal 
      :open="showDetailModal" 
      :title="activeTab === 'audit' ? '操作詳情' : '申請詳情'"
      @close="closeDetailModal"
      size="large"
     
      :disable-scroll="true"
    >
      <div v-if="selectedRecord" class="detail-content">
        <!-- 基本信息 -->
        <div class="detail-section">
          <h4 class="section-title">基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>{{ activeTab === 'audit' ? '操作ID' : '申請ID' }}:</label>
              <span>{{ getRowId(selectedRecord) }}</span>
            </div>
            <div class="detail-item">
              <label>操作名稱:</label>
              <span>{{ selectedRecord.operationName }}</span>
            </div>
            <div class="detail-item">
              <label>操作描述:</label>
              <span>{{ selectedRecord.operationDesc }}</span>
            </div>
            <div class="detail-item">
              <label>操作類型:</label>
              <span class="operation-type">{{ selectedRecord.operationType }}</span>
            </div>
            <div class="detail-item">
              <label>狀態:</label>
              <span class="status-badge" :data-status="getStatus(selectedRecord)">
                {{ getStatusText(selectedRecord) }}
              </span>
            </div>
            <div class="detail-item">
              <label>優先級:</label>
              <span class="priority-badge" :data-priority="selectedRecord.priority">
                {{ getPriorityText(selectedRecord.priority) }}
              </span>
            </div>
          </div>
        </div>

        <!-- 目標信息 -->
        <div class="detail-section">
          <h4 class="section-title">目標對象</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>對象類型:</label>
              <span>{{ selectedRecord.targetType }}</span>
            </div>
            <div class="detail-item">
              <label>對象ID:</label>
              <span>{{ selectedRecord.targetId }}</span>
            </div>
            <div class="detail-item">
              <label>對象名稱:</label>
              <span>{{ selectedRecord.targetName }}</span>
            </div>
          </div>
        </div>

        <!-- 時間信息 -->
        <div class="detail-section">
          <h4 class="section-title">時間信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>{{ activeTab === 'audit' ? '操作時間' : '申請時間' }}:</label>
              <span>{{ formatDateTime(selectedRecord.createdAt) }}</span>
            </div>
            <div v-if="activeTab === 'approval' && selectedRecord.expiresAt" class="detail-item">
              <label>過期時間:</label>
              <span :class="{ 'text-danger': isExpiringSoon(selectedRecord) }">
                {{ formatDateTime(selectedRecord.expiresAt) }}
              </span>
            </div>
            <div v-if="selectedRecord.approvedAt" class="detail-item">
              <label>審批時間:</label>
              <span>{{ formatDateTime(selectedRecord.approvedAt) }}</span>
            </div>
            <div v-if="activeTab === 'approval' && selectedRecord.executedAt" class="detail-item">
              <label>執行時間:</label>
              <span>{{ formatDateTime(selectedRecord.executedAt) }}</span>
            </div>
          </div>
        </div>

        <!-- 審批信息 -->
        <div v-if="selectedRecord.approverName || selectedRecord.approvalReason" class="detail-section">
          <h4 class="section-title">審批信息</h4>
          <div class="detail-grid">
            <div v-if="selectedRecord.approverName" class="detail-item">
              <label>審批人:</label>
              <span>{{ selectedRecord.approverName }}</span>
            </div>
            <div v-if="selectedRecord.approvalReason" class="detail-item full-width">
              <label>審批理由:</label>
              <span>{{ selectedRecord.approvalReason }}</span>
            </div>
          </div>
        </div>

        <!-- 錯誤信息 -->
        <div v-if="selectedRecord.errorMessage || selectedRecord.executionError" class="detail-section">
          <h4 class="section-title">錯誤信息</h4>
          <div class="detail-grid">
            <div class="detail-item full-width">
              <label>錯誤詳情:</label>
              <span class="error-text">{{ selectedRecord.errorMessage || selectedRecord.executionError }}</span>
            </div>
          </div>
        </div>

        <!-- 操作數據（僅事後審計） -->
        <div v-if="activeTab === 'audit' && (selectedRecord.oldValue || selectedRecord.newValue)" class="detail-section">
          <h4 class="section-title">操作數據</h4>
          <div v-if="selectedRecord.oldValue" class="data-block">
            <h5>變更前:</h5>
            <pre class="data-json">{{ formatJsonData(selectedRecord.oldValue) }}</pre>
          </div>
          <div v-if="selectedRecord.newValue" class="data-block">
            <h5>{{ selectedRecord.oldValue ? '變更後:' : '操作結果:' }}</h5>
            <pre class="data-json">{{ formatJsonData(selectedRecord.newValue) }}</pre>
          </div>
        </div>

        <!-- 執行上下文（僅事前審查） -->
        <div v-if="activeTab === 'approval' && selectedRecord.executionContext" class="detail-section">
          <h4 class="section-title">執行上下文</h4>
          <pre class="context-json">{{ JSON.stringify(selectedRecord.executionContext, null, 2) }}</pre>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeDetailModal" class="modal-button cancel-modal-button">
          關閉
        </BaseButton>
        <BaseButton 
          v-if="activeTab === 'approval' && canCancelRequest(selectedRecord)"
          variant="warning"
          @click="showCancelModal(selectedRecord)"
          class="modal-button warning-modal-button"
        >
          取消申請
        </BaseButton>
      </template>
    </BaseModal>

    <!-- ✅ 修改：為取消申請 Modal 添加 class -->
    <BaseModal 
      :open="showCancelModalFlag" 
      title="取消申請"
      @close="closeCancelModal"
      class="cancel-modal"
    >
      <div class="cancel-form">
        <p>您確定要取消此申請嗎？</p>
        <p><strong>申請：</strong>{{ selectedRecord?.operationName }}</p>
        
        <!-- ✅ 修改：為 textarea 添加 class -->
        <BaseInput
          v-model="cancelReason"
          placeholder="請輸入取消原因（可選）"
          :rows="3"
          type="textarea"
          class="cancel-reason-input"
        />
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeCancelModal" class="modal-button">
          返回
        </BaseButton>
        <BaseButton 
          variant="warning"
          @click="submitCancel"
          :loading="submitting"
          class="modal-button submit-cancel-button"
        >
          確認取消
        </BaseButton>
      </template>
    </BaseModal>

    <!-- ✅ 修改：為幫助 Modal 添加 class -->
    <BaseModal 
      :open="showHelpModal" 
      title="狀態說明"
      @close="showHelpModal = false"
      class="help-modal"
      :disable-scroll="true"
    >
      <div class="help-content">
        <div class="help-section">
          <h4>操作記錄狀態說明</h4>
          <div class="help-item">
            <span class="status-badge" data-status="PENDING">待審核</span>
            <span>操作已執行，正在等待合規性審核</span>
          </div>
          <div class="help-item">
            <span class="status-badge" data-status="APPROVED">已通過</span>
            <span>操作審核通過，符合規範</span>
          </div>
          <div class="help-item">
            <span class="status-badge" data-status="REJECTED">需關注</span>
            <span>操作存在問題，需要說明或改正</span>
          </div>
        </div>
        
        <div class="help-section">
          <h4>申請狀態說明</h4>
          <div class="help-item">
            <span class="status-badge" data-status="PENDING">待批准</span>
            <span>申請已提交，等待管理員審批</span>
          </div>
          <div class="help-item">
            <span class="status-badge" data-status="APPROVED">已批准</span>
            <span>申請已批准，系統將自動執行</span>
          </div>
          <div class="help-item">
            <span class="status-badge" data-status="EXECUTED">已執行</span>
            <span>申請已批准並成功執行</span>
          </div>
          <div class="help-item">
            <span class="status-badge" data-status="REJECTED">已拒絕</span>
            <span>申請被拒絕，請查看拒絕原因</span>
          </div>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="primary" @click="showHelpModal = false" class="modal-button help-ok-button">
          知道了
        </BaseButton>
      </template>
    </BaseModal>

    <!-- ✅ 修改：為 ToastHost 添加 class -->
    <ToastHost 
      :messages="toastMessages" 
      @close="removeToast"
      class="toast-host"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue'
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Pagination from '@/components/base/Pagination.vue'
import { API_BASE_URL } from '@/config/api'

// 響應式數據
const loading = ref(false)
const submitting = ref(false)
const activeTab = ref<'audit' | 'approval'>('audit')
const currentPage = ref(1)
const pageSize = ref(10)
const totalCount = ref(0)

// 數據存儲
const userLogs = ref([])
const userRequests = ref([])
const auditStats = ref({})
const approvalSummary = ref({})

// 全量數據快取
const allAuditData = ref([])
const allApprovalData = ref([])

// 模態框控制
const showDetailModal = ref(false)
const showCancelModalFlag = ref(false)
const showHelpModal = ref(false)
const selectedRecord = ref(null)
const cancelReason = ref('')

// 篩選條件
const filters = reactive({
  dateRange: 'week',
  approvalStatus: '',
  requestStatus: '',
  operationType: ''
})

const customDateRange = ref({
  startDate: '',
  endDate: ''
})

// Toast消息
const toastMessages = ref([])
let toastId = 0

// 選項配置
const dateRangeOptions = [
  { label: '最近7天', value: 'week' },
  { label: '最近30天', value: 'month' },
  { label: '最近3個月', value: 'quarter' },
  { label: '自訂範圍', value: 'custom' }
]

const auditStatusOptions = [
  { label: '全部狀態', value: '' },
  { label: '待審核', value: 'PENDING' },
  { label: '已通過', value: 'APPROVED' },
  { label: '需關注', value: 'REJECTED' },
  { label: '已過期', value: 'EXPIRED' }
]

const requestStatusOptions = [
  { label: '全部狀態', value: '' },
  { label: '待批准', value: 'PENDING' },
  { label: '已批准', value: 'APPROVED' },
  { label: '已拒絕', value: 'REJECTED' },
  { label: '已執行', value: 'EXECUTED' },
  { label: '已過期', value: 'EXPIRED' },
  { label: '已取消', value: 'CANCELLED' }
]

// 表格列配置
const auditTableColumns = [
  { key: 'operation_info', label: '操作內容' },
  { key: 'target_info', label: '目標對象' },
  { key: 'status', label: '審核狀態' },
  { key: 'priority', label: '優先級' },
  { key: 'time_info', label: '操作時間' },
  { key: 'actions', label: '操作' }
]

const approvalTableColumns = [
  { key: 'operation_info', label: '申請內容' },
  { key: 'target_info', label: '目標對象' },
  { key: 'status', label: '申請狀態' },
  { key: 'priority', label: '優先級' },
  { key: 'time_info', label: '申請時間' },
  { key: 'actions', label: '操作' }
]

// 計算屬性
const currentData = computed(() => {
  return activeTab.value === 'audit' ? userLogs.value : userRequests.value
})

const currentTableColumns = computed(() => {
  return activeTab.value === 'audit' ? auditTableColumns : approvalTableColumns
})

const urgentItems = computed(() => {
  const items = []
  
  if (activeTab.value === 'audit') {
    // 高優先級待審核
    const highPriorityPending = userLogs.value.filter(log => 
      log.approvalStatus === 'PENDING' && ['HIGH', 'URGENT'].includes(log.priority)
    )
    items.push(...highPriorityPending)
    
    // 被拒絕的項目
    const rejected = userLogs.value.filter(log => log.approvalStatus === 'REJECTED')
    items.push(...rejected)
  } else {
    // 即將過期的申請
    const expiringSoon = userRequests.value.filter(req => 
      req.requestStatus === 'PENDING' && isExpiringSoon(req)
    )
    items.push(...expiringSoon)
    
    // 被拒絕的申請
    const rejected = userRequests.value.filter(req => req.requestStatus === 'REJECTED')
    items.push(...rejected)
  }
  
  return items.slice(0, 3) // 最多顯示3個
})

// API請求函數
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}`
    const response = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    })
    return await response.json()
  } catch (error) {
    console.error('API請求失敗:', error)
    showToast('API請求失敗', 'error')
    throw error
  }
}

// 完整的前端篩選邏輯
const applyFrontendFilters = (data: any[]) => {
  console.log('開始前端篩選，原始數據：', data.length, '筆')
  let filteredData = [...data]
  
  // 時間範圍篩選
  const { startTime, endTime } = getDateRangeParams()
  if (startTime && endTime) {
    const startDate = new Date(startTime)
    const endDate = new Date(endTime)
    filteredData = filteredData.filter(item => {
      const itemDate = new Date(item.createdAt)
      return itemDate >= startDate && itemDate <= endDate
    })
    console.log(`時間範圍篩選後：${filteredData.length} 筆`)
  }
  
  // 狀態篩選
  if (activeTab.value === 'audit' && filters.approvalStatus) {
    filteredData = filteredData.filter(item => item.approvalStatus === filters.approvalStatus)
    console.log(`審核狀態篩選後：${filteredData.length} 筆`)
  } else if (activeTab.value === 'approval' && filters.requestStatus) {
    filteredData = filteredData.filter(item => item.requestStatus === filters.requestStatus)
    console.log(`申請狀態篩選後：${filteredData.length} 筆`)
  }
  
  // 操作類型搜尋
  if (filters.operationType) {
    const searchTerm = filters.operationType.toLowerCase()
    filteredData = filteredData.filter(item => 
      item.operationType.toLowerCase().includes(searchTerm) ||
      item.operationName.toLowerCase().includes(searchTerm) ||
      (item.operationDesc || '').toLowerCase().includes(searchTerm)
    )
    console.log(`操作類型搜尋後：${filteredData.length} 筆`)
  }
  
  return filteredData
}

// 數據載入函數 - 完全前端處理
const loadAuditData = async () => {
  console.log('loadAuditData 開始，篩選條件：', filters)
  loading.value = true
  
  try {
    // 如果沒有全量數據，先載入
    if (allAuditData.value.length === 0) {
      const params = new URLSearchParams()
      params.append('page', '0')
      params.append('size', '1000') // 載入大量數據
      
      console.log('載入全量audit數據...')
      const response = await apiRequest(`/api/user/logs?${params.toString()}`)
      allAuditData.value = response.content || []
      console.log('全量audit數據載入完成：', allAuditData.value.length, '筆')
    }
    
    // 前端篩選
    const filteredData = applyFrontendFilters(allAuditData.value)
    
    // 前端分頁
    totalCount.value = filteredData.length
    const startIndex = (currentPage.value - 1) * pageSize.value
    const endIndex = startIndex + pageSize.value
    userLogs.value = filteredData.slice(startIndex, endIndex)
    
    console.log(`最終顯示：第${currentPage.value}頁，${userLogs.value.length}筆，總計${totalCount.value}筆`)
    
    // 載入統計
    if (Object.keys(auditStats.value).length === 0) {
      const statsResponse = await apiRequest('/api/user/logs/my-audit-stats')
      auditStats.value = statsResponse
    }
    
  } catch (error) {
    console.error('載入audit數據失敗:', error)
    userLogs.value = []
    totalCount.value = 0
  } finally {
    loading.value = false
  }
}

const loadApprovalData = async () => {
  console.log('loadApprovalData 開始，篩選條件：', filters)
  loading.value = true
  
  try {
    // 如果沒有全量數據，先載入
    if (allApprovalData.value.length === 0) {
      console.log('載入全量approval數據...')
      const response = await apiRequest('/api/user/pre-approval/my-requests')
      allApprovalData.value = response || []
      console.log('全量approval數據載入完成：', allApprovalData.value.length, '筆')
    }
    
    // 前端篩選
    const filteredData = applyFrontendFilters(allApprovalData.value)
    
    // approval tab 不需要分頁，直接顯示所有結果
    userRequests.value = filteredData
    totalCount.value = filteredData.length
    
    console.log(`最終顯示：${userRequests.value.length}筆`)
    
    // 載入摘要
    if (Object.keys(approvalSummary.value).length === 0) {
      const summaryResponse = await apiRequest('/api/user/pre-approval/summary')
      approvalSummary.value = summaryResponse
    }
    
  } catch (error) {
    console.error('載入approval數據失敗:', error)
    userRequests.value = []
    totalCount.value = 0
  } finally {
    loading.value = false
  }
}

// 事件處理函數
const switchTab = (tab: 'audit' | 'approval') => {
  if (activeTab.value === tab) return
  
  console.log('切換Tab到：', tab)
  activeTab.value = tab
  currentPage.value = 1
  
  if (tab === 'audit') {
    loadAuditData()
  } else {
    loadApprovalData()
  }
}

const viewDetail = async (record: any) => {
  try {
    const id = getRowId(record)
    const endpoint = activeTab.value === 'audit' 
      ? `/api/user/logs/audit/${id}`
      : `/api/user/pre-approval/${id}`
    
    const detailData = await apiRequest(endpoint)
    selectedRecord.value = detailData
    showDetailModal.value = true
  } catch (error) {
    selectedRecord.value = record
    showDetailModal.value = true
  }
}

const closeDetailModal = () => {
  showDetailModal.value = false
  selectedRecord.value = null
}

const showCancelModal = (record: any) => {
  selectedRecord.value = record
  cancelReason.value = ''
  showCancelModalFlag.value = true
}

const closeCancelModal = () => {
  showCancelModalFlag.value = false
  selectedRecord.value = null
  cancelReason.value = ''
}

const submitCancel = async () => {
  submitting.value = true
  try {
    const response = await apiRequest(
      `/api/user/pre-approval/${selectedRecord.value.requestId}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: cancelReason.value })
      }
    )

    if (response.success) {
      showToast('申請已成功取消', 'success')
      closeCancelModal()
      // 清理快取，重新載入
      allApprovalData.value = []
      await loadApprovalData()
    } else {
      showToast(response.message || '取消申請失敗', 'error')
    }
  } catch (error) {
    showToast('取消申請失敗', 'error')
  } finally {
    submitting.value = false
  }
}

// 工具函數
const getRowId = (row: any) => {
  return activeTab.value === 'audit' ? row.logId : row.requestId
}

const getStatus = (row: any) => {
  return activeTab.value === 'audit' ? row.approvalStatus : row.requestStatus
}

const getStatusText = (row: any) => {
  const status = getStatus(row)
  const statusMap = activeTab.value === 'audit' ? {
    'NONE': '無需審核',
    'PENDING': '待審核',
    'APPROVED': '已通過',
    'REJECTED': '需關注',
    'EXPIRED': '已過期'
  } : {
    'PENDING': '待批准',
    'APPROVED': '已批准',
    'REJECTED': '已拒絕',
    'CANCELLED': '已取消',
    'EXPIRED': '已過期',
    'EXECUTED': '已執行',
    'FAILED': '執行失敗'
  }
  return statusMap[status] || status
}

const getPriorityText = (priority: string) => {
  const priorityMap = {
    'LOW': '低',
    'NORMAL': '一般',
    'HIGH': '高',
    'URGENT': '緊急'
  }
  return priorityMap[priority] || priority
}

const getItemTime = (item: any) => {
  return item.createdAt
}

const canCancelRequest = (request: any) => {
  return activeTab.value === 'approval' && request?.requestStatus === 'PENDING'
}

const isExpiringSoon = (item: any) => {
  if (!item.expiresAt) return false
  const now = new Date()
  const expiresAt = new Date(item.expiresAt)
  const timeDiff = expiresAt.getTime() - now.getTime()
  const hoursDiff = timeDiff / (1000 * 60 * 60)
  return hoursDiff <= 24 && hoursDiff > 0
}

const getAlertClass = (item: any) => {
  if (activeTab.value === 'audit') {
    if (item.approvalStatus === 'REJECTED') return 'alert-error'
    if (['HIGH', 'URGENT'].includes(item.priority)) return 'alert-warning'
  } else {
    if (item.requestStatus === 'REJECTED') return 'alert-error'
    if (isExpiringSoon(item)) return 'alert-warning'
  }
  return 'alert-info'
}

const getAlertMessage = (item: any) => {
  if (activeTab.value === 'audit') {
    if (item.approvalStatus === 'REJECTED') {
      return `操作「${item.operationName}」需要關注`
    }
    if (item.priority === 'URGENT') {
      return `緊急操作「${item.operationName}」等待審核`
    }
    if (item.priority === 'HIGH') {
      return `高優先級操作「${item.operationName}」等待審核`
    }
  } else {
    if (item.requestStatus === 'REJECTED') {
      return `申請「${item.operationName}」已被拒絕`
    }
    if (isExpiringSoon(item)) {
      return `申請「${item.operationName}」即將過期`
    }
  }
  return `「${item.operationName}」需要關注`
}

const formatDateTime = (dateStr: string) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleString('zh-TW')
}

const formatJsonData = (data: any): string => {
  if (!data) return 'N/A'
  if (typeof data === 'string') {
    try {
      return JSON.stringify(JSON.parse(data), null, 2)
    } catch {
      return data
    }
  }
  return JSON.stringify(data, null, 2)
}

const getDateRangeParams = () => {
  const now = new Date()
  const params: Record<string, string> = {}
  
  switch (filters.dateRange) {
    case 'week':
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      params.startTime = weekStart.toISOString()
      params.endTime = now.toISOString()
      break
      
    case 'month':
      const monthStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      params.startTime = monthStart.toISOString()
      params.endTime = now.toISOString()
      break
      
    case 'quarter':
      const quarterStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
      params.startTime = quarterStart.toISOString()
      params.endTime = now.toISOString()
      break
      
    case 'custom':
      if (customDateRange.value.startDate && customDateRange.value.endDate) {
        const startDate = new Date(customDateRange.value.startDate)
        startDate.setHours(0, 0, 0, 0)
        
        const endDate = new Date(customDateRange.value.endDate)
        endDate.setHours(23, 59, 59, 999)
        
        params.startTime = startDate.toISOString()
        params.endTime = endDate.toISOString()
      }
      break
  }
  
  return params
}

const onCustomDateChange = () => {
  if (customDateRange.value.startDate && customDateRange.value.endDate) {
    const start = new Date(customDateRange.value.startDate)
    const end = new Date(customDateRange.value.endDate)
    
    if (start > end) {
      showToast('開始日期不能晚於結束日期', 'error')
      return
    }
    
    applyFilters()
  }
}

const applyFilters = () => {
  console.log('applyFilters 被觸發，當前篩選條件：', filters)
  currentPage.value = 1
  if (activeTab.value === 'audit') {
    loadAuditData()
  } else {
    loadApprovalData()
  }
}

const clearFilters = () => {
  console.log('清理篩選條件')
  filters.dateRange = 'week'
  filters.approvalStatus = ''
  filters.requestStatus = ''
  filters.operationType = ''
  customDateRange.value.startDate = ''
  customDateRange.value.endDate = ''
  
  applyFilters()
  showToast('篩選條件已重置', 'info')
}

const handlePageChange = (page: number) => {
  console.log('分頁切換到：', page)
  currentPage.value = page
  if (activeTab.value === 'audit') {
    loadAuditData()
  } else {
    loadApprovalData()
  }
}

let searchTimeout: NodeJS.Timeout
const debounceSearch = () => {
  console.log('debounceSearch 被觸發，搜尋詞：', filters.operationType)
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    applyFilters()
  }, 300)
}

// Toast相關函數
const showToast = (text: string, type: string = 'info') => {
  const id = ++toastId
  toastMessages.value.push({ id, text, type })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 組件掛載
onMounted(() => {
  console.log('組件掛載，開始載入數據')
  loadAuditData()
})

// 監聽器
watch(() => currentPage.value, () => {
  console.log('頁碼變更監聽器觸發，新頁碼：', currentPage.value)
  if (activeTab.value === 'audit') {
    loadAuditData()
  } else {
    loadApprovalData()
  }
})
</script>

<style scoped>
.user-logs-system {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
  background: #f8fafc;
  min-height: 100vh;
}

.page-header {
  margin-bottom: 32px;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1f2937;
  margin-bottom: 16px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

/* Tab導航樣式 */
.tab-navigation {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-bottom: 32px;
}

.tab-item {
  background: white;
  border-radius: 4px; /* 縮小圓角 */
  padding: 6px 8px; /* 縮小 padding */
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid #e5e7eb;
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 6px; /* 縮小間距 */
}

.tab-item:hover {
  border-color: #3b82f6;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.15);
}

.tab-item.active {
  border-color: #3b82f6;
  background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
  color: white;
  box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
}

.tab-icon {
  font-size: 2rem;
  margin-bottom: 8px;
}

.tab-item span:nth-child(2) {
  font-size: 1.25rem;
  font-weight: 600;
}

.tab-description {
  font-size: 0.875rem;
  opacity: 0.8;
  margin-top: 4px;
}

.tab-badge {
  position: absolute;
  top: 16px;
  right: 16px;
  background: #ef4444;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 12px;
  min-width: 20px;
  text-align: center;
}

.tab-item.active .tab-badge {
  background: rgba(255, 255, 255, 0.2);
}

/* 篩選區域 */
.filter-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filter-row {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-row > * {
  min-width: 160px;
}

.custom-date-section {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #e5e7eb;
}

.date-range-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.date-separator {
  padding: 0 8px;
  color: #6b7280;
  font-weight: 500;
}

/* 緊急提醒區域 */
.urgent-alerts {
  background: white;
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 24px;
  border-left: 4px solid #f59e0b;
}

.alert-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}

.alert-title {
  font-weight: 600;
  color: #1f2937;
}

.alert-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.alert-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.alert-item:hover {
  background: #f9fafb;
}

.alert-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
}

.alert-warning {
  background: #fffbeb;
  border: 1px solid #fed7aa;
}

.alert-info {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}

.alert-content {
  flex: 1;
}

.alert-message {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
}

.alert-time {
  font-size: 0.875rem;
  color: #6b7280;
}

/* 操作信息樣式 */
.operation-info {
  min-width: 200px;
}

.operation-name {
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 4px;
}

.operation-desc {
  font-size: 0.875rem;
  color: #6b7280;
  margin-bottom: 8px;
}

.operation-type {
  background: #e0e7ff;
  color: #3730a3;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
}

.target-info {
  min-width: 120px;
}

.target-name {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 2px;
}

.target-type {
  font-size: 0.875rem;
  color: #6b7280;
}

/* 狀態徽章 */
.status-badge {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 0.875rem;
  font-weight: 600;
  text-align: center;
  display: inline-block;
  min-width: 80px;
}

.status-badge[data-status="PENDING"] {
  background: #fef3c7;
  color: #d97706;
}

.status-badge[data-status="APPROVED"] {
  background: #d1fae5;
  color: #059669;
}

.status-badge[data-status="REJECTED"] {
  background: #fee2e2;
  color: #dc2626;
}

.status-badge[data-status="EXECUTED"] {
  background: #dcfce7;
  color: #16a34a;
}

.status-badge[data-status="CANCELLED"] {
  background: #f3f4f6;
  color: #6b7280;
}

.status-badge[data-status="EXPIRED"] {
  background: #fef3c7;
  color: #92400e;
}

.status-badge[data-status="FAILED"] {
  background: #fee2e2;
  color: #dc2626;
}

/* 優先級徽章 */
.priority-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  display: inline-block;
  min-width: 60px;
}

.priority-badge[data-priority="LOW"] {
  background: #f3f4f6;
  color: #6b7280;
}

.priority-badge[data-priority="NORMAL"] {
  background: #dbeafe;
  color: #1d4ed8;
}

.priority-badge[data-priority="HIGH"] {
  background: #fed7aa;
  color: #ea580c;
}

.priority-badge[data-priority="URGENT"] {
  background: #fee2e2;
  color: #dc2626;
}

/* 時間信息 */
.time-info {
  min-width: 140px;
}

.primary-time {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
}

.expires-time {
  font-size: 0.75rem;
  color: #ef4444;
  margin-bottom: 2px;
}

.remaining-time {
  font-size: 0.75rem;
  color: #f59e0b;
  margin-bottom: 2px;
}

.executed-time {
  font-size: 0.75rem;
  color: #059669;
}

/* 操作按鈕 */
.action-buttons {
  display: flex;
  gap: 8px;
  min-width: 120px;
}

/* 詳情模態框 */
.detail-content {
  max-width: 800px;
  max-height: 70vh;
  overflow-y: auto;
}

.detail-section {
  margin-bottom: 24px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.detail-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.section-title {
  margin: 0 0 16px 0;
  color: #1f2937;
  font-size: 1.1rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-title::before {
  content: '';
  width: 4px;
  height: 20px;
  background: #3b82f6;
  border-radius: 2px;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: start;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-item.full-width {
  grid-column: 1 / -1;
}

.detail-item label {
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
}

.detail-item span {
  color: #6b7280;
  word-break: break-word;
}

.error-text {
  color: #dc2626 !important;
  background: #fef2f2;
  padding: 8px;
  border-radius: 4px;
  border-left: 4px solid #dc2626;
}

.data-json, .context-json {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 12px;
  font-family: 'Courier New', monospace;
  font-size: 0.875rem;
  color: #475569;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 300px;
  overflow-y: auto;
}

.data-block {
  margin-bottom: 16px;
}

.data-block h5 {
  margin: 0 0 8px 0;
  color: #374151;
  font-weight: 600;
}

/* 取消表單 */
.cancel-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 幫助內容 */
.help-content {
  max-height: 60vh;
  overflow-y: auto;
}

.help-section {
  margin-bottom: 24px;
}

.help-section h4 {
  margin: 0 0 12px 0;
  color: #1f2937;
  font-weight: 600;
}

.help-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
  padding: 8px;
  border-radius: 6px;
  background: #f9fafb;  
}

.help-item .status-badge {
  min-width: 70px;
  text-align: center;
}

/* 響應式設計 */
@media (max-width: 1024px) {
  .tab-navigation {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .tab-item {
    flex-direction: row;
    text-align: left;
    padding: 16px 20px;
  }
  
  .tab-icon {
    font-size: 1.5rem;
    margin-bottom: 0;
  }
}

@media (max-width: 768px) {
  .user-logs-system {
    padding: 16px;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
  }
  
  .filter-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filter-row > * {
    min-width: auto;
    width: 100%;
  }
  
  .date-range-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .action-buttons {
    justify-content: center;
  }
  
  .urgent-alerts {
    padding: 16px;
  }
  
  .alert-item {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
}

@media (max-width: 480px) {
  .page-title {
    font-size: 1.5rem;
  }
  
  .tab-item {
    padding: 12px 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .action-buttons {
    gap: 4px;
  }
}

/* 載入動畫 */
.user-logs-system.loading {
  opacity: 0.7;
  pointer-events: none;
}

/* 高亮效果 */
.stats-grid .stat-card[data-highlight="true"] {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 4px 14px rgba(59, 130, 246, 0.3);
  }
  50% {
    box-shadow: 0 4px 20px rgba(59, 130, 246, 0.5);
  }
}

/* 文字樣式工具類 */
.text-danger {
  color: #dc2626 !important;
}

.text-warning {
  color: #d97706 !important;
}

.text-success {
  color: #059669 !important;
}

/* ✅ 新增：StatCard 組件樣式 */
.stat-card {
  transition: all 0.3s ease;
  border-radius: 12px;
  overflow: hidden;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

.stats-grid .stat-card[data-highlight="true"] {
  animation: pulse 2s infinite;
}

/* ✅ 新增：篩選組件樣式 */
.filter-select {
  border-radius: 8px;
  transition: all 0.2s ease;
}

.filter-select:focus {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border-color: #3b82f6;
}

.filter-input {
  border-radius: 8px;
  transition: all 0.2s ease;
}

.filter-input:focus {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border-color: #3b82f6;
}

.filter-button {
  border-radius: 6px;
  font-weight: 500;
}

.date-input {
  border-radius: 6px;
  transition: all 0.2s ease;
}

.date-input:focus {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border-color: #3b82f6;
}

/* ✅ 新增：警報按鈕樣式 */
.alert-button {
  border-radius: 6px;
  font-size: 12px;
  padding: 6px 12px;
}

/* ✅ 新增：DataTable 組件樣式 */
.data-table {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  margin-bottom: 24px;
}

/* ✅ 新增：操作按鈕樣式 */
.action-button {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.detail-button {
  background: #3b82f6;
  color: white;
  border: 1px solid #3b82f6;
}

.detail-button:hover {
  background: #2563eb;
  border-color: #2563eb;
}

.cancel-button {
  background: #f59e0b;
  color: white;
  border: 1px solid #f59e0b;
}

.cancel-button:hover {
  background: #d97706;
  border-color: #d97706;
}

/* ✅ 新增：分頁組件樣式 */
.pagination-component {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

/* ✅ 新增：Modal 組件樣式 */
.detail-modal {
  /* Modal 特定樣式 */
}

.cancel-modal {
  /* 取消 Modal 樣式 */
}

.help-modal {
  /* 幫助 Modal 樣式 */
}

/* ✅ 新增：Modal 按鈕樣式 */
.modal-button {
  border-radius: 6px;
  font-weight: 500;
  transition: all 0.2s ease;
}

.cancel-modal-button {
  background: transparent;
  color: #6b7280;
  border: 1px solid #d1d5db;
}

.cancel-modal-button:hover {
  background: #f9fafb;
  color: #374151;
}

.warning-modal-button {
  background: #f59e0b;
  color: white;
  border: 1px solid #f59e0b;
}

.warning-modal-button:hover {
  background: #d97706;
  border-color: #d97706;
}

.submit-cancel-button {
  background: #f59e0b;
  color: white;
  border: 1px solid #f59e0b;
}

.submit-cancel-button:hover {
  background: #d97706;
  border-color: #d97706;
}

.help-ok-button {
  background: #3b82f6;
  color: white;
  border: 1px solid #3b82f6;
}

.help-ok-button:hover {
  background: #2563eb;
  border-color: #2563eb;
}

/* ✅ 新增：取消原因輸入框樣式 */
.cancel-reason-input {
  border-radius: 8px;
  transition: all 0.2s ease;
  resize: vertical;
  min-height: 80px;
}

.cancel-reason-input:focus {
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  border-color: #3b82f6;
}

/* ✅ 新增：Toast 組件樣式 */
.toast-host {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
}

/* 其他原有樣式保持不變... */
</style>