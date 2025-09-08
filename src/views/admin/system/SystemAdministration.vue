<template>
  <div class="admin-container">
    <!-- 頁面標題 -->
    <PageTitleBar title="系統管理" subtitle="監控系統配置、清理管理與維護控制">
      <template #actions>
        <BaseButton variant="ghost" @click="refreshData" :loading="loading.refresh">
          🔄 重新載入
        </BaseButton>
        <BaseButton variant="danger" @click="showMaintenanceModal = true">
          🔧 維護模式
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- 系統狀態概覽 -->
    <div class="stats-grid">
      <StatCard
        :value="cleanupStats.old_events_count || 0"
        label="可清理事件"
        color="yellow"
      />
      <StatCard
        :value="cleanupStats.old_metrics_count || 0"
        label="可清理指標"
        color="blue"
      />
      <StatCard
        :value="cleanupStats.total_events_cleaned || 0"
        label="總事件數"
        color="green"
      />
      <StatCard
        :value="cleanupStats.last_cleanup_days_ago || 0"
        label="距上次清理"
        unit="天"
        color="purple"
      />
    </div>

    <div class="content-grid">
      <!-- 左側 - 配置與清理 -->
      <div class="left-panel">
        <!-- 監控配置 -->
        <BaseSection shadow="md" padding="lg">
          <template #header>
            <h3>⚙️ 監控配置 (只讀)</h3>
          </template>
          
          <div class="config-sections">
            <!-- 閾值配置 -->
            <div class="config-section">
              <h4>⚠️ 警報閾值</h4>
              <div class="config-grid">
                <div class="config-item">
                  <span class="config-label">CPU 警告:</span>
                  <span class="config-value">{{ config.thresholds?.cpu_warning }}%</span>
                </div>
                <div class="config-item">
                  <span class="config-label">CPU 嚴重:</span>
                  <span class="config-value">{{ config.thresholds?.cpu_critical }}%</span>
                </div>
                <div class="config-item">
                  <span class="config-label">記憶體警告:</span>
                  <span class="config-value">{{ config.thresholds?.memory_warning }}%</span>
                </div>
                <div class="config-item">
                  <span class="config-label">記憶體嚴重:</span>
                  <span class="config-value">{{ config.thresholds?.memory_critical }}%</span>
                </div>
                <div class="config-item">
                  <span class="config-label">磁碟警告:</span>
                  <span class="config-value">{{ config.thresholds?.disk_warning }}%</span>
                </div>
                <div class="config-item">
                  <span class="config-label">磁碟嚴重:</span>
                  <span class="config-value">{{ config.thresholds?.disk_critical }}%</span>
                </div>
              </div>
            </div>

            <!-- 間隔配置 -->
            <div class="config-section">
              <h4>⏱️ 監控間隔</h4>
              <div class="config-grid">
                <div class="config-item">
                  <span class="config-label">指標收集:</span>
                  <span class="config-value">{{ formatInterval(config.intervals?.metric_collection_ms) }}</span>
                </div>
                <div class="config-item">
                  <span class="config-label">健康檢查:</span>
                  <span class="config-value">{{ formatInterval(config.intervals?.health_check_ms) }}</span>
                </div>
                <div class="config-item">
                  <span class="config-label">清理間隔:</span>
                  <span class="config-value">{{ formatInterval(config.intervals?.cleanup_ms) }}</span>
                </div>
              </div>
            </div>

            <!-- 保留期配置 -->
            <div class="config-section">
              <h4>🗂️ 資料保留</h4>
              <div class="config-grid">
                <div class="config-item">
                  <span class="config-label">指標保留:</span>
                  <span class="config-value">{{ config.retention?.metric_retention_days }} 天</span>
                </div>
                <div class="config-item">
                  <span class="config-label">事件保留:</span>
                  <span class="config-value">{{ config.retention?.event_retention_days }} 天</span>
                </div>
                <div class="config-item">
                  <span class="config-label">低嚴重度事件:</span>
                  <span class="config-value">{{ config.retention?.low_severity_event_retention_days }} 天</span>
                </div>
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 資料清理管理 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>🧹 資料清理管理</h3>
          </template>
          
          <div class="cleanup-content">
            <div class="cleanup-stats">
              <div class="cleanup-stat-item">
                <div class="stat-info">
                  <span class="stat-icon">📋</span>
                  <div class="stat-details">
                    <span class="stat-title">舊事件</span>
                    <span class="stat-desc">超過保留期的事件記錄</span>
                  </div>
                </div>
                <div class="stat-actions">
                  <span class="stat-count">{{ cleanupStats.old_events_count || 0 }}</span>
                  <BaseButton size="sm" variant="warning" @click="cleanupOldEvents" :loading="loading.cleanupEvents">
                    清理
                  </BaseButton>
                </div>
              </div>

              <div class="cleanup-stat-item">
                <div class="stat-info">
                  <span class="stat-icon">📊</span>
                  <div class="stat-details">
                    <span class="stat-title">舊指標</span>
                    <span class="stat-desc">超過保留期的效能指標</span>
                  </div>
                </div>
                <div class="stat-actions">
                  <span class="stat-count">{{ cleanupStats.old_metrics_count || 0 }}</span>
                  <BaseButton size="sm" variant="warning" @click="cleanupOldMetrics" :loading="loading.cleanupMetrics">
                    清理
                  </BaseButton>
                </div>
              </div>

              <div class="cleanup-stat-item">
                <div class="stat-info">
                  <span class="stat-icon">💾</span>
                  <div class="stat-details">
                    <span class="stat-title">存儲空間</span>
                    <span class="stat-desc">可釋放的磁碟空間</span>
                  </div>
                </div>
                <div class="stat-actions">
                  <span class="stat-count">{{ formatSize(cleanupStats.total_size_mb || 0) }}</span>
                  <BaseButton size="sm" variant="danger" @click="showCleanupModal = true">
                    手動清理
                  </BaseButton>
                </div>
              </div>
            </div>

            <div class="cleanup-info">
              <div class="info-item">
                <span class="info-label">上次清理時間:</span>
                <span class="info-value">{{ formatDateTime(cleanupStats.last_cleanup_time) || '從未清理' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">總事件數:</span>
                <span class="info-value">{{ cleanupStats.total_events_cleaned || 0 }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">總指標數:</span>
                <span class="info-value">{{ cleanupStats.total_metrics_cleaned || 0 }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">近7天事件:</span>
                <span class="info-value">{{ cleanupStats.events_last_7_days || 0 }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">近7天指標:</span>
                <span class="info-value">{{ cleanupStats.metrics_last_7_days || 0 }}</span>
              </div>
            </div>
          </div>
        </BaseSection>
      </div>

      <!-- 右側 - 監控控制與測試 -->
      <div class="right-panel">
        <!-- 監控服務控制 -->
        <BaseSection shadow="md" padding="lg">
          <template #header>
            <h3>🔧 監控服務控制</h3>
          </template>
          
          <div class="control-actions">
            <QuickAction
              icon="🔄"
              title="重啟監控"
              color="warning"
              @click="restartMonitoring"
            />
            <QuickAction
              icon="📊"
              title="強制收集指標"
              color="primary"
              @click="forceCollectMetrics"
            />
            <QuickAction
              icon="🏥"
              title="執行健康檢查"
              color="success"
              @click="executeHealthCheck"
            />
          </div>

          <div class="control-info">
            <div class="info-item">
              <span class="info-label">監控狀態:</span>
              <span class="status-badge status-active">運行中</span>
            </div>
            <div class="info-item">
              <span class="info-label">最後收集:</span>
              <span class="info-value">{{ formatDateTime(lastMetricCollection) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">最後檢查:</span>
              <span class="info-value">{{ formatDateTime(lastHealthCheck) }}</span>
            </div>
          </div>
        </BaseSection>

        <!-- 測試工具 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>🧪 測試工具</h3>
          </template>
          
          <div class="test-tools">
            <div class="tool-section">
              <h4>事件測試</h4>
              <div class="tool-actions">
                <BaseButton size="sm" @click="createSampleEvents" :loading="loading.sampleEvents">
                  📋 創建測試事件
                </BaseButton>
                <BaseButton size="sm" variant="danger" @click="triggerTestAlert" :loading="loading.testAlert">
                  🚨 觸發測試警報
                </BaseButton>
              </div>
            </div>

            <div class="tool-section">
              <h4>通知測試</h4>
              <div class="tool-actions">
                <BaseButton size="sm" variant="purple" @click="sendTestNotification" :loading="loading.testNotification">
                  📧 發送測試通知
                </BaseButton>
              </div>
            </div>

            <div class="tool-section">
              <h4>資料匯出</h4>
              <div class="tool-actions">
                <BaseButton size="sm" variant="teal" @click="exportEvents">
                  📤 匯出事件
                </BaseButton>
                <BaseButton size="sm" variant="teal" @click="exportMetrics">
                  📤 匯出指標
                </BaseButton>
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 系統資訊 -->
        <BaseSection shadow="md" padding="lg" style="margin-top: 20px;">
          <template #header>
            <h3>ℹ️ 系統資訊</h3>
          </template>
          
          <div class="system-info">
            <div class="info-item">
              <span class="info-label">系統時間:</span>
              <span class="info-value">{{ formatDateTime(systemInfo.system_time) }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">運行時間:</span>
              <span class="info-value">{{ systemInfo.uptime }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">Java 版本:</span>
              <span class="info-value">{{ systemInfo.java_version }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">監控版本:</span>
              <span class="info-value">{{ systemInfo.monitoring_version }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">活躍執行緒:</span>
              <span class="info-value">{{ systemInfo.active_threads }}</span>
            </div>
          </div>
        </BaseSection>
      </div>
    </div>

    <!-- 手動清理模態框 -->
    <BaseModal 
      :open="showCleanupModal" 
      title="手動資料清理"
      @close="showCleanupModal = false"
    >
      <div class="cleanup-form">
        <div class="form-section">
          <h4>清理設定</h4>
          <div class="form-grid">
            <div class="form-group">
              <label>事件保留天數</label>
              <BaseInput v-model="cleanupForm.eventRetentionDays" type="number" />
            </div>
            <div class="form-group">
              <label>指標保留天數</label>
              <BaseInput v-model="cleanupForm.metricRetentionDays" type="number" />
            </div>
          </div>
        </div>

        <div class="cleanup-preview">
          <h4>預估清理結果</h4>
          <div class="preview-stats">
            <div class="preview-item">
              <span class="preview-label">可清理事件:</span>
              <span class="preview-value">{{ cleanupStats.old_events_count || 0 }} 筆</span>
            </div>
            <div class="preview-item">
              <span class="preview-label">可清理指標:</span>
              <span class="preview-value">{{ cleanupStats.old_metrics_count || 0 }} 筆</span>
            </div>
          </div>
        </div>

        <div class="cleanup-warning">
          <div class="warning-content">
            <span class="warning-icon">⚠️</span>
            <div class="warning-text">
              <strong>注意:</strong> 清理操作不可復原，請確認設定正確後再執行。
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showCleanupModal = false">
          取消
        </BaseButton>
        <BaseButton variant="danger" @click="executeManualCleanup" :loading="loading.manualCleanup">
          執行清理
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 維護模式模態框 -->
    <BaseModal 
      :open="showMaintenanceModal" 
      title="維護模式管理"
      @close="showMaintenanceModal = false"
    >
      <div class="maintenance-form">
        <div class="form-section">
          <h4>維護設定</h4>
          <div class="form-group">
            <label>維護標題</label>
            <BaseInput v-model="maintenanceForm.title" placeholder="例：系統例行維護" />
          </div>
          <div class="form-group">
            <label>維護訊息</label>
            <textarea 
              v-model="maintenanceForm.message" 
              class="form-textarea"
              placeholder="維護期間系統將暫時無法使用，預計維護時間約1小時..."
              rows="4"
            ></textarea>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label>預計開始時間</label>
              <BaseInput v-model="maintenanceForm.scheduledTime" type="datetime-local" />
            </div>
            <div class="form-group">
              <label>預計維護時長(分鐘)</label>
              <BaseInput v-model="maintenanceForm.durationMinutes" type="number" />
            </div>
          </div>
        </div>

        <div class="maintenance-actions">
          <div class="action-section">
            <h4>維護操作</h4>
            <div class="action-buttons">
              <BaseButton variant="warning" @click="enableMaintenanceMode" :loading="loading.enableMaintenance">
                🔧 啟用維護模式
              </BaseButton>
              <BaseButton variant="success" @click="disableMaintenanceMode" :loading="loading.disableMaintenance">
                ✅ 停用維護模式
              </BaseButton>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showMaintenanceModal = false">
          關閉
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { API_BASE_URL } from '@/config/api' // ✅ 新增導入
import StatCard from '@/components/UI/StatCard.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import QuickAction from '@/components/UI/QuickAction.vue'

// 響應式資料
const config = ref({
  thresholds: {},
  intervals: {},
  retention: {}
})

const cleanupStats = ref({
  old_events_count: 0,
  old_metrics_count: 0,
  total_size_mb: 0,
  last_cleanup_time: '',
  last_cleanup_days_ago: 0,
  total_events_cleaned: 0,
  total_metrics_cleaned: 0
})

const systemInfo = ref({
  system_time: '',
  uptime: '',
  java_version: '',
  monitoring_version: '',
  active_threads: 0
})

const cleanupForm = ref({
  eventRetentionDays: 90,
  metricRetentionDays: 30
})

const maintenanceForm = ref({
  title: '',
  message: '',
  scheduledTime: '',
  durationMinutes: 60
})

const lastMetricCollection = ref('')
const lastHealthCheck = ref('')

// UI 狀態
const showCleanupModal = ref(false)
const showMaintenanceModal = ref(false)
const toastMessages = ref([])

const loading = ref({
  refresh: false,
  cleanupEvents: false,
  cleanupMetrics: false,
  manualCleanup: false,
  sampleEvents: false,
  testAlert: false,
  testNotification: false,
  enableMaintenance: false,
  disableMaintenance: false
})

// 統一 API 請求函數
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}` // ✅ 改這裡：移除硬編碼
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

// API 方法
const loadConfig = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/system/config')
    
    if (response.success !== false) {
      const data = response.data || response
      config.value = {
        thresholds: data.thresholds || {},
        intervals: data.intervals || {},
        retention: data.retention || {}
      }
    } else {
      showToast(response.message || '載入配置失敗', 'error')
    }
  } catch (error) {
    console.error('載入配置失敗:', error)
  }
}

const loadCleanupStats = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/cleanup/statistics')
    
    if (response.success !== false) {
      const data = response.data || response
      cleanupStats.value = {
        // 使用後端實際返回的字段名
        old_events_count: data.cleanableEvents || 0,
        old_metrics_count: data.cleanableMetrics || 0,
        total_size_mb: 0, // 後端沒有這個字段，設為0或移除
        last_cleanup_time: data.lastCleanupTime || '',
        last_cleanup_days_ago: calculateDaysAgo(data.lastCleanupTime),
        total_events_cleaned: data.totalEvents || 0,
        total_metrics_cleaned: data.totalMetrics || 0,
        // 新增的統計字段
        events_last_7_days: data.eventsLast7Days || 0,
        events_last_30_days: data.eventsLast30Days || 0,
        metrics_last_7_days: data.metricsLast7Days || 0,
        metrics_last_30_days: data.metricsLast30Days || 0
      }
    } else {
      showToast(response.message || '載入清理統計失敗', 'error')
    }
  } catch (error) {
    console.error('載入清理統計失敗:', error)
  }
}

// 新增計算天數差的函數
const calculateDaysAgo = (dateTime: string | null) => {
  if (!dateTime) return 0
  const lastCleanup = new Date(dateTime)
  const now = new Date()
  const diffTime = Math.abs(now.getTime() - lastCleanup.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

const loadSystemInfo = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/system/status')
    
    if (response.success !== false) {
      const data = response.data || response
      systemInfo.value = {
        system_time: data.system_time || '',
        uptime: data.uptime || '',
        java_version: data.java_version || '',
        monitoring_version: data.monitoring_version || '',
        active_threads: data.active_threads || 0
      }
    } else {
      showToast(response.message || '載入系統資訊失敗', 'error')
    }
  } catch (error) {
    console.error('載入系統資訊失敗:', error)
  }
}

// 監控控制方法
const restartMonitoring = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/restart', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('監控服務已重啟', 'success')
      lastHealthCheck.value = new Date().toISOString()
    } else {
      showToast(response.message || '重啟監控服務失敗', 'error')
    }
  } catch (error) {
    console.error('重啟監控失敗:', error)
  }
}

const forceCollectMetrics = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/force-collect', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('強制指標收集完成', 'success')
      lastMetricCollection.value = new Date().toISOString()
    } else {
      showToast(response.message || '強制指標收集失敗', 'error')
    }
  } catch (error) {
    console.error('強制收集指標失敗:', error)
  }
}

const executeHealthCheck = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/monitoring/health-check', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('健康檢查已執行', 'success')
      lastHealthCheck.value = new Date().toISOString()
    } else {
      showToast(response.message || '執行健康檢查失敗', 'error')
    }
  } catch (error) {
    console.error('執行健康檢查失敗:', error)
  }
}

// 清理方法
const cleanupOldEvents = async () => {
  loading.value.cleanupEvents = true
  try {
    const response = await apiRequest('/api/monitoring/admin/cleanup/old-events', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('舊事件清理已啟動', 'success')
      await loadCleanupStats()
    } else {
      showToast(response.message || '清理舊事件失敗', 'error')
    }
  } catch (error) {
    console.error('清理舊事件失敗:', error)
  } finally {
    loading.value.cleanupEvents = false
  }
}

const cleanupOldMetrics = async () => {
  loading.value.cleanupMetrics = true
  try {
    const response = await apiRequest('/api/monitoring/admin/cleanup/old-metrics', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('舊指標清理已啟動', 'success')
      await loadCleanupStats()
    } else {
      showToast(response.message || '清理舊指標失敗', 'error')
    }
  } catch (error) {
    console.error('清理舊指標失敗:', error)
  } finally {
    loading.value.cleanupMetrics = false
  }
}

const executeManualCleanup = async () => {
  loading.value.manualCleanup = true
  try {
    const params = new URLSearchParams()
    params.append('eventRetentionDays', cleanupForm.value.eventRetentionDays.toString())
    params.append('metricRetentionDays', cleanupForm.value.metricRetentionDays.toString())
    
    const response = await apiRequest(`/api/monitoring/admin/cleanup/manual?${params.toString()}`, {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('手動清理已完成', 'success')
      showCleanupModal.value = false
      await loadCleanupStats()
    } else {
      showToast(response.message || '手動清理失敗', 'error')
    }
  } catch (error) {
    console.error('手動清理失敗:', error)
  } finally {
    loading.value.manualCleanup = false
  }
}

// 測試工具方法
const createSampleEvents = async () => {
  loading.value.sampleEvents = true
  try {
    const response = await apiRequest('/api/monitoring/admin/test/create-sample-events?count=10', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試事件已創建', 'success')
    } else {
      showToast(response.message || '創建測試事件失敗', 'error')
    }
  } catch (error) {
    console.error('創建測試事件失敗:', error)
  } finally {
    loading.value.sampleEvents = false
  }
}

const triggerTestAlert = async () => {
  loading.value.testAlert = true
  try {
    const response = await apiRequest('/api/monitoring/admin/test/trigger-alert?alertType=SYSTEM', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('測試警報已觸發', 'success')
    } else {
      showToast(response.message || '觸發測試警報失敗', 'error')
    }
  } catch (error) {
    console.error('觸發測試警報失敗:', error)
  } finally {
    loading.value.testAlert = false
  }
}

const sendTestNotification = async () => {
  loading.value.testNotification = true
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
  } finally {
    loading.value.testNotification = false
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

const exportMetrics = async () => {
  try {
    const response = await apiRequest('/api/monitoring/admin/export/metrics')
    
    if (response.success !== false) {
      showToast('指標匯出已啟動', 'success')
    } else {
      showToast(response.message || '匯出指標失敗', 'error')
    }
  } catch (error) {
    console.error('匯出指標失敗:', error)
  }
}

// 維護模式方法
const enableMaintenanceMode = async () => {
  if (!maintenanceForm.value.title || !maintenanceForm.value.message) {
    showToast('請填寫維護標題和訊息', 'warn')
    return
  }

  loading.value.enableMaintenance = true
  try {
    const requestBody = {
      title: maintenanceForm.value.title,
      message: maintenanceForm.value.message,
      scheduledTime: maintenanceForm.value.scheduledTime || new Date().toISOString(),
      durationMinutes: maintenanceForm.value.durationMinutes
    }

    const response = await apiRequest('/api/monitoring/admin/maintenance/enable', {
      method: 'POST',
      body: JSON.stringify(requestBody)
    })
    
    if (response.success !== false) {
      showToast('維護模式已啟用', 'success')
    } else {
      showToast(response.message || '啟用維護模式失敗', 'error')
    }
  } catch (error) {
    console.error('啟用維護模式失敗:', error)
  } finally {
    loading.value.enableMaintenance = false
  }
}

const disableMaintenanceMode = async () => {
  loading.value.disableMaintenance = true
  try {
    const response = await apiRequest('/api/monitoring/admin/maintenance/disable', {
      method: 'POST'
    })
    
    if (response.success !== false) {
      showToast('維護模式已停用', 'success')
    } else {
      showToast(response.message || '停用維護模式失敗', 'error')
    }
  } catch (error) {
    console.error('停用維護模式失敗:', error)
  } finally {
    loading.value.disableMaintenance = false
  }
}

const refreshData = async () => {
  loading.value.refresh = true
  try {
    await Promise.all([
      loadConfig(),
      loadCleanupStats(),
      loadSystemInfo()
    ])
    showToast('資料已更新', 'success')
  } catch (error) {
    console.error('刷新資料失敗:', error)
  } finally {
    loading.value.refresh = false
  }
}

// 工具方法
const formatDateTime = (dateTime: string) => {
  if (!dateTime) return '-'
  return new Date(dateTime).toLocaleString('zh-TW')
}

const formatInterval = (ms: number) => {
  if (!ms) return '-'
  const seconds = Math.floor(ms / 1000)
  if (seconds < 60) return `${seconds} 秒`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} 分鐘`
  const hours = Math.floor(minutes / 60)
  return `${hours} 小時`
}

const formatSize = (mb: number) => {
  if (!mb) return '0 MB'
  if (mb < 1024) return `${mb} MB`
  const gb = (mb / 1024).toFixed(1)
  return `${gb} GB`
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
  await refreshData()
  
  // 設定預設維護時間為1小時後
  const defaultTime = new Date()
  defaultTime.setHours(defaultTime.getHours() + 1)
  maintenanceForm.value.scheduledTime = defaultTime.toISOString().slice(0, 16)
})
</script>

<style scoped>
.admin-container {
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
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.left-panel, .right-panel {
  display: flex;
  flex-direction: column;
}

/* 配置區域樣式 */
.config-sections {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.config-section h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.config-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.config-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 6px;
  border: 1px solid #e5e7eb;
}

.config-label {
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 500;
}

.config-value {
  font-size: 0.875rem;
  color: #374151;
  font-weight: 600;
}

/* 清理管理樣式 */
.cleanup-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.cleanup-stats {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.cleanup-stat-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.stat-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.stat-icon {
  font-size: 1.5rem;
}

.stat-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-title {
  font-weight: 600;
  color: #374151;
}

.stat-desc {
  font-size: 0.875rem;
  color: #6b7280;
}

.stat-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-count {
  font-size: 1.25rem;
  font-weight: 700;
  color: #374151;
  min-width: 50px;
  text-align: right;
}

.cleanup-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px;
  background: #f1f5f9;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

/* 控制區域樣式 */
.control-actions {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}

.control-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 測試工具樣式 */
.test-tools {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.tool-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tool-section h4 {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 6px;
}

.tool-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* 系統資訊樣式 */
.system-info {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f3f4f6;
}

.info-item:last-child {
  border-bottom: none;
}

.info-label {
  font-weight: 600;
  color: #6b7280;
  font-size: 0.875rem;
}

.info-value {
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
}

.status-badge {
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}

.status-badge.status-active {
  background: #d1fae5;
  color: #065f46;
}

/* 模態框表單樣式 */
.cleanup-form,
.maintenance-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-section h4 {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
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

/* 清理預覽 */
.cleanup-preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.cleanup-preview h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
}

.preview-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preview-label {
  font-size: 0.875rem;
  color: #6b7280;
}

.preview-value {
  font-weight: 600;
  color: #374151;
}

/* 警告區域 */
.cleanup-warning {
  padding: 16px;
  background: #fef3c7;
  border-radius: 8px;
  border: 1px solid #f59e0b;
}

.warning-content {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.warning-icon {
  font-size: 1.25rem;
  flex-shrink: 0;
}

.warning-text {
  color: #92400e;
  font-size: 0.875rem;
  line-height: 1.5;
}

/* 維護操作 */
.maintenance-actions {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.action-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-section h4 {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
  padding-bottom: 8px;
}

.action-buttons {
  display: flex;
  gap: 12px;
}

/* 響應式設計 */
@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .config-grid {
    grid-template-columns: 1fr;
  }
  
  .control-actions {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .admin-container {
    padding: 16px;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
  
  .control-actions {
    grid-template-columns: 1fr;
  }
  
  .tool-actions {
    flex-direction: column;
  }
  
  .action-buttons {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .cleanup-stat-item {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }
  
  .stat-actions {
    justify-content: space-between;
  }
  
  .warning-content {
    flex-direction: column;
    gap: 8px;
  }
}
</style>