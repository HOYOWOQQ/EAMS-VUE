<template>
  <div class="report-generator">
    <!-- 頁面標題 -->
    <PageTitleBar 
      title="自訂報表匯出系統" 
      subtitle="設計您的專屬報表，選擇欄位、設定篩選條件，然後匯出為多種格式"
    >
      <template #actions>
        <BaseButton 
          variant="ghost" 
          @click="showTemplateModal = true"
        >
          管理模板
        </BaseButton>
        <BaseButton 
          v-if="selectedFields.length > 0" 
          variant="primary" 
          @click="exportReport"
          :loading="exporting"
        >
          匯出報表
        </BaseButton>
      </template>
    </PageTitleBar>

    <!-- Toast 提示 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />

    <!-- 模板選擇區域 -->
    <BaseSection class="template-section">

        <div class="template-header">
          <h3>選擇報表範本</h3>
          <BaseButton 
            size="sm" 
            variant="ghost" 
            @click="saveAsTemplate"
            :disabled="selectedFields.length === 0"
          >
            儲存為範本
          </BaseButton>
        </div>

      
      <div class="template-selector">
        <BaseSelect 
          v-model="selectedTemplateId"
          :options="templateOptions"
          placeholder="建立新報表"
          @update:modelValue="loadTemplate"
        />
        <BaseInput 
          v-model="templateSearch"
          placeholder="搜尋模板..."
          @input="searchTemplates"
          style="max-width: 200px;"
        />
        <BaseSelect 
          v-model="selectedCategory"
          :options="categoryOptions"
          placeholder="所有分類"
          @update:modelValue="filterByCategory"
        />
      </div>
    </BaseSection>

    <!-- 主要內容區域 -->
    <div class="main-content">
      <!-- 左側：欄位選擇 -->
      <BaseSection class="fields-section">
  
          <h3>選擇欄位</h3>
               
        <div class="field-controls">
          <BaseInput 
            v-model="fieldSearch"
            placeholder="搜尋欄位..."
            @input="searchFields"
          />
          <BaseSelect 
            v-model="selectedFieldGroup"
            :options="fieldGroupOptions"
            placeholder="所有群組"
            @update:modelValue="filterFieldsByGroup"
          />
        </div>

        <div class="field-groups">
          <div 
            v-for="group in fieldGroups" 
            :key="group.name"
            class="field-group"
          >
            <h4 class="field-group-title">{{ group.name }}</h4>
            <div class="field-list">
              <div 
                v-for="field in group.fields" 
                :key="field.fieldId"
                class="field-item"
                :class="{ selected: selectedFields.includes(field.fieldId) }"
                @click="toggleField(field.fieldId)"
              >
                <input 
                  type="checkbox" 
                  :checked="selectedFields.includes(field.fieldId)"
                  @change="toggleField(field.fieldId)"
                >
                <div class="field-info">
                  <span class="field-name">{{ field.displayName }}</span>
                  <span class="field-type">{{ field.dataType }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </BaseSection>

      <!-- 右側：已選欄位和篩選 -->
      <BaseSection class="config-section">
        
          <h3>已選欄位</h3>
    
        
        <div class="selected-fields">
          <div v-if="selectedFields.length === 0" class="empty-message">
            請從左側選擇要顯示的欄位
          </div>
          <div v-else class="selected-field-list">
            <div 
              v-for="fieldId in selectedFields" 
              :key="fieldId"
              class="selected-field"
            >
              <span>{{ getFieldDisplayName(fieldId) }}</span>
              <button 
                class="remove-field"
                @click="removeField(fieldId)"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        
                  <h3>篩選條件</h3>
        
        <div class="filter-section">
          <div 
            v-for="(filter, index) in reportFilters" 
            :key="index"
            class="filter-item"
          >
            <BaseSelect 
              v-model="filter.field"
              :options="filterableFieldOptions"
              placeholder="選擇欄位"
            />
            <BaseSelect 
              v-model="filter.operator"
              :options="operatorOptions"
              placeholder="操作符"
            />
            <BaseInput 
              v-if="filter.operator !== 'between'"
              v-model="filter.value"
              placeholder="請輸入值"
            />
            <div v-else class="date-range">
              <BaseInput 
                type="date"
                v-model="filter.startValue"
                placeholder="開始日期"
              />
              <span>至</span>
              <BaseInput 
                type="date"
                v-model="filter.endValue"
                placeholder="結束日期"
              />
            </div>
            <BaseButton 
              variant="danger" 
              size="sm"
              @click="removeFilter(index)"
            >
              刪除
            </BaseButton>
          </div>
          <BaseButton 
            variant="ghost" 
            @click="addFilter"
          >
            + 新增篩選條件
          </BaseButton>
        </div>
      </BaseSection>
    </div>

    <!-- 預覽區域 -->
    <BaseSection class="preview-section">
     
        <div class="preview-header">
          <h3>資料預覽</h3>
          <div class="preview-controls">
            <BaseButton 
              size="sm" 
              @click="refreshPreview"
              :loading="loadingPreview"
            >
              重新整理
            </BaseButton>
            <span class="record-count">預計匯出：{{ totalRecords }} 筆資料</span>
          </div>
        </div>
     
      
      <div v-if="loadingPreview" class="loading-state">
        <div class="spinner"></div>
        <p>正在載入資料...</p>
      </div>
      
      <DataTable 
        v-else
        :columns="previewColumns"
        :rows="previewData"
        :loading="loadingPreview"
        empty-message="請選擇欄位並設定篩選條件"
      />
      
      <Pagination 
        v-if="previewData.length > 0"
        v-model:page="previewPage"
        :page-size="previewPageSize"
        :total="totalRecords"
        @update:page="loadPreview"
      />
    </BaseSection>

    <!-- 匯出控制 -->
    <BaseSection class="export-section">
    
        <h3>匯出設定</h3>
      
      
      <div class="export-controls">
        <div class="format-selection">
          <label>匯出格式：</label>
          <div class="format-options">
            <label v-for="format in exportFormats" :key="format.value" class="format-option">
              <input 
                type="radio" 
                v-model="selectedFormat"
                :value="format.value"
              />
              {{ format.label }}
            </label>
          </div>
        </div>
        
        <div class="export-settings">
          <BaseInput 
            v-model="reportName"
            placeholder="報表名稱"
            style="max-width: 200px;"
          />
          <BaseInput 
            v-if="selectedFormat === 'EXCEL'"
            v-model="sheetName"
            placeholder="工作表名稱"
            style="max-width: 200px;"
          />
        </div>
      </div>
    </BaseSection>

    <!-- 執行歷史 -->
    <BaseSection class="history-section" v-if="executionHistory.length > 0">
     
        <div class="history-header">
          <h3>執行歷史</h3>
          <BaseButton 
            size="sm" 
            variant="ghost"
            @click="loadExecutionHistory"
          >
            重新整理
          </BaseButton>
        </div>
  
      
      <div class="execution-list">
        <div 
          v-for="execution in executionHistory" 
          :key="execution.id"
          class="execution-item"
          :class="execution.status.toLowerCase()"
        >
          <div class="execution-info">
            <div class="execution-name">{{ execution.reportName }}</div>
            <div class="execution-meta">
              <span>{{ formatDate(execution.createdAt) }}</span>
              <span class="execution-status">{{ getStatusText(execution.status) }}</span>
              <span v-if="execution.fileSize">{{ formatFileSize(execution.fileSize) }}</span>
            </div>
          </div>
          <div class="execution-actions">
            <BaseButton 
              v-if="execution.status === 'COMPLETED'"
              size="sm" 
              @click="downloadReport(execution)"
            >
              下載
            </BaseButton>
            <BaseButton 
              v-if="execution.status === 'FAILED'"
              size="sm" 
              variant="danger"
              @click="retryExecution(execution)"
            >
              重試
            </BaseButton>
          </div>
        </div>
      </div>
    </BaseSection>

    <!-- 模板管理模態框 -->
    <BaseModal :open="showTemplateModal" title="模板管理" @close="showTemplateModal = false">
      <div class="template-management">
        <!-- 模板統計 -->
        <div class="template-stats">
          <div class="stat-item">
            <span class="stat-value">{{ templateStats.total }}</span>
            <span class="stat-label">總模板數</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ templateStats.myTemplates }}</span>
            <span class="stat-label">我的模板</span>
          </div>
          <div class="stat-item">
            <span class="stat-value">{{ templateStats.categories }}</span>
            <span class="stat-label">分類數</span>
          </div>
        </div>

        <!-- 模板列表 -->
        <DataTable 
          :columns="templateColumns"
          :rows="allTemplates"
          :loading="loadingTemplates"
        >
          <template #actions="{ row }">
            <BaseButton 
              size="sm" 
              @click="editTemplate(row)"
            >
              編輯
            </BaseButton>
            <BaseButton 
              size="sm" 
              variant="danger"
              @click="deleteTemplate(row.id)"
            >
              刪除
            </BaseButton>
          </template>
        </DataTable>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="showTemplateModal = false">關閉</BaseButton>
        <BaseButton @click="createNewTemplate">新增模板</BaseButton>
      </template>
    </BaseModal>

    <!-- 自訂查詢模態框 -->
    <BaseModal :open="showCustomQuery" title="自訂查詢" @close="showCustomQuery = false">
      <div class="custom-query">
        <div class="query-tabs">
          <button 
            class="tab-button"
            :class="{ active: queryTab === 'basic' }"
            @click="queryTab = 'basic'"
          >
            基本查詢
          </button>
          <button 
            class="tab-button"
            :class="{ active: queryTab === 'advanced' }"
            @click="queryTab = 'advanced'"
          >
            進階查詢
          </button>
        </div>

        <div v-if="queryTab === 'basic'" class="basic-query">
          <div class="query-builder">
            <BaseInput 
              v-model="customSql"
              placeholder="SELECT * FROM table WHERE..."
              style="height: 120px;"
            />
          </div>
        </div>

        <div v-if="queryTab === 'advanced'" class="advanced-query">
          <div class="query-options">
            <label>
              <input type="checkbox" v-model="queryOptions.paging" />
              分頁查詢
            </label>
            <label>
              <input type="checkbox" v-model="queryOptions.count" />
              統計數量
            </label>
            <label>
              <input type="checkbox" v-model="queryOptions.namedParams" />
              命名參數
            </label>
          </div>
          
          <div class="query-params">
            <label>參數設定：</label>
            <textarea 
              v-model="queryParams"
              placeholder='{"param1": "value1"}'
              class="params-editor"
            ></textarea>
          </div>
        </div>
      </div>
      
      <template #footer>
        <BaseButton variant="ghost" @click="showCustomQuery = false">取消</BaseButton>
        <BaseButton @click="executeCustomQuery" :loading="executingQuery">執行查詢</BaseButton>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { API_BASE_URL } from '@/config/api'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Pagination from '@/components/base/Pagination.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
