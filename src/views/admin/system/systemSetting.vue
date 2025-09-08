<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { API_BASE_URL } from '@/config/api' // ✅ 新增導入
import StatCard from '@/components/UI/StatCard.vue'
import DataTable from '@/components/base/DataTable.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'

// 資料狀態
const loading = ref(false)
const saving = ref(false)
const showEditModal = ref(false)
const showEditConfigModal = ref(false)
const selectedCategory = ref('all')

// Toast 訊息
const toastMessages = ref<Array<{ id: number, text: string, type?: string }>>([])
let toastId = 0

// 所有配置資料
const allConfigs = ref<Record<string, any>>({})
const settingsData = ref<Array<Record<string, any>>>([])

// 配置分類
const categoryTabs = [
  { label: '全部分類', value: 'all', icon: '📋' },
  { label: '系統設定', value: 'system', icon: '⚙️' },
  { label: '功能開關', value: 'features', icon: '🔧' },
  { label: '安全設定', value: 'security', icon: '🔒' },
  { label: '郵件設定', value: 'email', icon: '📧' },
  { label: '其餘設定', value: 'others', icon: '📝' }  // ⭐ 新增其餘設定
]

// 編輯中的配置
const editingConfig = ref<{
  id: number
  category: string
  key: string
  value: string
  description: string
  dataType: string
} | null>(null)

// 系統基本設定表單（僅用於系統分類的快速編輯）
const formData = reactive({
  systemName: '',
  systemVersion: '',
  sessionTimeout: 30,
  timezone: 'Asia/Taipei',
  dateFormat: 'YYYY-MM-DD',
  language: 'zh-TW'
})

// 原始資料備份（用於重置）
const originalData = reactive({ ...formData })

// 表單驗證錯誤
const formErrors = reactive({
  systemName: '',
  systemVersion: '',
  sessionTimeout: '',
  timezone: '',
  dateFormat: '',
  language: ''
})

// 下拉選項
const timezoneOptions = [
  { label: '台北時區 (Asia/Taipei)', value: 'Asia/Taipei' },
  { label: '上海時區 (Asia/Shanghai)', value: 'Asia/Shanghai' },
  { label: '東京時區 (Asia/Tokyo)', value: 'Asia/Tokyo' },
  { label: '首爾時區 (Asia/Seoul)', value: 'Asia/Seoul' },
  { label: 'UTC 時區', value: 'UTC' }
]

const dateFormatOptions = [
  { label: 'YYYY-MM-DD (2025-01-15)', value: 'YYYY-MM-DD' },
  { label: 'DD/MM/YYYY (15/01/2025)', value: 'DD/MM/YYYY' },
  { label: 'MM/DD/YYYY (01/15/2025)', value: 'MM/DD/YYYY' },
  { label: 'YYYY年MM月DD日', value: 'YYYY年MM月DD日' }
]

const languageOptions = [
  { label: '繁體中文', value: 'zh-TW' },
  { label: '簡體中文', value: 'zh-CN' },
  { label: 'English', value: 'en-US' },
  { label: '日本語', value: 'ja-JP' }
]

// 設定資料表格
const tableColumns = [
  { key: 'id', label: 'ID' },
  { key: 'category', label: '分類' },
  { key: 'configKey', label: '設定項目' },
  { key: 'configValue', label: '目前值' },
  { key: 'dataType', label: '資料類型' },
  { key: 'description', label: '說明' },
  { key: 'updatedAt', label: '更新時間' },
  { key: 'actions', label: '操作' }
]

