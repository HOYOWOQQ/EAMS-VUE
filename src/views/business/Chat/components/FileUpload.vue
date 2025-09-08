<!-- 完整修改版 FileUpload.vue - 集成WebSocket文件消息 -->
<template>
  <div class="file-upload-container">
    <!-- 檔案上傳按鈕 -->
    <div class="upload-trigger">
      <input
        ref="fileInput"
        type="file"
        @change="handleFileSelect"
        :accept="acceptedFileTypes"
        :multiple="allowMultiple"
        style="display: none"
      />
      
      <button
        class="upload-btn"
        @click="triggerFileSelect"
        :disabled="uploading"
        :title="uploading ? '上傳中...' : '上傳檔案'"
      >
        <svg v-if="!uploading" class="icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
        </svg>
        <svg v-else class="icon spinning" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
        </svg>
      </button>
    </div>

    <!-- 上傳進度顯示 -->
    <div v-if="uploading" class="upload-progress">
      <div class="progress-info">
        <span class="filename">{{ uploadingFile?.name }}</span>
        <span class="progress-text">{{ uploadProgress }}%</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" :style="{ width: uploadProgress + '%' }"></div>
      </div>
      <button class="cancel-btn" @click="cancelUpload">取消</button>
    </div>

    <!-- 上傳錯誤顯示 -->
    <div v-if="uploadError" class="upload-error">
      <div class="error-message">
        <svg class="error-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>{{ uploadError }}</span>
      </div>
      <button class="retry-btn" @click="clearError">重試</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

// Props
const props = defineProps({
  selectedRoom: {
    type: Object,
    required: true
  },
  maxFileSize: {
    type: Number,
    default: 50 * 1024 * 1024 // 50MB
  },
  acceptedFileTypes: {
    type: String,
    default: '*'
  },
  allowMultiple: {
    type: Boolean,
    default: false
  }
})

// Emits
const emit = defineEmits(['file-uploaded', 'upload-started', 'upload-progress'])

// 響應式數據
const fileInput = ref(null)
const uploading = ref(false)
const uploadProgress = ref(0)
const uploadingFile = ref(null)
const uploadError = ref('')
const uploadController = ref(null)

// API配置
const isDev = import.meta.env.DEV
const API_BASE_URL = isDev
  ? 'http://localhost:8080/EAMS'
  : 'https://campusplus.xyz/EAMS'

// 工具函數
const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const getFileExtension = (filename) => {
  return filename.split('.').pop().toLowerCase()
}

const isValidFileType = (file) => {
  if (props.acceptedFileTypes === '*') return true
  
  const acceptedTypes = props.acceptedFileTypes.split(',').map(type => type.trim())
  const fileExtension = '.' + getFileExtension(file.name)
  const fileType = file.type
  
  return acceptedTypes.some(type => {
    if (type.startsWith('.')) {
      return fileExtension === type
    }
    if (type.includes('/*')) {
      return fileType.startsWith(type.replace('/*', ''))
    }
    return fileType === type
  })
}

// 檔案選擇處理
const triggerFileSelect = () => {
  if (!uploading.value) {
    fileInput.value?.click()
  }
}

