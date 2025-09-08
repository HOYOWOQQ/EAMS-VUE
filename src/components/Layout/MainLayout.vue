<template>
  <div class="modern-layout">
    <!-- Header -->
    <Header @toggle-sidebar="toggleSidebar" :sidebar-collapsed="sidebarCollapsed" />
    
    <!-- Main Content Area -->
    <div class="layout-body">
      <!-- Sidebar -->
      <Sidebar 
        v-if="!sidebarCollapsed" 
        :collapsed="sidebarCollapsed" 
        @close="closeSidebar" 
        class="layout-sidebar"
      />
      
      <!-- Page Content -->
      <main class="page-content" :class="{ 'full-width': sidebarCollapsed }">
        <!-- 內容區域容器 -->
        <div class="content-container">
          <!-- 麵包屑導航 -->
          <div class="breadcrumb-section" v-if="showBreadcrumb">
            <nav class="breadcrumb">
              <ol class="breadcrumb-list">
                <li class="breadcrumb-item">
                  <router-link to="/" class="breadcrumb-link">
                    <i class="fas fa-home"></i>
                    首頁
                  </router-link>
                </li>
                <li v-for="(crumb, index) in breadcrumbs" :key="index" class="breadcrumb-item">
                  <i class="fas fa-chevron-right breadcrumb-separator"></i>
                  <router-link 
                    v-if="crumb.to && index < breadcrumbs.length - 1" 
                    :to="crumb.to" 
                    class="breadcrumb-link"
                  >
                    {{ crumb.text }}
                  </router-link>
                  <span v-else class="breadcrumb-current">{{ crumb.text }}</span>
                </li>
              </ol>
            </nav>
          </div>
          
          <!-- 頁面標題區域 -->
          <!-- <div class="page-header" v-if="showPageHeader">
            <div class="page-title-section">
              <h1 class="page-title">{{ pageTitle }}</h1>
              <p v-if="pageDescription" class="page-description">{{ pageDescription }}</p>
            </div>
            
          
            <div class="page-actions" v-if="$slots.pageActions">
              <slot name="pageActions"></slot>
            </div>
          </div> -->
          
          <!-- 主要內容區域 -->
          <div class="main-content">
            <router-view v-slot="{ Component, route }">
              <transition name="page-fade" mode="out-in">
                <component :is="Component" :key="route.path" />
              </transition>
            </router-view>
          </div>
        </div>
        
        <!-- 浮動操作按鈕 -->
        <div class="floating-actions">
          <!-- 回到頂部按鈕 -->
          <transition name="fade-scale">
            <button 
              v-if="showScrollTop" 
              @click="scrollToTop" 
              class="floating-btn scroll-top-btn"
              title="回到頂部"
            >
              <i class="fas fa-chevron-up"></i>
            </button>
          </transition>
          
          <!-- 其他浮動按鈕插槽 -->
          <slot name="floatingActions"></slot>
        </div>
      </main>
    </div>
    
    <!-- 側邊欄遮罩層（移動端） -->
    <transition name="overlay-fade">
      <div 
        v-if="!sidebarCollapsed && isMobile" 
        class="sidebar-overlay"
        @click="closeSidebar"
      ></div>
    </transition>
    
    <!-- 全局通知組件 -->
    <div class="notification-container">
      <transition-group name="notification" tag="div">
        <div 
          v-for="notification in notifications" 
          :key="notification.id"
          class="notification"
          :class="notification.type"
        >
          <div class="notification-icon">
            <i :class="getNotificationIcon(notification.type)"></i>
          </div>
          <div class="notification-content">
            <div class="notification-title">{{ notification.title }}</div>
            <div class="notification-message">{{ notification.message }}</div>
          </div>
          <button 
            @click="removeNotification(notification.id)"
            class="notification-close"
          >
            <i class="fas fa-times"></i>
          </button>
        </div>
      </transition-group>
      
    </div>
    
  </div>
    <!-- <Footer /> -->
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import Sidebar from './Sidebar.vue'
import Header from './Header.vue'
import Footer from './Footer.vue'

const route = useRoute()

// 響應式狀態
const sidebarCollapsed = ref(true) // 預設為收起狀態
const showScrollTop = ref(false)
const isMobile = ref(false)
const notifications = ref([])

// 頁面資訊
const showBreadcrumb = ref(true)
const showPageHeader = ref(true)