// 統計資訊
const stats = computed(() => {
  const systemConfigs = settingsData.value.filter(item => item.category === 'system').length
  const featureConfigs = settingsData.value.filter(item => item.category === 'features').length
  const securityConfigs = settingsData.value.filter(item => item.category === 'security').length
  const emailConfigs = settingsData.value.filter(item => item.category === 'email').length
  const otherConfigs = settingsData.value.filter(item => 
    !['system', 'features', 'security', 'email'].includes(item.category)
  ).length  // ⭐ 計算其餘設定數量
  
  return [
    { value: settingsData.value.length, label: '總配置項目', color: 'blue' },
    { value: systemConfigs, label: '系統設定', color: 'green' },
    { value: featureConfigs, label: '功能開關', color: 'purple' },
    { value: securityConfigs + emailConfigs, label: '安全與郵件', color: 'yellow' },
    { value: otherConfigs, label: '其餘設定', color: 'gray' }  // ⭐ 新增其餘設定統計
  ]
})

// 過濾後的資料
const filteredSettings = computed(() => {
  if (selectedCategory.value === 'all') {
    return settingsData.value
  }
  
  // ⭐ 處理其餘設定的特殊邏輯
  if (selectedCategory.value === 'others') {
    return settingsData.value.filter(item => 
      !['system', 'features', 'security', 'email'].includes(item.category)
    )
  }
  
  return settingsData.value.filter(item => item.category === selectedCategory.value)
})

// API 呼叫函數
const fetchAllSettings = async () => {
  loading.value = true
  try {
    // ✅ 改這裡：使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/system-config/list`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error('Failed to fetch all settings')
    }
    
    const data = await response.json()
    settingsData.value = data.map(item => ({
      id: item.id,
      category: item.configCategory,
      configKey: item.configKey,
      configValue: item.configValue,
      description: item.description,
      updatedAt: item.updatedAt,
      dataType: item.dataType,
      sortOrder: item.sortOrder
    }))
    
    // 載入系統分類的設定到表單
    await loadSystemConfigs()
    
  } catch (error) {
    console.error('Error fetching all settings:', error)
    showToast('載入設定失敗', 'error')
  } finally {
    loading.value = false
  }
}

// 載入系統配置到表單
const loadSystemConfigs = async () => {
  try {
    // ✅ 改這裡：使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/system-config/category/system`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error('Failed to fetch system settings')
    }
    
    const configs = await response.json()
    allConfigs.value = configs
    
    // 將配置資料對應到表單
    formData.systemName = configs.name || ''
    formData.systemVersion = configs.version || ''
    formData.sessionTimeout = configs.session_timeout || 30
    formData.timezone = configs.timezone || 'Asia/Taipei'
    formData.dateFormat = configs.date_format || 'YYYY-MM-DD'
    formData.language = configs.language || 'zh-TW'
    
    Object.assign(originalData, formData)
    
  } catch (error) {
    console.error('Error loading system configs:', error)
  }
}

// 表單驗證
const validateForm = () => {
  let isValid = true
  
  // 重置錯誤訊息
  Object.keys(formErrors).forEach(key => {
    formErrors[key] = ''
  })
  
  // 驗證系統名稱
  if (!formData.systemName.trim()) {
    formErrors.systemName = '系統名稱不能為空'
    isValid = false
  } else if (formData.systemName.length > 100) {
    formErrors.systemName = '系統名稱不能超過100個字元'
    isValid = false
  }
  
  // 驗證系統版本
  if (!formData.systemVersion.trim()) {
    formErrors.systemVersion = '系統版本不能為空'
    isValid = false
  }
  
  // 驗證逾時時間
  if (!formData.sessionTimeout || formData.sessionTimeout < 5 || formData.sessionTimeout > 1440) {
    formErrors.sessionTimeout = '逾時時間必須在5-1440分鐘之間'
    isValid = false
  }
  
  return isValid
}