import BaseSection from '@/components/base/BaseSection.vue'

// 響應式數據
const templates = ref([])
const allTemplates = ref([])
const availableFields = ref([])
const fieldGroups = ref([])
const executionHistory = ref([])
const previewData = ref([])
const selectedFields = ref([])
const selectedTemplateId = ref('')
const selectedCategory = ref('')
const selectedFieldGroup = ref('')
const templateSearch = ref('')
const fieldSearch = ref('')
const reportFilters = ref([])
const selectedFormat = ref('EXCEL')
const reportName = ref('')
const sheetName = ref('Sheet1')
const customSql = ref('')
const queryParams = ref('{}')
const queryTab = ref('basic')
const queryOptions = ref({
  paging: false,
  count: false,
  namedParams: false
})

// UI 狀態
const showTemplateModal = ref(false)
const showCustomQuery = ref(false)
const exporting = ref(false)
const executingQuery = ref(false)
const loadingPreview = ref(false)
const loadingTemplates = ref(false)

// 預覽和分頁
const previewPage = ref(1)
const previewPageSize = ref(10)
const totalRecords = ref(0)

// Toast 訊息
const toastMessages = ref([])
let toastId = 0

// ✅ 添加防重複請求機制
const activeRequests = new Map()
const loadingStates = ref({
  templates: false,
  fields: false,
  history: false,
  statistics: false
})

