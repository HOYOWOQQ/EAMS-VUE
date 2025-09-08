<template>
  <div class="approval-log-system">
    <!-- 頁面標題和統計卡片 -->
    <div class="page-header">
      <div class="tab-bar-row">
        <!-- 主Tab內容 -->
        <div class="approval-tabs">
          <div 
            class="tab-item" 
            :class="{ active: activeTab === 'pre' }"
            @click="switchTab('pre')"
          >
            <span class="tab-icon">🚨</span>
            <span>事前審查</span>
            <span class="tab-badge" v-if="preStatistics.pending > 0">{{ preStatistics.pending }}</span>
          </div>
          <div 
            class="tab-item" 
            :class="{ active: activeTab === 'post' }"
            @click="switchTab('post')"
          >
            <span class="tab-icon">📋</span>
            <span>事後審計</span>
            <span class="tab-badge" v-if="postStatistics.pending > 0">{{ postStatistics.pending }}</span>
          </div>
        </div>
        <div class="sub-tab-navigation">
          <!-- 子Tab內容 -->
          <div 
            class="sub-tab-item" 
            :class="{ active: activeSubTab === 'pending' }"
            @click="switchSubTab('pending')"
          >
            <span class="sub-tab-icon">⏳</span>
            <span>未批閱</span>
            <span class="sub-tab-badge" v-if="getCurrentPendingCount() > 0">{{ getCurrentPendingCount() }}</span>
          </div>
          <div 
            class="sub-tab-item" 
            :class="{ active: activeSubTab === 'processed' }"
            @click="switchSubTab('processed')"
          >
            <span class="sub-tab-icon">✅</span>
            <span>已批閱</span>
            <span class="sub-tab-badge processed" v-if="getCurrentProcessedCount() > 0">{{ getCurrentProcessedCount() }}</span>
          </div>
        </div>
      </div>
      
      <!-- 統計卡片區域 -->
      <div class="stats-grid">
        <StatCard 
          :value="getCurrentPendingCount()" 
          :label="getStatLabel('pending')" 
          color="yellow" 
        />
        <StatCard 
          :value="getCurrentHighPriorityCount()" 
          label="高優先級" 
          color="red" 
        />
        <StatCard 
          :value="calculateExpiringSoon()" 
          label="即將過期" 
          color="purple" 
        />
        <StatCard 
          :value="getCurrentProcessedCount()" 
          :label="getStatLabel('processed')" 
          color="green" 
        />
      </div>
    </div>

    <!-- 搜索和篩選區域 -->
    <div class="filters-section">
      <div class="filters-row">
        <BaseSelect
          v-model="filters.status"
          :options="currentStatusOptions"
          :placeholder="getStatusPlaceholder()"
          @update:model-value="handleSearch"
        />
        <BaseSelect
          v-model="filters.priority"
          :options="priorityOptions"
          placeholder="選擇優先級"
          @update:model-value="handleSearch"
        />
        <BaseInput
          v-model="filters.username"
          placeholder="搜索用戶名"
          @update:model-value="debounceSearch"
        />
        <BaseButton @click="handleSearch" variant="primary">
          搜索
        </BaseButton>
        <BaseButton @click="resetFilters" variant="ghost">
          重置
        </BaseButton>
      </div>
    </div>

    <!-- 批量操作區域 -->
    <div v-if="selectedLogs.length > 0 && activeSubTab === 'pending'" class="batch-actions">
      <span class="selected-count">已選擇 {{ selectedLogs.length }} 項</span>
      <BaseButton 
        @click="showBatchApprovalModal = true" 
        variant="primary"
        :disabled="selectedLogs.length === 0"
      >
        {{ activeTab === 'pre' ? '批量批准執行' : '批量批准' }}
      </BaseButton>
      <BaseButton 
        @click="clearSelection" 
        variant="ghost"
      >
        取消選擇
      </BaseButton>
    </div>

    <!-- 數據表格 -->
    <DataTable
      :columns="currentTableColumns"
      :rows="approvalLogs"
      :loading="loading"
      :empty-message="getEmptyMessage()"
    >
      
    
      <!-- 通用列模板 -->
      <template #selection="{ row }" v-if="activeSubTab === 'pending'">
        <input 
          type="checkbox" 
          :checked="selectedLogs.includes(getRowId(row))"
          @change="toggleSelection(getRowId(row))"
          class="row-checkbox"
        />
      </template>

      <template #operation_info="{ row }">
        <div class="operation-info">
          <div class="operation-name">{{ row.operationName }}</div>
          <div class="operation-desc">{{ row.operationDesc }}</div>
          <span class="operation-type">{{ row.operationType }}</span>
          <!-- 事前審查特有：執行狀態 -->
          <span v-if="activeTab === 'pre' && row.executedAt" class="execution-status">
            {{ row.executionError ? '❌ 執行失敗' : '✅ 已執行' }}
          </span>
        </div>
      </template>

      <template #user_info="{ row }">
        <div class="user-info">
          <div class="username">{{ row.username }}</div>
          <div class="user-role">{{ row.userRole }}</div>
          <div class="request-ip">{{ getRequestIp(row) }}</div>
        </div>
      </template>

      <template #approvalStatus="{ row }">
        <span 
          class="status-badge" 
          :data-status="getStatus(row)"
        >
          {{ getStatusText(row) }}
        </span>
      </template>

      <template #priority="{ row }">
        <span 
          class="priority-badge" 
          :data-priority="row.priority"
        >
          {{ getPriorityText(row.priority) }}
        </span>
      </template>

      <template #createdAt="{ row }">
        <div class="datetime-info">
          <div>{{ formatDateTime(row.createdAt) }}</div>
          <div v-if="row.expiresAt" class="expires-at">
            到期: {{ formatDateTime(row.expiresAt) }}
          </div>
          <div v-if="row.remainingHours" class="remaining-hours">
            剩餘: {{ row.remainingHours }} 小時
          </div>
          <!-- 事前審查特有：執行時間 -->
          <div v-if="activeTab === 'pre' && row.executedAt" class="executed-at">
            執行: {{ formatDateTime(row.executedAt) }}
          </div>
          <!-- 審批時間信息 -->
          <div v-if="activeSubTab === 'processed' && row.approvedAt" class="approved-at">
            審批: {{ formatDateTime(row.approvedAt) }}
          </div>
        </div>
      </template>

      <template #actions="{ row }">
        <div class="action-buttons">
          <BaseButton 
            v-if="activeSubTab === 'pending'"
            size="sm" 
            variant="primary"
            @click="showApprovalModal(row, 'approve')"
            :disabled="!canApprove(row)"
          >
            {{ activeTab === 'pre' ? '批准執行' : '批准' }}
          </BaseButton>
          <BaseButton 
            v-if="activeSubTab === 'pending'"
            size="sm" 
            variant="danger"
            @click="showApprovalModal(row, 'reject')"
            :disabled="!canReject(row)"
          >
            拒絕
          </BaseButton>
          <BaseButton 
            size="sm" 
            variant="ghost"
            @click="viewDetail(row)"
          >
            詳情
          </BaseButton>
          <!-- 事前審查特有：取消申請 -->
          <BaseButton 
            v-if="activeTab === 'pre' && activeSubTab === 'pending'"
            size="sm" 
            variant="warning"
            @click="showCancelModal(row)"
            :disabled="!canCancel(row)"
          >
            取消
          </BaseButton>
        </div>
      </template>
    </DataTable>

    <!-- 分頁組件 -->
    <Pagination
      v-model:page="currentPage"
      :page-size="pageSize"
      :total="totalCount"
      @update:page="handlePageChange"
    />

    <!-- 審批模態框 -->
    <BaseModal 
      :open="showApprovalModalFlag" 
      :title="approvalModalTitle"
      @close="closeApprovalModal"
    >
      <div class="approval-form">
        <div class="log-summary">
          <h4>{{ activeTab === 'pre' ? '申請詳情' : '操作詳情' }}</h4>
          <p><strong>操作名稱:</strong> {{ currentLog?.operationName }}</p>
          <p><strong>操作用戶:</strong> {{ currentLog?.username }}</p>
          <p><strong>目標對象:</strong> {{ currentLog?.targetName }}</p>
          <p><strong>創建時間:</strong> {{ formatDateTime(currentLog?.createdAt) }}</p>
          
          <!-- 事前審查特有信息 -->
          <div v-if="activeTab === 'pre'" class="pre-approval-info">
            <p><strong>申請狀態:</strong> {{ getStatusText(currentLog) }}</p>
            <p v-if="currentLog?.executedAt">
              <strong>執行時間:</strong> {{ formatDateTime(currentLog.executedAt) }}
            </p>
            <p v-if="currentLog?.executionError" class="error">
              <strong>執行錯誤:</strong> {{ currentLog.executionError }}
            </p>
          </div>
        </div>
        
        <BaseInput
          v-model="approvalReason"
          :placeholder="activeTab === 'pre' ? '請輸入審批理由（批准後將自動執行）' : '請輸入審批理由'"
          :state="approvalAction === 'reject' && !approvalReason ? 'error' : 'normal'"
          :message="approvalAction === 'reject' && !approvalReason ? '拒絕操作必須提供理由' : ''"
        />
        
        <!-- 事前審查批准警告 -->
        <div v-if="activeTab === 'pre' && approvalAction === 'approve'" class="approval-warning">
          ⚠️ <strong>注意：</strong>批准後系統將立即自動執行原操作，此操作不可撤銷！
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeApprovalModal">
          取消
        </BaseButton>
        <BaseButton 
          :variant="approvalAction === 'approve' ? 'primary' : 'danger'"
          @click="submitApproval"
          :loading="submitting"
          :disabled="approvalAction === 'reject' && !approvalReason"
        >
          {{ approvalAction === 'approve' ? 
            (activeTab === 'pre' ? '確認批准並執行' : '確認批准') : 
            '確認拒絕' }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 取消申請模態框（僅事前審查） -->
    <BaseModal 
      :open="showCancelModalFlag" 
      title="取消申請"
      @close="closeCancelModal"
    >
      <div class="cancel-form">
        <p>您確定要取消此申請嗎？</p>
        <p><strong>申請：</strong>{{ currentLog?.operationName }}</p>
        
        <BaseInput
          v-model="cancelReason"
          placeholder="請輸入取消原因"
        />
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeCancelModal">
          關閉
        </BaseButton>
        <BaseButton 
          variant="warning"
          @click="submitCancel"
          :loading="submitting"
        >
          確認取消
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 批量審批模態框 -->
    <BaseModal 
      :open="showBatchApprovalModal" 
      :title="activeTab === 'pre' ? '批量批准執行' : '批量批准操作'"
      @close="showBatchApprovalModal = false"
    >
      <div class="batch-approval-form">
        <p>您將{{ activeTab === 'pre' ? '批准並執行' : '批准' }} <strong>{{ selectedLogs.length }}</strong> 個操作，請確認此操作。</p>
        
        <BaseInput
          v-model="batchApprovalReason"
          placeholder="請輸入批量批准理由（可選）"
        />
        
        <div v-if="activeTab === 'pre'" class="batch-warning">
          ⚠️ <strong>警告：</strong>批准後這些申請將自動執行，請確認所有操作都是安全的！
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="showBatchApprovalModal = false">
          取消
        </BaseButton>
        <BaseButton 
          variant="primary"
          @click="submitBatchApproval"
          :loading="submitting"
        >
          {{ activeTab === 'pre' ? '確認批量執行' : '確認批量批准' }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 詳情模態框 -->
    <BaseModal 
      :open="showDetailModal" 
      :title="`${activeTab === 'pre' ? '申請' : '操作'}詳情`"
      @close="closeDetailModal"
    >
      <div v-if="currentLog" class="detail-content">
        <!-- 基本信息 -->
        <div class="detail-section">
          <h4 class="section-title">基本信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>{{ activeTab === 'pre' ? '申請ID' : '日誌ID' }}:</label>
              <span>{{ getRowId(currentLog) }}</span>
            </div>
            <div class="detail-item">
              <label>操作名稱:</label>
              <span>{{ currentLog.operationName }}</span>
            </div>
            <div class="detail-item">
              <label>操作描述:</label>
              <span>{{ currentLog.operationDesc }}</span>
            </div>
            <div class="detail-item">
              <label>操作類型:</label>
              <span class="operation-type">{{ currentLog.operationType }}</span>
            </div>
            <div class="detail-item">
              <label>狀態:</label>
              <span class="status-badge" :data-status="getStatus(currentLog)">
                {{ getStatusText(currentLog) }}
              </span>
            </div>
            <div class="detail-item">
              <label>優先級:</label>
              <span class="priority-badge" :data-priority="currentLog.priority">
                {{ getPriorityText(currentLog.priority) }}
              </span>
            </div>
            <!-- 事後審計特有：操作狀態 -->
            <div v-if="activeTab === 'post'" class="detail-item">
              <label>操作狀態:</label>
              <span class="status-badge" :data-status="currentLog.operationStatus">
                {{ currentLog.operationStatus === 'SUCCESS' ? '✅ 成功' : '❌ 失敗' }}
              </span>
            </div>
            <!-- 事後審計特有：執行時間 -->
            <div v-if="activeTab === 'post' && currentLog.executionTime" class="detail-item">
              <label>執行時間:</label>
              <span>{{ currentLog.executionTime }} ms</span>
            </div>
          </div>
        </div>

        <!-- 用戶信息 -->
        <div class="detail-section">
          <h4 class="section-title">用戶信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>用戶ID:</label>
              <span>{{ currentLog.userId || '無' }}</span>
            </div>
            <div class="detail-item">
              <label>用戶名:</label>
              <span>{{ currentLog.username }}</span>
            </div>
            <div class="detail-item">
              <label>用戶角色:</label>
              <span>{{ currentLog.userRole }}</span>
            </div>
            <div class="detail-item">
              <label>請求IP:</label>
              <span>{{ getRequestIp(currentLog) }}</span>
            </div>
            <!-- 事後審計特有：User Agent -->
            <div v-if="activeTab === 'post' && currentLog.userAgent" class="detail-item full-width">
              <label>瀏覽器信息:</label>
              <span class="user-agent">{{ currentLog.userAgent }}</span>
            </div>
          </div>
        </div>

        <!-- 請求信息（事後審計特有） -->
        <div v-if="activeTab === 'post'" class="detail-section">
          <h4 class="section-title">請求信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>請求方法:</label>
              <span class="method-badge" :data-method="currentLog.requestMethod">
                {{ currentLog.requestMethod }}
              </span>
            </div>
            <div class="detail-item full-width">
              <label>請求URL:</label>
              <span class="request-url">{{ currentLog.requestUrl }}</span>
            </div>
          </div>
        </div>

        <!-- 目標對象信息 -->
        <div class="detail-section">
          <h4 class="section-title">目標對象</h4>
          <div class="detail-grid">
            <div v-if="currentLog.targetType" class="detail-item">
              <label>對象類型:</label>
              <span class="target-type">{{ currentLog.targetType }}</span>
            </div>
            <div v-if="currentLog.targetId" class="detail-item">
              <label>對象ID:</label>
              <span>{{ currentLog.targetId }}</span>
            </div>
            <div v-if="currentLog.targetName" class="detail-item">
              <label>對象名稱:</label>
              <span>{{ currentLog.targetName }}</span>
            </div>
          </div>
        </div>

        <!-- 時間信息 -->
        <div class="detail-section">
          <h4 class="section-title">時間信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>{{ activeTab === 'pre' ? '申請時間' : '操作時間' }}:</label>
              <span>{{ formatDateTime(currentLog.createdAt) }}</span>
            </div>
            <div v-if="currentLog.expiresAt" class="detail-item">
              <label>過期時間:</label>
              <span :class="{ 'text-danger': currentLog.expired }">
                {{ formatDateTime(currentLog.expiresAt) }}
                <span v-if="currentLog.expired" class="expired-tag">已過期</span>
              </span>
            </div>
            <div v-if="currentLog.remainingHours !== undefined" class="detail-item">
              <label>剩餘時間:</label>
              <span :class="{ 'text-warning': currentLog.remainingHours < 24, 'text-danger': currentLog.remainingHours < 1 }">
                {{ currentLog.remainingHours }} 小時
              </span>
            </div>
            <!-- 審批時間信息 -->
            <div v-if="currentLog.approvedAt" class="detail-item">
              <label>審批時間:</label>
              <span>{{ formatDateTime(currentLog.approvedAt) }}</span>
            </div>
            <div v-if="currentLog.approverName" class="detail-item">
              <label>審批人:</label>
              <span>{{ currentLog.approverName }}</span>
            </div>
          </div>
        </div>

        <!-- 審批信息 -->
        <div v-if="currentLog.approvalReason || currentLog.approverId" class="detail-section">
          <h4 class="section-title">審批信息</h4>
          <div class="detail-grid">
            <div v-if="currentLog.approverId" class="detail-item">
              <label>審批人ID:</label>
              <span>{{ currentLog.approverId }}</span>
            </div>
            <div v-if="currentLog.approvalReason" class="detail-item full-width">
              <label>審批理由:</label>
              <span class="approval-reason">{{ currentLog.approvalReason }}</span>
            </div>
          </div>
        </div>

        <!-- 錯誤信息 -->
        <div v-if="currentLog.errorMessage || currentLog.executionError" class="detail-section">
          <h4 class="section-title">錯誤信息</h4>
          <div class="detail-grid">
            <div class="detail-item full-width">
              <label>錯誤詳情:</label>
              <span class="error-text">{{ currentLog.errorMessage || currentLog.executionError }}</span>
            </div>
          </div>
        </div>

        <!-- 數據變更信息（事後審計特有） -->
        <div v-if="activeTab === 'post'" class="detail-section">
          <h4 class="section-title">數據變更</h4>
          
          <!-- 舊值 -->
          <div v-if="currentLog.oldValue" class="data-change-block">
            <h5>變更前數據:</h5>
            <pre class="data-json old-value">{{ formatJsonData(currentLog.oldValue) }}</pre>
          </div>
          
          <!-- 新值 -->
          <div v-if="currentLog.newValue" class="data-change-block">
            <h5>{{ currentLog.oldValue ? '變更後數據:' : '操作結果:' }}</h5>
            <pre class="data-json new-value">{{ formatJsonData(currentLog.newValue) }}</pre>
          </div>
          
          <!-- 如果是課程相關操作，特別顯示課程信息 -->
          <div v-if="isCourseOperation(currentLog) && getCourseData(currentLog)" class="course-summary">
            <h5>課程摘要:</h5>
            <div class="course-info-grid">
              <div class="course-info-item">
                <label>課程名稱:</label>
                <span>{{ getCourseData(currentLog)?.name }}</span>
              </div>
              <div class="course-info-item">
                <label>課程類型:</label>
                <span>{{ getCourseData(currentLog)?.type }}</span>
              </div>
              <div class="course-info-item">
                <label>課程費用:</label>
                <span>{{ getCourseData(currentLog)?.fee }}</span>
              </div>
              <div class="course-info-item">
                <label>開始日期:</label>
                <span>{{ getCourseData(currentLog)?.startDate }}</span>
              </div>
              <div class="course-info-item">
                <label>結束日期:</label>
                <span>{{ getCourseData(currentLog)?.endDate }}</span>
              </div>
              <div class="course-info-item">
                <label>課程狀態:</label>
                <span class="status-badge" :data-status="getCourseData(currentLog)?.status">
                  {{ getCourseData(currentLog)?.status }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 事前審查特有信息 -->
        <div v-if="activeTab === 'pre'" class="detail-section">
          <h4 class="section-title">執行信息</h4>
          <div class="detail-grid">
            <div v-if="currentLog.executedAt" class="detail-item">
              <label>執行時間:</label>
              <span>{{ formatDateTime(currentLog.executedAt) }}</span>
            </div>
            <div v-if="currentLog.executionError" class="detail-item full-width">
              <label>執行錯誤:</label>
              <span class="error-text">{{ currentLog.executionError }}</span>
            </div>
            <div v-if="currentLog.executionContext" class="detail-item full-width">
              <label>執行上下文:</label>
              <pre class="context-json">{{ JSON.stringify(currentLog.executionContext, null, 2) }}</pre>
            </div>
          </div>
        </div>

        <!-- 系統信息 -->
        <div class="detail-section">
          <h4 class="section-title">系統信息</h4>
          <div class="detail-grid">
            <div class="detail-item">
              <label>需要審批:</label>
              <span>{{ currentLog.requiresApproval ? '是' : '否' }}</span>
            </div>
            <div v-if="activeTab === 'post'" class="detail-item">
              <label>HTTP 狀態碼:</label>
              <span class="status-code" :class="getHttpStatusClass(currentLog.newValue?.statusCodeValue)">
                {{ currentLog.newValue?.statusCodeValue || 'N/A' }}
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="closeDetailModal">
          關閉
        </BaseButton>
        <BaseButton 
          v-if="activeSubTab === 'pending' && canApprove(currentLog)"
          variant="primary"
          @click="showApprovalModal(currentLog, 'approve')"
        >
          {{ activeTab === 'pre' ? '批准執行' : '批准' }}
        </BaseButton>
        <BaseButton 
          v-if="activeSubTab === 'pending' && canReject(currentLog)"
          variant="danger"
          @click="showApprovalModal(currentLog, 'reject')"
        >
          拒絕
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 消息 -->
    <ToastHost 
      :messages="toastMessages" 
      @close="removeToast"
    />
  </div>
</template>

<script setup lang="ts">
// ==================== Import 區 ====================
import { ref, reactive, onMounted, computed } from 'vue'
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Pagination from '@/components/base/Pagination.vue'
import { API_BASE_URL } from '@/config/api'

// ==================== 狀態/資料定義 ====================
// Tab 狀態
const activeTab = ref<'pre' | 'post'>('pre')
const activeSubTab = ref<'pending' | 'processed'>('pending') // 子Tab

// 表格/統計/選擇/分頁
const loading = ref(false)
const submitting = ref(false)
const approvalLogs = ref([])
const preStatistics = ref({ pending: 0, processed: 0, highPriority: 0, expiringSoon: 0 })
const postStatistics = ref({ pending: 0, processed: 0, highPriority: 0, expiringSoon: 0 })
const selectedLogs = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const totalCount = ref(0)

// 新增：多層級數據快取
const approvalDataCache = reactive({
  pre: {
    pending: { 
      data: new Map(), 
      loadedPages: new Set(), 
      searchCache: new Map(),
      allDataLoaded: false,
      lastLoadTime: 0,
      totalPages: 0
    },
    processed: { 
      data: new Map(), 
      loadedPages: new Set(), 
      searchCache: new Map(),
      allDataLoaded: false,
      lastLoadTime: 0,
      totalPages: 0
    }
  },
  post: {
    pending: { 
      data: new Map(), 
      loadedPages: new Set(), 
      searchCache: new Map(),
      allDataLoaded: false,
      lastLoadTime: 0,
      totalPages: 0
    },
    processed: { 
      data: new Map(), 
      loadedPages: new Set(), 
      searchCache: new Map(),
      allDataLoaded: false,
      lastLoadTime: 0,
      totalPages: 0
    }
  }
})

const CACHE_EXPIRE_TIME = 5 * 60 * 1000 // 5分鐘快取過期

// 新增：搜尋狀態管理
const isSearching = ref(false)
const searchResults = ref([])

// 模態框
const showApprovalModalFlag = ref(false)
const showBatchApprovalModal = ref(false)
const showCancelModalFlag = ref(false)
const showDetailModal = ref(false)
const currentLog = ref(null)
const approvalAction = ref('')
const approvalReason = ref('')
const batchApprovalReason = ref('')
const cancelReason = ref('')

// 過濾器
const filters = reactive({ status: '', priority: '', username: '' })

// Toast 消息
const toastMessages = ref([])
let toastId = 0

// ==================== 常數/選項 ====================
const pendingStatusOptions = [
  { label: '全部待處理', value: '' },
  { label: '待審查', value: 'PENDING' },
  { label: '高優先級', value: 'HIGH_PRIORITY' },
  { label: '即將過期', value: 'EXPIRING_SOON' }
]
const processedStatusOptions = [
  { label: '全部已處理', value: '' },
  { label: '已批准', value: 'APPROVED' },
  { label: '已拒絕', value: 'REJECTED' },
  { label: '已過期', value: 'EXPIRED' },
  { label: '已取消', value: 'CANCELLED' },
  { label: '已執行', value: 'EXECUTED' },
  { label: '執行失敗', value: 'FAILED' }
]
const priorityOptions = [
  { label: '全部', value: '' },
  { label: '低', value: 'LOW' },
  { label: '一般', value: 'NORMAL' },
  { label: '高', value: 'HIGH' },
  { label: '緊急', value: 'URGENT' }
]
const pendingTableColumns = [
  { key: 'selection', label: '選擇' },
  { key: 'requestId', label: '申請ID' },
  { key: 'operation_info', label: '操作信息' },
  { key: 'user_info', label: '申請人信息' },
  { key: 'approvalStatus', label: '狀態' },
  { key: 'priority', label: '優先級' },
  { key: 'createdAt', label: '申請時間' },
  { key: 'actions', label: '操作' }
]
const processedTableColumns = [
  { key: 'requestId', label: '申請ID' },
  { key: 'operation_info', label: '操作信息' },
  { key: 'user_info', label: '申請人信息' },
  { key: 'approvalStatus', label: '狀態' },
  { key: 'priority', label: '優先級' },
  { key: 'createdAt', label: '申請時間' },
  { key: 'actions', label: '操作' }
]

// ==================== Computed 屬性 ====================
const currentStatistics = computed(() => activeTab.value === 'pre' ? preStatistics.value : postStatistics.value)
const currentStatusOptions = computed(() => activeSubTab.value === 'pending' ? pendingStatusOptions : processedStatusOptions)
const currentTableColumns = computed(() => {
  if (activeSubTab.value === 'pending') {
    return activeTab.value === 'pre'
      ? pendingTableColumns
      : pendingTableColumns.map(col => col.key === 'requestId' ? { ...col, label: '日誌ID', key: 'logId' } : col)
  } else {
    return activeTab.value === 'pre'
      ? processedTableColumns
      : processedTableColumns.map(col => col.key === 'requestId' ? { ...col, label: '日誌ID', key: 'logId' } : col)
  }
})
const approvalModalTitle = computed(() => {
  const action = approvalAction.value === 'approve' ? '批准' : '拒絕'
  const type = activeTab.value === 'pre' ? '申請' : '操作'
  return action + type
})

// 統計計算
const getCurrentPendingCount = () => currentStatistics.value.pending || 0
const getCurrentProcessedCount = () => currentStatistics.value.processed || 0
const getCurrentHighPriorityCount = () => currentStatistics.value.highPriority || 0
const getStatLabel = (type) =>
  type === 'pending'
    ? (activeTab.value === 'pre' ? '待審查申請' : '待審核記錄')
    : (activeTab.value === 'pre' ? '已處理申請' : '已審核記錄')
const getStatusPlaceholder = () => activeSubTab.value === 'pending' ? '選擇待處理狀態' : '選擇已處理狀態'
const getEmptyMessage = () =>
  activeTab.value === 'pre'
    ? (activeSubTab.value === 'pending' ? '暫無待審查申請' : '暫無已處理申請')
    : (activeSubTab.value === 'pending' ? '暫無待審核記錄' : '暫無已處理記錄')

// ==================== 生命週期 ====================
onMounted(() => {
  loadCurrentData()
})

// ==================== 輔助函數/格式化 ====================
const getRowId = (row: any) => activeTab.value === 'pre' ? row.requestId : row.logId
const getStatus = (row: any) => activeTab.value === 'pre' ? row.requestStatus : row.approvalStatus
const getStatusText = (row: any) => {
  const status = getStatus(row)
  const statusMap = activeTab.value === 'pre'
    ? {
        'PENDING': '待審查', 'APPROVED': '已批准', 'REJECTED': '已拒絕', 'CANCELLED': '已取消',
        'EXPIRED': '已過期', 'EXECUTED': '已執行', 'FAILED': '執行失敗'
      }
    : {
        'PENDING': '待審查', 'APPROVED': '已批准', 'REJECTED': '已拒絕', 'EXPIRED': '已過期'
      }
  return statusMap[status] || status
}
const getRequestIp = (row: any) =>
  activeTab.value === 'pre' ? (row.executionContext?.requestIp || 'N/A') : row.requestIp
const canApprove = (row: any) => getStatus(row) === 'PENDING'
const canReject = (row: any) => getStatus(row) === 'PENDING'
const canCancel = (row: any) => activeTab.value === 'pre' && row.requestStatus === 'PENDING'
const calculateExpiringSoon = () => {
  if (!approvalLogs.value.length) return 0
  const now = new Date()
  const twentyFourHoursLater = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  return approvalLogs.value.filter(log => {
    if (!log.expiresAt || getStatus(log) !== 'PENDING') return false
    const expiresAt = new Date(log.expiresAt)
    return expiresAt <= twentyFourHoursLater && expiresAt > now
  }).length
}
const getPriorityText = (priority: string) => ({ 'LOW': '低', 'NORMAL': '一般', 'HIGH': '高', 'URGENT': '緊急' }[priority] || priority)
const formatDateTime = (dateStr: string) => dateStr ? new Date(dateStr).toLocaleString('zh-TW') : ''
const formatJsonData = (data: any): string => {
  if (!data) return 'N/A'
  if (typeof data === 'string') {
    try { return JSON.stringify(JSON.parse(data), null, 2) } catch { return data }
  }
  return JSON.stringify(data, null, 2)
}
const isCourseOperation = (log: any): boolean => log.targetType === 'COURSE' || log.operationType?.includes('COURSE')
const getCourseData = (log: any): any => log.newValue?.body?.data || log.newValue?.data || log.newValue?.course || null
const getHttpStatusClass = (statusCode: number): string => {
  if (!statusCode) return ''
  if (statusCode >= 200 && statusCode < 300) return 'status-success'
  if (statusCode >= 300 && statusCode < 400) return 'status-redirect'
  if (statusCode >= 400 && statusCode < 500) return 'status-client-error'
  if (statusCode >= 500) return 'status-server-error'
  return ''
}

// ==================== Toast ====================
const showToast = (text: string, type: string = 'info') => {
  const id = ++toastId
  toastMessages.value.push({ id, text, type })
  setTimeout(() => removeToast(id), 5000)
}
const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) toastMessages.value.splice(index, 1)
}

// ==================== 防抖 ====================
let searchTimeout: NodeJS.Timeout
const debounceSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => { handleSearch() }, 300)
}

