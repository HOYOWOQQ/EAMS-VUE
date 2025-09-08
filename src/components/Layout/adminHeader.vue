<template>
  <header class="admin-header">
    <div class="header-left">
      <!-- 側邊欄切換按鈕 -->
      <button class="sidebar-toggle" @click="$emit('toggle-sidebar')">
        <svg class="toggle-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      
      <!-- 後台系統品牌 -->
      <div class="system-brand">
        <div class="brand-icon">
          <i class="fas fa-user-shield"></i>
        </div>
        <div class="brand-info">
          <h1 class="system-title">{{ systemName }} - 管理後台</h1>
          <span class="system-subtitle">Administration Panel</span>
        </div>
      </div>
    </div>
    
    <!-- 中間空白區域 -->
    <div class="header-center"></div>
    
    <!-- 已登入狀態 -->
    <div class="admin-user-section">
      <!-- 時間顯示 -->
      <div class="time-display">
        <div class="current-time">
          <i class="fas fa-clock"></i>
          <span>{{ currentTime }}</span>
        </div>
      </div>
      
      <!-- 後台模式標記 -->
      <div class="admin-mode-badge">
        <i class="fas fa-shield-alt"></i>
        <span>後台模式</span>
      </div>
      
      <!-- 管理員用戶信息區 -->
      <div class="admin-user-info">
        <div class="user-details">
          <div class="user-text">
            <span class="user-name">{{ userName }}</span>
            <span class="user-role admin-role">
              <i class="fas fa-crown"></i>
              系統管理員
            </span>
          </div>
        </div>
        
        <div class="user-menu" @click="toggleDropdown">
          <img 
  class="user-avatar" 
  :src="userAvatar" 
  :alt="userName" 
  @error="handleAvatarError"
/>
          <div class="admin-crown">
            <i class="fas fa-crown"></i>
          </div>
          
          <!-- 簡化的下拉選單 -->
          <div v-if="showDropdown" class="admin-dropdown-menu" @click.stop>
            <div class="dropdown-header">
              <img 
  class="dropdown-avatar" 
  :src="userAvatar" 
  :alt="userName" 
  @error="handleAvatarError"
/>
              <div class="dropdown-user-info">
                <div class="dropdown-user-name">{{ userName }}</div>
                <div class="dropdown-admin-badge">
                  <i class="fas fa-crown"></i>
                  系統管理員
                </div>
              </div>
            </div>
            
            <div class="dropdown-divider"></div>
            
            <!-- 個人設定 -->
          
            <div class="dropdown-divider"></div>
            
            <!-- 前台切換 -->
            <div class="dropdown-item frontend-switch-item" @click="switchToFrontend">
              <i class="fas fa-user dropdown-icon"></i>
              切換到前台
            </div>
            
            
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { API_BASE_URL } from '@/config/api.js'

import defaultAvatarImg from '@/assets/images/default-avatar.jpg'

// 定義 props 和 emits
defineProps<{
  sidebarCollapsed?: boolean
}>()

defineEmits<{
  'toggle-sidebar': []
}>()

const router = useRouter()
const currentTime = ref('')
const showDropdown = ref(false)

// 基本狀態
const userName = ref('')
const userId = ref<number | null>(null)
const userAvatar = ref(defaultAvatarImg)
const systemName = ref('智慧校務系統')

// JWT工具函數
const getJwtToken = () => {
  return localStorage.getItem('jwtToken')
}

// 統一的JWT API請求函數
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = getJwtToken()
    const fullUrl = `${API_BASE_URL}${url}`
    const response = await fetch(fullUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      },
      ...options
    })
    return await response.json()
  } catch (error) {
    console.error('API 請求失敗:', error)
    throw error
  }
}

// 頭像載入錯誤處理
const handleAvatarError = () => {
  userAvatar.value = defaultAvatarImg
}

// 更新用戶頭像URL
const updateUserAvatar = () => {
  if (userId.value) {
    userAvatar.value = `${API_BASE_URL}/api/member/avatar?id=${userId.value}&v=${Date.now()}`
  }
}

// 監聽頭像更新事件
const handleAvatarUpdate = () => {
  updateUserAvatar()
}