// ✅ 防抖動定時器
let loadPreviewTimer: NodeJS.Timeout | null = null

// API 請求函數 - 添加防重複機制
const apiRequest = async (url: string, options: any = {}) => {
  // ✅ 建立請求唯一標識
  const requestKey = `${options.method || 'GET'}_${url}_${JSON.stringify(options.body || {})}`
  
  // ✅ 如果相同請求正在進行中，直接返回 Promise
  if (activeRequests.has(requestKey)) {
    console.log('防止重複請求:', url)
    return activeRequests.get(requestKey)
  }
  
  try {
    const token = localStorage.getItem('jwtToken')
    const fullUrl = `${API_BASE_URL}${url}`
    
    console.log('API 請求:', fullUrl, options.method || 'GET')
    
    // ✅ 記錄進行中的請求
    const requestPromise = fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    }).then(response => {
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      return response.json()
    })
    
    activeRequests.set(requestKey, requestPromise)
    
    const result = await requestPromise
    return result
    
  } catch (error) {
    console.error('API 請求失敗:', error)
    throw error
  } finally {
    // ✅ 請求完成後移除記錄
    activeRequests.delete(requestKey)
  }
}

// Toast 功能
const showToast = (text: string, type: string = 'info') => {
  const id = ++toastId
  toastMessages.value.push({ id, text, type })
  setTimeout(() => removeToast(id), 5000)
}

const removeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) toastMessages.value.splice(index, 1)
}

// 計算屬性
const templateOptions = computed(() => {
  return templates.value.map(t => ({
    label: t.templateName,
    value: t.id.toString()
  }))
})

const categoryOptions = computed(() => {
  const categories = [...new Set(templates.value.map(t => t.category))]
  return [
    { label: '所有分類', value: '' },
    ...categories.map(cat => ({ label: cat, value: cat }))
  ]
})

const fieldGroupOptions = computed(() => {
  const groups = [...new Set(availableFields.value.map(f => f.fieldGroup))]
  return [
    { label: '所有群組', value: '' },
    ...groups.map(group => ({ label: group, value: group }))
  ]
})

const filterableFieldOptions = computed(() => {
  return availableFields.value
    .filter(f => f.isFilterable)
    .map(f => ({ label: f.displayName, value: f.fieldId }))
})

const previewColumns = computed(() => {
  return selectedFields.value.map(fieldId => {
    const field = availableFields.value.find(f => f.fieldId === fieldId)
    return {
      key: fieldId,
      label: field?.displayName || fieldId
    }
  })
})

const templateStats = computed(() => ({
  total: allTemplates.value.length,
  myTemplates: allTemplates.value.filter(t => t.createdBy === 'currentUser').length,
  categories: new Set(allTemplates.value.map(t => t.category)).size
}))