// ==================== 快取管理 ====================
// 獲取當前快取key
const getCurrentCacheKey = () => `${activeTab.value}.${activeSubTab.value}`

// 檢查快取有效性
const isCacheValid = (cacheKey: string, page: number) => {
  const [mainTab, subTab] = cacheKey.split('.')
  const cache = approvalDataCache[mainTab][subTab]
  if (!cache.loadedPages.has(page)) return false
  if (Date.now() - cache.lastLoadTime > CACHE_EXPIRE_TIME) return false
  return cache.data.has(page)
}

// 從快取載入數據
const loadFromCache = (cacheKey: string, page: number) => {
  const [mainTab, subTab] = cacheKey.split('.')
  const cache = approvalDataCache[mainTab][subTab]
  const cachedData = cache.data.get(page)
  
  approvalLogs.value = cachedData.content || []
  totalCount.value = cachedData.totalElements || 0
}

// 載入特定頁面數據
const loadPageData = async (page: number, cacheKey: string) => {
  const [mainTab, subTab] = cacheKey.split('.')
  const params = new URLSearchParams()
  params.append('page', (page - 1).toString())
  params.append('size', pageSize.value.toString())
  
  // 加入所有篩選參數
  if (filters.priority) params.append('priority', filters.priority)
  if (filters.username) params.append('username', filters.username)
  
  try {
    let endpoint
    let response
    
    if (mainTab === 'pre') {
      if (subTab === 'pending') {
        if (filters.status === 'HIGH_PRIORITY') {
          response = await apiRequest('/api/admin/pre-approval/high-priority')
          response = { content: response || [], totalElements: response?.length || 0 }
        } else if (filters.status === 'EXPIRING_SOON') {
          response = await apiRequest('/api/admin/pre-approval/expiring-soon')
          response = { content: response || [], totalElements: response?.length || 0 }
        } else {
          endpoint = '/api/admin/pre-approval/pending-page'
          if (filters.status) params.append('status', filters.status)
          response = await apiRequest(`${endpoint}?${params.toString()}`)
        }
      } else {
        endpoint = '/api/admin/pre-approval/processed-page'
        if (filters.status) params.append('status', filters.status)
        response = await apiRequest(`${endpoint}?${params.toString()}`)
      }
    } else {
      if (subTab === 'pending') {
        if (filters.status === 'HIGH_PRIORITY') {
          response = await apiRequest('/api/admin/approval/high-priority')
          response = { content: response || [], totalElements: response?.length || 0 }
        } else if (filters.status === 'EXPIRING_SOON') {
          response = await apiRequest('/api/admin/approval/expiring-soon')
          response = { content: response || [], totalElements: response?.length || 0 }
        } else {
          endpoint = '/api/admin/approval/pending-page'
          if (filters.status) params.append('status', filters.status)
          response = await apiRequest(`${endpoint}?${params.toString()}`)
        }
      } else {
        endpoint = '/api/admin/approval/processed-page'
        if (filters.status) params.append('status', filters.status)
        response = await apiRequest(`${endpoint}?${params.toString()}`)
      }
    }
    
    // 快取數據
    const cache = approvalDataCache[mainTab][subTab]
    cache.data.set(page, response)
    cache.loadedPages.add(page)
    cache.lastLoadTime = Date.now()
    cache.totalPages = Math.ceil((response.totalElements || 0) / pageSize.value)
    
    return response
  } catch (error) {
    console.error(`載入第 ${page} 頁失敗:`, error)
    return null
  }
}