// 儲存設定
const saveSettings = async () => {
  if (!validateForm()) {
    showToast('請檢查表單內容', 'error')
    return
  }
  
  saving.value = true
  try {
    // 準備要更新的配置
    const configUpdates = [
      { key: 'name', value: formData.systemName, description: '系統名稱' },
      { key: 'version', value: formData.systemVersion, description: '系統版本' },
      { key: 'session_timeout', value: formData.sessionTimeout, description: '登入逾時時間(分鐘)' },
      { key: 'timezone', value: formData.timezone, description: '系統時區' },
      { key: 'date_format', value: formData.dateFormat, description: '日期格式' },
      { key: 'language', value: formData.language, description: '預設語言' }
    ]
    
    // 批量更新配置
    for (const config of configUpdates) {
      // ✅ 改這裡：使用動態 API 地址
      const response = await fetch(`${API_BASE_URL}/api/system-config/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          category: 'system',
          key: config.key,
          value: config.value,
          description: config.description
        })
      })
      
      if (!response.ok) {
        throw new Error(`Failed to update ${config.key}`)
      }
    }
    
    // 更新原始資料
    Object.assign(originalData, formData)
    
    showToast('基本設定已成功儲存', 'success')
    showEditModal.value = false
    
    // 重新載入資料
    await fetchAllSettings()
    
  } catch (error) {
    console.error('Error saving settings:', error)
    showToast('儲存設定失敗', 'error')
  } finally {
    saving.value = false
  }
}

// 編輯單個配置
const editSingleConfig = (config: any) => {
  editingConfig.value = {
    id: config.id,
    category: config.category,
    key: config.configKey,
    value: config.configValue,
    description: config.description,
    dataType: config.dataType
  }
  showEditConfigModal.value = true
}

// 儲存單個配置
const saveSingleConfig = async () => {
  if (!editingConfig.value) return
  
  saving.value = true
  try {
    // ✅ 改這裡：使用動態 API 地址
    const response = await fetch(`${API_BASE_URL}/api/system-config/set`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        category: editingConfig.value.category,
        key: editingConfig.value.key,
        value: editingConfig.value.value,
        description: editingConfig.value.description
      })
    })
    
    if (!response.ok) {
      throw new Error(`Failed to update ${editingConfig.value.key}`)
    }
    
    showToast('配置已成功更新', 'success')
    showEditConfigModal.value = false
    editingConfig.value = null
    
    // 重新載入資料
    await fetchAllSettings()
    
  } catch (error) {
    console.error('Error saving single config:', error)
    showToast('更新配置失敗', 'error')
  } finally {
    saving.value = false
  }
}

// 重置表單
const resetForm = () => {
  Object.assign(formData, originalData)
  Object.keys(formErrors).forEach(key => {
    formErrors[key] = ''
  })
}

// 開啟編輯模式
const openEditModal = () => {
  resetForm()
  showEditModal.value = true
}

// Toast 訊息管理
const showToast = (text: string, type: string = 'info') => {
  const id = ++toastId
  toastMessages.value.push({ id, text, type })
  setTimeout(() => {
    closeToast(id)
  }, 4000)
}

const closeToast = (id: number) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 輔助函數 
const getCategoryLabel = (category: string) => {
  const categoryMap = {
    'system': '系統設定',
    'features': '功能開關', 
    'security': '安全設定',
    'email': '郵件設定',
    'others': '其餘設定'  
  }
  return categoryMap[category] || category
}

const formatConfigValue = (value: string, dataType: string) => {
  if (dataType === 'boolean') {
    return value === 'true' ? '啟用' : '停用'
  }
  if (dataType === 'json') {
    try {
      const parsed = JSON.parse(value)
      return Array.isArray(parsed) ? `[${parsed.length} 項]` : '{...}'
    } catch {
      return value
    }
  }
  return value
}

// 獲取分類項目數量 
const getTabCount = (category: string) => {
  if (category === 'others') {
    return settingsData.value.filter(item => 
      !['system', 'features', 'security', 'email'].includes(item.category)
    ).length
  }
  return settingsData.value.filter(item => item.category === category).length
}

// 批次編輯功能
const showBatchEditModal = ref(false)
const batchEditData = ref<Record<string, any>>({})

// 根據分類獲取操作按鈕
const getCategoryActions = (category: string) => {
  const baseActions = [
    {
      label: '匯出設定',
      variant: 'ghost',
      action: () => exportCategorySettings(category)
    },
    {
      label: '重新載入',
      variant: 'ghost', 
      action: () => fetchAllSettings()
    }
  ]

  if (category === 'system') {
    baseActions.unshift(
      {
        label: '編輯系統設定',
        variant: 'primary',
        action: () => openEditModal()
      },
      {
        label: '重設系統預設值',
        variant: 'secondary',
        action: () => resetCategoryDefaults('system')
      }
    )
  } else if (category !== 'all') {
    baseActions.unshift(
      {
        label: `批次編輯${getCategoryLabel(category)}`,
        variant: 'primary',
        action: () => openBatchEditModal(category)
      },
      {
        label: `重設${getCategoryLabel(category)}`,
        variant: 'secondary',
        action: () => resetCategoryDefaults(category)
      }
    )
  }

  return baseActions
}

// 匯出指定分類設定
const exportCategorySettings = async (category: string) => {
  try {
    // ✅ 改這裡：使用動態 API 地址
    const url = category === 'all' 
      ? `${API_BASE_URL}/api/system-config/export`
      : `${API_BASE_URL}/api/system-config/export?category=${category}`
        
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error('Export failed')
    }
    
    const configData = await response.json()
    const dataStr = JSON.stringify(configData, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url2 = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url2
    const categoryName = category === 'all' ? 'all' : category
    link.download = `system_configs_${categoryName}_${new Date().toISOString().split('T')[0]}.json`
    link.click()
    URL.revokeObjectURL(url2)
    showToast(`${getCategoryLabel(category)}設定已匯出`, 'success')
  } catch (error) {
    console.error('Export error:', error)
    showToast('匯出失敗', 'error')
  }
}

// 重設分類預設值
const resetCategoryDefaults = async (category: string) => {
  if (category === 'system') {
    // 系統設定使用現有邏輯
    const defaultSettings = {
      systemName: '智慧校務系統',
      systemVersion: 'v2.1.0',
      sessionTimeout: 30,
      timezone: 'Asia/Taipei',
      dateFormat: 'YYYY-MM-DD',
      language: 'zh-TW'
    }
    
    Object.assign(formData, defaultSettings)
    await saveSettings()
    showToast('系統設定已重設為預設值', 'success')
    return
  }

   if (category === 'others') {
    showToast('其餘設定沒有預設值，請手動設定', 'info')
    return
  }

  // 其他分類的預設值設定
  const categoryDefaults = {
    features: {
      online_payment: false,
      sms_notification: false,
      email_notification: true,
      auto_backup: true,
      grade_parent_notification: true,
      attendance_auto_notify: true
    },
    security: {
      max_login_attempts: 5,
      account_lock_duration: 30,
      password_min_length: 8,
      password_require_uppercase: true,
      password_require_number: true,
      password_expire_days: 90,
      enable_2fa: false,
      allowed_ips: '[]'
    },
    email: {
      smtp_server: 'smtp.gmail.com',
      smtp_port: 587,
      smtp_encryption: 'TLS',
      from_name: '智慧教育補習班',
      from_email: 'noreply@smartedu.com.tw',
      max_send_per_hour: 100
    }
  }

  try {
    const defaults = categoryDefaults[category]
    if (!defaults) {
      showToast('該分類沒有預設值設定', 'warn')
      return
    }

    saving.value = true
    
    // 批次更新配置
    const configUpdates = Object.entries(defaults).map(([key, value]) => ({
      category,
      key,
      value,
      description: `重設 ${getCategoryLabel(category)} - ${key}`
    }))

    for (const config of configUpdates) {
      // ✅ 改這裡：使用動態 API 地址
      const response = await fetch(`${API_BASE_URL}/api/system-config/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      })
      
      if (!response.ok) {
        throw new Error(`Failed to reset ${config.key}`)
      }
    }

    await fetchAllSettings()
    showToast(`${getCategoryLabel(category)}已重設為預設值`, 'success')
    
  } catch (error) {
    console.error('Reset error:', error)
    showToast('重設失敗', 'error')
  } finally {
    saving.value = false
  }
}