// 常數定義
const operatorOptions = [
  { label: '等於', value: 'eq' },
  { label: '不等於', value: 'ne' },
  { label: '包含', value: 'like' },
  { label: '大於', value: 'gt' },
  { label: '小於', value: 'lt' },
  { label: '大於等於', value: 'ge' },
  { label: '小於等於', value: 'le' },
  { label: '介於', value: 'between' }
]

const exportFormats = [
  { label: 'Excel (.xlsx)', value: 'EXCEL' },
  { label: 'CSV (.csv)', value: 'CSV' },
  { label: 'PDF (.pdf)', value: 'PDF' },
  { label: 'JSON (.json)', value: 'JSON' }
]

const templateColumns = [
  { key: 'templateName', label: '模板名稱' },
  { key: 'category', label: '分類' },
  { key: 'createdBy', label: '建立者' },
  { key: 'updatedAt', label: '更新時間' },
  { key: 'actions', label: '操作' }
]

// ✅ 修復載入函數，添加防重複機制
const loadTemplates = async () => {
  if (loadingStates.value.templates) {
    console.log('模板載入中，跳過重複請求')
    return
  }
  
  loadingStates.value.templates = true
  try {
    const data = await apiRequest('/api/report/templates')
    templates.value = data
    
    const userId = 1
    const userRole = 'admin'
    const accessibleData = await apiRequest(`/api/report/templates/accessible?userId=${userId}&userRole=${userRole}`)
    allTemplates.value = accessibleData
    
    console.log('模板載入完成')
  } catch (error) {
    console.error('載入模板失敗:', error)
  } finally {
    loadingStates.value.templates = false
  }
}

const loadFields = async () => {
  if (loadingStates.value.fields) {
    console.log('欄位載入中，跳過重複請求')
    return
  }
  
  loadingStates.value.fields = true
  try {
    const data = await apiRequest('/api/report/fields')
    availableFields.value = data
    
    const groups = {}
    data.forEach(field => {
      const groupName = field.fieldGroup || '其他'
      if (!groups[groupName]) {
        groups[groupName] = { name: groupName, fields: [] }
      }
      groups[groupName].fields.push(field)
    })
    fieldGroups.value = Object.values(groups)
    
    const groupStats = await apiRequest('/api/report/fields/stats/group')
    console.log('欄位群組統計:', groupStats)
    
    console.log('欄位載入完成')
  } catch (error) {
    console.error('載入欄位失敗:', error)
  } finally {
    loadingStates.value.fields = false
  }
}

const loadExecutionHistory = async () => {
  if (loadingStates.value.history) {
    console.log('歷史載入中，跳過重複請求')
    return
  }
  
  loadingStates.value.history = true
  try {
    const userId = 1
    const recent = await apiRequest(`/api/report/executions/user/${userId}/recent`)
    executionHistory.value = recent
    
    const statusStats = await apiRequest('/api/report/executions/stats/status?startDate=2024-01-01T00:00:00')
    console.log('執行狀態統計:', statusStats)
    
    const formatStats = await apiRequest('/api/report/executions/stats/format?startDate=2024-01-01T00:00:00')
    console.log('匯出格式統計:', formatStats)
    
    console.log('執行歷史載入完成')
  } catch (error) {
    console.error('載入執行歷史失敗:', error)
  } finally {
    loadingStates.value.history = false
  }
}

// ✅ 修復預覽功能，添加防抖動
const loadPreview = () => {
  // ✅ 清除之前的定時器
  if (loadPreviewTimer) {
    clearTimeout(loadPreviewTimer)
  }
  
  // ✅ 防抖動延遲
  loadPreviewTimer = setTimeout(async () => {
    await loadPreviewData()
  }, 300) // 300ms 防抖動
}