// 載入所有頁面數據（用於搜尋）
const loadAllPages = async (cacheKey: string) => {
  const [mainTab, subTab] = cacheKey.split('.')
  const cache = approvalDataCache[mainTab][subTab]
  
  if (cache.allDataLoaded && Date.now() - cache.lastLoadTime < CACHE_EXPIRE_TIME) {
    return // 已經載入且未過期
  }
  
  // 先載入第一頁獲取總頁數
  if (cache.totalPages === 0) {
    const firstPageData = await loadPageData(1, cacheKey)
    if (firstPageData) {
      cache.totalPages = Math.ceil((firstPageData.totalElements || 0) / pageSize.value)
    }
  }
  
  const totalPages = cache.totalPages
  const promises = []
  
  // 載入所有未快取的頁面
  for (let page = 1; page <= totalPages; page++) {
    if (!cache.loadedPages.has(page)) {
      promises.push(loadPageData(page, cacheKey))
    }
  }
  
  await Promise.all(promises)
  cache.allDataLoaded = true
}

// ==================== API/資料存取 ====================
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}`
    const response = await fetch(fullUrl, {
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}`, ...options.headers },
      ...options
    })
    return await response.json()
  } catch (error) {
    console.error('API 請求失敗:', error)
    showToast('API 請求失敗', 'error')
    throw error
  }
}