// 計算屬性
const pageTitle = computed(() => {
  return route.meta?.title || '頁面標題'
})

const pageDescription = computed(() => {
  return route.meta?.description || ''
})

const breadcrumbs = computed(() => {
  // 根據路由生成麵包屑
  const pathArray = route.path.split('/').filter(path => path)
  const crumbs = []
  
  // 根據實際路由結構生成麵包屑
  if (route.meta?.breadcrumbs) {
    return route.meta.breadcrumbs
  }
  
  // 默認麵包屑生成邏輯
  let currentPath = ''
  pathArray.forEach((path, index) => {
    currentPath += '/' + path
    
    const routeNames = {
      'member': '會員管理',
  'attendance': '出缺勤管理',
  'score': '成績管理',
  'course': '課程管理',
  'payment': '費用管理',
  'notices': '通知公告',



      'student-management': '學生列表',
  'teacher-management': '教師列表',
  'score': '成績管理',
  'input': '成績輸入',
  'exam': '考試管理',
  'attendance': '出缺勤管理',
  'teacherRollCall': '今日點名',
  'myAttendance': '我的出席紀錄',
  'teacherSearch': '出席記錄',
  'applyLeave': '請假管理',
  'attendanceAnalyticsView': '出席數據',
  'payment': '繳費記錄',
  'frontendpayment': '前端繳費頁面',
  'success': '前端繳費結果頁面',
  'StudentPayment': '學生繳費紀錄',
  'course': '課程管理',
  'manage': '課程主檔',
  'schedule': '排課系統',
  'enroll': '課程報名',
  'enroll-manager': '課程報名管理',
  'notices': '公告管理'
    }
    
    crumbs.push({
      text: routeNames[path] || path,
      to: index < pathArray.length - 1 ? currentPath : null
    })
  })
  
  return crumbs
})

// 方法
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

const closeSidebar = () => {
  sidebarCollapsed.value = true
}

const scrollToTop = () => {
  const pageContent = document.querySelector('.page-content')
  if (pageContent) {
    pageContent.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }
}

const handleScroll = () => {
  const pageContent = document.querySelector('.page-content')
  if (pageContent) {
    showScrollTop.value = pageContent.scrollTop > 300
  }
}

const handleResize = () => {
  isMobile.value = window.innerWidth <= 768
  if (isMobile.value) {
    sidebarCollapsed.value = true
  }
}

// 通知系統
const addNotification = (notification) => {
  const id = Date.now()
  notifications.value.push({
    id,
    ...notification
  })
  
  // 自動移除通知
  setTimeout(() => {
    removeNotification(id)
  }, notification.duration || 5000)
}

const removeNotification = (id) => {
  const index = notifications.value.findIndex(n => n.id === id)
  if (index > -1) {
    notifications.value.splice(index, 1)
  }
}

const getNotificationIcon = (type) => {
  const icons = {
    success: 'fas fa-check-circle',
    error: 'fas fa-exclamation-circle',
    warning: 'fas fa-exclamation-triangle',
    info: 'fas fa-info-circle'
  }
  return icons[type] || icons.info
}

// 生命週期
onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  
  const pageContent = document.querySelector('.page-content')
  if (pageContent) {
    pageContent.addEventListener('scroll', handleScroll)
  }
  
  // 示例通知（可以移除）
  // addNotification({
  //   type: 'success',
  //   title: '歡迎使用',
  //   message: '智慧校務管理系統已成功載入',
  //   duration: 3000
  // })
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  
  const pageContent = document.querySelector('.page-content')
  if (pageContent) {
    pageContent.removeEventListener('scroll', handleScroll)
  }
})

// 監聽路由變化
watch(route, () => {
  // 路由變化時關閉移動端側邊欄
  if (isMobile.value) {
    sidebarCollapsed.value = true
  }
})

// 暴露方法給父組件使用
defineExpose({
  addNotification,
  removeNotification,
  toggleSidebar,
  closeSidebar
})
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

.modern-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  overflow: hidden;
}

/* Layout Body */
.layout-body {
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
}

.layout-sidebar {
  flex-shrink: 0;
}

/* Page Content */
.page-content {
  flex: 1;
  overflow-y: auto;
  background: transparent;
  min-width: 0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  padding: 0;
}