const loadPreviewData = async () => {
  if (selectedFields.value.length === 0) {
    previewData.value = []
    totalRecords.value = 0
    return
  }
  
  // ✅ 避免重複載入
  if (loadingPreview.value) {
    console.log('預覽載入中，跳過重複請求')
    return
  }
  
  loadingPreview.value = true
  try {
    const fieldMappings = selectedFields.value.map(fieldId => {
      const field = availableFields.value.find(f => f.fieldId === fieldId)
      if (!field) {
        throw new Error(`找不到欄位定義: ${fieldId}`)
      }
      return field
    })
    
    const uniqueJoins = [...new Set(fieldMappings.map(f => f.joinPath))]
    const maxJoinPath = uniqueJoins.reduce((max, current) => {
      return current.length > max.length ? current : max
    }, 'm')
    
    const selectParts = fieldMappings.map(field => {
      const tableAlias = extractTableAlias(field.joinPath, field.sourceTable)
      return `${tableAlias}.${field.sourceColumn} as ${field.fieldId}`
    })
    
    let sql = `SELECT ${selectParts.join(', ')} FROM member m ${maxJoinPath.substring(1)}`
    sql += ' WHERE m.status = 1'
    const params = []
    
    if (reportFilters.value.length > 0) {
      const whereClause = reportFilters.value
        .filter(f => f.field && f.operator && (f.value || f.operator === 'between'))
        .map(f => {
          const fieldMapping = fieldMappings.find(fm => fm.fieldId === f.field)
          if (!fieldMapping) return null
          
          const tableAlias = extractTableAlias(fieldMapping.joinPath, fieldMapping.sourceTable)
          const columnName = fieldMapping.sourceColumn
          
          if (f.operator === 'between') {
            params.push(f.startValue, f.endValue)
            return `${tableAlias}.${columnName} BETWEEN ? AND ?`
          } else if (f.operator === 'like') {
            params.push(`%${f.value}%`)
            return `${tableAlias}.${columnName} LIKE ?`
          } else {
            params.push(f.value)
            const opMap = { 'eq': '=', 'ne': '!=', 'gt': '>', 'lt': '<', 'ge': '>=', 'le': '<=' }
            return `${tableAlias}.${columnName} ${opMap[f.operator]} ?`
          }
        })
        .filter(clause => clause !== null)
      
      if (whereClause.length > 0) {
        sql += ` AND ${whereClause.join(' AND ')}`
      }
    }
    
    console.log('執行查詢:', sql, params)
    
    const queryData = { sql: sql, parameters: params }
    console.log('查詢參數:', queryData)
    
    const result = await apiRequest('/api/report/custom/query', {
      method: 'POST',
      body: JSON.stringify(queryData)
    })
    
    if (Array.isArray(result) && result.length > 0) {
      previewData.value = result.map(row => {
        const mappedRow = {}
        selectedFields.value.forEach((fieldId, index) => {
          mappedRow[fieldId] = row[index]
        })
        return mappedRow
      })
    } else {
      previewData.value = []
    }
    
    let countSql = sql.replace(/SELECT .+ FROM/, 'SELECT COUNT(*) FROM')
    const countData = { sql: countSql, parameters: params }
    
    const countResult = await apiRequest('/api/report/custom/query/single', {
      method: 'POST',
      body: JSON.stringify(countData)
    })
    
    totalRecords.value =  previewData.value.length
    
    console.log('預覽載入完成:', previewData.value.length, '筆資料')
    
  } catch (error) {
    previewData.value = []
    totalRecords.value = 0
    console.error('載入預覽失敗:', error)
    showToast(`載入預覽失敗: ${error.message}`, 'error')
  } finally {
    loadingPreview.value = false
  }
}

// 模板操作
const loadTemplate = async (templateId: string) => {
  if (!templateId) {
    selectedFields.value = []
    reportFilters.value = []
    return
  }
  
  try {
    const template = await apiRequest(`/api/report/templates/${templateId}`)
    
    if (template.columnsConfig) {
      const columns = JSON.parse(template.columnsConfig)
      selectedFields.value = columns.map(col => col.fieldId)
    }
    
    if (template.filtersConfig) {
      const filters = JSON.parse(template.filtersConfig)
      reportFilters.value = filters.map(filter => ({
        field: filter.fieldId,
        operator: 'eq',
        value: '',
        startValue: '',
        endValue: ''
      }))
    }
    
    reportName.value = `${template.templateName}_${formatDate(new Date(), 'YYYYMMDD')}`
    
    const executions = await apiRequest(`/api/report/executions/template/${templateId}`)
    console.log('模板執行記錄:', executions)
    
  } catch (error) {
    console.error('載入模板失敗:', error)
  }
}

const saveAsTemplate = async () => {
  if (selectedFields.value.length === 0) {
    showToast('請先選擇欄位', 'error')
    return
  }
  
  const templateName = prompt('請輸入模板名稱:')
  if (!templateName) return
  
  try {
    const columnsConfig = selectedFields.value.map(fieldId => {
      const field = availableFields.value.find(f => f.fieldId === fieldId)
      return {
        fieldId: fieldId,
        displayName: field?.displayName || fieldId,
        width: 120
      }
    })
    
    const filtersConfig = reportFilters.value.map(filter => ({
      fieldId: filter.field,
      displayName: getFieldDisplayName(filter.field),
      type: 'select'
    }))
    
    const templateData = {
      templateName: templateName,
      category: '自訂',
      description: '使用者自訂模板',
      baseQuery: '',
      columnsConfig: JSON.stringify(columnsConfig),
      filtersConfig: JSON.stringify(filtersConfig),
      createdBy: 1,
      isPublic: false
    }
    
    await apiRequest('/api/report/templates', {
      method: 'POST',
      body: JSON.stringify(templateData)
    })
    
    showToast('模板儲存成功', 'success')
    loadTemplates()
  } catch (error) {
    showToast('模板儲存失敗', 'error')
  }
}

// 欄位操作
const toggleField = (fieldId: string) => {
  const index = selectedFields.value.indexOf(fieldId)
  if (index > -1) {
    selectedFields.value.splice(index, 1)
  } else {
    selectedFields.value.push(fieldId)
  }
  
  // ✅ 使用防抖動版本
  if (selectedFields.value.length > 0) {
    loadPreview()
  }
}

