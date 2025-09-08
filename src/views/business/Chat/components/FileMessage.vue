<!-- FileMessage.vue - 簡化版本，只保留下載功能 -->
<template>
  <div class="file-message" :class="{ own: isOwnMessage, downloading: downloading }">
    <div class="file-header">
      <div class="file-icon">
        <svg v-if="isImageFile" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V4a2 2 0 012-2z" />
        </svg>
        <svg v-else-if="isVideoFile" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
        <svg v-else-if="isDocumentFile" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <svg v-else fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
      </div>
      
      <div class="file-info">
        <div class="file-name" :title="attachment?.originalName">
          {{ attachment?.originalName || fileName }}
        </div>
        <div class="file-meta">
          <span class="file-size">{{ formatFileSize(attachment?.fileSize || 0) }}</span>
          <span class="file-type">{{ fileExtension.toUpperCase() }}</span>
          <span v-if="attachment?.uploadedAt" class="upload-time">
            {{ formatTime(attachment.uploadedAt) }}
          </span>
        </div>
      </div>

      <!-- 下載進度 -->
      <div v-if="downloading" class="download-progress">
        <div class="progress-circle">
          <svg class="progress-ring" width="24" height="24">
            <circle
              class="progress-ring-circle"
              stroke="currentColor"
              stroke-width="2"
              fill="transparent"
              r="10"
              cx="12"
              cy="12"
              :stroke-dasharray="circumference"
              :stroke-dashoffset="circumference - (downloadProgress / 100) * circumference"
            />
          </svg>
          <span class="progress-text">{{ downloadProgress }}%</span>
        </div>
      </div>
    </div>

    <!-- 操作按鈕 - 只保留下載 -->
    <div class="file-actions">
      <button
        v-if="attachment?.id"
        class="action-btn download-btn"
        @click="downloadFile"
        :disabled="downloading"
        :title="downloading ? '下載中...' : '下載檔案'"
      >
        <svg v-if="!downloading" class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <svg v-else class="icon spinning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
        <span>{{ downloading ? '下載中' : '下載' }}</span>
      </button>
    </div>

    <!-- 錯誤訊息 -->
    <div v-if="errorMessage" class="error-message">
      <svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>{{ errorMessage }}</span>
      <button class="close-error" @click="clearError">×</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// Props
const props = defineProps({
  attachment: {
    type: Object,
    default: null
  },
  fileName: {
    type: String,
    default: ''
  },
  currentUserId: {
    type: Number,
    required: true
  },
  senderId: {
    type: Number,
    required: true
  }
})

// Emits - 簡化事件
const emit = defineEmits(['download-started', 'download-completed'])

// 響應式數據
const downloading = ref(false)
const downloadProgress = ref(0)
const errorMessage = ref('')

// API 配置
const isDev = import.meta.env.DEV
const API_BASE_URL = isDev
  ? 'http://localhost:8080/EAMS'
  : 'https://campusplus.xyz/EAMS'

// 計算屬性
const isOwnMessage = computed(() => props.senderId === props.currentUserId)

const fileExtension = computed(() => {
  const name = props.attachment?.originalName || props.fileName
  return name.split('.').pop()?.toLowerCase() || ''
})

const isImageFile = computed(() => {
  const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp']
  return imageExts.includes(fileExtension.value)
})

const isVideoFile = computed(() => {
  const videoExts = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm']
  return videoExts.includes(fileExtension.value)
})

const isDocumentFile = computed(() => {
  const docExts = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt']
  return docExts.includes(fileExtension.value)
})

const circumference = computed(() => 2 * Math.PI * 10)

// 工具函數
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatTime = (dateString) => {
  const date = new Date(dateString)
  return date.toLocaleTimeString('zh-TW', { 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

// 檔案操作 - 只保留下載
const downloadFile = async () => {
  if (!props.attachment?.id || downloading.value) return

  try {
    downloading.value = true
    downloadProgress.value = 0
    errorMessage.value = ''
    
    emit('download-started', props.attachment)

    const token = localStorage.getItem('jwtToken')
    const response = await fetch(`${API_BASE_URL}/api/chat/files/download/${props.attachment.id}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      throw new Error(`下載失敗: HTTP ${response.status}`)
    }

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = props.attachment.originalName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)

    emit('download-completed', props.attachment)
    
  } catch (error) {
    console.error('下載檔案失敗:', error)
    errorMessage.value = error.message || '下載檔案失敗'
  } finally {
    downloading.value = false
    downloadProgress.value = 0
  }
}

const clearError = () => {
  errorMessage.value = ''
}
</script>

<style scoped>
.file-message {
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
  max-width: 320px;
  transition: all 0.2s;
}

.file-message.own {
  background: #eff6ff;
  border-color: #bfdbfe;
  margin-left: auto;
}

.file-message.downloading {
  border-color: #3b82f6;
}

.file-header {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
}

.file-icon {
  flex-shrink: 0;
  width: 40px;
  height: 40px;
  background: #f3f4f6;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #6b7280;
}

.file-icon svg {
  width: 24px;
  height: 24px;
}

.file-info {
  flex: 1;
  min-width: 0;
}

.file-name {
  font-weight: 500;
  color: #1f2937;
  margin-bottom: 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
}

.file-meta {
  display: flex;
  gap: 8px;
  font-size: 12px;
  color: #6b7280;
}

.file-meta span {
  white-space: nowrap;
}

.download-progress {
  flex-shrink: 0;
}

.progress-circle {
  position: relative;
  width: 24px;
  height: 24px;
}

.progress-ring {
  transform: rotate(-90deg);
}

.progress-ring-circle {
  transition: stroke-dashoffset 0.3s ease;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 8px;
  font-weight: 500;
  color: #3b82f6;
}

.file-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background: white;
  color: #374151;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover:not(:disabled) {
  background: #f9fafb;
  border-color: #9ca3af;
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.download-btn {
  background: #3b82f6;
  color: white;
  border-color: #3b82f6;
}

.download-btn:hover:not(:disabled) {
  background: #2563eb;
  border-color: #2563eb;
}

.icon {
  width: 14px;
  height: 14px;
}

.spinning {
  animation: spin 1s linear infinite;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  padding: 8px 12px;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 6px;
  color: #dc2626;
  font-size: 12px;
}

.error-icon {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.close-error {
  margin-left: auto;
  background: none;
  border: none;
  color: #dc2626;
  cursor: pointer;
  font-size: 16px;
  padding: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 響應式設計 */
@media (max-width: 768px) {
  .file-message {
    max-width: 300px;
    padding: 12px;
  }

  .file-header {
    gap: 8px;
  }

  .file-icon {
    width: 32px;
    height: 32px;
  }

  .file-icon svg {
    width: 20px;
    height: 20px;
  }

  .action-btn {
    padding: 6px 10px;
    font-size: 11px;
  }

  .icon {
    width: 12px;
    height: 12px;
  }
}
</style>