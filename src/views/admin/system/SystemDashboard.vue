<template>
  <div class="dashboard-container">
    <PageTitleBar title="系統管理儀表板" subtitle="實時監控系統狀態與效能指標">
      <template #actions>
        <BaseButton variant="ghost" @click="refreshData" :loading="loading.refresh">
          🔄 刷新數據
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- 核心指標卡片 -->
    <div class="enhanced-stats-grid">
      <StatCard
        :value="systemHealth.healthScore"
        label="系統健康度"
        unit="分"
        :color="getHealthColor(systemHealth.healthScore)"
        class="enhanced-stat-card"
      />
      
      <StatCard
        :value="userStats.totalMembers"
        label="總用戶數"
        unit="人"
        color="blue"
        class="enhanced-stat-card"
      />
      
      <StatCard
        :value="systemStatus.active_threads"
        label="活躍線程數"
        unit="個"
        color="purple"
        class="enhanced-stat-card"
      />
      
      <StatCard
        :value="pendingApprovals"
        label="待處理審批"
        unit="個"
        color="red"
        class="enhanced-stat-card"
      />
    </div>

    <!-- 主要內容區域 -->
    <div class="main-content-grid">
      <!-- 系統資源使用趨勢 -->
      <BaseSection shadow="md" padding="lg" class="trends-section">
        <template #header>
          <h3>📊 系統資源使用趨勢 (24小時)</h3>
        </template>
        
        <div class="chart-container">
          <canvas ref="resourceChart" width="400" height="200"></canvas>
        </div>
        
        <div class="chart-legend">
          <div class="legend-item">
            <span class="legend-color cpu-color"></span>
            <span>CPU使用率</span>
          </div>
          <div class="legend-item">
            <span class="legend-color memory-color"></span>
            <span>記憶體</span>
          </div>
          <div class="legend-item">
            <span class="legend-color disk-color"></span>
            <span>磁碟</span>
          </div>
        </div>
      </BaseSection>

      <!-- 右側面板 -->
      <div class="right-panel">
        <!-- 服務狀態 -->
        <BaseSection shadow="md" padding="lg">
          <template #header>
            <h3>🔧 服務狀態</h3>
          </template>
          
          <div class="service-status-grid">
            <div class="service-item">
              <div class="service-info">
                <span class="service-icon">📊</span>
                <span class="service-name">效能監控</span>
              </div>
              <span 
                class="status-badge" 
                :class="getServiceStatusClass(systemStatus.performance_monitoring)"
              >
                {{ getServiceStatusDisplay(systemStatus.performance_monitoring) }}
              </span>
            </div>

            <div class="service-item">
              <div class="service-info">
                <span class="service-icon">📋</span>
                <span class="service-name">事件記錄</span>
              </div>
              <span 
                class="status-badge" 
                :class="getServiceStatusClass(systemStatus.event_logging)"
              >
                {{ getServiceStatusDisplay(systemStatus.event_logging) }}
              </span>
            </div>

            <div class="service-item">
              <div class="service-info">
                <span class="service-icon">🔔</span>
                <span class="service-name">通知服務</span>
              </div>
              <span 
                class="status-badge" 
                :class="getServiceStatusClass(systemStatus.notification_service)"
              >
                {{ getServiceStatusDisplay(systemStatus.notification_service) }}
              </span>
            </div>

            <div class="service-item">
              <div class="service-info">
                <span class="service-icon">🧹</span>
                <span class="service-name">清理服務</span>
              </div>
              <span 
                class="status-badge" 
                :class="getServiceStatusClass(systemStatus.cleanup_service)"
              >
                {{ getServiceStatusDisplay(systemStatus.cleanup_service) }}
              </span>
            </div>
          </div>
        </BaseSection>

        <!-- JVM 記憶體資訊 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>☕ JVM 記憶體</h3>
          </template>
          
          <div class="jvm-memory">
            <div class="memory-item">
              <span class="memory-label">已使用:</span>
              <span class="memory-value">{{ formatMemory(systemStatus.jvm_memory?.used_mb) }}</span>
            </div>
            <div class="memory-item">
              <span class="memory-label">可用:</span>
              <span class="memory-value">{{ formatMemory(systemStatus.jvm_memory?.free_mb) }}</span>
            </div>
            <div class="memory-item">
              <span class="memory-label">總計:</span>
              <span class="memory-value">{{ formatMemory(systemStatus.jvm_memory?.total_mb) }}</span>
            </div>
            <div class="memory-item">
              <span class="memory-label">最大:</span>
              <span class="memory-value">{{ formatMemory(systemStatus.jvm_memory?.max_mb) }}</span>
            </div>
          </div>
        </BaseSection>
      </div>
    </div>

    <!-- 底部三欄內容 -->
    <div class="bottom-content-grid">
      <!-- 事件類型分佈 -->
      <BaseSection shadow="md" padding="lg">
        <template #header>
          <h3>事件類型分佈</h3>
        </template>
        
        <div class="pie-chart-container">
          <canvas ref="eventChart" width="200" height="200"></canvas>
        </div>
        
        <div class="event-stats">
          <div 
            v-for="stat in eventDistribution" 
            :key="stat.name"
            class="event-stat-item"
          >
            <span class="event-dot" :style="{ backgroundColor: stat.color }"></span>
            <span>{{ stat.name }} {{ stat.percentage }}%</span>
          </div>
        </div>
      </BaseSection>

      <!-- 最近警報事件 -->
      <BaseSection shadow="md" padding="lg">
        <template #header>
          <h3>最近警報事件</h3>
        </template>
        
        <div class="recent-events">
          <div v-if="recentEvents.length === 0" class="no-events">
            <span class="empty-icon">🔭</span>
            <span>暫無最近事件</span>
          </div>
          <div 
            v-for="event in recentEvents.slice(0, 3)" 
            :key="event.id" 
            class="event-item enhanced-event"
          >
            <div class="event-content">
              <div class="event-header">
                <span class="event-icon">
                  {{ getSeverityIcon(event.severity) }}
                </span>
                <span class="event-title">{{ event.title }}</span>
              </div>
              <div class="event-time">{{ formatDateTime(event.createdAt) }}</div>
            </div>
          </div>
        </div>
      </BaseSection>

      <!-- 用戶權限統計 -->
      <BaseSection shadow="md" padding="lg">
        <template #header>
          <h3>用戶權限統計</h3>
        </template>
        
        <div class="user-stats">
          <div class="user-stat-item">
            <span class="stat-label">總用戶數:</span>
            <span class="stat-value">{{ userStats.totalMembers?.toLocaleString() || '-' }}</span>
          </div>
          <div class="user-stat-item">
            <span class="stat-label">活躍用戶:</span>
            <span class="stat-value">{{ userStats.totalMembers?.toLocaleString() || '-' }}</span>
          </div>
          <div class="user-stat-item">
            <span class="stat-label">今日新增:</span>
            <span class="stat-value">{{ userStats.todayNewMembers?.toLocaleString() || '-' }}</span>
          </div>
          <div class="user-stat-item">
            <span class="stat-label">待審批:</span>
            <span class="stat-value">{{ pendingApprovals?.toLocaleString() || '-' }}</span>
          </div>
          
          <div class="permission-breakdown">
            <h4>用戶分佈:</h4>
            <div class="permission-item">
              <span class="permission-label">教師:</span>
              <span class="permission-value">{{ userStats.roleDistribution?.teacher || 0 }}</span>
            </div>
            <div class="permission-item">
              <span class="permission-label">學生:</span>
              <span class="permission-value">{{ userStats.roleDistribution?.student || 0 }}</span>
            </div>
            <div class="permission-item">
              <span class="permission-label">已驗證:</span>
              <span class="permission-value">{{ userStats.verifiedMembers || 0 }}</span>
            </div>
          </div>
        </div>
      </BaseSection>
    </div>

    <!-- 快速操作面板 -->
    <BaseSection shadow="md" padding="lg">
      <template #header>
        <h3>⚡ 快速操作面板</h3>
      </template>
      
      <div class="enhanced-quick-actions-grid">
        <QuickAction
          icon="📊"
          title="收集指標"
          color="primary"
          @click="collectMetrics"
        />
        <QuickAction
          icon="🏥"
          title="健康檢查"
          color="success"
          @click="executeHealthCheck"
        />
        <QuickAction
          icon="🔄"
          title="重啟監控"
          color="warning"
          @click="restartMonitoring"
        />
        <QuickAction
          icon="🚨"
          title="測試警報"
          color="danger"
          @click="triggerTestAlert"
        />
        <QuickAction
          icon="🔧"
          title="測試通知"
          color="purple"
          @click="sendTestNotification"
        />
        <QuickAction
          icon="🧹"
          title="清理資料"
          color="teal"
          @click="manualCleanup"
        />
        <QuickAction
          icon="⚙️"
          title="系統設定"
          color="gray"
          @click="openSettings"
        />
        <QuickAction
          icon="📈"
          title="詳細報表"
          color="indigo"
          @click="viewDetailedReports"
        />
      </div>
    </BaseSection>

    <!-- 系統資訊 -->
    <BaseSection shadow="md" padding="lg">
      <template #header>
        <h3>ℹ️ 系統資訊</h3>
      </template>
      
      <div class="enhanced-system-info">
        <div class="system-info-grid">
          <div class="info-item">
            <span class="info-label">系統時間:</span>
            <span class="info-value">{{ formatDateTime(systemStatus.system_time) }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">運行時間:</span>
            <span class="info-value">{{ systemStatus.uptime }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Java版本:</span>
            <span class="info-value">{{ systemStatus.java_version }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">監控版本:</span>
            <span class="info-value">{{ systemStatus.monitoring_version }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">活躍線程:</span>
            <span class="info-value">{{ systemStatus.active_threads }}個</span>
          </div>
          <div class="info-item">
            <span class="info-label">JVM最大記憶體:</span>
            <span class="info-value">{{ formatMemory(systemStatus.jvm_memory?.max_mb) }}</span>
          </div>
        </div>
      </div>
    </BaseSection>

    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { API_BASE_URL } from '@/config/api'
import StatCard from '@/components/UI/StatCard.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import QuickAction from '@/components/UI/QuickAction.vue'
import { useRouter } from 'vue-router';

import {
  Chart,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
} from 'chart.js'

Chart.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
)

// 響應式數據
const systemHealth = ref({
  cpu: 0,
  memory: 0,
  disk: 0,
  healthScore: 0
})

const router = useRouter();

const systemStatus = ref({
  system_time: '',
  uptime: '',
  java_version: '',
  monitoring_version: '',
  performance_monitoring: 'ACTIVE',
  event_logging: 'ACTIVE',
  notification_service: 'ACTIVE',
  cleanup_service: 'ACTIVE',
  jvm_memory: {
    total_mb: 0,
    free_mb: 0,
    used_mb: 0,
    max_mb: 0
  },
  active_threads: 0
})

const recentEvents = ref([])
const toastMessages = ref([])
const userStats = ref({
  totalMembers: 0,
  activeMembers: 0,
  todayNewMembers: 0,
  verifiedMembers: 0,
  roleDistribution: {
    teacher: 0,
    student: 0
  }
})

const pendingApprovals = ref(0)
const eventDistribution = ref([])
const metricsHistory = ref([])

const loading = ref({
  refresh: false
})

const resourceChart = ref(null)
const eventChart = ref(null)
let resourceChartInstance = null
let eventChartInstance = null

// API 請求函數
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

// 數據獲取函數
const fetchSystemHealth = async () => {
  try {
    const response = await apiRequest('/api/monitoring/health')
    
    if (response.success !== false) {
      const data = response.data || response
      systemHealth.value = {
        cpu: Math.round((data.cpuUsage || 0) * 100),
        memory: Math.round(data.memoryUsage || 0),
        disk: Math.round(data.diskUsage || 0),
        healthScore: data.overallScore || 0
      }
    }
  } catch (error) {
    console.error('獲取系統健康狀態失敗:', error)
  }
}

const fetchSystemStatus = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/system/status')
    
    if (response.success !== false) {
      const data = response.data || response
      systemStatus.value = {
        system_time: data.system_time || '',
        uptime: data.uptime || '',
        java_version: data.java_version || '',
        monitoring_version: data.monitoring_version || '',
        performance_monitoring: data.performance_monitoring || 'ACTIVE',
        event_logging: data.event_logging || 'ACTIVE',
        notification_service: data.notification_service || 'ACTIVE',
        cleanup_service: data.cleanup_service || 'ACTIVE',
        jvm_memory: data.jvm_memory || {
          total_mb: 0,
          free_mb: 0,
          used_mb: 0,
          max_mb: 0
        },
        active_threads: data.active_threads || 0
      }
    }
  } catch (error) {
    console.error('獲取系統狀態失敗:', error)
  }
}

const loadRecentEvents = async () => {
  try {
    const response = await apiRequest('/api/monitoring/events/recent-alerts')
    
    if (response.success !== false) {
      const events = response.data || response.content || []
      recentEvents.value = Array.isArray(events) ? events.slice(0, 8) : []
    } else {
      recentEvents.value = []
    }
  } catch (error) {
    console.error('載入最近事件失敗:', error)
    recentEvents.value = []
  }
}

const fetchUserStats = async () => {
  try {
    const response = await apiRequest('/api/admin/user-permissions/statistics')
    
    if (response.memberStatistics) {
      
      userStats.value = response.memberStatistics
      console.log('用戶統計數據:', userStats.value)
    }
  } catch (error) {
    console.error('獲取用戶統計失敗:', error)
  }
}

const fetchPendingApprovals = async () => {
  try {
    const response = await apiRequest('/api/admin/pre-approval/pending/count')
    pendingApprovals.value = response.count || 0
  } catch (error) {
    console.error('獲取待審批數量失敗:', error)
    pendingApprovals.value = 0
  }
}

const fetchEventStatistics = async () => {
  try {
    const response = await apiRequest('/api/monitoring/events/statistics')
    
    if (response.success && response.statistics) {
      const stats = response.statistics
      const severityData = {
        LOW: stats.severity_LOW || 0,
        MEDIUM: stats.severity_MEDIUM || 0,
        HIGH: stats.severity_HIGH || 0,
        CRITICAL: stats.severity_CRITICAL || 0
      }
      
      const total = Object.values(severityData).reduce((sum, count) => sum + count, 0) || 1
      
      eventDistribution.value = [
        { 
          name: '一般', 
          value: severityData.LOW, 
          percentage: Math.round((severityData.LOW / total) * 100),
          color: '#10b981' 
        },
        { 
          name: '警告', 
          value: severityData.MEDIUM, 
          percentage: Math.round((severityData.MEDIUM / total) * 100),
          color: '#f59e0b' 
        },
        { 
          name: '錯誤', 
          value: severityData.HIGH, 
          percentage: Math.round((severityData.HIGH / total) * 100),
          color: '#f97316' 
        },
        { 
          name: '嚴重', 
          value: severityData.CRITICAL, 
          percentage: Math.round((severityData.CRITICAL / total) * 100),
          color: '#ef4444' 
        }
      ]
      
      updateEventChart()
    }
  } catch (error) {
    console.error('獲取事件統計失敗:', error)
  }
}

const fetchMetricsHistory = async () => {
  try {
    const response = await apiRequest('/api/monitoring/metrics/history?hours=24')
    
    if (response.success && response.data) {
      metricsHistory.value = response.data
      updateResourceChart()
    }
  } catch (error) {
    console.error('獲取歷史指標失敗:', error)
    // 如果 API 不存在，使用當前數據生成簡單歷史
    generateFallbackHistory()
  }
}

const generateFallbackHistory = () => {
  const now = new Date()
  metricsHistory.value = Array.from({ length: 24 }, (_, i) => {
    const time = new Date(now.getTime() - (23 - i) * 3600000)
    return {
      time: time.getHours().toString().padStart(2, '0') + ':00',
      cpu: systemHealth.value.cpu + (Math.random() - 0.5) * 20,
      memory: systemHealth.value.memory + (Math.random() - 0.5) * 15,
      disk: systemHealth.value.disk + (Math.random() - 0.5) * 10
    }
  })
  updateResourceChart()
}

// 圖表初始化和更新
const initResourceChart = () => {
  if (!resourceChart.value) return
  
  const ctx = resourceChart.value.getContext('2d')
  resourceChartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: 'CPU使用率 (%)',
          data: [],
          borderColor: '#ef4444',
          backgroundColor: 'rgba(239, 68, 68, 0.1)',
          tension: 0.4,
          fill: true
        },
        {
          label: '記憶體使用率 (%)',
          data: [],
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.1)',
          tension: 0.4,
          fill: true
        },
        {
          label: '磁碟使用率 (%)',
          data: [],
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.1)',
          tension: 0.4,
          fill: true
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: {
          beginAtZero: true,
          max: 100
        }
      },
      plugins: {
        legend: {
          display: false
        }
      }
    }
  })
}