const removeField = (fieldId: string) => {
  const index = selectedFields.value.indexOf(fieldId)
  if (index > -1) {
    selectedFields.value.splice(index, 1)
    if (selectedFields.value.length > 0) {
      loadPreview()
    }
  }
}

const getFieldDisplayName = (fieldId: string) => {
  const field = availableFields.value.find(f => f.fieldId === fieldId)
  return field?.displayName || fieldId
}

// 篩選操作
const addFilter = () => {
  reportFilters.value.push({
    field: '',
    operator: 'eq',
    value: '',
    startValue: '',
    endValue: ''
  })
}

const removeFilter = (index: number) => {
  reportFilters.value.splice(index, 1)
  if (selectedFields.value.length > 0) {
    loadPreview()
  }
}

// 搜尋和篩選
const searchTemplates = async () => {
  if (!templateSearch.value.trim()) {
    loadTemplates()
    return
  }
  
  try {
    const data = await apiRequest(`/api/report/templates/search?name=${encodeURIComponent(templateSearch.value)}`)
    templates.value = data
  } catch (error) {
    console.error('搜尋模板失敗:', error)
  }
}

const filterByCategory = async () => {
  if (!selectedCategory.value) {
    loadTemplates()
    return
  }
  
  try {
    const data = await apiRequest(`/api/report/templates/category/${encodeURIComponent(selectedCategory.value)}`)
    templates.value = data
  } catch (error) {
    console.error('篩選分類失敗:', error)
  }
}

const searchFields = async () => {
  if (!fieldSearch.value.trim()) {
    loadFields()
    return
  }
  
  try {
    const data = await apiRequest(`/api/report/fields/search?displayName=${encodeURIComponent(fieldSearch.value)}`)
    availableFields.value = data
    
    const groups = {}
    data.forEach(field => {
      const groupName = field.fieldGroup || '其他'
      if (!groups[groupName]) {
        groups[groupName] = { name: groupName, fields: [] }
      }
      groups[groupName].fields.push(field)
    })
    fieldGroups.value = Object.values(groups)
  } catch (error) {
    console.error('搜尋欄位失敗:', error)
  }
}

const filterFieldsByGroup = async () => {
  if (!selectedFieldGroup.value) {
    loadFields()
    return
  }
  
  try {
    const data = await apiRequest(`/api/report/fields/group/${encodeURIComponent(selectedFieldGroup.value)}`)
    availableFields.value = data
    
    const groups = {}
    data.forEach(field => {
      const groupName = field.fieldGroup || '其他'
      if (!groups[groupName]) {
        groups[groupName] = { name: groupName, fields: [] }
      }
      groups[groupName].fields.push(field)
    })
    fieldGroups.value = Object.values(groups)
  } catch (error) {
    console.error('篩選欄位群組失敗:', error)
  }
}

// 輔助函數
const extractTableAlias = (joinPath, sourceTable) => {
  const aliasMap = {
    'member': 'm',
    'student': 's',
    'course': 'c', 
    'exam_result': 'er',
    'exam_paper': 'ep',
    'attendance': 'att',
    'course_schedule': 'cs',
    'payment_notice': 'pn',
    'payment_item': 'pi',
    'subject': 'sub'
  }
  
  return aliasMap[sourceTable] || 'm'
}

const refreshPreview = () => {
  loadPreview()
}

// 匯出功能
const exportReport = async () => {
  if (selectedFields.value.length === 0) {
    showToast('請先選擇欄位', 'error')
    return
  }
  
  exporting.value = true
  try {
    const executionData = {
      templateId: selectedTemplateId.value ? parseInt(selectedTemplateId.value) : null,
      reportName: reportName.value || `自訂報表_${formatDate(new Date(), 'YYYYMMDD')}`,
      exportFormat: selectedFormat.value,
      selectedFields: selectedFields.value,
      filters: reportFilters.value,
      parameters: {
        sheetName: sheetName.value
      }
    }
    
    const execution = await apiRequest('/api/report/executions', {
      method: 'POST',
      body: JSON.stringify(executionData)
    })
    
    showToast('報表執行中，請稍候...', 'info')
    
    setTimeout(async () => {
      try {
        await apiRequest(`/api/report/executions/${execution.id}/status?status=COMPLETED`, {
          method: 'PUT'
        })
        
        showToast('報表生成完成！', 'success')
        loadExecutionHistory()
      } catch (error) {
        await apiRequest(`/api/report/executions/${execution.id}/status?status=FAILED&errorMessage=${encodeURIComponent('生成失敗')}`, {
          method: 'PUT'
        })
        showToast('報表生成失敗', 'error')
      }
    }, 3000)
    
  } catch (error) {
    showToast('執行失敗', 'error')
  } finally {
    exporting.value = false
  }
}

// 下載功能
const downloadReport = async (execution) => {
  try {
    await apiRequest(`/api/report/executions/${execution.id}/download`, {
      method: 'POST'
    })
    
    const downloadUrl = `${API_BASE_URL}/api/report/files/${execution.id}`
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = execution.fileName || execution.reportName
    link.click()
    
    showToast('下載開始', 'success')
  } catch (error) {
    showToast('下載失敗', 'error')
  }
}

