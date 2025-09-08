import { ref, reactive, computed } from 'vue'
import {
  fetchMemberProfile,
  updateMemberProfile,
  getAddPermission,
  getDeletePermission,
  gradeOptions,
  genderOptions,
  validatePassword,
  validateEmail,
  validatePhone,
  formatDate,
  formatDateTime,
  getRoleLabel,
  getStatusLabel,
  getVerifiedLabel,
  // 頭像相關 API
  uploadAvatar,
  deleteAvatar,
  getAvatarUrl,
  // 🔥 新增：JWT 權限檢查函數
  getCurrentUserFromToken,
  isTokenValid,
  hasPermission,
  canDeleteMember,
  canManageUsers
} from '@/api/member/member.js'

// ===== 🔥 更新：JWT 權限檢查函數 =====

/**
 * 檢查是否已認證
 */
function isAuthenticated() {
  return isTokenValid()
}

/**
 * 獲取當前用戶資訊（從 Token）
 */
async function getCurrentUserInfo() {
  try {
    const response = await fetchMemberProfile()
    return response
  } catch (error) {
    console.error('獲取當前用戶資訊失敗:', error)
    throw error
  }
}

/**
 * 🔥 更新：檢查是否為學生 - 使用權限系統
 */
export async function isStudent() {
  try {
    if (!isAuthenticated()) return false

    // 先從 token 快速檢查
    const tokenUser = getCurrentUserFromToken()
    if (tokenUser?.role === 'student') return true

    // 如果需要更詳細的資訊，可以調用 API
    const response = await getCurrentUserInfo()
    return response.member?.role === 'student'
  } catch {
    return false
  }
}

/**
 * 🔥 更新：檢查是否為教師 - 使用權限系統
 */
export async function isTeacher() {
  try {
    if (!isAuthenticated()) return false

    const tokenUser = getCurrentUserFromToken()
    if (tokenUser?.role === 'teacher') return true

    const response = await getCurrentUserInfo()
    return response.member?.role === 'teacher'
  } catch {
    return false
  }
}

/**
 * 🔥 更新：檢查是否為主任 - 改用權限檢查
 */
export async function isDirector() {
  try {
    if (!isAuthenticated()) return false

    // 改用權限檢查，而非職位字串比對
    return hasPermission('user.manage') || hasPermission('system.settings.manage')
  } catch {
    return false
  }
}

/**
 * 🔥 更新：檢查是否能查看會員列表 - 使用權限檢查
 */
export async function canViewMemberList() {
  return hasPermission('user.view') || hasPermission('user.manage')
}

/**
 * 🔥 更新：檢查是否能編輯用戶 - 使用權限檢查
 */
export async function canEditUser(targetUser) {
  if (!isAuthenticated()) return false

  const currentUser = getCurrentUserFromToken()
  if (!currentUser) return false

  // 可以編輯自己
  if (targetUser.id === currentUser.id) return true

  // 檢查管理權限
  if (hasPermission('user.manage')) return true

  // 教師可以編輯學生（如果有相關權限）
  if (hasPermission('user.edit') && targetUser.role === 'student') return true

  return false
}

/**
 * 🔥 更新：檢查是否能刪除用戶 - 使用權限檢查
 */
export async function canDeleteUser(targetUser) {
  if (!isAuthenticated()) return false
  const currentUser = getCurrentUserFromToken()
  if (!currentUser) return false

  try {
    // 優先使用前端 Token 檢查
    const hasDeletePerm = hasPermission('member.delete')

    if (!hasDeletePerm) {
      // 如果前端檢查沒有權限，再調用後端確認
      const res = await getDeletePermission()
      const hasBackendPerm = !!(res?.hasPermission ?? res?.canDelete)

      if (!hasBackendPerm) return false
    }

    // UX：前端避免出現「刪自己」，真正防線仍由後端把關
    return targetUser.id !== currentUser.id
  } catch {
    return false
  }
}

/**
 * 🔥 更新：檢查是否能變更狀態 - 使用權限檢查
 */
export async function canChangeStatus(targetUser) {
  if (!isAuthenticated()) return false

  const currentUser = getCurrentUserFromToken()
  if (!currentUser) return false

  // 只有有管理權限的人可以變更狀態，且不能變更自己
  return hasPermission('user.manage') && targetUser.id !== currentUser.id
}

/**
 * 🔥 更新：檢查是否能新增會員 - 使用權限檢查
 */
export async function canAddMember() {
  try {
    // 優先使用前端 Token 檢查
    if (hasPermission('member.create')) return true

    // 後端確認
    const res = await getAddPermission()
    return !!(res?.hasPermission ?? res?.canCreate)
  } catch {
    return false
  }
}

// ===== 主要的 Composable Function =====