.page-content.full-width {
  width: 100%;
  max-width: 100%;
}

/* Content Container */
.content-container {
  max-width: 100%;
  margin: 0 auto;
  padding: 1.5rem;
  min-height: calc(100vh - 70px);
}

/* Breadcrumb Section */
.breadcrumb-section {
  margin-bottom: 0.5rem;
}

.breadcrumb {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(10px);
  padding: 0.75rem 1.25rem;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.breadcrumb-list {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.875rem;
}

.breadcrumb-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.breadcrumb-link {
  color: #64748b;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.breadcrumb-link:hover {
  color: #334155;
}

.breadcrumb-current {
  color: #1e293b;
  font-weight: 600;
}

.breadcrumb-separator {
  color: #cbd5e1;
  font-size: 0.75rem;
}

/* Page Header */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 2rem;
  padding: 2rem;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  position: relative;
  overflow: hidden;
}

.page-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
}

.page-title-section {
  flex: 1;
}

.page-title {
  font-size: 2rem;
  font-weight: 700;
  color: #1e293b;
  margin: 0 0 0.5rem 0;
  line-height: 1.2;
}

.page-description {
  color: #64748b;
  font-size: 1rem;
  margin: 0;
  line-height: 1.5;
}

.page-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-shrink: 0;
}

/* Main Content */
.main-content {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 0.5rem;
  min-height: 400px;
}

/* Floating Actions */
.floating-actions {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  z-index: 100;
}

.floating-btn {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  font-size: 1.25rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
}

.floating-btn:hover {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 12px 35px rgba(102, 126, 234, 0.6);
}

.scroll-top-btn {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  box-shadow: 0 8px 25px rgba(16, 185, 129, 0.4);
}

.scroll-top-btn:hover {
  box-shadow: 0 12px 35px rgba(16, 185, 129, 0.6);
}

/* Sidebar Overlay */
.sidebar-overlay {
  position: fixed;
  top: 70px;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  z-index: 999;
  backdrop-filter: blur(4px);
}

/* Notification System */
.notification-container {
  position: fixed;
  top: 90px;
  right: 2rem;
  z-index: 2000;
  max-width: 400px;
  width: 100%;
}

.notification {
  background: white;
  border-radius: 12px;
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
  border: 1px solid rgba(255, 255, 255, 0.2);
  margin-bottom: 1rem;
  padding: 1.25rem;
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  backdrop-filter: blur(20px);
  position: relative;
  overflow: hidden;
}

.notification::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  width: 4px;
}

.notification.success::before {
  background: #10b981;
}

.notification.error::before {
  background: #ef4444;
}

.notification.warning::before {
  background: #f59e0b;
}

.notification.info::before {
  background: #3b82f6;
}

.notification-icon {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 0.875rem;
  color: white;
}

.notification.success .notification-icon {
  background: #10b981;
}

.notification.error .notification-icon {
  background: #ef4444;
}

.notification.warning .notification-icon {
  background: #f59e0b;
}

.notification.info .notification-icon {
  background: #3b82f6;
}

.notification-content {
  flex: 1;
}

.notification-title {
  font-weight: 600;
  color: #1e293b;
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
}

.notification-message {
  color: #64748b;
  font-size: 0.8rem;
  line-height: 1.4;
}

.notification-close {
  background: none;
  border: none;
  color: #94a3b8;
  cursor: pointer;
  font-size: 0.875rem;
  padding: 0.25rem;
  border-radius: 4px;
  transition: all 0.2s ease;
  flex-shrink: 0;
}

.notification-close:hover {
  background: #f1f5f9;
  color: #64748b;
}

/* Page Transitions */
.page-fade-enter-active,
.page-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.page-fade-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* Overlay Transitions */
.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: all 0.3s ease;
}

.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}

/* Notification Transitions */
.notification-enter-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.notification-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.notification-enter-from {
  opacity: 0;
  transform: translateX(100%) scale(0.9);
}

.notification-leave-to {
  opacity: 0;
  transform: translateX(100%) scale(0.9);
}

.notification-move {
  transition: transform 0.3s ease;
}

/* Fade Scale Transition */
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* Custom Scrollbar */
.page-content::-webkit-scrollbar {
  width: 8px;
}

.page-content::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
}

.page-content::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 4px;
  transition: background 0.3s ease;
}

.page-content::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.3);
}