const retryExecution = async (execution) => {
  try {
    const newExecution = await apiRequest('/api/report/executions', {
      method: 'POST',
      body: JSON.stringify({
        templateId: execution.templateId,
        reportName: `${execution.reportName}_重試`,
        exportFormat: execution.exportFormat,
        selectedFields: execution.selectedFields,
        filters: execution.filters
      })
    })
    
    showToast('重新執行中...', 'info')
    loadExecutionHistory()
  } catch (error) {
    showToast('重試失敗', 'error')
  }
}

// 自訂查詢
const executeCustomQuery = async () => {
  if (!customSql.value.trim()) {
    showToast('請輸入 SQL 查詢', 'error')
    return
  }
  
  executingQuery.value = true
  try {
    let params = {}
    if (queryParams.value.trim()) {
      params = JSON.parse(queryParams.value)
    }
    
    const result = await apiRequest('/api/report/custom/query', {
      method: 'POST',
      body: JSON.stringify({
        sql: customSql.value,
        parameters: Object.values(params)
      })
    })
    
    showToast('查詢執行成功', 'success')
    showCustomQuery.value = false
    
    console.log('查詢結果:', result)
    
  } catch (error) {
    showToast('查詢執行失敗', 'error')
  } finally {
    executingQuery.value = false
  }
}

// 模板管理
const editTemplate = (template) => {
  selectedTemplateId.value = template.id.toString()
  loadTemplate(template.id.toString())
  showTemplateModal.value = false
}

const deleteTemplate = async (templateId: number) => {
  if (!confirm('確定要刪除此模板嗎？')) return
  
  try {
    await apiRequest(`/api/report/templates/${templateId}`, {
      method: 'DELETE'
    })
    
    showToast('模板刪除成功', 'success')
    loadTemplates()
  } catch (error) {
    showToast('模板刪除失敗', 'error')
  }
}

const createNewTemplate = () => {
  selectedTemplateId.value = ''
  selectedFields.value = []
  reportFilters.value = []
  showTemplateModal.value = false
}

// ✅ 修復載入統計，添加防重複
const loadStatistics = async () => {
  if (loadingStates.value.statistics) {
    console.log('統計載入中，跳過重複請求')
    return
  }
  
  loadingStates.value.statistics = true
  try {
    const popularTemplates = await apiRequest('/api/report/executions/stats/popular?startDate=2024-01-01T00:00:00')
    console.log('熱門模板:', popularTemplates)
    
    const largeFiles = await apiRequest('/api/report/executions/large-files?sizeThreshold=10485760&startDate=2024-01-01T00:00:00')
    console.log('大檔案記錄:', largeFiles)
    
    const expiredFiles = await apiRequest('/api/report/executions/expired')
    console.log('過期檔案:', expiredFiles)
    
    const categoryStats = await apiRequest('/api/report/templates/stats/category')
    console.log('模板分類統計:', categoryStats)
    
    console.log('統計載入完成')
  } catch (error) {
    console.error('載入統計失敗:', error)
  } finally {
    loadingStates.value.statistics = false
  }
}