export function useMemberProfile() {
  // 基本狀態
  const loading = ref(false)
  const submitting = ref(false)
  const error = ref(null)

  // 資料狀態
  const currentData = ref(null)
  const canEdit = ref(false)
  const editMode = ref(false)

  // 頭像相關狀態
  const avatarVersion = ref(0)
  const avatarUploading = ref(false)

  // 表單數據
  const formData = reactive({
    id: '',
    name: '',
    gender: '',
    birthday: '',
    email: '',
    phone: '',
    address: '',
    grade: '',
    enrollDate: '',
    guardianName: '',
    guardianPhone: '',
    specialty: '',
    hireDate: '',
    status: '',
    remark: ''
  })

  // 表單驗證錯誤
  const formErrors = reactive({
    name: '',
    email: '',
    phone: '',
    grade: '',
    guardianName: '',
    guardianPhone: ''
  })

  // 計算屬性
  const isStudentUser = computed(() => currentData.value?.member?.role === 'student')
  const isTeacherUser = computed(() => currentData.value?.member?.role === 'teacher')

  const canEditStatus = computed(() => {
    if (!canEdit.value || !currentData.value?.member) return false

    // 不能修改自己的狀態
    const currentUser = getCurrentUserFromToken()
    if (!currentUser) return false

    return currentUser.id !== currentData.value.member.id && hasPermission('user.manage')
  })

  // 頭像相關計算屬性
  const currentAvatarUrl = computed(() => {
    if (!currentData.value?.member?.id) return null
    return getAvatarUrl(currentData.value.member.id) + '?v=' + avatarVersion.value
  })

  // 選項數據
  const statusOptions = [
    { value: true, label: '啟用' },
    { value: false, label: '停用' }
  ]

  // 載入會員資料
  const loadProfile = async (memberId = null) => {
    loading.value = true
    error.value = null

    try {
      const params = memberId ? { id: memberId } : {}
      const response = await fetchMemberProfile(params)

      currentData.value = response
      canEdit.value = response.canEdit || false

      // 填充表單數據
      fillFormData(response)

      // 重置頭像版本號
      avatarVersion.value = Date.now()

      return { success: true }
    } catch (err) {
      // 處理認證過期
      if (err.response?.status === 401) {
        localStorage.removeItem('jwtToken')
        error.value = '登入已過期，請重新登入'
      } else {
        error.value = err.response?.data?.error || err.message || '載入個人資料失敗'
      }

      console.error('載入個人資料失敗:', err)
      return { success: false, message: error.value }
    } finally {
      loading.value = false
    }
  }

  // 填充表單數據
  const fillFormData = (data) => {
    const member = data.member
    const student = data.student
    const teacher = data.teacher

    // 基本資料
    formData.id = member.id
    formData.name = member.name || ''
    formData.email = member.email || ''
    formData.phone = member.phone || ''
    formData.status = member.status

    // 學生資料
    if (member.role === 'student' && student) {
      formData.gender = student.gender || ''
      formData.birthday = student.birthday || ''
      formData.address = student.address || ''
      formData.grade = student.grade?.toString() || ''
      formData.enrollDate = student.enrollDate || ''
      formData.guardianName = student.guardianName || ''
      formData.guardianPhone = student.guardianPhone || ''
      formData.remark = student.remark || ''
    }

    // 教師資料
    if (member.role === 'teacher' && teacher) {
      formData.gender = teacher.gender || ''
      formData.birthday = teacher.birthday || ''
      formData.address = teacher.address || ''
      formData.specialty = teacher.specialty || ''
      formData.hireDate = teacher.hireDate || ''
      formData.remark = teacher.remark || ''
    }
  }

  // 驗證表單
  const validateForm = () => {
    Object.keys(formErrors).forEach(key => {
      formErrors[key] = ''
    })

    let isValid = true

    if (!formData.name || formData.name.trim().length === 0) {
      formErrors.name = '請輸入姓名'
      isValid = false
    } else if (formData.name.trim().length > 50) {
      formErrors.name = '姓名長度不可超過50個字元'
      isValid = false
    }

    if (formData.email && !validateEmail(formData.email)) {
      formErrors.email = '請輸入有效的Email格式'
      isValid = false
    }

    if (formData.phone && !validatePhone(formData.phone)) {
      formErrors.phone = '請輸入有效的電話號碼'
      isValid = false
    }

    if (isStudentUser.value) {
      if (formData.grade && !gradeOptions.some(opt => opt.value === formData.grade)) {
        formErrors.grade = '請選擇有效的年級'
        isValid = false
      }

      if (formData.guardianPhone && !validatePhone(formData.guardianPhone)) {
        formErrors.guardianPhone = '請輸入有效的家長電話號碼'
        isValid = false
      }
    }

    return isValid
  }

  // 更新個人資料
  const updateProfile = async () => {
    if (!validateForm()) {
      return { success: false, message: '請檢查表單內容' }
    }

    submitting.value = true
    error.value = null

    try {
      const profileData = { ...formData }

      if (profileData.grade) {
        profileData.grade = profileData.grade.toString()
      }

      const response = await updateMemberProfile(profileData)

      if (response.success) {
        await loadProfile(formData.id)
        return { success: true, message: response.message || '資料更新成功' }
      } else {
        return { success: false, message: response.error || '更新失敗' }
      }
    } catch (err) {
      // 處理認證過期
      if (err.response?.status === 401) {
        localStorage.removeItem('jwtToken')
        error.value = '登入已過期，請重新登入'
      } else {
        error.value = err.response?.data?.error || err.message || '更新個人資料失敗'
      }

      console.error('更新個人資料失敗:', err)
      return { success: false, message: error.value }
    } finally {
      submitting.value = false
    }
  }

  // 頭像上傳處理
  const handleAvatarUpload = async (memberId, avatarFile) => {
    avatarUploading.value = true

    try {
      const result = await uploadAvatar(memberId, avatarFile)

      if (result.success) {
        avatarVersion.value = Date.now()
        return { success: true, message: result.message || '頭像上傳成功' }
      } else {
        return { success: false, message: result.message || '上傳失敗' }
      }
    } catch (error) {
      console.error('上傳頭像失敗:', error)

      let message = '上傳過程中發生錯誤'
      if (error.response?.status === 401) {
        localStorage.removeItem('jwtToken')
        message = '登入已過期，請重新登入'
      } else if (error.response?.data?.message) {
        message = error.response.data.message
      }

      return { success: false, message }
    } finally {
      avatarUploading.value = false
    }
  }

  // 頭像刪除處理
  const handleAvatarDelete = async (memberId) => {
    try {
      const result = await deleteAvatar(memberId)

      if (result.success) {
        avatarVersion.value = Date.now()
        return { success: true, message: result.message || '頭像刪除成功' }
      } else {
        return { success: false, message: result.message || '刪除失敗' }
      }
    } catch (error) {
      console.error('刪除頭像失敗:', error)

      let message = '刪除過程中發生錯誤'
      if (error.response?.status === 401) {
        localStorage.removeItem('jwtToken')
        message = '登入已過期，請重新登入'
      } else if (error.response?.data?.message) {
        message = error.response.data.message
      }

      return { success: false, message }
    }
  }

  // 切換帳戶狀態
  const toggleMemberStatus = async (memberId, action) => {
    if (!canEditStatus.value) {
      return { success: false, message: '無權限執行此操作' }
    }

    try {
      const params = {
        id: memberId,
        [action]: '1'
      }

      const response = await fetchMemberProfile(params)

      if (response.success) {
        await loadProfile(memberId)
        return { success: true, message: response.message }
      } else {
        return { success: false, message: response.message || '操作失敗' }
      }
    } catch (err) {
      console.error('切換帳戶狀態失敗:', err)

      let message = '切換帳戶狀態失敗'
      if (err.response?.status === 401) {
        localStorage.removeItem('jwtToken')
        message = '登入已過期，請重新登入'
      }

      return { success: false, message }
    }
  }

  // 重置表單
  const resetForm = () => {
    if (currentData.value) {
      fillFormData(currentData.value)
    }

    Object.keys(formErrors).forEach(key => {
      formErrors[key] = ''
    })
  }

  // 工具方法
  const getDisplayValue = (field) => {
    if (isStudentUser.value && currentData.value?.student) {
      return currentData.value.student[field] || ''
    } else if (isTeacherUser.value && currentData.value?.teacher) {
      return currentData.value.teacher[field] || ''
    }
    return ''
  }

  const getGradeText = (grade) => {
    if (!grade) return ''
    const gradeOption = gradeOptions.find(opt => opt.value === grade.toString())
    return gradeOption ? gradeOption.label : `${grade}年級`
  }

  const getRoleBadgeClass = () => {
    const role = currentData.value?.member?.role
    if (role === 'student') return 'role-student'
    if (role === 'teacher') return 'role-teacher'
    return 'role-other'
  }

  const getRoleBadgeText = () => {
    const role = currentData.value?.member?.role
    if (role === 'student') return '🎓 學生帳戶'
    if (role === 'teacher') return '👨‍🏫 教師帳戶'
    return '👤 ' + (role || '未知')
  }

  const getStatusDisplay = () => {
    const status = currentData.value?.member?.status
    return {
      class: status ? 'status-active' : 'status-inactive',
      text: status ? '✅ 啟用' : '❌ 停用'
    }
  }

  const getVerifiedDisplay = () => {
    const verified = currentData.value?.member?.verified
    return {
      class: verified ? 'status-verified' : 'status-unverified',
      text: verified ? '✅ 已驗證' : '⏳ 未驗證'
    }
  }

  const getGenderDisplay = (gender) => {
    const genderMap = {
      'M': '男',
      'F': '女',
      '男': '男',
      '女': '女'
    }
    return genderMap[gender] || gender || '-'
  }

  // 檢查認證狀態
  const checkAuthStatus = () => {
    return isAuthenticated()
  }

  // 獲取當前用戶資訊
  const getCurrentUser = () => {
    return getCurrentUserFromToken()
  }

  return {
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
    isStudent: isStudentUser,
    isTeacher: isTeacherUser,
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

    // 認證相關方法
    checkAuthStatus,
    getCurrentUser,
    getCurrentUserInfo,

    // 工具方法
    getDisplayValue,
    getGradeText,
    getRoleBadgeClass,
    getRoleBadgeText,
    getStatusDisplay,
    getVerifiedDisplay,
    getGenderDisplay,
    formatDate,
    formatDateTime,
    getRoleLabel
  }
}