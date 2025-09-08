import axios from 'axios'

// 配置 axios 基礎設定
const api = axios.create({
  baseURL: 'http://localhost:8080/EAMS',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// 添加請求攔截器
api.interceptors.request.use(
  config => {
    console.log('🚀 發送 API 請求:', config.method?.toUpperCase(), config.url)

    const token = localStorage.getItem('jwtToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
      console.log('✅ 已添加 JWT Token 到請求頭')
      console.log('🔍 Token 前50字符:', token.substring(0, 50))
    } else {
      console.log('❌ 沒有 JWT Token')
    }

    return config
  },
  error => {
    console.error('❌ 請求攔截器錯誤:', error)
    return Promise.reject(error)
  }
)

// 添加響應攔截器
api.interceptors.response.use(
  res => {
    console.log('✅ API 響應成功:', res.config.url, '狀態碼:', res.status)
    return res
  },
  err => {
    const status = err.response?.status
    const url = err.config?.url

    console.error('❌ API 響應失敗:', url, '狀態碼:', status)
    console.error('❌ 錯誤詳情:', err.response?.data)

    if (status === 401) {
      console.error('❌ 401 未授權，清除 Token')
      localStorage.removeItem('jwtToken')
    }

    return Promise.reject(err)
  }
)

// ===== 會員列表相關 API =====

/**
 * 取得會員列表（支持篩選）
 */
export function fetchMemberList(params = {}) {
  return api.get('/api/member/list', { params })
    .then(res => res.data)
    .catch(error => {
      console.error('獲取會員列表失敗:', error)
      throw error
    })
}

/**
 * 🔥 更新：檢查新增會員權限 - 使用權限字串
 */
export function getAddPermission() {
  return api.get('/api/member/add-permission')
    .then(res => res.data)
    .catch(error => {
      console.error('取得新增權限失敗:', error)
      throw error
    })
}

/**
 * 🔥 更新：檢查刪除會員權限 - 使用權限字串
 */
export function getDeletePermission() {
  return api.get('/api/member/delete-permission')
    .then(res => res.data)
    .catch(error => {
      console.error('取得刪除權限失敗:', error)
      throw error
    })
}

/**
 * 取得所有學生列表
 */
export function fetchStudentList() {
  return api.get('/api/member/student/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取學生列表失敗:', error)
      throw error
    })
}

/**
 * 取得所有教師列表
 */
export function fetchTeacherList() {
  return api.get('/api/member/teacher/all')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取教師列表失敗:', error)
      throw error
    })
}

// ===== 會員新增相關 API =====

/**
 * 新增會員
 */
export function addMember(memberData) {
  return api.post('/api/member/add', memberData)
    .then(res => res.data)
    .catch(error => {
      console.error('新增會員失敗:', error)
      throw error
    })
}

/**
 * 檢查帳號是否可用
 */
export function checkAccountAvailability(account) {
  return api.get('/api/member/check-account', { params: { account } })
    .then(res => res.data)
    .catch(error => {
      console.error('檢查帳號可用性失敗:', error)
      throw error
    })
}

/**
 * 檢查Email是否可用
 */
export function checkEmailAvailability(email) {
  return api.get('/api/member/check-email', { params: { email } })
    .then(res => res.data)
    .catch(error => {
      console.error('檢查Email可用性失敗:', error)
      throw error
    })
}

// ===== 會員刪除相關 API =====

/**
 * 刪除單一會員
 */
export function deleteMember(memberId) {
  return api.delete(`/api/member/delete/${memberId}`)
    .then(res => res.data)
    .catch(error => {
      console.error('刪除會員失敗:', error)
      throw error
    })
}

/**
 * 取得會員刪除確認資訊
 */
export function getMemberDeleteInfo(memberId) {
  return api.get(`/api/member/delete-info/${memberId}`)
    .then(res => res.data)
    .catch(error => {
      console.error('獲取會員刪除資訊失敗:', error)
      throw error
    })
}

/**
 * 取得可刪除會員列表
 */
export function getDeletableMembers() {
  return api.get('/api/member/deletable-members')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取可刪除會員列表失敗:', error)
      throw error
    })
}

// ===== 🔥 新增：JWT 權限檢查工具函數 =====

/**
 * 從 JWT Token 中解析用戶權限
 */
export function getCurrentUserPermissionsFromToken() {
  try {
    const token = localStorage.getItem('jwtToken')
    if (!token) return []

    // 解析 JWT Token 的 payload（注意：這只是解析，不是驗證）
    const payload = JSON.parse(atob(token.split('.')[1]))
    return payload.permissions || []
  } catch (error) {
    console.error('解析 JWT Token 失敗:', error)
    return []
  }
}

/**
 * 檢查當前用戶是否有指定權限
 */
export function hasPermission(permissionCode) {
  const permissions = getCurrentUserPermissionsFromToken()
  return permissions.includes(permissionCode)
}

