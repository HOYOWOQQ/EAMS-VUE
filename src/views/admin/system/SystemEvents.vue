<template>
  <div class="events-container">
    <!-- 頁面標題 -->
    <PageTitleBar title="事件管理" subtitle="系統事件日誌查詢與分析">
      <template #actions>
        <BaseButton variant="ghost" @click="refreshEvents" :loading="loading.refresh">
          🔄 重新載入
        </BaseButton>
        <BaseButton variant="primary" @click="showCreateEventModal = true">
          ➕ 記錄事件
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- 事件統計卡片 -->
    <div class="stats-grid">
      <StatCard
        :value="eventStats.total || 0"
        label="總事件數"
        color="blue"
      />
      <StatCard
        :value="eventStats.today || 0"
        label="系統事件"
        color="green"
      />
      <StatCard
        :value="eventStats.high_severity || 0"
        label="高嚴重度事件"
        color="red"
      />
      <StatCard
        :value="eventStats.error_rate + '%' || '0%'"
        label="錯誤率"
        color="yellow"
      />
    </div>

    <div class="content-grid">
      <!-- 左側 - 事件列表 -->
      <div class="main-panel">
        <BaseSection shadow="md" padding="lg">
          <template #header>
            <div class="section-header">
              <h3>📋 系統事件列表</h3>
              <div class="header-filters">
                <BaseSelect
                  v-model="filters.category"
                  :options="categoryOptions"
                  placeholder="選擇分類"
                  @change="loadEvents"
                />
                <BaseSelect
                  v-model="filters.severity"
                  :options="severityOptions"
                  placeholder="選擇嚴重程度"
                  @change="loadEvents"
                />
                <BaseInput
                  v-model="filters.search"
                  placeholder="搜尋事件..."
                  @input="debounceSearch"
                />
              </div>
            </div>
          </template>

          <DataTable
            :columns="eventColumns"
            :rows="events"
            :loading="loading.events"
            empty-message="暫無事件記錄"
          >
            <template #severity="{ row }">
              <span class="severity-badge" :class="getSeverityClass(row.severity)">
                {{ row.severity }}
              </span>
            </template>
            
            <template #timestamp="{ row }">
              {{ formatDateTime(row.timestamp) }}
            </template>
            
            <template #sourceIp="{ row }">
              <span class="ip-address">{{ row.sourceIp || '-' }}</span>
            </template>
            
            <template #actions="{ row }">
              <BaseButton size="sm" variant="ghost" @click="viewEventDetail(row)">
                👁️ 
              </BaseButton>
            </template>
          </DataTable>

          <Pagination
            v-model:page="pagination.page"
            :page-size="pagination.size"
            :total="pagination.total"
            @update:page="loadEvents"
          />
        </BaseSection>
      </div>

      <!-- 右側 - 警報與統計 -->
      <div class="side-panel">
        <!-- 最近高嚴重度警報 -->
        <BaseSection shadow="md" padding="lg">
          <template #header>
            <h3>🚨 最近高嚴重度警報</h3>
          </template>
          
          <div class="alert-list">
            <div v-if="recentAlerts.length === 0" class="no-alerts">
              <span class="empty-icon">✅</span>
              <span>暫無高嚴重度警報</span>
            </div>
            <div 
              v-for="alert in recentAlerts" 
              :key="alert.id" 
              class="alert-item"
              :class="getSeverityClass(alert.severity)"
            >
              <div class="alert-content">
                <div class="alert-title">{{ alert.title }}</div>
                <div class="alert-message">{{ truncateText(alert.message, 60) }}</div>
                <div class="alert-time">{{ formatDateTime(alert.timestamp) }}</div>
              </div>
              <div class="alert-actions">
                <BaseButton size="sm" variant="ghost" @click="viewEventDetail(alert)">
                  查看
                </BaseButton>
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 事件統計圖表 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>📊 事件統計</h3>
          </template>
          
          <div class="statistics-content">
            <!-- 分類統計 -->
            <div class="stat-section">
              <h4>事件分類分佈</h4>
              <div class="stat-bars">
                <div v-for="(count, category) in categoryStats" :key="category" class="stat-bar-item">
                  <span class="stat-label">{{ category }}</span>
                  <div class="stat-bar">
                    <div class="stat-fill" :style="{ width: getPercentage(count, totalEvents) + '%' }"></div>
                  </div>
                  <span class="stat-value">{{ count }}</span>
                </div>
              </div>
            </div>

            <!-- 嚴重程度統計 -->
            <div class="stat-section">
              <h4>嚴重程度分佈</h4>
              <div class="severity-stats">
                <div v-for="(count, severity) in severityStats" :key="severity" class="severity-stat-item">
                  <span :class="['severity-dot', getSeverityClass(severity)]"></span>
                  <span class="severity-label">{{ severity }}</span>
                  <span class="severity-count">{{ count }}</span>
                </div>
              </div>
            </div>

            <!-- 用戶事件查詢 -->
            <div class="stat-section">
              <h4>用戶事件查詢</h4>
              <div class="user-search">
                <BaseInput
                  v-model="userSearch.memberId"
                  placeholder="輸入會員ID"
                  type="number"
                />
                <BaseButton size="sm" @click="searchUserEvents" :loading="loading.userEvents">
                  🔍 查詢
                </BaseButton>
              </div>
              <div v-if="userEvents.length > 0" class="user-events">
                <div 
                  v-for="event in userEvents" 
                  :key="event.id" 
                  class="user-event-item"
                  @click="viewEventDetail(event)"
                >
                  <div class="event-type">{{ event.type }}</div>
                  <div class="event-time">{{ formatDateTime(event.timestamp) }}</div>
                </div>
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 快速操作 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>⚡ 快速操作</h3>
          </template>
          
          <div class="quick-actions">
            <QuickAction
              icon="🚨"
              title="觸發測試警報"
              color="danger"
              @click="triggerTestAlert"
            />
            <QuickAction
              icon="📧"
              title="發送測試通知"
              color="purple"
              @click="sendTestNotification"
            />
            <QuickAction
              icon="📊"
              title="創建測試事件"
              color="primary"
              @click="createSampleEvents"
            />
            <QuickAction
              icon="📤"
              title="匯出事件"
              color="teal"
              @click="exportEvents"
            />
          </div>
        </BaseSection>
      </div>
    </div>

    <!-- 事件詳情模態框 -->
    <BaseModal 
      :open="showEventDetail" 
      title="事件詳情"
      @close="showEventDetail = false"
    >
      <div v-if="selectedEvent" class="event-detail">
        <div class="detail-grid">
          <div class="detail-row">
            <span class="detail-label">事件ID:</span>
            <span class="detail-value">{{ selectedEvent.id }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">分類:</span>
            <span class="detail-value">{{ selectedEvent.category }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">類型:</span>
            <span class="detail-value">{{ selectedEvent.type }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">嚴重程度:</span>
            <span class="severity-badge" :class="getSeverityClass(selectedEvent.severity)">
              {{ selectedEvent.severity }}
            </span>
          </div>
          <div class="detail-row">
            <span class="detail-label">標題:</span>
            <span class="detail-value">{{ selectedEvent.title }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">時間:</span>
            <span class="detail-value">{{ formatDateTime(selectedEvent.timestamp) }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">來源IP:</span>
            <span class="detail-value">{{ selectedEvent.sourceIp || '-' }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">會員ID:</span>
            <span class="detail-value">{{ selectedEvent.memberId || '-' }}</span>
          </div>
        </div>
        
        <div class="detail-section">
          <h4>訊息內容</h4>
          <div class="detail-content">{{ selectedEvent.message }}</div>
        </div>
        
        <!-- 顯示原始事件的額外信息 -->
        <div v-if="selectedEvent.raw" class="detail-section">
          <h4>系統信息</h4>
          <div class="detail-grid">
            <div class="detail-row" v-if="selectedEvent.raw.targetType">
              <span class="detail-label">目標類型:</span>
              <span class="detail-value">{{ selectedEvent.raw.targetType }}</span>
            </div>
            <div class="detail-row" v-if="selectedEvent.raw.targetId">
              <span class="detail-label">目標ID:</span>
              <span class="detail-value">{{ selectedEvent.raw.targetId }}</span>
            </div>
            <div class="detail-row" v-if="selectedEvent.raw.status">
              <span class="detail-label">狀態:</span>
              <span class="detail-value">{{ selectedEvent.raw.status }}</span>
            </div>
            <div class="detail-row" v-if="selectedEvent.raw.requestUrl">
              <span class="detail-label">請求URL:</span>
              <span class="detail-value">{{ selectedEvent.raw.requestUrl }}</span>
            </div>
          </div>
        </div>
        
        <div v-if="selectedEvent.details" class="detail-section">
          <h4>詳細資訊</h4>
          <pre class="detail-json">{{ JSON.stringify(selectedEvent.details, null, 2) }}</pre>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showEventDetail = false">
          關閉
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 記錄事件模態框 -->
    <BaseModal 
      :open="showCreateEventModal" 
      title="記錄系統事件"
      @close="showCreateEventModal = false"
    >
      <div class="create-event-form">
        <div class="form-grid">
          <div class="form-group">
            <label>分類 *</label>
            <BaseSelect
              v-model="newEvent.category"
              :options="categoryOptions.filter(opt => opt.value)"
              placeholder="選擇分類"
            />
          </div>
          <div class="form-group">
            <label>類型 *</label>
            <BaseInput v-model="newEvent.type" placeholder="例：SYSTEM_ERROR" />
          </div>
          <div class="form-group">
            <label>嚴重程度 *</label>
            <BaseSelect
              v-model="newEvent.severity"
              :options="severityOptions.filter(opt => opt.value)"
              placeholder="選擇嚴重程度"
            />
          </div>
          <div class="form-group">
            <label>會員ID</label>
            <BaseInput v-model="newEvent.memberId" type="number" placeholder="選填" />
          </div>
        </div>
        
        <div class="form-group">
          <label>標題 *</label>
          <BaseInput v-model="newEvent.title" placeholder="事件標題" />
        </div>
        
        <div class="form-group">
          <label>訊息 *</label>
          <textarea 
            v-model="newEvent.message" 
            class="form-textarea"
            placeholder="詳細描述事件內容..."
            rows="4"
          ></textarea>
        </div>
        
        <div class="form-group">
          <label>詳細資訊 (JSON格式)</label>
          <textarea 
            v-model="newEvent.detailsJson" 
            class="form-textarea"
            placeholder='{"key": "value"}'
            rows="3"
          ></textarea>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showCreateEventModal = false">
          取消
        </BaseButton>
        <BaseButton variant="primary" @click="createEvent" :loading="loading.create">
          記錄事件
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { API_BASE_URL } from '@/config/api' // ✅ 新增導入
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Pagination from '@/components/base/Pagination.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import QuickAction from '@/components/UI/QuickAction.vue'

// ❌ 移除硬編碼的 API 路徑
// const API_BASE = '/api/monitoring'
// const ADMIN_API_BASE = '/api/monitoring/admin'

// 響應式資料
const events = ref([])
const recentAlerts = ref([])
const selectedEvent = ref(null)
const userEvents = ref([])

const eventStats = ref({
  total: 0,
  today: 0,
  high_severity: 0,
  error_rate: 0
})

const categoryStats = ref({})
const severityStats = ref({})

const newEvent = ref({
  category: '',
  type: '',
  severity: '',
  title: '',
  message: '',
  memberId: '',
  detailsJson: ''
})

const userSearch = ref({
  memberId: ''
})

// UI 狀態
const showEventDetail = ref(false)
const showCreateEventModal = ref(false)
const toastMessages = ref([])

const loading = ref({
  events: false,
  userEvents: false,
  create: false,
  refresh: false
})

// 篩選和分頁
const filters = ref({
  category: '',
  severity: '',
  search: ''
})

const pagination = ref({
  page: 1,
  size: 15,
  total: 0
})

// 表格欄位定義
const eventColumns = [
  { key: 'id', label: 'ID' },
  { key: 'category', label: '分類' },
  { key: 'type', label: '類型' },
  { key: 'severity', label: '嚴重程度' },
  { key: 'title', label: '標題' },
  { key: 'sourceIp', label: '來源IP' },
  { key: 'timestamp', label: '時間' },
  { key: 'actions', label: '操作' }
]

// 選項資料
const categoryOptions = [
  { label: '全部', value: '' },
  { label: '系統', value: 'SYSTEM' },
  { label: '安全', value: 'SECURITY' },
  { label: '效能', value: 'PERFORMANCE' },
  { label: '測試', value: 'TEST' }
]

const severityOptions = [
  { label: '全部', value: '' },
  { label: '低', value: 'LOW' },
  { label: '中', value: 'MEDIUM' },
  { label: '高', value: 'HIGH' },
  { label: '嚴重', value: 'CRITICAL' }
]

// 計算屬性
const totalEvents = computed(() => {
  return Object.values(categoryStats.value).reduce((sum: number, count: number) => sum + count, 0)
})

const getSeverityClass = (severity: string) => {
  return {
    'severity-low': severity === 'LOW',
    'severity-medium': severity === 'MEDIUM',
    'severity-high': severity === 'HIGH',
    'severity-critical': severity === 'CRITICAL'
  }
}

// API 請求函數
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}` // ✅ 改這裡：使用動態 API 地址
    const response = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    })
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }
    
    return await response.json()
  } catch (error) {
    console.error('API 請求失敗:', error)
    showToast('API 請求失敗', 'error')
    throw error
  }
}

// 加載事件列表
const loadEvents = async () => {
  loading.value.events = true
  try {
    const params = new URLSearchParams()
    params.append('page', (pagination.value.page - 1).toString())
    params.append('size', pagination.value.size.toString())
    
    if (filters.value.category) params.append('category', filters.value.category)
    if (filters.value.severity) params.append('severity', filters.value.severity)
    if (filters.value.search) params.append('search', filters.value.search)
    
    const response = await apiRequest(`/api/monitoring/events?${params.toString()}`)
    
    if (response.success !== false) {
      // 處理事件數據，將後端字段映射到前端期望的格式
      const rawEvents = response.data || []
      events.value = rawEvents.map(event => ({
        id: event.id,
        category: event.eventCategory,
        type: event.eventType,
        severity: event.severity,
        title: event.title,
        message: event.message,
        sourceIp: event.sourceIp || '-',
        timestamp: event.createdAt,
        memberId: event.memberId,
        details: event.details,
        // 保留原始數據以備詳情顯示使用
        raw: event
      }))
      
      // 更新分頁信息
      pagination.value.total = response.pagination?.total_elements || rawEvents.length
    } else {
      events.value = []
    }
  } catch (error) {
    events.value = []
    console.error('載入事件失敗:', error)
  } finally {
    loading.value.events = false
  }
}

// 加載最近警報
const loadRecentAlerts = async () => {
  try {
    const response = await apiRequest('/api/monitoring/events/recent-alerts')
    recentAlerts.value = response.content || response.data || []
  } catch (error) {
    recentAlerts.value = []
    console.error('載入最近警報失敗:', error)
  }
}

// 加載事件統計
// 加載事件統計
const loadEventStatistics = async () => {
  try {
    const response = await apiRequest('/api/monitoring/events/statistics')
    
    if (response.success !== false) {
      const stats = response.statistics || {}
      
      // 分離分類和嚴重程度統計
      categoryStats.value = {}
      severityStats.value = {}
      
      Object.entries(stats).forEach(([key, value]) => {
        if (key.startsWith('category_')) {
          // 移除 "category_" 前綴
          const categoryName = key.replace('category_', '')
          categoryStats.value[categoryName] = value
        } else if (key.startsWith('severity_')) {
          // 移除 "severity_" 前綴
          const severityName = key.replace('severity_', '')
          severityStats.value[severityName] = value
        }
      })
      
      // 計算統計資料
       const totalEvents = Object.values(categoryStats.value).reduce((sum: number, count: number) => sum + count, 0)
      const highSeverity = (stats.severity_HIGH || 0) + (stats.severity_CRITICAL || 0)
      
      eventStats.value = {
        total: totalEvents,
        today: stats.category_SYSTEM || 0, // 假設今日事件用 SYSTEM 分類代替
        high_severity: highSeverity,
        error_rate: totalEvents > 0 ? Math.round((highSeverity / totalEvents) * 100) : 0
      }
    }
  } catch (error) {
    eventStats.value = { total: 0, today: 0, high_severity: 0, error_rate: 0 }
    categoryStats.value = {}
    severityStats.value = {}
    console.error('載入事件統計失敗:', error)
  }
}

// 搜尋用戶事件
const searchUserEvents = async () => {
  if (!userSearch.value.memberId) {
    showToast('請輸入會員ID', 'warn')
    return
  }
  
  loading.value.userEvents = true
  try {
    const response = await apiRequest(`/api/monitoring/events/user/${userSearch.value.memberId}`)
    userEvents.value = response.content || response.data || []
    showToast(`找到 ${userEvents.value.length} 筆用戶事件`, 'success')
  } catch (error) {
    userEvents.value = []
    console.error('搜尋用戶事件失敗:', error)
  } finally {
    loading.value.userEvents = false
  }
}

// 創建事件
const createEvent = async () => {
  // 驗證必填欄位
  if (!newEvent.value.category || !newEvent.value.type || !newEvent.value.severity || 
      !newEvent.value.title || !newEvent.value.message) {
    showToast('請填寫所有必填欄位', 'warn')
    return
  }
  
  loading.value.create = true
  try {
    let details = null
    if (newEvent.value.detailsJson) {
      try {
        details = JSON.parse(newEvent.value.detailsJson)
      } catch (e) {
        showToast('詳細資訊JSON格式錯誤', 'error')
        loading.value.create = false
        return
      }
    }
    
    const requestBody = {
      category: newEvent.value.category,
      type: newEvent.value.type,
      severity: newEvent.value.severity,
      title: newEvent.value.title,
      message: newEvent.value.message,
      details: details,
      memberId: newEvent.value.memberId ? parseInt(newEvent.value.memberId) : null
    }
    
    const response = await apiRequest('/api/monitoring/events/system', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    })
    
    if (response.success !== false) {
      showToast('事件記錄成功', 'success')
      showCreateEventModal.value = false
      
      // 重置表單
      newEvent.value = {
        category: '',
        type: '',
        severity: '',
        title: '',
        message: '',
        memberId: '',
        detailsJson: ''
      }
      
      await refreshEvents()
    } else {
      showToast(response.message || '記錄事件失敗', 'error')
    }
  } catch (error) {
    console.error('記錄事件失敗:', error)
  } finally {
    loading.value.create = false
  }
}

// 快速操作方法
const triggerTestAlert = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/test/trigger-alert?alertType=SYSTEM', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試警報已觸發', 'success')
      await Promise.all([loadRecentAlerts(), loadEvents(), loadEventStatistics()])
    } else {
      showToast(response.message || '觸發測試警報失敗', 'error')
    }
  } catch (error) {
    console.error('觸發測試警報失敗:', error)
  }
}

const sendTestNotification = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/test/send-notification', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試通知已發送', 'success')
    } else {
      showToast(response.message || '發送測試通知失敗', 'error')
    }
  } catch (error) {
    console.error('發送測試通知失敗:', error)
  }
}

const createSampleEvents = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/test/create-sample-events?count=5', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試事件已創建', 'success')
      await Promise.all([loadEvents(), loadEventStatistics()])
    } else {
      showToast(response.message || '創建測試事件失敗', 'error')
    }
  } catch (error) {
    console.error('創建測試事件失敗:', error)
  }
}

const exportEvents = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/export/events')
    
    if (response.success !== false) {
      showToast('事件匯出已啟動', 'success')
    } else {
      showToast(response.message || '匯出事件失敗', 'error')
    }
  } catch (error) {
    console.error('匯出事件失敗:', error)
  }
}

// 刷新事件
const refreshEvents = async () => {
  loading.value.refresh = true
  try {
    await Promise.all([
      loadEvents(),
      loadRecentAlerts(),
      loadEventStatistics()
    ])
    showToast('事件資料已更新', 'success')
  } catch (error) {
    console.error('刷新事件失敗:', error)
  } finally {
    loading.value.refresh = false
  }
}

const viewEventDetail = (event: any) => {
  selectedEvent.value = event
  showEventDetail.value = true
}

// 工具方法
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return new Date(dateTime).toLocaleString('zh-TW')
}

const truncateText = (text: string, maxLength: number) => {
  if (!text) return '-'
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

const getPercentage = (value: number, total: number) => {
  return total > 0 ? Math.round((value / total) * 100) : 0
}

const showToast = (message: string, type: string = 'info') => {
  const id = Date.now()
  toastMessages.value.push({ id, text: message, type })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 搜尋防抖
let searchTimeout: any = null
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    pagination.value.page = 1
    loadEvents()
  }, 500)
}

// 生命週期
onMounted(async () => {
  console.log('系統事件頁面初始化')
  console.log('當前環境:', import.meta.env.DEV ? '開發環境' : '生產環境')
  console.log('API 基礎地址:', API_BASE_URL) // ✅ 新增環境信息顯示
  
  await refreshEvents()
})

// 監聽篩選變化
watch([() => filters.value.category, () => filters.value.severity], () => {
  pagination.value.page = 1
  loadEvents()
})
</script>

<style scoped>
.events-container {
  min-height: 100vh;
  background: #f8fafc;
  padding: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.content-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
}

.main-panel, .side-panel {
  display: flex;
  flex-direction: column;
}

/* 頁面標題區域 */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  flex-wrap: wrap;
  gap: 16px;
}

.header-filters {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* 警報列表樣式 */
.alert-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 400px;
  overflow-y: auto;
}

.no-alerts {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
  color: #6b7280;
}

.empty-icon {
  font-size: 2rem;
  margin-bottom: 8px;
}

.alert-item {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 12px;
  border-radius: 8px;
  border-left: 4px solid;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
}

.alert-item.severity-low {
  border-left-color: #0ea5e9;
  background: #f0f9ff;
}

.alert-item.severity-medium {
  border-left-color: #f59e0b;
  background: #fffbeb;
}

.alert-item.severity-high {
  border-left-color: #ef4444;
  background: #fef2f2;
}

.alert-item.severity-critical {
  border-left-color: #dc2626;
  background: #fef2f2;
}

.alert-content {
  flex: 1;
}

.alert-title {
  font-weight: 600;
  color: #374151;
  margin-bottom: 4px;
}

.alert-message {
  font-size: 0.875rem;
  color: #6b7280;
  margin-bottom: 4px;
}

.alert-time {
  font-size: 0.75rem;
  color: #9ca3af;
}

.alert-actions {
  flex-shrink: 0;
}

/* 統計內容樣式 */
.statistics-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.stat-section h4 {
  margin: 0 0 12px 0;
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
}

/* 分類統計條 */
.stat-bars {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-bar-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.stat-label {
  min-width: 80px;
  font-size: 0.875rem;
  color: #6b7280;
}

.stat-bar {
  flex: 1;
  height: 6px;
  background: #e5e7eb;
  border-radius: 3px;
  overflow: hidden;
}

.stat-fill {
  height: 100%;
  background: #3b82f6;
  border-radius: 3px;
  transition: width 0.3s ease;
}

.stat-value {
  min-width: 30px;
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
  text-align: right;
}

/* 嚴重程度統計 */
.severity-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.severity-stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.severity-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.severity-dot.severity-low {
  background: #0ea5e9;
}

.severity-dot.severity-medium {
  background: #f59e0b;
}

.severity-dot.severity-high {
  background: #ef4444;
}

.severity-dot.severity-critical {
  background: #dc2626;
}

.severity-label {
  flex: 1;
  font-size: 0.875rem;
  color: #6b7280;
}

.severity-count {
  font-weight: 600;
  color: #374151;
}

/* 用戶搜尋 */
.user-search {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.user-events {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 150px;
  overflow-y: auto;
}

.user-event-item {
  padding: 8px 12px;
  background: #f1f5f9;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;
}

.user-event-item:hover {
  background: #e2e8f0;
}

.event-type {
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
}

.event-time {
  font-size: 0.75rem;
  color: #6b7280;
}

/* 快速操作 */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

/* 嚴重程度徽章 */
.severity-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.severity-badge.severity-low {
  background: #dbeafe;
  color: #1e40af;
}

.severity-badge.severity-medium {
  background: #fef3c7;
  color: #92400e;
}

.severity-badge.severity-high {
  background: #fed7d7;
  color: #c53030;
}

.severity-badge.severity-critical {
  background: #fee2e2;
  color: #dc2626;
}

/* IP 地址樣式 */
.ip-address {
  font-family: 'Courier New', monospace;
  font-size: 0.875rem;
  color: #6b7280;
}

/* 事件詳情模態框 */
.event-detail {
  display: flex;
  flex-direction: column;
  gap: 20px;
  width: 90vw !important;
  max-width: 1200px !important;
  min-width: 800px !important;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.detail-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.detail-label {
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
}

.detail-value {
  color: #6b7280;
  word-break: break-word;
}

.detail-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-section h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.detail-content {
  padding: 12px;
  background: #f8fafc;
  border-radius: 6px;
  color: #374151;
  line-height: 1.5;
  
}

.detail-json {
  background: #f8fafc;
  padding: 12px;
  border-radius: 6px;
  font-size: 0.875rem;
  color: #374151;
  overflow-x: auto;
  white-space: pre-wrap;
  border: 1px solid #e5e7eb;
  margin: 0;
}

/* 創建事件表單 */
.create-event-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-group label {
  font-size: 0.875rem;
  font-weight: 600;
  color: #374151;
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
  resize: vertical;
  font-family: inherit;
}

.form-textarea:focus {
  border-color: #3b82f6;
  background: #fff;
  box-shadow: 0 1px 3px #0001;
}

/* 響應式設計 */
@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .header-filters {
    flex-wrap: wrap;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .events-container {
    padding: 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-actions {
    grid-template-columns: 1fr;
  }
  
  .section-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .header-filters {
    justify-content: stretch;
  }
}

@media (max-width: 480px) {
  .user-search {
    flex-direction: column;
  }
  
  .stat-bar-item {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
  }
  
  .severity-stat-item {
    gap: 8px;
  }
  
  .alert-item {
    flex-direction: column;
    gap: 8px;
  }
}

:deep(.data-table) .actions-cell button {
  white-space: nowrap !important;
}
</style>