const handleFileSelect = (event) => {
  const files = Array.from(event.target.files)
  if (files.length === 0) return

  if (props.allowMultiple) {
    files.forEach(file => uploadFile(file))
  } else {
    uploadFile(files[0])
  }

  // 清除輸入以允許重新選擇相同檔案
  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

// 檔案驗證
const validateFile = (file) => {
  if (file.size > props.maxFileSize) {
    throw new Error(`檔案大小超過限制 (${formatFileSize(props.maxFileSize)})`)
  }

  if (!isValidFileType(file)) {
    throw new Error('不支援的檔案類型')
  }

  return true
}

/**
 * 🔥 核心功能：檔案上傳主流程
 * 
 * 流程說明：
 * 1. 驗證檔案
 * 2. 創建消息記錄（獲取messageId）
 * 3. 上傳檔案到服務器
 * 4. 發送結果給父組件（觸發WebSocket廣播）
 */
const uploadFile = async (file) => {
  try {
    // 第一步：驗證檔案
    validateFile(file)
    
    // 第二步：設置上傳狀態
    uploading.value = true
    uploadingFile.value = file
    uploadProgress.value = 0
    uploadError.value = ''
    
    console.log('📤 開始上傳檔案:', file.name, '大小:', formatFileSize(file.size))
    
    // 第三步：通知父組件上傳開始
    emit('upload-started', file)
    
    // 第四步：先創建消息記錄以獲取messageId
    const messageId = await createFileMessage(file)
    console.log('📝 檔案消息記錄已創建，ID:', messageId)
    
    // 第五步：上傳檔案到服務器
    const attachment = await uploadFileToServer(file, messageId)
    console.log('📁 檔案上傳完成，附件信息:', attachment)
    
    // 第六步：🔥 發送完整結果給父組件
    // 這將觸發父組件的 handleFileUploaded 方法，進而觸發WebSocket廣播
    emit('file-uploaded', {
      file: file,
      attachment: attachment,
      messageId: messageId,
      // 🔥 新增：提供完整的消息數據結構
      messageData: {
        id: messageId,
        content: `[檔案] ${file.name} (${formatFileSize(file.size)})`,
        messageType: 'file',
        attachment: attachment,
        roomId: props.selectedRoom.id,
        senderId: getCurrentUserId(),
        senderName: getCurrentUserName(),
        createdAt: new Date().toISOString()
      }
    })
    
    console.log('✅ 檔案上傳流程完成')
    
  } catch (error) {
    console.error('❌ 檔案上傳失敗:', error)
    uploadError.value = error.message || '檔案上傳失敗'
  } finally {
    // 第七步：清理上傳狀態
    uploading.value = false
    uploadingFile.value = null
    uploadProgress.value = 0
  }
}

/**
 * 🔥 步驟1：創建檔案消息記錄
 * 
 * 在數據庫中創建一條文件類型的消息記錄，返回messageId
 * 這個messageId後續用於關聯文件附件
 */
const createFileMessage = async (file) => {
  const token = localStorage.getItem('jwtToken')
  
  if (!token) {
    throw new Error('用戶未登入，無法創建檔案消息')
  }
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/chat/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        roomId: props.selectedRoom.id,
        content: `[檔案] ${file.name} (${formatFileSize(file.size)})`,
        messageType: 'file'
      })
    })

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('登入已過期，請重新登入')
      }
      throw new Error(`創建檔案訊息失敗: HTTP ${response.status}`)
    }

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.message || '創建檔案訊息失敗')
    }

    return result.data.id
    
  } catch (error) {
    console.error('❌ 創建檔案消息失敗:', error)
    throw error
  }
}

/**
 * 🔥 步驟2：上傳檔案到服務器
 * 
 * 將檔案上傳到服務器並關聯到指定的messageId
 * 支持上傳進度監控和取消功能
 */
const uploadFileToServer = async (file, messageId) => {
  return new Promise((resolve, reject) => {
    // 創建FormData
    const formData = new FormData()
    formData.append('file', file)
    formData.append('messageId', messageId)

    // 創建XMLHttpRequest以支持進度監控
    const xhr = new XMLHttpRequest()
    uploadController.value = xhr

    // 🔥 監聽上傳進度
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        const progress = Math.round((event.loaded / event.total) * 100)
        uploadProgress.value = progress
        emit('upload-progress', progress)
        
        console.log(`📊 上傳進度: ${progress}% (${event.loaded}/${event.total} bytes)`)
      }
    })

    // 🔥 監聽上傳完成
    xhr.addEventListener('load', () => {
      if (xhr.status === 200) {
        try {
          const response = JSON.parse(xhr.responseText)
          if (response.success && response.data) {
            console.log('✅ 服務器回應成功:', response.data)
            resolve(response.data)
          } else {
            reject(new Error(response.message || '服務器處理失敗'))
          }
        } catch (e) {
          console.error('❌ 解析服務器回應失敗:', e)
          reject(new Error('解析回應失敗'))
        }
      } else {
        console.error('❌ HTTP錯誤:', xhr.status, xhr.statusText)
        reject(new Error(`上傳失敗: HTTP ${xhr.status}`))
      }
    })

    // 🔥 監聽上傳錯誤
    xhr.addEventListener('error', () => {
      console.error('❌ 網路錯誤')
      reject(new Error('網路錯誤，請檢查網路連接'))
    })

    // 🔥 監聽上傳中止
    xhr.addEventListener('abort', () => {
      console.log('⏹️ 上傳已取消')
      reject(new Error('上傳已取消'))
    })

    // 設置請求
    const token = localStorage.getItem('jwtToken')
    xhr.open('POST', `${API_BASE_URL}/api/chat/files/upload`)
    xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    
    console.log('🚀 開始上傳到服務器:', `${API_BASE_URL}/api/chat/files/upload`)
    
    // 發送請求
    xhr.send(formData)
  })
}