/* Responsive Design */
@media (max-width: 1200px) {
  .content-container {
    max-width: 100%;
    padding: 1.5rem;
  }
  
  .page-header {
    flex-direction: column;
    align-items: stretch;
    gap: 1.5rem;
  }
  
  .page-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .content-container {
    padding: 1rem;
  }
  
  .page-header {
    padding: 1.5rem;
  }
  
  .page-title {
    font-size: 1.5rem;
  }
  
  .main-content {
    padding: 1.5rem;
  }
  
  .floating-actions {
    bottom: 1rem;
    right: 1rem;
  }
  
  .floating-btn {
    width: 48px;
    height: 48px;
    font-size: 1.1rem;
  }
  
  .notification-container {
    right: 1rem;
    left: 1rem;
    max-width: none;
  }
  
  .breadcrumb {
    padding: 0.5rem 1rem;
  }
  
  .breadcrumb-list {
    font-size: 0.8rem;
  }
}

@media (max-width: 480px) {
  .content-container {
    padding: 0.75rem;
  }
  
  .page-header {
    padding: 1rem;
    margin-bottom: 1rem;
  }
  
  .page-title {
    font-size: 1.25rem;
  }
  
  .main-content {
    padding: 1rem;
  }
  
  .breadcrumb-section {
    margin-bottom: 1rem;
  }
  
  /* 隱藏部分麵包屑項目在小螢幕上 */
  .breadcrumb-item:not(:last-child):not(:first-child) {
    display: none;
  }
  
  .breadcrumb-item:nth-last-child(2) {
    display: flex;
  }
}

/* Print Styles */
@media print {
  .floating-actions,
  .notification-container,
  .sidebar-overlay {
    display: none !important;
  }
  
  .page-content {
    overflow: visible !important;
  }
  
  .content-container {
    padding: 0 !important;
    max-width: none !important;
  }
  
  .page-header,
  .main-content {
    background: white !important;
    box-shadow: none !important;
    border: 1px solid #e2e8f0 !important;
  }
}

/* High Contrast Mode Support */
@media (prefers-contrast: high) {
  .page-header,
  .main-content,
  .breadcrumb {
    background: white;
    border: 2px solid #000;
  }
  
  .page-title {
    color: #000;
  }
  
  .breadcrumb-link {
    color: #0066cc;
  }
  
  .breadcrumb-current {
    color: #000;
  }
}

/* Reduced Motion Support */
@media (prefers-reduced-motion: reduce) {
  .page-content,
  .floating-btn,
  .notification,
  .breadcrumb-link {
    transition: none !important;
  }
  
  .page-fade-enter-active,
  .page-fade-leave-active,
  .notification-enter-active,
  .notification-leave-active,
  .overlay-fade-enter-active,
  .overlay-fade-leave-active {
    transition: none !important;
  }
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
  .modern-layout {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  }
  
  .page-header,
  .main-content,
  .breadcrumb {
    background: rgba(30, 41, 59, 0.9);
    border-color: rgba(255, 255, 255, 0.1);
  }
  
  .page-title {
    color: #f1f5f9;
  }
  
  .page-description {
    color: #94a3b8;
  }
  
  .breadcrumb-link {
    color: #94a3b8;
  }
  
  .breadcrumb-link:hover {
    color: #f1f5f9;
  }
  
  .breadcrumb-current {
    color: #f1f5f9;
  }
  
  .notification {
    background: rgba(30, 41, 59, 0.95);
    border-color: rgba(255, 255, 255, 0.1);
  }
  
  .notification-title {
    color: #f1f5f9;
  }
  
  .notification-message {
    color: #94a3b8;
  }
}

/* Focus Styles for Accessibility */
.floating-btn:focus,
.breadcrumb-link:focus,
.notification-close:focus {
  outline: 2px solid #667eea;
  outline-offset: 2px;
}

/* Loading States */
.loading-skeleton {
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
}

@keyframes loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* Error States */
.error-boundary {
  padding: 2rem;
  text-align: center;
  background: rgba(254, 242, 242, 0.9);
  border: 1px solid #fecaca;
  border-radius: 12px;
  color: #991b1b;
}

.error-boundary h2 {
  margin: 0 0 1rem 0;
  font-size: 1.25rem;
}

.error-boundary p {
  margin: 0;
  color: #dc2626;
}
</style>