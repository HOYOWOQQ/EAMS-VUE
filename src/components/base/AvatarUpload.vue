<template>
  <div class="avatar-upload-container">
    <!-- 頭像顯示區域 -->
    <div class="avatar-display" @click="editMode ? triggerFileInput() : null">
      <div class="avatar-frame">
        <!-- 載入中狀態 -->
        <div v-if="uploading" class="avatar-loading">
          <div class="loading-spinner"></div>
        </div>
        
        <!-- 頭像圖片（包含預設頭像） -->
        <img 
          :src="currentAvatarUrl" 
          :alt="`${memberName} 的頭像`"
          class="avatar-image"
          @error="handleImageError"
        />
        
        <!-- 編輯模式遮罩 -->
        <div v-if="editMode" class="avatar-overlay">
          <div class="overlay-content">
            <span class="camera-icon">📷</span>
            <span class="overlay-text">點擊上傳</span>
          </div>
        </div>
      </div>
      
      <!-- 檔案大小限制提示 -->
      <p v-if="editMode" class="upload-hint">
        支援 JPG、PNG、GIF 格式，檔案大小不超過 5MB
      </p>
    </div>

    <!-- 操作按鈕 -->
    <div v-if="editMode" class="avatar-actions">
      <BaseButton
        variant="primary"
        size="sm"
        @click="triggerFileInput"
        :disabled="uploading"
      >
        {{ currentAvatarUrl ? '更換頭像' : '上傳頭像' }}
      </BaseButton>
      
      <BaseButton
        v-if="currentAvatarUrl"
        variant="danger"
        size="sm"
        @click="confirmDelete"
        :disabled="uploading"
      >
        刪除頭像
      </BaseButton>
    </div>

    <!-- 隱藏的檔案輸入 -->
    <input
      ref="fileInput"
      type="file"
      accept="image/jpeg,image/jpg,image/png,image/gif"
      style="display: none"
      @change="handleFileSelect"
    />

    <!-- 預覽 Modal -->
    <BaseModal :open="showPreviewModal" @close="cancelPreview">
      <div style="min-width: 400px; text-align: center;">
        <h3 style="margin-bottom: 20px; font-size: 18px; font-weight: 600;">
          預覽新頭像
        </h3>
        
        <div style="margin-bottom: 24px;">
          <div class="preview-container">
            <img :src="previewUrl" alt="頭像預覽" class="preview-image" />
          </div>
        </div>
        
        <div style="display: flex; justify-content: center; gap: 12px;">
          <BaseButton @click="cancelPreview" variant="secondary">
            取消
          </BaseButton>
          <BaseButton @click="confirmUpload" variant="primary" :loading="uploading">
            確定上傳
          </BaseButton>
        </div>
      </div>
    </BaseModal>

    <!-- 刪除確認 Modal -->
    <BaseModal :open="showDeleteModal" @close="showDeleteModal = false">
      <div style="min-width: 400px; text-align: center;">
        <h3 style="margin-bottom: 16px; font-size: 18px; font-weight: 600;">
          確定要刪除頭像嗎？
        </h3>
        <p style="margin-bottom: 24px; color: #64748b;">
          刪除後將顯示預設頭像
        </p>
        
        <div style="display: flex; justify-content: center; gap: 12px;">
          <BaseButton @click="showDeleteModal = false" variant="secondary">
            取消
          </BaseButton>
          <BaseButton @click="executeDelete" variant="danger" :loading="deleting">
            確定刪除
          </BaseButton>
        </div>
      </div>
    </BaseModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseModal from '@/components/base/BaseModal.vue'
import defaultAvatarImg from '@/assets/images/default-avatar.jpg'
import { 
  uploadAvatar, 
  deleteAvatar, 
  getAvatarUrl, 
  validateAvatarFile, 
  createFilePreview, 
  revokeFilePreview,
  debugFileUpload
} from '@/api/member/member.js'

