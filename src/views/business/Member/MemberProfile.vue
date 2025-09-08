<template>
  <div>
    <!-- 載入中 -->
    <div v-if="loading">
      <Skeleton width="40px" height="40px" />
      <p>正在載入個人資料...</p>
    </div>

    <!-- 查無資料 -->
    <div v-else-if="!currentData">
      <div style="text-align: center; padding: 60px 20px;">
        <div style="font-size: 48px; margin-bottom: 16px;">📋</div>
        <h3>查無會員資料</h3>
        <p>請檢查網址或聯繫系統管理員</p>
      </div>
    </div>

    <!-- 主要內容 -->
    <div v-else>
      <!-- 頭像與基本資訊區域 - 使用 BaseSection -->
      <BaseSection style="margin-bottom: 24px;">
        <div style="display: flex; align-items: center; gap: 24px;">
          <!-- 頭像區域 -->
          <AvatarUpload
            :member-id="currentData?.member?.id"
            :member-name="currentData?.member?.name"
            :edit-mode="editMode && canEdit"
            :avatar-version="avatarVersion"
            @upload-success="handleAvatarSuccess"
            @upload-error="handleAvatarError"
            @delete-success="handleAvatarSuccess"
            @delete-error="handleAvatarError"
          />
          
          <!-- 基本資訊 -->
          <div style="flex: 1;">
            <h2 style="margin: 0 0 8px 0; font-size: 24px; font-weight: 600;">
              {{ currentData?.member?.name }}
            </h2>
            <p style="margin: 0 0 12px 0; color: #6b7280;">
              {{ currentData?.member?.account }}
            </p>
            <div :class="getRoleBadgeClass()" style="display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: 500;">
              {{ getRoleBadgeText() }}
            </div>
          </div>
          <BaseButton 
            v-if="!editMode && canEdit" 
            type="button"
            variant="primary"
            @click="enterEditMode"
          >
            📝 編輯資料
          </BaseButton>
        </div>
      </BaseSection>

      <!-- 表單容器 -->
      <form @submit.prevent="handleSubmit">
        <!-- 基本資料 - 使用 BaseSection -->
        <BaseSection style="margin-bottom: 24px;">
          <template #header>
            <h3 style="margin: 0; font-size: 18px; font-weight: 600;">👤 基本資料</h3>
          </template>
          
          <div style="display: grid; grid-template-columns: 200px 300px 150px 200px; gap: 20px;">
            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                帳號
              </label>
              <div style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; color: #6b7280;">
                {{ currentData.member.account }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                姓名
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.name"
                :state="formErrors.name ? 'error' : 'normal'"
                :message="formErrors.name"
                placeholder="請輸入姓名"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ currentData.member.name }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                性別
              </label>
              <BaseSelect
                v-if="editMode && canEdit"
                v-model="formData.gender"
                :options="genderOptions"
                placeholder="請選擇性別"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ getGenderDisplay(getDisplayValue('gender')) }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                生日
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.birthday"
                type="date"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ formatDate(getDisplayValue('birthday')) }}
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 聯絡資訊 - 使用 BaseSection -->
<BaseSection style="margin-bottom: 24px;">
  <template #header>
    <h3 style="margin: 0; font-size: 18px; font-weight: 600;">📧 聯絡資訊</h3>
  </template>
  
  <div style="display: grid; grid-template-columns: 300px 200px 400px; gap: 20px;">
    <div>
      <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
        Email
      </label>
      <BaseInput
        v-if="editMode && canEdit"
        v-model="formData.email"
        type="email"
        :state="formErrors.email ? 'error' : 'normal'"
        :message="formErrors.email"
        placeholder="請輸入Email"
      />
      <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
        {{ currentData.member.email || '-' }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
        電話
      </label>
      <BaseInput
        v-if="editMode && canEdit"
        v-model="formData.phone"
        :state="formErrors.phone ? 'error' : 'normal'"
        :message="formErrors.phone"
        placeholder="請輸入電話號碼"
      />
      <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
        {{ currentData.member.phone || '-' }}
      </div>
    </div>

    <div>
      <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
        地址
      </label>
      <BaseInput
        v-if="editMode && canEdit"
        v-model="formData.address"
        placeholder="請輸入地址"
      />
      <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
        {{ getDisplayValue('address') || '-' }}
      </div>
    </div>
  </div>
</BaseSection>

        <!-- 學生專屬資料 - 使用 BaseSection -->
        <BaseSection v-if="isStudent && currentData.student" style="margin-bottom: 24px;">
          <template #header>
            <h3 style="margin: 0; font-size: 18px; font-weight: 600;">🎓 學生資料</h3>
          </template>
          
          <div style="display: grid; grid-template-columns: 150px 200px 200px 180px; gap: 20px;">
            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                年級
              </label>
              <BaseSelect
                v-if="editMode && canEdit"
                v-model="formData.grade"
                :options="gradeOptions"
                placeholder="請選擇年級"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <div>{{ currentData.student.grade || '-' }}</div>
                  <span style="color: #6b7280; font-size: 14px;">
                    {{ getGradeText(currentData.student.grade) }}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                入學日
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.enrollDate"
                type="date"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ formatDate(currentData.student.enrollDate) }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                家長姓名
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.guardianName"
                placeholder="請輸入家長姓名"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ currentData.student.guardianName || '-' }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                家長電話
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.guardianPhone"
                placeholder="請輸入家長電話"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ currentData.student.guardianPhone || '-' }}
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 教師專屬資料 - 使用 BaseSection -->
        <BaseSection v-if="isTeacher && currentData.teacher" style="margin-bottom: 24px;">
          <template #header>
            <h3 style="margin: 0; font-size: 18px; font-weight: 600;">👨‍🏫 教師資料</h3>
          </template>
          
          <div style="display: grid; grid-template-columns: 200px 200px 150px; gap: 20px;">
            <!-- <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                專長
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.specialty"
                placeholder="請輸入專長"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ currentData.teacher.specialty || '-' }}
              </div>
            </div> -->

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                到職日
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.hireDate"
                type="date"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ formatDate(currentData.teacher.hireDate) }}
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                職位
              </label>
              <div style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb; color: #6b7280;">
                {{ currentData.teacher.position || '-' }}
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 帳戶狀態 - 使用 BaseSection -->
        <BaseSection style="margin-bottom: 24px;">
          <template #header>
            <h3 style="margin: 0; font-size: 18px; font-weight: 600;">🔐 帳戶狀態</h3>
          </template>
          
          <div style="display: grid; grid-template-columns: 150px 150px 250px; gap: 20px;">
            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                帳戶狀態
              </label>
              <BaseSelect
                v-if="editMode && canEdit && canEditStatus"
                v-model="formData.status"
                :options="statusOptions"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                <span :class="getStatusDisplay().class">
                  {{ getStatusDisplay().text }}
                </span>
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                Email驗證
              </label>
              <div style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                <span :class="getVerifiedDisplay().class">
                  {{ getVerifiedDisplay().text }}
                </span>
              </div>
            </div>

            <div>
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                建立時間
              </label>
              <div style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ formatDateTime(currentData.member.createTime) }}
              </div>
            </div>

            <div style="grid-column: 1 / -1; max-width: 500px;">
              <label style="display: block; margin-bottom: 8px; font-weight: 500; color: #6b7280; font-size: 14px;">
                備註
              </label>
              <BaseInput
                v-if="editMode && canEdit"
                v-model="formData.remark"
                placeholder="請輸入備註"
              />
              <div v-else style="padding: 12px 16px; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
                {{ getDisplayValue('remark') || '-' }}
              </div>
            </div>
          </div>
        </BaseSection>

        <!-- 操作按鈕區域 -->
        <div v-if="editMode" style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e5e7eb;">
          <BaseButton 
            type="button"
            variant="secondary"
            @click="cancelEdit"
          >
            ❌ 取消編輯
          </BaseButton>
          
          <BaseButton 
            type="submit" 
            variant="primary"
            :loading="submitting"
          >
            💾 儲存變更
          </BaseButton>
        </div>
      </form>
    </div>

    <!-- 確認對話框 -->
    <BaseModal :open="showConfirmModal" @close="showConfirmModal = false">
      <div style="text-align: center; padding: 20px;">
        <div style="font-size: 48px; margin-bottom: 16px;">💾</div>
        <h3 style="margin-bottom: 12px;">確定要儲存變更嗎？</h3>
        <p style="color: #6b7280; margin-bottom: 24px;">系統將更新個人資料</p>
        
        <div style="display: flex; justify-content: center; gap: 12px;">
          <BaseButton @click="showConfirmModal = false" variant="secondary">
            取消
          </BaseButton>
          <BaseButton @click="confirmSave" variant="primary" :loading="submitting">
            確定儲存
          </BaseButton>
        </div>
      </div>
    </BaseModal>

    <!-- Toast 訊息 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'