// 獲取系統名稱
const getSystemName = async () => {
  try {
    const response = await apiRequest('/api/system-config/get/system/name')
    
    console.log('系統名稱 API 回應:', response)
    
    if (response && response.value) {
      systemName.value = response.value
    } else if (response && response.configValue) {
      systemName.value = response.configValue
    } else if (typeof response === 'string') {
      systemName.value = response
    }
    
    document.title = `${systemName.value} - 管理後台`
    
  } catch (error) {
    console.error('獲取系統名稱失敗:', error)
    console.warn('無法獲取系統名稱，使用預設值')
  }
}

// 檢查登入狀態並獲取用戶信息
const checkLoginStatus = async () => {
  console.log('檢查後台JWT登入狀態...')
  
  const token = getJwtToken()
  if (!token) {
    console.log('沒有JWT Token，跳轉到登入頁')
    router.push('/admin/login')
    return
  }
  
  try {
    console.log('直接向服務器驗證JWT Token...')
    const userInfo = await apiRequest('/api/auth/me')
    
    if (userInfo) {
      console.log('服務器驗證成功，用戶資訊:', userInfo)
      
      // 設置用戶狀態
      userName.value = userInfo.name?.replace(/\n/g, '').trim() || userInfo.username || '系統管理員'
      userId.value = userInfo.id || null
      
      // 設置動態用戶頭像
      if (userInfo.id) {
        userAvatar.value = `${API_BASE_URL}/api/member/avatar?id=${userInfo.id}&v=${Date.now()}`
      }
      
      console.log('後台JWT 登入狀態已確認')
      
    } else {
      console.log('服務器驗證失敗')
      router.push('/admin/login')
    }
  } catch (error) {
    console.error('檢查登入狀態失敗:', error)
    router.push('/admin/login')
  }
}

// 導航方法
const switchToFrontend = () => {
  // 記錄當前後台位置
  localStorage.setItem('adminLastPath', router.currentRoute.value.path)
  
  // 跳轉到前台
  const frontendPath = localStorage.getItem('frontendLastPath') || '/'
  router.push(frontendPath)
}

const goToProfile = () => {
  showDropdown.value = false
  router.push('/admin/profile')
}

const goToChangePassword = () => {
  showDropdown.value = false
  router.push('/admin/change-password')
}

const handleLogout = async () => {
  showDropdown.value = false
  
  try {
    // 清除管理員會話
    localStorage.removeItem('jwtToken')
    localStorage.removeItem('userInfo')
    localStorage.removeItem('adminLastPath')
    
    // 跳轉到管理員登入頁
    router.push('/admin/login')
  } catch (error) {
    console.error('登出錯誤:', error)
  }
}

const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value
}

// 更新時間
const updateTime = () => {
  const now = new Date()
  const hours = now.getHours().toString().padStart(2, '0')
  const minutes = now.getMinutes().toString().padStart(2, '0')
  const seconds = now.getSeconds().toString().padStart(2, '0')
  currentTime.value = `${hours}:${minutes}:${seconds}`
}

// 點擊外部關閉下拉選單
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement
  if (!target.closest('.user-menu')) {
    showDropdown.value = false
  }
}

let timeInterval: number

onMounted(async () => {
  updateTime()
  
  // 優先獲取系統名稱
  await getSystemName()
  
  // 檢查JWT登入狀態
  await checkLoginStatus()
  
  // 每秒更新時間
  timeInterval = setInterval(updateTime, 1000)
  
  // 監聽點擊外部事件
  document.addEventListener('click', handleClickOutside)
  
  // 監聽頭像更新事件
  window.addEventListener('avatar-updated', handleAvatarUpdate)
})

onUnmounted(() => {
  if (timeInterval) {
    clearInterval(timeInterval)
  }
  document.removeEventListener('click', handleClickOutside)
  
  // 移除頭像更新事件監聽
  window.removeEventListener('avatar-updated', handleAvatarUpdate)
})
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

.admin-header {
  height: 70px;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 4px 32px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  position: sticky;
  top: 0;
  z-index: 1000;
  color: white;
}

/* Header Left */
.header-left {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  flex: 1;
}

.sidebar-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border: none;
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.25);
}

.sidebar-toggle:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(245, 158, 11, 0.4);
}

.toggle-icon {
  width: 20px;
  height: 20px;
}