/**
 * 檢查是否可以新增會員（前端快速檢查）
 */
export function canAddMember() {
  return hasPermission('user.manage')
}

/**
 * 檢查是否可以刪除會員（前端快速檢查）
 */
export function canDeleteMember() {
  return hasPermission('user.manage')
}

/**
 * 檢查是否可以管理用戶（前端快速檢查）
 */
export function canManageUsers() {
  return hasPermission('user.manage')
}

/**
 * 獲取當前用戶基本資訊
 */
export function getCurrentUserFromToken() {
  try {
    const token = localStorage.getItem('jwtToken')
    if (!token) return null

    const payload = JSON.parse(atob(token.split('.')[1]))
    return {
      id: payload.userId ?? payload.id ?? null,
      username: payload.username ?? payload.sub ?? null,
      name: payload.name ?? null,
      role: payload.role ?? null,
      permissions: payload.permissions || []
    }
  } catch (error) {
    console.error('解析 JWT Token 失敗:', error)
    return null
  }
}

/**
 * 檢查 Token 是否有效且未過期
 */
export function isTokenValid() {
  try {
    const token = localStorage.getItem('jwtToken')
    if (!token) return false

    const payload = JSON.parse(atob(token.split('.')[1]))
    const currentTime = Math.floor(Date.now() / 1000)
    return payload.exp > currentTime
  } catch {
    return false
  }
}

// ===== 會員資料相關 API =====

/**
 * 取得會員個人資料
 */
export function fetchMemberProfile(params = {}) {
  return api.get('/api/member/profile', { params })
    .then(res => res.data)
    .catch(error => {
      console.error('獲取會員資料失敗:', error)
      throw error
    })
}

/**
 * 更新會員個人資料
 */
export function updateMemberProfile(profileData) {
  return api.post('/api/member/profile', profileData)
    .then(res => res.data)
    .catch(error => {
      console.error('更新會員資料失敗:', error)
      throw error
    })
}

// ===== 密碼相關 API =====

/**
 * 取得密碼修改頁面資料
 */
export function getChangePasswordData() {
  return api.get('/api/member/change-password')
    .then(res => res.data)
    .catch(error => {
      console.error('獲取密碼修改資料失敗:', error)
      throw error
    })
}

/**
 * 修改密碼
 */
export function changePassword(passwordData) {
  return api.post('/api/member/change-password', passwordData)
    .then(res => res.data)
    .catch(error => {
      console.error('修改密碼失敗:', error)
      throw error
    })
}

// ===== 密碼重設相關 API =====

/**
 * 請求密碼重設（發送重設連結）
 */
export function requestPasswordReset(requestData) {
  return api.post('/api/member/reset-password/request', requestData)
    .then(res => res.data)
    .catch(error => {
      console.error('請求密碼重設失敗:', error)
      throw error
    })
}

/**
 * 忘記密碼（兼容舊API，實際上調用統一的重設API）
 */
export function forgotPassword(requestData) {
  return api.post('/api/member/forgot-password', requestData)
    .then(res => res.data)
    .catch(error => {
      console.error('忘記密碼處理失敗:', error)
      throw error
    })
}

/**
 * 驗證密碼重設Token
 */
export function verifyResetToken(id, token) {
  return api.get('/api/member/reset-password/verify', {
    params: { id, token }
  })
    .then(res => res.data)
    .catch(error => {
      console.error('驗證重設Token失敗:', error)
      throw error
    })
}

/**
 * 確認密碼重設
 */
export function confirmPasswordReset(requestData) {
  return api.post('/api/member/reset-password/confirm', requestData)
    .then(res => res.data)
    .catch(error => {
      console.error('確認密碼重設失敗:', error)
      throw error
    })
}

// ===== Email驗證相關 API =====

/**
 * 請求Email驗證
 */
export function requestEmailVerification(requestData) {
  return api.post('/api/member/verify-email/request', requestData)
    .then(res => res.data)
    .catch(error => {
      console.error('請求Email驗證失敗:', error)
      throw error
    })
}

/**
 * 確認Email驗證
 */
export function confirmEmailVerification(id, token) {
  return api.get('/api/member/verify-email/confirm', {
    params: { id, token }
  })
    .then(res => res.data)
    .catch(error => {
      console.error('確認Email驗證失敗:', error)
      throw error
    })
}

// ===== 工具函數 =====

/**
 * 格式化日期顯示
 */
export function formatDate(dateString) {
  if (!dateString) return '-'
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    })
  } catch (e) {
    return dateString
  }
}

/**
 * 格式化日期時間顯示
 */