// 工具函數
const formatDate = (date: string | Date, format: string = 'YYYY/MM/DD HH:mm') => {
  const d = new Date(date)
  if (format === 'YYYYMMDD') {
    return d.getFullYear() + 
           String(d.getMonth() + 1).padStart(2, '0') + 
           String(d.getDate()).padStart(2, '0')
  }
  return d.toLocaleString('zh-TW')
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const getStatusText = (status: string) => {
  const statusMap = {
    'PENDING': '等待中',
    'RUNNING': '執行中', 
    'COMPLETED': '已完成',
    'FAILED': '失敗',
    'CANCELLED': '已取消'
  }
  return statusMap[status] || status
}

// ✅ 修復監聽器，移除 nextTick 和深度監聽
watch(selectedFields, () => {
  if (selectedFields.value.length > 0) {
    loadPreview() // 使用防抖動版本
  } else {
    previewData.value = []
    totalRecords.value = 0
  }
})

watch(reportFilters, () => {
  if (selectedFields.value.length > 0) {
    loadPreview() // 使用防抖動版本
  }
})

// ✅ 修復組件掛載，添加初始化控制
const initialized = ref(false)

onMounted(async () => {
  if (initialized.value) {
    console.log('已初始化，跳過重複載入')
    return
  }
  
  console.log('報表生成器初始化中...')
  
  try {
    // ✅ 依序載入，避免並發衝突
    await loadTemplates()
    await loadFields()
    await loadExecutionHistory()
    await loadStatistics()
    
    initialized.value = true
    console.log('報表生成器初始化完成')
    
  } catch (error) {
    console.error('初始化失敗:', error)
    showToast('初始化失敗，請重新整理頁面', 'error')
  }
})
</script>

<style scoped>
.report-generator {
  padding: 20px;
  max-width: 1400px;
  margin: 0 auto;
}

/* 模板選擇區域 */
.template-section {
  margin-bottom: 20px;
}

.template-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.template-selector {
  display: flex;
  gap: 16px;
  align-items: center;
  flex-wrap: wrap;
}

/* 主要內容區域 */
.main-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

/* 欄位選擇 */
.fields-section {
  max-height: 600px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.field-controls {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.field-groups {
  flex: 1;
  overflow-y: auto;
}

.field-group {
  margin-bottom: 20px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.field-group-title {
  background: #f9fafb;
  padding: 12px 16px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #374151;
  border-bottom: 1px solid #e5e7eb;
}

.field-list {
  max-height: 200px;
  overflow-y: auto;
}

.field-item {
  padding: 12px 16px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  transition: background-color 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.field-item:hover {
  background-color: #f8fafc;
}

.field-item.selected {
  background-color: #eff6ff;
  color: #1976d2;
}

.field-item:last-child {
  border-bottom: none;
}

.field-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.field-name {
  font-weight: 500;
  color: #1f2937;
}

.field-type {
  font-size: 12px;
  color: #6b7280;
  background: #f3f4f6;
  padding: 2px 6px;
  border-radius: 4px;
  width: fit-content;
}

/* 配置區域 */
.config-section {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.selected-fields {
  min-height: 120px;
  border: 2px dashed #d1d5db;
  border-radius: 8px;
  padding: 16px;
}

.empty-message {
  color: #9ca3af;
  text-align: center;
  font-style: italic;
}

.selected-field-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.selected-field {
  background: #dcfce7;
  border: 1px solid #16a34a;
  border-radius: 6px;
  padding: 6px 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
}

.remove-field {
  background: #ef4444;
  color: white;
  border: none;
  border-radius: 50%;
  width: 20px;
  height: 20px;
  cursor: pointer;
  font-size: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 篩選區域 */
.filter-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.filter-item {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr auto;
  gap: 8px;
  align-items: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: 6px;
}

.date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 預覽區域 */
.preview-section {
  grid-column: 1 / -1;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.preview-controls {
  display: flex;
  gap: 16px;
  align-items: center;
}

.record-count {
  color: #6b7280;
  font-size: 14px;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #6b7280;
}

.spinner {
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3b82f6;
  border-radius: 50%;
  width: 40px;
  height: 40px;
  animation: spin 1s linear infinite;
  margin-bottom: 16px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 匯出區域 */
.export-section {
  grid-column: 1 / -1;
}

.export-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
}

.format-selection {
  display: flex;
  align-items: center;
  gap: 16px;
}

.format-options {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.format-option {
  display: flex;
  align-items: center;
  gap: 6px;
}

.export-settings {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* 執行歷史 */
.history-section {
  grid-column: 1 / -1;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.execution-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.execution-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  border-left: 4px solid #6b7280;
}

.execution-item.completed {
  border-left-color: #22c55e;
}

.execution-item.running {
  border-left-color: #3b82f6;
}

.execution-item.failed {
  border-left-color: #ef4444;
}

.execution-info {
  flex: 1;
}

.execution-name {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
}

.execution-meta {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: #6b7280;
}

.execution-status {
  padding: 2px 6px;
  border-radius: 4px;
  background: #f3f4f6;
}

.execution-actions {
  display: flex;
  gap: 8px;
}

/* 模態框內容 */
.template-management {
  min-width: 800px;
}

.template-stats {
  display: flex;
  gap: 24px;
  margin-bottom: 24px;
  padding: 20px;
  background: #f8fafc;
  border-radius: 8px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #1f2937;
}

.stat-label {
  font-size: 12px;
  color: #6b7280;
}

/* 自訂查詢 */
.custom-query {
  min-width: 600px;
}

.query-tabs {
  display: flex;
  margin-bottom: 20px;
  border-bottom: 1px solid #e5e7eb;
}

.tab-button {
  padding: 12px 24px;
  border: none;
  background: none;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}

.tab-button.active {
  border-bottom-color: #3b82f6;
  color: #3b82f6;
  font-weight: 500;
}

.query-options {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.query-options label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.params-editor {
  width: 100%;
  min-height: 100px;
  padding: 12px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-family: 'Courier New', monospace;
  font-size: 14px;
  resize: vertical;
}

/* 響應式設計 */
@media (max-width: 1200px) {
  .main-content {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .export-controls {
    flex-direction: column;
    align-items: stretch;
  }
  
  .template-selector {
    flex-direction: column;
    align-items: stretch;
  }
}

@media (max-width: 768px) {
  .report-generator {
    padding: 16px;
  }
  
  .filter-item {
    grid-template-columns: 1fr;
    gap: 8px;
  }
  
  .field-controls {
    flex-direction: column;
  }
  
  .template-management {
    min-width: auto;
  }
  
  .custom-query {
    min-width: auto;
  }
  
  .template-stats {
    flex-direction: column;
    gap: 12px;
  }
  
  .stat-item {
    flex-direction: row;
    justify-content: space-between;
  }
}
</style>