const updateResourceChart = () => {
  if (!resourceChartInstance || metricsHistory.value.length === 0) return
  
  resourceChartInstance.data.labels = metricsHistory.value.map(item => item.time)
  resourceChartInstance.data.datasets[0].data = metricsHistory.value.map(item => Math.max(0, Math.min(100, item.cpu)))
  resourceChartInstance.data.datasets[1].data = metricsHistory.value.map(item => Math.max(0, Math.min(100, item.memory)))
  resourceChartInstance.data.datasets[2].data = metricsHistory.value.map(item => Math.max(0, Math.min(100, item.disk)))
  resourceChartInstance.update()
}

const initEventChart = () => {
  if (!eventChart.value) return
  
  const ctx = eventChart.value.getContext('2d')
  eventChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['一般', '警告', '錯誤', '嚴重'],
      datasets: [{
        data: [45, 25, 20, 10],
        backgroundColor: [
          '#10b981',
          '#f59e0b',
          '#f97316',
          '#ef4444'
        ]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      }
    }
  })
}

const updateEventChart = () => {
  if (!eventChartInstance || eventDistribution.value.length === 0) return
  
  eventChartInstance.data.datasets[0].data = eventDistribution.value.map(item => item.value)
  eventChartInstance.update()
}

// 快速操作函數
const collectMetrics = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/force-collect', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('指標收集完成', 'success')
      await fetchSystemHealth()
    } else {
      showToast(response.message || '指標收集失敗', 'error')
    }
  } catch (error) {
    console.error('收集指標失敗:', error)
  }
}