// 應用其他篩選條件
const applyOtherFilters = (data: any[]) => {
  let filtered = [...data]
  
  // 狀態篩選
  if (filters.status) {
    if (filters.status === 'HIGH_PRIORITY') {
      filtered = filtered.filter(item => ['HIGH', 'URGENT'].includes(item.priority))
    } else if (filters.status === 'EXPIRING_SOON') {
      const now = new Date()
      const twentyFourHoursLater = new Date(now.getTime() + 24 * 60 * 60 * 1000)
      filtered = filtered.filter(item => {
        if (!item.expiresAt || getStatus(item) !== 'PENDING') return false
        const expiresAt = new Date(item.expiresAt)
        return expiresAt <= twentyFourHoursLater && expiresAt > now
      })
    } else {
      filtered = filtered.filter(item => getStatus(item) === filters.status)
    }
  }
  
  // 優先級篩選
  if (filters.priority) {
    filtered = filtered.filter(item => item.priority === filters.priority)
  }
  
  // 用戶名搜尋
  if (filters.username) {
    const searchTerm = filters.username.toLowerCase()
    filtered = filtered.filter(item => 
      item.username.toLowerCase().includes(searchTerm)
    )
  }
  
  return filtered
}

// 應用搜尋結果
const applySearchResults = (results: any[]) => {
  searchResults.value = results
  totalCount.value = results.length
  
  // 前端分頁
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  approvalLogs.value = results.slice(startIndex, endIndex)
}

