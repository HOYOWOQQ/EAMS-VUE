<template>
  <div class="admin-layout">
    <!-- Admin Header -->
    <AdminHeader @toggle-sidebar="toggleSidebar" :sidebar-collapsed="sidebarCollapsed" />
    
    <!-- Main Content Area -->
    <div class="admin-body">
      <!-- Admin Sidebar -->
      <AdminSidebar 
        v-if="!sidebarCollapsed" 
        :collapsed="sidebarCollapsed" 
        @close="closeSidebar" 
        class="admin-layout-sidebar"
      />
      
      <!-- Page Content -->
      <main class="admin-content" :class="{ 'full-width': sidebarCollapsed }">
        <div class="admin-content-container">
          <!-- 簡單的麵包屑 -->
          <div class="admin-breadcrumb" v-if="showBreadcrumb">
            <router-link to="/admin" class="breadcrumb-link">
              <i class="fas fa-tachometer-alt"></i>
              管理後台
            </router-link>
            <span v-if="pageTitle !== '管理後台'" class="breadcrumb-separator">
              <i class="fas fa-chevron-right"></i>
            </span>
            <span v-if="pageTitle !== '管理後台'" class="breadcrumb-current">
              {{ pageTitle }}
            </span>
          </div>
          
          <!-- 主要內容區域 -->
          <div class="admin-main-content">
            <router-view v-slot="{ Component, route }">
              <transition name="admin-page-fade" mode="out-in">
                <component :is="Component" :key="route.path" />
              </transition>
            </router-view>
          </div>
        </div>
        
        <!-- 簡化的浮動按鈕 -->
        <div class="admin-floating-actions">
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
        </div>
      </main>
    </div>
    
    <!-- 移動端遮罩 -->
    <transition name="overlay-fade">
      <div 
        v-if="!sidebarCollapsed && isMobile" 
        class="admin-sidebar-overlay"
        @click="closeSidebar"
      ></div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminSidebar from './adminSidebar.vue'
import AdminHeader from './adminHeader.vue'

const route = useRoute()

// 基本狀態
const sidebarCollapsed = ref(true)
const showScrollTop = ref(false)
const isMobile = ref(false)
const showBreadcrumb = ref(true)

// 計算屬性
const pageTitle = computed(() => {
  return route.meta?.title || '管理後台'
})

// 基本方法
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

const closeSidebar = () => {
  sidebarCollapsed.value = true
}

const scrollToTop = () => {
  const pageContent = document.querySelector('.admin-content')
  if (pageContent) {
    pageContent.scrollTo({
      top: 0,
      behavior: 'smooth'
    })
  }
}

const handleScroll = () => {
  const pageContent = document.querySelector('.admin-content')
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

// 生命週期
onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  
  const pageContent = document.querySelector('.admin-content')
  if (pageContent) {
    pageContent.addEventListener('scroll', handleScroll)
  }
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  
  const pageContent = document.querySelector('.admin-content')
  if (pageContent) {
    pageContent.removeEventListener('scroll', handleScroll)
  }
})

// 監聽路由變化
watch(route, () => {
  if (isMobile.value) {
    sidebarCollapsed.value = true
  }
})

// 暴露方法
defineExpose({
  toggleSidebar,
  closeSidebar
})
</script>

<style scoped>
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

.admin-layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  overflow: hidden;
}

.admin-body {
  display: flex;
  flex: 1;
  min-height: 0;
  position: relative;
}

.admin-layout-sidebar {
  flex-shrink: 0;
}

.admin-content {
  flex: 1;
  overflow-y: auto;
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  min-width: 0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  padding: 0;
}

.admin-content.full-width {
  width: 100%;
  max-width: 100%;
}

.admin-content-container {
  /* max-width: 1600px;  */
  margin: 0 auto;
  padding: 2rem;
  min-height: calc(100vh - 70px);
}

/* 簡化的麵包屑 */
.admin-breadcrumb {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1.5rem;
  padding: 0.75rem 1.25rem;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  border: 1px solid rgba(245, 158, 11, 0.2);
  font-size: 0.875rem;
}

.breadcrumb-link {
  color: #94a3b8;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.2s ease;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.breadcrumb-link:hover {
  color: #fbbf24;
}

.breadcrumb-separator {
  color: #64748b;
  font-size: 0.75rem;
}

.breadcrumb-current {
  color: #f1f5f9;
  font-weight: 600;
}

.admin-main-content {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(20px);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  padding: 2rem;
  min-height: 600px;
}

/* 浮動按鈕 */
.admin-floating-actions {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  z-index: 100;
}

.floating-btn {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  border: none;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  font-size: 1.25rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 8px 25px rgba(245, 158, 11, 0.4);
}

.floating-btn:hover {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 12px 35px rgba(245, 158, 11, 0.6);
}

/* 遮罩 */
.admin-sidebar-overlay {
  position: fixed;
  top: 70px;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  z-index: 999;
  backdrop-filter: blur(4px);
}

/* 頁面切換動畫 */
.admin-page-fade-enter-active,
.admin-page-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.admin-page-fade-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.admin-page-fade-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}

/* 其他動畫 */
.overlay-fade-enter-active,
.overlay-fade-leave-active {
  transition: all 0.3s ease;
}

.overlay-fade-enter-from,
.overlay-fade-leave-to {
  opacity: 0;
}

.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-scale-enter-from,
.fade-scale-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* 滾動條 */
.admin-content::-webkit-scrollbar {
  width: 8px;
}

.admin-content::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
}

.admin-content::-webkit-scrollbar-thumb {
  background: rgba(245, 158, 11, 0.3);
  border-radius: 4px;
  transition: background 0.3s ease;
}

.admin-content::-webkit-scrollbar-thumb:hover {
  background: rgba(245, 158, 11, 0.5);
}

/* 響應式設計 */
@media (max-width: 768px) {
  .admin-content-container {
    padding: 1rem;
  }
  
  .admin-main-content {
    padding: 1.5rem;
  }
  
  .admin-floating-actions {
    bottom: 1rem;
    right: 1rem;
  }
  
  .floating-btn {
    width: 48px;
    height: 48px;
    font-size: 1.1rem;
  }
}

@media (max-width: 480px) {
  .admin-content-container {
    padding: 0.75rem;
  }
  
  .admin-main-content {
    padding: 1rem;
  }
}
</style>