const executeHealthCheck = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/health-check', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('健康檢查完成', 'success')
      await fetchSystemHealth()
    } else {
      showToast(response.message || '健康檢查失敗', 'error')
    }
  } catch (error) {
    console.error('健康檢查失敗:', error)
  }
}

const restartMonitoring = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/restart', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('監控服務已重啟', 'success')
      await fetchSystemStatus()
    } else {
      showToast(response.message || '重啟監控服務失敗', 'error')
    }
  } catch (error) {
    console.error('重啟監控失敗:', error)
  }
}

const triggerTestAlert = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/test/trigger-alert?alertType=PERFORMANCE', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試警報已觸發', 'success')
      await loadRecentEvents()
      await fetchEventStatistics()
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

const manualCleanup = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/cleanup/manual', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('手動清理已完成', 'success')
    } else {
      showToast(response.message || '手動清理失敗', 'error')
    }
  } catch (error) {
    console.error('手動清理失敗:', error)
  }
}

const openSettings = () => {
showToast('跳轉到系統設定', 'info');
   router.push('/admin/system/setting')
}
const viewDetailedReports = () => {
  showToast('詳細報表功能開發中', 'info')
}

const refreshData = async () => {
  loading.value.refresh = true
  try {
    await Promise.all([
      fetchSystemHealth(),
      fetchSystemStatus(),
      loadRecentEvents(),
      fetchUserStats(),
      fetchPendingApprovals(),
      fetchEventStatistics(),
      fetchMetricsHistory()
    ])
    showToast('資料已更新', 'success')
  } catch (error) {
    console.error('刷新資料失敗:', error)
  } finally {
    loading.value.refresh = false
  }
}