export function formatDateTime(datetimeString) {
  if (!datetimeString) return '-'
  try {
    const date = new Date(datetimeString)
    return date.toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (e) {
    return datetimeString
  }
}

/**
 * 角色名稱轉換
 */
export function getRoleLabel(role) {
  const roleMap = {
    'student': '學生',
    'teacher': '教師',
    'admin': '管理員',
    '主任': '主任'
  }
  return roleMap[role] || role
}

/**
 * 狀態顯示處理
 */
export function getStatusLabel(status) {
  return status ? '啟用' : '停用'
}

/**
 * 狀態CSS類別
 */
export function getStatusClass(status) {
  return status ? 'status-active' : 'status-inactive'
}

/**
 * 驗證狀態顯示
 */
export function getVerifiedLabel(verified) {
  return verified ? '已驗證' : '未驗證'
}

/**
 * 驗證狀態CSS類別
 */
export function getVerifiedClass(verified) {
  return verified ? 'verified-yes' : 'verified-no'
}

/**
 * 年級選項
 */
export const gradeOptions = [
  { value: '1', label: '一年級' },
  { value: '2', label: '二年級' },
  { value: '3', label: '三年級' },
]

/**
 * 角色選項
 */
export const roleOptions = [
  { value: 'student', label: '學生' },
  { value: 'teacher', label: '教師' }
]

/**
 * 性別選項
 */
export const genderOptions = [
  { value: '男', label: '男' },
  { value: '女', label: '女' }
]

/**
 * 驗證密碼強度
 */
export function validatePassword(password) {
  if (!password) {
    return { isValid: false, message: '密碼不可為空' }
  }

  if (password.length < 8) {
    return { isValid: false, message: '密碼長度至少需要 8 個字元' }
  }

  const hasLetter = /[a-zA-Z]/.test(password)
  const hasNumber = /\d/.test(password)

  if (!hasLetter) {
    return { isValid: false, message: '密碼必須包含至少一個英文字母' }
  }

  if (!hasNumber) {
    return { isValid: false, message: '密碼必須包含至少一個數字' }
  }

  return { isValid: true, message: '' }
}

/**
 * 驗證Email格式
 */
export function validateEmail(email) {
  if (!email) return false
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * 驗證電話格式
 */
export function validatePhone(phone) {
  if (!phone) return true // 電話為選填
  const phoneRegex = /^[0-9-+\s()]{8,20}$/
  return phoneRegex.test(phone)
}

// ===== 頭像相關 API =====

/**
 * 上傳會員頭像
 */
export function uploadAvatar(memberId, avatarFile) {
  const formData = new FormData()

  if (memberId) {
    formData.append('id', memberId)
  }
  formData.append('avatar', avatarFile)

  return api.post('/api/member/avatar/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
    .then(res => res.data)
    .catch(error => {
      console.error('上傳頭像失敗:', error)
      throw error
    })
}

/**
 * 取得會員頭像 URL
 */
export function getAvatarUrl(memberId = null) {
  const params = memberId ? `?id=${memberId}` : ''
  return `${api.defaults.baseURL}/api/member/avatar${params}`
}

/**
 * 刪除會員頭像
 */
export function deleteAvatar(memberId = null) {
  const params = memberId ? { id: memberId } : {}

  return api.delete('/api/member/avatar/delete', { params })
    .then(res => res.data)
    .catch(error => {
      console.error('刪除頭像失敗:', error)
      throw error
    })
}

// ===== 頭像工具函數 =====

/**
 * 驗證頭像檔案
 */
export function validateAvatarFile(file) {
  if (!file) {
    return { isValid: false, message: '請選擇檔案' }
  }

  // 檢查檔案類型
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
  if (!allowedTypes.includes(file.type)) {
    return { isValid: false, message: '檔案格式不支援，請選擇 JPG、PNG 或 GIF 格式' }
  }

  // 檢查檔案大小 (5MB)
  const maxSize = 5 * 1024 * 1024
  if (file.size > maxSize) {
    return { isValid: false, message: '檔案大小不可超過 5MB' }
  }

  return { isValid: true, message: '' }
}

/**
 * 產生檔案預覽 URL
 */
export function createFilePreview(file) {
  return URL.createObjectURL(file)
}

/**
 * 清理檔案預覽 URL
 */
export function revokeFilePreview(url) {
  URL.revokeObjectURL(url)
}

/**
 * 除錯：檢查 session 狀態
 */
export function debugSession() {
  return api.get('/api/member/debug/session')
    .then(res => {
      console.log('Session 除錯資訊:', res.data)
      return res.data
    })
    .catch(error => {
      console.error('Session 除錯失敗:', error)
      throw error
    })
}

/**
 * 除錯：測試檔案上傳（不實際上傳）
 */
export function debugFileUpload(file) {
  console.log('檔案除錯資訊:')
  console.log('- 檔案名稱:', file.name)
  console.log('- 檔案大小:', file.size, 'bytes')
  console.log('- 檔案類型:', file.type)
  console.log('- 最後修改:', file.lastModified)

  // 驗證檔案
  const validation = validateAvatarFile(file)
  console.log('- 檔案驗證:', validation)

  return validation
}
export { api };