import BaseSection from '@/components/base/BaseSection.vue'
import ToastHost from '@/components/base/ToastHost.vue'
import Skeleton from '@/components/base/Skeleton.vue'
import PageTitleBar from '@/components/base/PageTitleBar.vue'
// 引入頭像上傳組件
import AvatarUpload from '@/components/base/AvatarUpload.vue'

// 引入我們的 composable
import { useMemberProfile } from '@/composables/member/useMemberProfile.js'

const route = useRoute()
const router = useRouter()

// 使用 composable
const {
  // 狀態
  loading,
  submitting,
  error,
  currentData,
  canEdit,
  editMode,
  
  // 頭像相關狀態
  avatarVersion,
  avatarUploading,
  currentAvatarUrl,
  
  // 表單數據
  formData,
  formErrors,
  
  // 計算屬性
  isStudent,
  isTeacher,
  canEditStatus,
  
  // 選項數據
  gradeOptions,
  genderOptions,
  statusOptions,
  
  // 方法
  loadProfile,
  updateProfile,
  toggleMemberStatus,
  resetForm,
  validateForm,
  
  // 頭像相關方法
  handleAvatarUpload,
  handleAvatarDelete,
  
  // 工具方法
  getDisplayValue,
  getGradeText,
  getRoleBadgeClass,
  getRoleBadgeText,
  getStatusDisplay,
  getVerifiedDisplay,
  getGenderDisplay,
  formatDate,
  formatDateTime
} = useMemberProfile()