// 開啟批次編輯 Modal
const openBatchEditModal = (category: string) => {
  const categoryConfigs = settingsData.value.filter(item => item.category === category)
  batchEditData.value = {}
  
  categoryConfigs.forEach(config => {
    batchEditData.value[config.configKey] = {
      value: config.configValue,
      description: config.description,
      dataType: config.dataType
    }
  })
  
  showBatchEditModal.value = true
}

// 儲存批次編輯
const saveBatchEdit = async () => {
  if (!selectedCategory.value || selectedCategory.value === 'all') return
  
  saving.value = true
  try {
    // 準備配置更新
    const configUpdates = Object.entries(batchEditData.value).map(([key, data]) => ({
      category: selectedCategory.value,
      key,
      value: data.value,
      description: data.description
    }))

    for (const config of configUpdates) {
      // ✅ 改這裡：使用動態 API 地址
      const response = await fetch(`${API_BASE_URL}/api/system-config/set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      })
      
      if (!response.ok) {
        throw new Error(`Failed to update ${config.key}`)
      }
    }

    await fetchAllSettings()
    showBatchEditModal.value = false
    showToast(`${getCategoryLabel(selectedCategory.value)}批次更新完成`, 'success')
    
  } catch (error) {
    console.error('Batch edit error:', error)
    showToast('批次更新失敗', 'error')
  } finally {
    saving.value = false
  }
}

// 初始化
onMounted(() => {
  console.log('系統設定頁面初始化')
  console.log('當前環境:', import.meta.env.DEV ? '開發環境' : '生產環境')
  console.log('API 基礎地址:', API_BASE_URL) // ✅ 新增環境信息顯示
  
  fetchAllSettings()
})
</script>

<template>
  <div class="system-basic-settings">
    <!-- 頁面標題
    <div class="page-header">
      <h1 class="page-title">系統配置管理</h1>
      <p class="page-description">管理系統的所有配置參數，包含系統設定、功能開關、安全設定、郵件設定等</p>
    </div> -->

    <!-- 統計卡片 -->
    <div class="stats-grid">
      <StatCard
        v-for="stat in stats"
        :key="stat.label"
        :value="stat.value"
        :label="stat.label"
        :color="stat.color"
        :unit="stat.unit"
      />
    </div>

    <!-- 分類切換器和操作按鈕 -->
    <div class="category-controls">
      <!-- 分類 Tab 切換器 -->
      <div class="category-tabs">
        <button
          v-for="tab in categoryTabs"
          :key="tab.value"
          class="category-tab"
          :class="{ active: selectedCategory === tab.value }"
          @click="selectedCategory = tab.value"
        >
          <span class="tab-icon">{{ tab.icon }}</span>
          <span class="tab-label">{{ tab.label }}</span>
          <span v-if="tab.value !== 'all'" class="tab-count">
            {{ getTabCount(tab.value) }}
          </span>
        </button>
      </div>
      
      <!-- 當前分類操作按鈕 -->
      <div class="category-actions">
        <BaseButton
          v-for="action in getCategoryActions(selectedCategory)"
          :key="action.label"
          :variant="action.variant"
          @click="action.action"
          :disabled="loading"
        >
          {{ action.label }}
        </BaseButton>
      </div>
    </div>

    <!-- 設定資料表格 -->
    <div class="settings-table">
      <h2 class="section-title">
        配置清單
        <span class="config-count">({{ filteredSettings.length }} 項)</span>
      </h2>
      
      <!-- 載入狀態 -->
      <div v-if="loading" class="loading-skeleton">
        <Skeleton height="60px" />
        <Skeleton height="50px" />
        <Skeleton height="50px" />
        <Skeleton height="50px" />
      </div>
      
      <!-- 資料表格 -->
      <DataTable
        v-else
        :columns="tableColumns"
        :rows="filteredSettings"
        :loading="loading"
        empty-message="沒有找到設定資料"
      >
        <template #id="{ row }">
          <span class="config-id">{{ row.id }}</span>
        </template>
        
        <template #category="{ row }">
          <span class="category-badge" :data-category="row.category">
            {{ getCategoryLabel(row.category) }}
          </span>
        </template>
        
        <template #configValue="{ row }">
          <span class="config-value" :data-type="row.dataType">
            {{ formatConfigValue(row.configValue, row.dataType) }}
          </span>
        </template>
        
        <template #dataType="{ row }">
          <span class="data-type-badge" :data-type="row.dataType">
            {{ row.dataType }}
          </span>
        </template>
        
        <template #actions="{ row }">
          <BaseButton size="sm" variant="ghost" @click="editSingleConfig(row)">
            編輯
          </BaseButton>
        </template>
      </DataTable>
    </div>

    <!-- 編輯設定 Modal -->
    <BaseModal
      :open="showEditModal"
      title="編輯系統基本設定"
      @close="showEditModal = false"
    >
      <div class="edit-form">
        <!-- 系統名稱 -->
        <div class="form-group">
          <label class="form-label">系統名稱</label>
          <BaseInput
            v-model="formData.systemName"
            placeholder="請輸入系統名稱"
            :state="formErrors.systemName ? 'error' : 'normal'"
            :message="formErrors.systemName"
          />
        </div>

        <!-- 系統版本 -->
        <div class="form-group">
          <label class="form-label">系統版本</label>
          <BaseInput
            v-model="formData.systemVersion"
            placeholder="請輸入系統版本"
            :state="formErrors.systemVersion ? 'error' : 'normal'"
            :message="formErrors.systemVersion"
          />
        </div>

        <!-- 登入逾時時間 -->
        <div class="form-group">
          <label class="form-label">登入逾時時間 (分鐘)</label>
          <BaseInput
            v-model="formData.sessionTimeout"
            type="number"
            placeholder="5-1440分鐘"
            :state="formErrors.sessionTimeout ? 'error' : 'normal'"
            :message="formErrors.sessionTimeout"
          />
        </div>

        <!-- 系統時區 -->
        <div class="form-group">
          <label class="form-label">系統時區</label>
          <BaseSelect
            v-model="formData.timezone"
            :options="timezoneOptions"
            placeholder="請選擇時區"
          />
        </div>

        <!-- 日期格式 -->
        <div class="form-group">
          <label class="form-label">日期格式</label>
          <BaseSelect
            v-model="formData.dateFormat"
            :options="dateFormatOptions"
            placeholder="請選擇日期格式"
          />
        </div>

        <!-- 預設語言 -->
        <div class="form-group">
          <label class="form-label">預設語言</label>
          <BaseSelect
            v-model="formData.language"
            :options="languageOptions"
            placeholder="請選擇語言"
          />
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="resetForm" :disabled="saving">
          重置
        </BaseButton>
        <BaseButton variant="primary" @click="saveSettings" :loading="saving">
          {{ saving ? '儲存中...' : '儲存設定' }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 批次編輯 Modal -->
    <BaseModal
      :open="showBatchEditModal"
      :title="`批次編輯 - ${getCategoryLabel(selectedCategory)}`"
      @close="showBatchEditModal = false"
    >
      <div class="batch-edit-form">
        <div class="batch-edit-info">
          <p>您正在批次編輯 <strong>{{ getCategoryLabel(selectedCategory) }}</strong> 分類的配置項目</p>
        </div>
        
        <div class="batch-config-list">
          <div 
            v-for="(config, key) in batchEditData" 
            :key="key"
            class="batch-config-item"
          >
            <div class="config-header">
              <label class="config-label">{{ key }}</label>
              <span class="config-type">{{ config.dataType }}</span>
            </div>
            
            <div class="config-input">
              <BaseInput
                v-if="config.dataType !== 'boolean'"
                v-model="config.value"
                :type="config.dataType === 'number' ? 'number' : 'text'"
                :placeholder="config.description"
              />
              <BaseSelect
                v-else
                v-model="config.value"
                :options="[
                  { label: '啟用 (true)', value: 'true' },
                  { label: '停用 (false)', value: 'false' }
                ]"
              />
            </div>
            
            <div class="config-description">
              <BaseInput
                v-model="config.description"
                placeholder="配置說明"
              />
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showBatchEditModal = false">
          取消
        </BaseButton>
        <BaseButton variant="primary" @click="saveBatchEdit" :loading="saving">
          {{ saving ? '儲存中...' : '批次儲存' }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- 編輯單個配置 Modal -->
    <BaseModal
      :open="showEditConfigModal"
      :title="`編輯配置: ${editingConfig?.key || ''}`"
      @close="showEditConfigModal = false"
    >
      <div v-if="editingConfig" class="edit-config-form">
        <!-- 分類 (只讀) -->
        <div class="form-group">
          <label class="form-label">分類</label>
          <BaseInput
            :model-value="getCategoryLabel(editingConfig.category)"
            disabled
            placeholder="配置分類"
          />
        </div>

        <!-- 配置鍵 (只讀) -->
        <div class="form-group">
          <label class="form-label">配置鍵</label>
          <BaseInput
            :model-value="editingConfig.key"
            disabled
            placeholder="配置鍵"
          />
        </div>

        <!-- 配置值 -->
        <div class="form-group">
          <label class="form-label">配置值</label>
          <BaseInput
            v-if="editingConfig.dataType !== 'boolean'"
            v-model="editingConfig.value"
            :type="editingConfig.dataType === 'number' ? 'number' : 'text'"
            placeholder="請輸入配置值"
          />
          <BaseSelect
            v-else
            v-model="editingConfig.value"
            :options="[
              { label: '啟用 (true)', value: 'true' },
              { label: '停用 (false)', value: 'false' }
            ]"
            placeholder="請選擇"
          />
        </div>

        <!-- 說明 -->
        <div class="form-group">
          <label class="form-label">說明</label>
          <BaseInput
            v-model="editingConfig.description"
            placeholder="請輸入說明"
          />
        </div>

        <!-- 資料類型 (只讀) -->
        <div class="form-group">
          <label class="form-label">資料類型</label>
          <BaseInput
            :model-value="editingConfig.dataType"
            disabled
            placeholder="資料類型"
          />
        </div>
      </div>

      <template #footer>
        <BaseButton variant="ghost" @click="showEditConfigModal = false">
          取消
        </BaseButton>
        <BaseButton variant="primary" @click="saveSingleConfig" :loading="saving">
          {{ saving ? '儲存中...' : '儲存' }}
        </BaseButton>
      </template>
    </BaseModal>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="closeToast" />
  </div>
</template>

<style scoped>
.system-basic-settings {
  padding: 24px;
  /* max-width: 1200px; */
  margin: 0 auto;
}

.page-header {
  margin-bottom: 32px;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #111827;
  margin: 0 0 8px 0;
}

.page-description {
  font-size: 1rem;
  color: #6b7280;
  margin: 0;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.category-controls {
  margin-bottom: 32px;
}

.category-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 20px;
  border-bottom: 2px solid #e5e7eb;
  /* overflow-x: auto; */
  padding-bottom: 0;
}

.category-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: none;
  background: transparent;
  border-radius: 8px 8px 0 0;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  font-size: 0.9rem;
  color: #6b7280;
  border-bottom: 3px solid transparent;
  margin-bottom: -2px;
}

.category-tab:hover {
  background: #f3f4f6;
  color: #374151;
}

.category-tab.active {
  color: #3b82f6;
  background: #eff6ff;
  border-bottom-color: #3b82f6;
  font-weight: 600;
}

.tab-icon {
  font-size: 1.1rem;
}

.tab-label {
  font-weight: inherit;
}

.tab-count {
  background: #3b82f6;
  color: white;
  font-size: 0.75rem;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  text-align: center;
  font-weight: 600;
}

.category-tab.active .tab-count {
  background: #1d4ed8;
}

.category-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.batch-edit-form {
  max-height: 60vh;
  overflow-y: auto;
}

.batch-edit-info {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 24px;
}

.batch-edit-info p {
  margin: 0;
  color: #0c4a6e;
  font-size: 0.9rem;
}

.batch-config-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.batch-config-item {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px;
  background: #fafafa;
}

.config-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.config-label {
  font-weight: 600;
  color: #374151;
  font-size: 0.9rem;
  font-family: 'Monaco', 'Consolas', monospace;
}

.config-type {
  background: #e5e7eb;
  color: #374151;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
}

.config-input {
  margin-bottom: 12px;
}

.config-description {
  margin-bottom: 0;
}

.settings-table {
  background: white;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: #111827;
  margin: 0 0 20px 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-count {
  font-size: 0.875rem;
  color: #6b7280;
  font-weight: 400;
}

.loading-skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.config-id {
  font-family: 'Monaco', 'Consolas', monospace;
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.8rem;
  color: #64748b;
}

.category-badge {
  display: inline-block;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 0.875rem;
  font-weight: 500;
}

.category-badge[data-category="system"] {
  background: #dbeafe;
  color: #1d4ed8;
}

.category-badge[data-category="features"] {
  background: #f3e8ff;
  color: #7c3aed;
}

.category-badge[data-category="security"] {
  background: #fef2f2;
  color: #dc2626;
}

.category-badge[data-category="email"] {
  background: #f0fdf4;
  color: #16a34a;
}

.config-value {
  font-family: 'Monaco', 'Consolas', monospace;
  background: #f8fafc;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.875rem;
}

.config-value[data-type="boolean"] {
  font-weight: 600;
}

.config-value[data-type="json"] {
  background: #fef3c7;
  color: #92400e;
}

.data-type-badge {
  display: inline-block;
  background: #e5e7eb;
  color: #374151;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 0.75rem;
  font-weight: 500;
  text-transform: uppercase;
}

.data-type-badge[data-type="boolean"] {
  background: #e0e7ff;
  color: #3730a3;
}

.data-type-badge[data-type="number"] {
  background: #fecaca;
  color: #991b1b;
}

.data-type-badge[data-type="json"] {
  background: #fde68a;
  color: #92400e;
}

.edit-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 500px;
}

.edit-config-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
  max-width: 800px;  /* 最大寬度增加 200px */
  width: 90vw;       /* 響應式寬度，佔視窗 90% */
  min-width: 600px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.form-label {
  font-weight: 500;
  color: #374151;
  font-size: 0.875rem;
}

@media (max-width: 768px) {
  .system-basic-settings {
    padding: 16px;
  }
  
  .stats-grid {
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 16px;
  }
  
  .category-tabs {
    gap: 2px;
    padding: 0 4px;
  }
  
  .category-tab {
    padding: 10px 12px;
    font-size: 0.8rem;
    gap: 6px;
  }
  
  .tab-icon {
    font-size: 1rem;
  }
  
  .tab-count {
    font-size: 0.7rem;
    padding: 1px 4px;
    min-width: 16px;
  }
  
  .category-actions {
    flex-direction: column;
    gap: 8px;
  }
  
  .settings-table {
    padding: 16px;
  }
  
  .config-value,
  .config-id {
    font-size: 0.75rem;
  }
  
  .batch-edit-form {
    max-height: 50vh;
  }
  
  .batch-config-item {
    padding: 12px;
  }
  
  .config-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>