.system-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 1.25rem;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.25);
}

.brand-info {
  display: flex;
  flex-direction: column;
}

.system-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #f1f5f9;
  margin: 0;
  line-height: 1.2;
}

.system-subtitle {
  font-size: 0.8rem;
  color: #94a3b8;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Header Center */
.header-center {
  flex: 1;
}

/* Admin User Section */
.admin-user-section {
  display: flex;
  align-items: center;
  gap: 1.5rem;
  flex: 1;
  justify-content: flex-end;
}

/* 時間顯示 */
.time-display {
  display: flex;
  align-items: center;
}

.current-time {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  font-size: 0.9rem;
  color: #e2e8f0;
  font-weight: 500;
  font-family: 'Courier New', monospace;
}

/* 後台模式標記 */
.admin-mode-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%);
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: 600;
  color: white;
  box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
}

/* Admin User Info */
.admin-user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.user-details {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.25rem;
}

.user-text {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.user-name {
  font-size: 0.9rem;
  font-weight: 600;
  color: #f1f5f9;
  line-height: 1.2;
}

.admin-role {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  padding: 0.125rem 0.5rem;
  border-radius: 12px;
  font-weight: 500;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
}

/* User Menu */
.user-menu {
  position: relative;
  cursor: pointer;
}

.user-avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  border: 2px solid #f59e0b;
  transition: all 0.3s ease;
  object-fit: cover;
}

.user-avatar:hover {
  border-color: #fbbf24;
  transform: scale(1.05);
}

.admin-crown {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  color: white;
  border: 2px solid #1e293b;
  box-shadow: 0 2px 8px rgba(251, 191, 36, 0.4);
}

/* Admin Dropdown Menu */
.admin-dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-width: 280px;
  z-index: 1000;
  overflow: hidden;
  backdrop-filter: blur(20px);
  color: white;
}

.dropdown-header {
  padding: 1.5rem;
  background: rgba(245, 158, 11, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
}

.dropdown-avatar {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  border: 2px solid #f59e0b;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.dropdown-user-info {
  flex: 1;
}

.dropdown-user-name {
  font-size: 1rem;
  font-weight: 600;
  color: #f1f5f9;
  margin-bottom: 0.25rem;
}

.dropdown-admin-badge {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: #fbbf24;
  font-weight: 500;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.5rem;
  font-size: 0.9rem;
  color: #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.dropdown-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  transform: translateX(4px);
}

.dropdown-icon {
  width: 16px;
  height: 16px;
  color: #94a3b8;
  flex-shrink: 0;
}

.dropdown-item:hover .dropdown-icon {
  color: #f59e0b;
}

.dropdown-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.1) 50%, transparent 100%);
  margin: 0.5rem 0;
}

.frontend-switch-item {
  color: #3b82f6;
  font-weight: 600;
}

.frontend-switch-item:hover {
  background: rgba(59, 130, 246, 0.2);
  color: #60a5fa;
}

.frontend-switch-item .dropdown-icon {
  color: #3b82f6;
}

.logout-item {
  color: #ef4444;
  font-weight: 600;
}

.logout-item:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #f87171;
}

.logout-item .dropdown-icon {
  color: #ef4444;
}

/* Responsive Design */
@media (max-width: 768px) {
  .admin-header {
    padding: 0 1rem;
    height: 60px;
  }
  
  .system-brand .brand-info {
    display: none;
  }
  
  .admin-mode-badge {
    display: none;
  }
  
  .user-avatar {
    width: 38px;
    height: 38px;
  }
  
  .admin-crown {
    width: 16px;
    height: 16px;
    top: -6px;
    right: -6px;
    font-size: 0.6rem;
  }
  
  .admin-dropdown-menu {
    min-width: 250px;
    right: -1rem;
  }
}

@media (max-width: 480px) {
  .admin-header {
    padding: 0 0.75rem;
  }
  
  .header-left {
    gap: 0.75rem;
  }
  
  .admin-user-section {
    gap: 1rem;
  }
  
  .current-time {
    font-size: 0.8rem;
    padding: 0.375rem 0.75rem;
  }
}

/* Focus Styles for Accessibility */
.dropdown-item:focus {
  outline: 2px solid #f59e0b;
  outline-offset: 2px;
}
</style>