// 智能搜尋函數
const performSmartSearch = async () => {
  const searchTerm = filters.username.trim()
  const cacheKey = getCurrentCacheKey()
  
  if (!searchTerm) {
    // 無搜尋詞時回到正常分頁模式
    isSearching.value = false
    await loadCurrentDataWithCache(false)
    return
  }
  
  isSearching.value = true
  const searchCacheKey = `search_${searchTerm}`
  
  // 檢查搜尋快取
  const [mainTab, subTab] = cacheKey.split('.')
  const cache = approvalDataCache[mainTab][subTab]
  if (cache.searchCache.has(searchCacheKey)) {
    const cachedResult = cache.searchCache.get(searchCacheKey)
    applySearchResults(cachedResult)
    return
  }
  
  loading.value = true
  
  try {
    // 載入所有頁面數據
    await loadAllPages(cacheKey)
    
    // 前端搜尋匹配
    const allData = []
    cache.data.forEach((pageData) => {
      allData.push(...(pageData.content || []))
    })
    
    // 應用篩選條件
    const finalResults = applyOtherFilters(allData)
    
    // 快取搜尋結果
    cache.searchCache.set(searchCacheKey, finalResults)
    
    applySearchResults(finalResults)
    
  } catch (error) {
    console.error('搜尋失敗:', error)
    approvalLogs.value = []
    totalCount.value = 0
  } finally {
    loading.value = false
  }
}