// 組件狀態
const showConfirmModal = ref(false)
const toastMessages = ref([])
const toastId = ref(0)

// 從URL參數判斷是否為編輯模式
const checkEditMode = () => {
  editMode.value = route.query.edit === '1'
}

// 取得會員ID（從URL參數或session）
const getMemberId = () => {
  // 如果URL有id參數就用URL的，否則取得當前登入用戶的資料
  return route.query.id ? parseInt(route.query.id) : null
}

// 處理表單提交
const handleSubmit = () => {
  if (!validateForm()) {
    showToast('請檢查表單內容', 'error')
    return
  }
  showConfirmModal.value = true
}

// confirmSave 方法
const confirmSave = async () => {
  showConfirmModal.value = false
  
  const result = await updateProfile()
  
  if (result.success) {
    showToast(result.message, 'success')
    
    // 立即離開編輯模式
    editMode.value = false
    
    // 正確移除 edit 參數
    const newQuery = { ...route.query }
    delete newQuery.edit
    
    // 縮短延遲時間並確保狀態同步
    setTimeout(() => {
      router.replace({ query: newQuery })
    }, 800)
    
  } else {
    showToast(result.message, 'error')
  }
}

// 確保路由變化時同步編輯狀態
watch(() => route.query.edit, (newEdit) => {
  editMode.value = newEdit === '1'
}, { immediate: true })

// 取消編輯方法也需要同步修改
const cancelEdit = () => {
  resetForm()
  editMode.value = false
  
  const newQuery = { ...route.query }
  delete newQuery.edit
  router.replace({ query: newQuery })
}

// 進入編輯模式方法
const enterEditMode = () => {
  editMode.value = true
  router.push({ query: { ...route.query, edit: '1' } })
}

// 切換帳戶狀態
const toggleStatus = async (action) => {
  const memberId = currentData.value?.member?.id
  if (!memberId) return
  
  const actionText = action === 'enable' ? '啟用' : '停用'
  if (!confirm(`確定要${actionText}此帳號嗎？`)) return
  
  try {
    const response = await fetch('http://localhost:8080/EAMS/api/member/status', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ 
        id: memberId, 
        action: action 
      })
    })
    
    if (response.ok) {
      const result = await response.json()
      showToast(result.message || `帳號已${actionText}`, 'success')
      
      // 重新載入資料
      setTimeout(() => {
        loadProfile(memberId)
      }, 500)
    } else {
      const errorData = await response.json()
      showToast(errorData.error || `${actionText}失敗`, 'error')
    }
    
  } catch (error) {
    console.error('切換帳戶狀態錯誤:', error)
    showToast(`${actionText}過程中發生錯誤`, 'error')
  }
}

// 頭像上傳成功處理
const handleAvatarSuccess = (message) => {
  showToast(message, 'success')
  // 觸發頭像版本更新
  avatarVersion.value = Date.now()
  // 新增：通知Header組件更新頭像
  window.dispatchEvent(new CustomEvent('avatar-updated'))
}

// 頭像上傳錯誤處理
const handleAvatarError = (message) => {
  showToast(message, 'error')
}

// Toast 訊息處理
const showToast = (message, type = 'info') => {
  const id = ++toastId.value
  toastMessages.value.push({
    id,
    text: message,
    type
  })
  setTimeout(() => removeToast(id), type === 'error' ? 5000 : 3000)
}

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id)
  if (index > -1) {
    toastMessages.value.splice(index, 1)
  }
}

// 監聽路由變化
watch(() => route.query.edit, () => {
  checkEditMode()
})

// 監聽錯誤狀態
watch(error, (newError) => {
  if (newError) {
    showToast(newError, 'error')
  }
})

// 組件掛載
onMounted(async () => {
  checkEditMode()
  
  const memberId = getMemberId()
  const result = await loadProfile(memberId)
  
  if (!result.success) {
    if (result.message?.includes('請先登入') || result.message?.includes('401')) {
      router.push('/login')
    }
  }
})
</script>