// 工具函數
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return new Date(dateTime).toLocaleString('zh-TW')
}

const formatMemory = (mb: number) => {
  if (!mb) return '-'
  return `${mb} MB`
}

const getHealthColor = (score: number) => {
  if (score >= 80) return 'green'
  if (score >= 60) return 'yellow'
  return 'red'
}

const getSeverityIcon = (severity: string) => {
  switch (severity) {
    case 'CRITICAL': return '🔴'
    case 'HIGH': return '🟠'
    case 'MEDIUM': return '🟡'
    case 'LOW': return '🟢'
    default: return '⚪'
  }
}

const getServiceStatusClass = (status: string) => {
  return {
    'status-active': status === 'ACTIVE',
    'status-inactive': status === 'INACTIVE',
    'status-warning': status === 'WARNING'
  }
}

const getServiceStatusDisplay = (status: string) => {
  switch (status) {
    case 'ACTIVE': return '✅'
    case 'INACTIVE': return '❌'
    case 'WARNING': return '⚠️'
    default: return '❓'
  }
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

// 生命週期
onMounted(async () => {
  console.log('系統總覽頁面初始化')
  console.log('API 基礎地址:', API_BASE_URL)
  
  // 初始化數據
  await refreshData()
  
  // 等待 DOM 更新後初始化圖表
  await nextTick()
  initResourceChart()
  initEventChart()
  
  // 設置自動刷新
  const healthInterval = setInterval(() => {
    fetchSystemHealth()
    fetchMetricsHistory()
  }, 30000) // 每30秒更新健康狀態和圖表數據
  
  const eventsInterval = setInterval(() => {
    loadRecentEvents()
    fetchEventStatistics()
  }, 60000)  // 每分鐘更新事件
  
  // 清理定時器
  onUnmounted(() => {
    clearInterval(healthInterval)
    clearInterval(eventsInterval)
    
    // 銷毀圖表實例
    if (resourceChartInstance) {
      resourceChartInstance.destroy()
    }
    if (eventChartInstance) {
      eventChartInstance.destroy()
    }
  })
})
</script>

<style scoped>
.dashboard-container {
  min-height: 100vh;
  background: #f8fafc;
  padding: 24px;
}

/* 增強的統計卡片網格 */
.enhanced-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 24px;
}