// ---- 統一載入管理 ----
const loadCurrentDataWithCache = async (loadAll = false) => {
  const cacheKey = getCurrentCacheKey()
  
  if (loadAll) {
    await loadAllPages(cacheKey)
    return
  }
  
  // 檢查快取
  if (isCacheValid(cacheKey, currentPage.value)) {
    loadFromCache(cacheKey, currentPage.value)
    return
  }
  
  loading.value = true
  
  try {
    const pageData = await loadPageData(currentPage.value, cacheKey)
    if (pageData) {
      approvalLogs.value = pageData.content || []
      totalCount.value = pageData.totalElements || 0
    }
    
    // 更新統計
    await updateCurrentStatistics()
  } catch (error) {
    approvalLogs.value = []
    totalCount.value = 0
  } finally {
    loading.value = false
  }
}

const loadCurrentData = async () => {
  // 如果有搜尋條件，使用智能搜尋
  if (filters.username.trim()) {
    await performSmartSearch()
  } else {
    await loadCurrentDataWithCache(false)
  }
  
  // 更新統計
  await updateCurrentStatistics()
}

// ---- 統計數據 ----
const updateCurrentStatistics = async () => {
  try {
    const endpoint = activeTab.value === 'pre' ? '/api/admin/pre-approval/statistics' : '/api/admin/approval/statistics'
    const statsResponse = await apiRequest(endpoint)
    
    if (activeTab.value === 'pre') {
      preStatistics.value = {
        pending: statsResponse.requestStatusDistribution?.PENDING || 0,
        processed:
          (statsResponse.requestStatusDistribution?.APPROVED || 0) +
          (statsResponse.requestStatusDistribution?.REJECTED || 0) +
          (statsResponse.requestStatusDistribution?.EXPIRED || 0) +
          (statsResponse.requestStatusDistribution?.CANCELLED || 0) +
          (statsResponse.requestStatusDistribution?.EXECUTED || 0) +
          (statsResponse.requestStatusDistribution?.FAILED || 0),
        highPriority: statsResponse.priorityDistribution?.HIGH || 0,
        expiringSoon: 0
      }
    } else {
      postStatistics.value = {
        pending: statsResponse.approvalStatusDistribution?.PENDING || 0,
        processed:
          (statsResponse.approvalStatusDistribution?.APPROVED || 0) +
          (statsResponse.approvalStatusDistribution?.REJECTED || 0) +
          (statsResponse.approvalStatusDistribution?.EXPIRED || 0),
        highPriority: statsResponse.priorityDistribution?.HIGH || 0,
        expiringSoon: 0
      }
    }
  } catch (error) {
    console.error('更新統計失敗:', error)
  }
}

// ==================== 互動操作/事件 ====================
const switchTab = (tab: 'pre' | 'post') => {
  if (activeTab.value === tab) return
  activeTab.value = tab
  activeSubTab.value = 'pending'
  currentPage.value = 1
  clearSelection()
  resetFilters()
  loadCurrentData()
}

const switchSubTab = (subTab: 'pending' | 'processed') => {
  if (activeSubTab.value === subTab) return
  activeSubTab.value = subTab
  currentPage.value = 1
  clearSelection()
  resetFilters()
  loadCurrentData()
}

const handleSearch = () => { 
  currentPage.value = 1
  // 清理快取確保重新載入
  const cacheKey = getCurrentCacheKey()
  const [mainTab, subTab] = cacheKey.split('.')
  approvalDataCache[mainTab][subTab].data.clear()
  approvalDataCache[mainTab][subTab].loadedPages.clear()
  
  // 直接載入數據
  loadCurrentDataWithCache(false)
}