/**
 * 取消上傳
 */
const cancelUpload = () => {
  if (uploadController.value) {
    console.log('⏹️ 用戶取消上傳')
    uploadController.value.abort()
  }
  
  // 清理狀態
  uploading.value = false
  uploadingFile.value = null
  uploadProgress.value = 0
}

/**
 * 清除錯誤
 */
const clearError = () => {
  uploadError.value = ''
}

/**
 * 🔥 工具函數：獲取當前用戶ID
 */
const getCurrentUserId = () => {
  const userInfo = localStorage.getItem('userInfo')
  if (userInfo) {
    try {
      const user = JSON.parse(userInfo)
      return user.id
    } catch (e) {
      console.warn('解析用戶信息失敗:', e)
    }
  }
  
  // 從JWT Token中獲取
  const token = localStorage.getItem('jwtToken')
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.userId || payload.sub || payload.id
    } catch (e) {
      console.warn('從JWT獲取用戶ID失敗:', e)
    }
  }
  
  return null
}

/**
 * 🔥 工具函數：獲取當前用戶名
 */
const getCurrentUserName = () => {
  const userInfo = localStorage.getItem('userInfo')
  if (userInfo) {
    try {
      const user = JSON.parse(userInfo)
      return user.name || user.username || '我'
    } catch (e) {
      console.warn('解析用戶信息失敗:', e)
    }
  }
  
  // 從JWT Token中獲取
  const token = localStorage.getItem('jwtToken')
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.name || payload.username || '我'
    } catch (e) {
      console.warn('從JWT獲取用戶名失敗:', e)
    }
  }
  
  return '我'
}

/**
 * 暴露方法給父組件
 */
defineExpose({
  triggerFileSelect,
  cancelUpload,
  clearError
})
</script>

<style scoped>
.file-upload-container {
  position: relative;
}

.upload-trigger {
  display: flex;
  align-items: center;
}

.upload-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: #6b7280;
}

.upload-btn:hover:not(:disabled) {
  background: #e5e7eb;
  color: #374151;
  transform: scale(1.05);
}

.upload-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
}

.icon {
  width: 20px;
  height: 20px;
}

.spinning {
  animation: spin 1s linear infinite;
}

/* 🔥 上傳進度樣式 */
.upload-progress {
  position: absolute;
  top: 50px;
  left: 0;
  right: 0;
  background: white;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  z-index: 10;
  min-width: 250px;
}

.progress-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.filename {
  font-size: 14px;
  color: #374151;
  font-weight: 500;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.progress-text {
  font-size: 12px;
  color: #6b7280;
  font-weight: 500;
}

.progress-bar {
  width: 100%;
  height: 6px;
  background: #f3f4f6;
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 8px;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #3b82f6, #1d4ed8);
  border-radius: 3px;
  transition: width 0.3s ease;
  box-shadow: 0 0 8px rgba(59, 130, 246, 0.3);
}

.cancel-btn {
  padding: 4px 12px;
  background: #f3f4f6;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 12px;
  color: #6b7280;
  cursor: pointer;
  transition: all 0.2s;
}

.cancel-btn:hover {
  background: #e5e7eb;
  color: #374151;
}

/* 🔥 錯誤顯示樣式 */
.upload-error {
  position: absolute;
  top: 50px;
  left: 0;
  right: 0;
  background: #fef2f2;
  border: 1px solid #fecaca;
  border-radius: 8px;
  padding: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  z-index: 10;
  min-width: 250px;
}

.error-message {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.error-icon {
  width: 16px;
  height: 16px;
  color: #dc2626;
  flex-shrink: 0;
}

.error-message span {
  font-size: 14px;
  color: #dc2626;
  line-height: 1.4;
}

.retry-btn {
  padding: 4px 12px;
  background: #dc2626;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.retry-btn:hover {
  background: #b91c1c;
}

/* 🎬 動畫 */
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* 📱 響應式設計 */
@media (max-width: 768px) {
  .upload-progress,
  .upload-error {
    left: -100px;
    right: -100px;
    min-width: auto;
  }
  
  .filename {
    max-width: 150px;
  }
  
  .progress-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }
}

@media (max-width: 480px) {
  .upload-progress,
  .upload-error {
    left: -50px;
    right: -50px;
  }
  
  .filename {
    max-width: 120px;
  }
}
</style>