.enhanced-stat-card {
  position: relative;
  transition: all 0.3s ease;
}

.enhanced-stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
}

/* 主要內容網格 */
.main-content-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 24px;
  margin-bottom: 24px;
}

.right-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* 趨勢圖表區域 */
.trends-section {
  position: relative;
}

.chart-container {
  width: 100%;
  height: 300px;
  margin: 20px 0;
  position: relative;
}

.chart-legend {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin-top: 16px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.legend-color {
  width: 16px;
  height: 3px;
  border-radius: 2px;
}

.cpu-color {
  background-color: #ef4444;
}

.memory-color {
  background-color: #f59e0b;
}

.disk-color {
  background-color: #3b82f6;
}

/* 服務狀態樣式 */
.service-status-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.service-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.service-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.service-icon {
  font-size: 1.1rem;
}

.service-name {
  font-weight: 500;
  color: #374151;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-weight: 600;
}

.status-active {
  background: #dcfce7;
  color: #166534;
}

.status-inactive {
  background: #fee2e2;
  color: #991b1b;
}

.status-warning {
  background: #fef3c7;
  color: #92400e;
}

/* JVM 記憶體樣式 */
.jvm-memory {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.memory-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.memory-item:last-child {
  border-bottom: none;
}

.memory-label {
  font-weight: 500;
  color: #6b7280;
}

.memory-value {
  font-weight: 600;
  color: #374151;
}

/* 底部內容網格 */
.bottom-content-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
  margin-bottom: 24px;
}

/* 事件分佈圖表 */
.pie-chart-container {
  width: 100%;
  height: 200px;
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 20px 0;
}

.event-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.event-stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.event-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

/* 最近事件樣式 */
.recent-events {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.no-events {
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

.enhanced-event {
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  border-left: 4px solid #e5e7eb;
  transition: all 0.2s ease;
}

.enhanced-event:hover {
  background: #f1f5f9;
  border-left-color: #3b82f6;
}

.event-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.event-icon {
  font-size: 1.1rem;
}

.event-title {
  font-weight: 600;
  color: #374151;
}

.event-time {
  font-size: 12px;
  color: #9ca3af;
}

/* 用戶統計樣式 */
.user-stats {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.user-stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.stat-label {
  font-weight: 500;
  color: #6b7280;
}

.stat-value {
  font-weight: 600;
  color: #374151;
}

.permission-breakdown {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 2px solid #e5e7eb;
}

.permission-breakdown h4 {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

.permission-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 0;
}

.permission-label {
  font-size: 14px;
  color: #6b7280;
}

.permission-value {
  font-size: 14px;
  font-weight: 600;
  color: #374151;
}

/* 快速操作面板 */
.enhanced-quick-actions-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

/* 系統資訊 */
.enhanced-system-info {
  width: 100%;
}

.system-info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.info-label {
  font-weight: 500;
  color: #6b7280;
}

.info-value {
  font-weight: 600;
  color: #374151;
}

/* 響應式設計 */
@media (max-width: 1024px) {
  .main-content-grid {
    grid-template-columns: 1fr;
  }
  
  .bottom-content-grid {
    grid-template-columns: 1fr;
  }
  
  .enhanced-quick-actions-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .system-info-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .dashboard-container {
    padding: 16px;
  }
  
  .enhanced-stats-grid {
    grid-template-columns: 1fr;
  }
  
  .enhanced-quick-actions-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .chart-legend {
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }
}
</style>