const resetFilters = () => { 
  filters.status = ''
  filters.priority = ''
  filters.username = ''
  currentPage.value = 1
  
  // 清理快取
  const cacheKey = getCurrentCacheKey()
  const [mainTab, subTab] = cacheKey.split('.')
  approvalDataCache[mainTab][subTab].data.clear()
  approvalDataCache[mainTab][subTab].loadedPages.clear()
  
  loadCurrentData()
}

const handlePageChange = (page: number) => { 
  currentPage.value = page
  if (isSearching.value) {
    applySearchResults(searchResults.value)
  } else {
    loadCurrentDataWithCache(false)
  }
}


const refreshDataAfterOperation = async () => {
  // 清除所有相關快取
  clearAllCache()
  
  // 重新載入當前頁面資料
  currentPage.value = 1
  await Promise.all([
    loadCurrentDataWithCache(false),
    updateCurrentStatistics()
  ])
}

const clearAllCache = () => {
  // 清除當前標籤的快取
  const currentCacheKey = getCurrentCacheKey()
  const [mainTab, subTab] = currentCacheKey.split('.')
  const currentCache = approvalDataCache[mainTab][subTab]
  
  currentCache.data.clear()
  currentCache.loadedPages.clear()
  currentCache.searchCache.clear()
  currentCache.allDataLoaded = false
  currentCache.lastLoadTime = 0
  currentCache.totalPages = 0
  
  // 為了保險起見，也清除對應的處理狀態快取
  // 因為資料可能從 pending 移動到 processed
  const otherSubTab = subTab === 'pending' ? 'processed' : 'pending'
  const otherCache = approvalDataCache[mainTab][otherSubTab]
  
  otherCache.data.clear()
  otherCache.loadedPages.clear()
  otherCache.searchCache.clear()
  otherCache.allDataLoaded = false
  otherCache.lastLoadTime = 0
  otherCache.totalPages = 0
  
  // 清除搜尋狀態
  isSearching.value = false
  searchResults.value = []
}

// ==================== Modal / 單筆 / 批量審批 ====================
const showApprovalModal = (log: any, action: string) => {
  currentLog.value = log
  approvalAction.value = action
  approvalReason.value = ''
  showApprovalModalFlag.value = true
}
const closeApprovalModal = () => {
  showApprovalModalFlag.value = false
  currentLog.value = null
  approvalAction.value = ''
  approvalReason.value = ''
}
const submitApproval = async () => {
  if (approvalAction.value === 'reject' && !approvalReason.value) {
    showToast('拒絕操作必須提供理由', 'error')
    return
  }
  submitting.value = true
  try {
    const endpoint = approvalAction.value === 'approve' ? 'approve' : 'reject'
    const id = getRowId(currentLog.value)
    const apiPath = activeTab.value === 'pre' ? 'pre-approval' : 'approval'
    const response = await apiRequest(`/api/admin/${apiPath}/${id}/${endpoint}`, {
      method: 'POST',
      body: JSON.stringify({ reason: approvalReason.value })
    })
    if (response.success) {
      showToast(response.message, 'success')
      closeApprovalModal()
      await refreshDataAfterOperation()
    } else {
      showToast(response.message, 'error')
    }
  } catch (error) {
    showToast('操作失敗', 'error')
  } finally {
    submitting.value = false
  }
}
const showCancelModal = (log: any) => {
  currentLog.value = log
  cancelReason.value = ''
  showCancelModalFlag.value = true
}
const closeCancelModal = () => {
  showCancelModalFlag.value = false
  currentLog.value = null
  cancelReason.value = ''
}

const submitCancel = async () => {
  submitting.value = true
  try {
    const response = await apiRequest(
      `/api/admin/pre-approval/${currentLog.value.requestId}/cancel`,
      { method: 'POST', body: JSON.stringify({ reason: cancelReason.value }) }
    )
    if (response.success) {
      showToast(response.message, 'success')
      closeCancelModal()
      await refreshDataAfterOperation()
    } else {
      showToast(response.message, 'error')
    }
  } catch (error) {
    showToast('取消申請失敗', 'error')
  } finally {
    submitting.value = false
  }
}
const toggleSelection = (id: number) => {
  const index = selectedLogs.value.indexOf(id)
  if (index > -1) selectedLogs.value.splice(index, 1)
  else selectedLogs.value.push(id)
}
const clearSelection = () => { selectedLogs.value = [] }
const submitBatchApproval = async () => {
  submitting.value = true
  try {
    const apiPath = activeTab.value === 'pre' ? 'pre-approval' : 'approval'
    const dataKey = activeTab.value === 'pre' ? 'requestIds' : 'logIds'
    const response = await apiRequest(`/api/admin/${apiPath}/batch-approve`, {
      method: 'POST',
      body: JSON.stringify({ [dataKey]: selectedLogs.value, reason: batchApprovalReason.value })
    })
    if (response.success) {
      showToast(response.message, 'success')
      showBatchApprovalModal.value = false
      batchApprovalReason.value = ''
      clearSelection()
      await refreshDataAfterOperation()
    } else {
      showToast(response.message, 'error')
    }
  } catch (error) {
    showToast('批量操作失敗', 'error')
  } finally {
    submitting.value = false
  }
}

// ==================== 詳情 Modal ====================
const viewDetail = async (log: any) => {
  try {
    loading.value = true
    const id = getRowId(log)
    const apiPath = activeTab.value === 'pre' ? 'pre-approval' : 'approval'
    const response = await apiRequest(`/api/admin/${apiPath}/${id}/detail`)
    if (response.success !== false) {
      currentLog.value = response
      showDetailModal.value = true
    } else {
      showToast(response.message || '加載詳情失敗', 'error')
    }
  } catch (error) {
    console.error('詳情加載錯誤:', error)
    showToast('加載詳情失敗', 'error')
  } finally {
    loading.value = false
  }
}
const closeDetailModal = () => {
  showDetailModal.value = false
  currentLog.value = null
}
</script>



<style scoped>
.approval-log-system {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;
}

/* Tab 切換樣式 */
.approval-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 24px;
  background: #f8fafc;
  padding: 4px;
  border-radius: 12px;
  width: fit-content;
}

.tab-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-weight: 500;
  color: #6b7280;
  position: relative;
}

.tab-item:hover {
  background: #e5e7eb;
  color: #374151;
}

.tab-item.active {
  background: #3b82f6;
  color: white;
  box-shadow: 0 4px 14px rgba(59, 130, 246, 0.4);
}

.tab-icon {
  font-size: 1.1em;
}

.tab-badge {
  background: #ef4444;
  color: white;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
}

.tab-item.active .tab-badge {
  background: rgba(255, 255, 255, 0.2);
}

/* 子Tab導航 */
.sub-tab-navigation {
  display: flex;
  gap: 8px;
  margin-bottom: 24px;
  background: white;
  padding: 8px;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  width: fit-content;
}

.sub-tab-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
  color: #64748b;
  position: relative;
}

.sub-tab-item:hover {
  background: #f1f5f9;
  color: #475569;
}

.sub-tab-item.active {
  background: #0f172a;
  color: white;
}

.sub-tab-icon {
  font-size: 0.9em;
}

.sub-tab-badge {
  background: #f59e0b;
  color: white;
  font-size: 0.7rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 8px;
  min-width: 16px;
  text-align: center;
}