const props = defineProps({
  memberId: {
    type: [Number, String],
    default: null
  },
  memberName: {
    type: String,
    default: '用戶'
  },
  editMode: {
    type: Boolean,
    default: false
  },
  avatarVersion: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['upload-success', 'upload-error', 'delete-success', 'delete-error'])

// 狀態管理
const uploading = ref(false)
const deleting = ref(false)
const showPreviewModal = ref(false)
const showDeleteModal = ref(false)
const selectedFile = ref(null)
const previewUrl = ref('')
const imageError = ref(false)

// DOM 引用
const fileInput = ref(null)

// 計算屬性
const currentAvatarUrl = computed(() => {
  // 沒有會員ID時顯示預設頭像
  if (!props.memberId) {
    return defaultAvatarImg
  }
  
  // 圖片載入錯誤時顯示預設頭像
  if (imageError.value) {
    return defaultAvatarImg
  }
  
  // 嘗試載入用戶頭像，失敗則回退到預設頭像
  const userAvatarUrl = getAvatarUrl(props.memberId)
  return userAvatarUrl ? `${userAvatarUrl}&v=${props.avatarVersion}&t=${Date.now()}` : defaultAvatarImg
})

// 取得姓名縮寫
const getInitials = (name) => {
  if (!name) return '用'
  
  // 中文姓名取第一個字
  if (/[\u4e00-\u9fa5]/.test(name)) {
    return name.charAt(0)
  }
  
  // 英文姓名取首字母
  return name.split(' ')
    .map(part => part.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

// 處理圖片載入錯誤
const handleImageError = () => {
  imageError.value = true
}

// 觸發檔案選擇
const triggerFileInput = () => {
  if (fileInput.value) {
    fileInput.value.click()
  }
}

// 處理檔案選擇
const handleFileSelect = (event) => {
  const file = event.target.files[0]
  if (!file) return

  // 驗證檔案
  const validation = validateAvatarFile(file)
  if (!validation.isValid) {
    emit('upload-error', validation.message)
    return
  }

  // 🔧 除錯檔案資訊 (正確位置)
  debugFileUpload(file)

  // 設定選中的檔案和預覽
  selectedFile.value = file
  previewUrl.value = createFilePreview(file)
  showPreviewModal.value = true

  // 清空 input 值，允許重複選擇同一檔案
  event.target.value = ''
}

// 取消預覽
const cancelPreview = () => {
  showPreviewModal.value = false
  if (previewUrl.value) {
    revokeFilePreview(previewUrl.value)
    previewUrl.value = ''
  }
  selectedFile.value = null
}

// 確認上傳
const confirmUpload = async () => {
  if (!selectedFile.value) return

  uploading.value = true

  try {
    const result = await uploadAvatar(props.memberId, selectedFile.value)
    
    if (result.success) {
      emit('upload-success', result.message || '頭像上傳成功')
      showPreviewModal.value = false
      imageError.value = false
      
      // 清理預覽資源
      if (previewUrl.value) {
        revokeFilePreview(previewUrl.value)
        previewUrl.value = ''
      }
      selectedFile.value = null
    } else {
      emit('upload-error', result.message || '上傳失敗')
    }
  } catch (error) {
    console.error('上傳頭像錯誤:', error)
    
    // 更詳細的錯誤處理
    let errorMessage = '上傳過程中發生錯誤'
    
    if (error.response) {
      // 後端返回的錯誤
      if (error.response.data && error.response.data.message) {
        errorMessage = error.response.data.message
      } else if (error.response.status === 413) {
        errorMessage = '檔案太大，請選擇較小的檔案'
      } else if (error.response.status === 401) {
        errorMessage = '請先登入'
      } else if (error.response.status === 500) {
        errorMessage = '伺服器錯誤，請稍後再試'
      }
    } else if (error.code === 'NETWORK_ERROR') {
      errorMessage = '網路連線錯誤'
    }
    
    emit('upload-error', errorMessage)
  } finally {
    uploading.value = false
  }
}

// 確認刪除
const confirmDelete = () => {
  showDeleteModal.value = true
}

// 執行刪除
const executeDelete = async () => {
  deleting.value = true

  try {
    const result = await deleteAvatar(props.memberId)
    
    if (result.success) {
      emit('delete-success', result.message || '頭像刪除成功')
      showDeleteModal.value = false
      imageError.value = false
    } else {
      emit('delete-error', result.message || '刪除失敗')
    }
  } catch (error) {
    console.error('刪除頭像錯誤:', error)
    emit('delete-error', error.response?.data?.message || '刪除過程中發生錯誤')
  } finally {
    deleting.value = false
  }
}

// 監聽 avatarVersion 變化，重置錯誤狀態
watch(() => props.avatarVersion, () => {
  imageError.value = false
})

// 組件卸載時清理資源
onUnmounted(() => {
  if (previewUrl.value) {
    revokeFilePreview(previewUrl.value)
  }
})
</script>

<style scoped>
.avatar-upload-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.avatar-display {
  position: relative;
  cursor: pointer;
}

.avatar-frame {
  position: relative;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  border: 4px solid #e5e7eb;
  overflow: hidden;
  background: #f8fafc;
  transition: all 0.3s ease;
}

.avatar-frame:hover {
  border-color: #3b82f6;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.2);
}

.avatar-loading {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
}

.loading-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e5e7eb;
  border-top: 3px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

.avatar-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.avatar-frame:hover .avatar-image {
  transform: scale(1.05);
}

.default-avatar {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.avatar-initials {
  font-size: 2.5rem;
  font-weight: 700;
  color: white;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.avatar-frame:hover .avatar-overlay {
  opacity: 1;
}

.overlay-content {
  text-align: center;
  color: white;
}

.camera-icon {
  font-size: 1.5rem;
  display: block;
  margin-bottom: 4px;
}

.overlay-text {
  font-size: 0.75rem;
  font-weight: 500;
}

.upload-hint {
  margin: 8px 0 0 0;
  font-size: 0.75rem;
  color: #6b7280;
  text-align: center;
  line-height: 1.3;
}

.avatar-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
}

.preview-container {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.preview-image {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 12px;
  border: 2px solid #e5e7eb;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

/* 響應式調整 */
@media (max-width: 480px) {
  .avatar-frame {
    width: 100px;
    height: 100px;
  }
  
  .avatar-initials {
    font-size: 2rem;
  }
  
  .preview-image {
    width: 150px;
    height: 150px;
  }
  
  .avatar-actions {
    flex-direction: column;
    width: 100%;
  }
}
</style>