.sub-tab-badge.processed {
  background: #10b981;
}

.sub-tab-item.active .sub-tab-badge {
  background: rgba(255, 255, 255, 0.2);
}

/* 統計卡片區域 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}

/* 篩選區域 */
.filters-section {
  background: white;
  border-radius: 12px;
  padding: 24px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.filters-row {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

.filters-row > * {
  min-width: 160px;
}

/* 批量操作 */
.batch-actions {
  background: #f0f9ff;
  border: 1px solid #0ea5e9;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 16px;
}

.selected-count {
  font-weight: 600;
  color: #0ea5e9;
}

.row-checkbox {
  width: 16px;
  height: 16px;
  accent-color: #3b82f6;
  cursor: pointer;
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
  margin-right: 8px;
}

.execution-status {
  font-size: 0.75rem;
  font-weight: 500;
  padding: 2px 6px;
  border-radius: 4px;
  margin-top: 4px;
  display: inline-block;
}

/* 用戶信息 */
.user-info {
  min-width: 150px;
}

.username {
  font-weight: 600;
  color: #1f2937;
  margin-bottom: 2px;
}

.user-role, .request-ip {
  font-size: 0.875rem;
  color: #6b7280;
  margin-bottom: 2px;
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

.status-badge[data-status="CANCELLED"] {
  background: #f3f4f6;
  color: #6b7280;
}

.status-badge[data-status="EXPIRED"] {
  background: #fef3c7;
  color: #92400e;
}

.status-badge[data-status="EXECUTED"] {
  background: #dcfce7;
  color: #16a34a;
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
.datetime-info {
  min-width: 140px;
}

.expires-at {
  font-size: 0.75rem;
  color: #ef4444;
  margin-top: 4px;
}

.remaining-hours {
  font-size: 0.75rem;
  color: #f59e0b;
  margin-top: 2px;
}

.executed-at, .approved-at {
  font-size: 0.75rem;
  color: #059669;
  margin-top: 2px;
}

/* 操作按鈕 */
.action-buttons {
  display: flex;
  gap: 8px;
  min-width: 200px;
  flex-wrap: wrap;
}

/* 模態框樣式 */
.approval-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.log-summary {
  background: #f8fafc;
  padding: 16px;
  border-radius: 8px;
  border-left: 4px solid #3b82f6;
}

.log-summary h4 {
  margin: 0 0 12px 0;
  color: #1f2937;
}

.log-summary p {
  margin: 8px 0;
  color: #6b7280;
}

.pre-approval-info {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e5e7eb;
}

.pre-approval-info .error {
  color: #dc2626;
}

.approval-warning {
  background: #fef3c7;
  border: 1px solid #f59e0b;
  border-radius: 8px;
  padding: 12px;
  color: #92400e;
  font-size: 0.875rem;
}

.cancel-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.batch-approval-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.batch-warning {
  background: #fef2f2;
  border: 1px solid #fca5a5;
  border-radius: 8px;
  padding: 12px;
  color: #dc2626;
  font-size: 0.875rem;
}

/* 詳情模態框 */
.detail-content {
  width: 90vw !important;
  max-width: 1200px !important;
  min-width: 800px !important;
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

.context-json, .data-json {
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
}

.data-change-block {
  margin-bottom: 16px;
}

.data-change-block h5 {
  margin: 0 0 8px 0;
  color: #374151;
  font-weight: 600;
}

.course-summary {
  margin-top: 16px;
  padding: 16px;
  background: #f9fafb;
  border-radius: 8px;
}

.course-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 12px;
  margin-top: 12px;
}

.course-info-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.course-info-item label {
  font-weight: 600;
  color: #374151;
  font-size: 0.875rem;
}

.course-info-item span {
  color: #6b7280;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  }
  
  .sub-tab-navigation {
    width: 100%;
    justify-content: center;
  }
}

@media (max-width: 768px) {
  .approval-log-system {
    padding: 16px;
  }
  
  .approval-tabs {
    width: 100%;
    justify-content: center;
  }
  
  .tab-item {
    flex: 1;
    justify-content: center;
    min-width: 120px;
  }
  
  .sub-tab-navigation {
    flex-direction: column;
    align-items: stretch;
  }
  
  .sub-tab-item {
    justify-content: center;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
  }
  
  .filters-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .filters-row > * {
    min-width: auto;
    width: 100%;
  }
  
  .batch-actions {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
  }
  
  .action-buttons {
    justify-content: center;
    min-width: auto;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .course-info-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .approval-log-system {
    padding: 12px;
  }
  
  .tab-item {
    padding: 10px 12px;
    font-size: 0.875rem;
  }
  
  .sub-tab-item {
    padding: 8px 12px;
    font-size: 0.875rem;
  }
  
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .action-buttons {
    gap: 4px;
  }
  
  .action-buttons button {
    font-size: 0.75rem;
    padding: 6px 8px;
  }
}

/* 動畫效果 */
.tab-item, .sub-tab-item {
  transition: all 0.3s ease;
}

.status-badge, .priority-badge {
  transition: transform 0.2s ease;
}

.status-badge:hover, .priority-badge:hover {
  transform: scale(1.05);
}

.batch-actions {
  animation: slideDown 0.3s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 載入狀態 */
.approval-log-system.loading {
  opacity: 0.7;
  pointer-events: none;
}

/* 執行狀態特殊樣式 */
.execution-status:contains("✅") {
  background: #d1fae5;
  color: #065f46;
}

.execution-status:contains("❌") {
  background: #fee2e2;
  color: #991b1b;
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

.expired-tag {
  background: #dc2626;
  color: white;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.7rem;
  margin-left: 8px;
}

/* HTTP狀態碼 */
.status-code {
  padding: 2px 6px;
  border-radius: 4px;
  font-family: monospace;
  font-weight: 600;
}

.status-success {
  background: #d1fae5;
  color: #059669;
}

.status-redirect {
  background: #fef3c7;
  color: #d97706;
}

.status-client-error, .status-server-error {
  background: #fee2e2;
  color: #dc2626;
}

/* 方法徽章 */
.method-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
  font-family: monospace;
}

.method-badge[data-method="GET"] {
  background: #dcfce7;
  color: #16a34a;
}

.method-badge[data-method="POST"] {
  background: #dbeafe;
  color: #2563eb;
}

.method-badge[data-method="PUT"] {
  background: #fed7aa;
  color: #ea580c;
}

.method-badge[data-method="DELETE"] {
  background: #fee2e2;
  color: #dc2626;
}

/* URL 樣式 */
.request-url, .user-agent {
  font-family: monospace;
  font-size: 0.875rem;
  word-break: break-all;
}

/* 目標類型 */
.target-type {
  background: #f3e8ff;
  color: #9333ea;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
}

/* 審批理由 */
.approval-reason {
  background: #f9fafb;
  padding: 8px;
  border-radius: 4px;
  border-left: 4px solid #3b82f6;
  font-style: italic;
}

.tab-bar-row {
  display: flex;
  gap: 24px;
  align-items: flex-start;
  margin-bottom: 32px;
}
</style>