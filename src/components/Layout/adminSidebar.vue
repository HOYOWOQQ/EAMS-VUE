<template>
  <nav class="admin-sidebar" :class="{ collapsed }">
    <!-- 側邊欄標題 -->
    <div class="sidebar-header">
      <div class="logo-container" :title="collapsed ? '管理後台' : ''">
        <div class="logo-icon">
          <i class="fas fa-shield-alt"></i>
        </div>
        <div v-if="!collapsed" class="logo-text">
          <span class="logo-title">管理後台</span>
          <span class="logo-subtitle">Admin Panel</span>
        </div>
      </div>
      
      <!-- 關閉按鈕（移動端） -->
      <button v-if="!collapsed" class="close-btn" @click="$emit('close')">
        <i class="fas fa-times"></i>
      </button>
    </div>
    
    <!-- 導航選單 -->
    <div class="sidebar-content">
      <ul class="nav-list">
        <!-- 系統儀表板 -->
        <li class="nav-item dashboard-item">
          <router-link to="/admin" class="nav-link" :title="collapsed ? '系統儀表板' : ''">
            <div class="nav-icon">
              <i class="fas fa-tachometer-alt"></i>
            </div>
            <span v-if="!collapsed" class="nav-text">系統儀表板</span>
            <div v-if="!collapsed" class="nav-indicator"></div>
          </router-link>
        </li>
        
        <!-- 功能分類 -->
        <li v-for="(cat, idx) in adminMenu" :key="cat.title" class="nav-category">
          <div 
            class="category-header" 
            @click="!collapsed && toggle(idx)"
            :class="{ 
              'collapsed-category': collapsed,
              'expanded': expanded[idx]
            }"
            :title="collapsed ? cat.title : ''"
          >
            <div class="category-content">
              <div class="category-icon">
                <i :class="cat.iconClass"></i>
              </div>
              <span v-if="!collapsed" class="category-text">{{ cat.title }}</span>
            </div>
            <div v-if="!collapsed" class="category-arrow">
              <i class="fas fa-chevron-down" :class="{ 'rotated': expanded[idx] }"></i>
            </div>
          </div>
          
          <!-- 展開模式的子選單 -->
          <transition name="expand" v-if="!collapsed">
            <ul v-show="expanded[idx]" class="category-items">
              <li v-for="item in cat.items" :key="item.label" class="nav-item">
                <router-link :to="item.route" class="nav-link sub-link">
                  <div class="nav-icon sub-icon">
                    <i class="fas fa-circle"></i>
                  </div>
                  <span class="nav-text">{{ item.label }}</span>
                  <div class="nav-indicator"></div>
                </router-link>
              </li>
            </ul>
          </transition>
          
          <!-- 收縮模式的懸浮子選單 -->
          <div 
            v-if="collapsed" 
            class="collapsed-submenu"
            @mouseenter="showSubmenu = idx"
            @mouseleave="showSubmenu = -1"
          >
            <transition name="submenu-fade">
              <div v-if="showSubmenu === idx" class="submenu-popup">
                <div class="submenu-header">
                  <div class="submenu-icon">
                    <i :class="cat.iconClass"></i>
                  </div>
                  <span class="submenu-title">{{ cat.title }}</span>
                </div>
                <div class="submenu-divider"></div>
                <div 
                  v-for="item in cat.items" 
                  :key="item.label" 
                  class="submenu-item"
                  @click="$router.push(item.route)"
                >
                  <i class="fas fa-circle submenu-item-icon"></i>
                  <span>{{ item.label }}</span>
                </div>
              </div>
            </transition>
          </div>
        </li>
      </ul>
    </div>
    
    <!-- 側邊欄底部 -->
    <div class="sidebar-footer" v-if="!collapsed">
      <div class="footer-info">
        <div class="admin-version">
          <i class="fas fa-shield-check"></i>
          <span>Admin v1.0.0</span>
        </div>
        <div class="copyright">
          © 2024 Admin System
        </div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref } from "vue";

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["close"]);

// 根據你的路由配置設計的選單
const adminMenu = [
 
  {
    title: "系統管理",
    iconClass: "fas fa-cogs",
    items: [
      { label: "系統設定", route: "/admin/system/setting" },
      { label: "系統事件", route: "/admin/system/events" },
      { label: "系統管理", route: "/admin/system/administration" }
    ],
  },
  {
    title: "稽核管理",
    iconClass: "fas fa-clipboard-check",
    items: [
      { label: "操作日誌", route: "/admin/log" },
      { label: "稽核軌跡", route: "/admin/approval" }
    ],
  },
  {
    title: "會員管理",
    iconClass: "fas fa-users",
    items: [
      { label: "會員列表", route: "/admin/member/list" },
      { label: "使用者權限", route: "/admin/userpermissions" }
    ],
  }
];

const expanded = ref(adminMenu.map(() => false));
const showSubmenu = ref(-1);

function toggle(idx) {
  expanded.value[idx] = !expanded.value[idx];
}
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css');

.admin-sidebar {
  width: 280px;
  background: linear-gradient(180deg, #0f172a 0%, #020617 100%);
  color: white;
  min-height: 100vh;
  margin: 0;
  padding: 0;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.25);
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: visible;
  display: flex;
  flex-direction: column;
  border-right: 1px solid rgba(245, 158, 11, 0.2);
}

.admin-sidebar.collapsed {
  width: 72px;
}

/* Sidebar Header */
.sidebar-header {
  padding: 1.5rem;
  border-bottom: 1px solid rgba(245, 158, 11, 0.2);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(245, 158, 11, 0.1);
  backdrop-filter: blur(10px);
}

.logo-container {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.logo-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: white;
  box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
}

.logo-text {
  display: flex;
  flex-direction: column;
  white-space: nowrap;
  overflow: hidden;
}

.logo-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #fbbf24;
  line-height: 1.2;
}

.logo-subtitle {
  font-size: 0.7rem;
  color: #94a3b8;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.close-btn {
  width: 32px;
  height: 32px;
  background: rgba(239, 68, 68, 0.2);
  border: 1px solid #ef4444;
  border-radius: 8px;
  color: #ef4444;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: rgba(239, 68, 68, 0.3);
  color: white;
}

/* Sidebar Content */
.sidebar-content {
  flex: 1;
  padding: 1rem 0;
  overflow-y: auto;
  overflow-x: visible;
}

.nav-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.nav-item {
  margin-bottom: 0.25rem;
}

.nav-category {
  margin-bottom: 0.5rem;
}

/* Dashboard Item */
.dashboard-item .nav-link {
  background: rgba(245, 158, 11, 0.15);
  border: 1px solid rgba(245, 158, 11, 0.3);
  font-weight: 600;
  margin: 0 0.75rem 1rem;
}

.dashboard-item .nav-link:hover {
  background: rgba(245, 158, 11, 0.25);
  border-color: rgba(245, 158, 11, 0.5);
}

/* Navigation Links */
.nav-link {
  color: #e2e8f0;
  text-decoration: none;
  padding: 0.875rem 1.5rem;
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 0;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  font-weight: 500;
  margin: 0 0.75rem;
  border-radius: 12px;
}

.collapsed .nav-link {
  padding: 0.875rem;
  justify-content: center;
  margin: 0 0.5rem;
}

.nav-link:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  transform: translateX(4px);
}

.nav-link.router-link-active {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(245, 158, 11, 0.4);
}

.nav-link.router-link-active .nav-indicator {
  opacity: 1;
  transform: scale(1);
}

.nav-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 1rem;
}

.nav-text {
  white-space: nowrap;
  overflow: hidden;
  font-size: 0.9rem;
  flex: 1;
}

.nav-indicator {
  width: 6px;
  height: 6px;
  background: white;
  border-radius: 50%;
  opacity: 0;
  transform: scale(0);
  transition: all 0.2s ease;
}

/* Sub Links */
.sub-link {
  padding: 0.75rem 1.5rem 0.75rem 3rem;
  font-size: 0.85rem;
  color: #cbd5e1;
  margin: 0 0.75rem;
}

.collapsed .sub-link {
  padding: 0.75rem;
  margin: 0 0.5rem;
}

.sub-icon {
  font-size: 0.5rem;
  color: #64748b;
}

.sub-link:hover .sub-icon {
  color: #94a3b8;
}

.sub-link.router-link-active .sub-icon {
  color: white;
}

/* Category Headers */
.category-header {
  cursor: pointer;
  padding: 1rem 1.5rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
  transition: all 0.3s ease;
  position: relative;
  margin: 0 0.75rem;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
}

.collapsed .category-header {
  padding: 1rem;
  justify-content: center;
  cursor: default;
  margin: 0 0.5rem;
}

.category-content {
  display: flex;
  align-items: center;
  gap: 12px;
}

.collapsed .category-content {
  justify-content: center;
}

.category-header:hover:not(.collapsed-category) {
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.15);
  transform: translateX(2px);
}

.collapsed .category-header:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: scale(1.05);
}

.category-icon {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 1rem;
  color: #94a3b8;
}

.category-text {
  white-space: nowrap;
  overflow: hidden;
  font-size: 0.9rem;
  color: #e2e8f0;
}

.category-arrow {
  width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.3s ease;
}

.category-arrow .fa-chevron-down {
  font-size: 0.75rem;
  color: #64748b;
  transition: all 0.3s ease;
}

.category-arrow .fa-chevron-down.rotated {
  transform: rotate(180deg);
  color: #94a3b8;
}

.category-header.expanded {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.2);
}

.category-header.expanded .category-icon {
  color: #e2e8f0;
}

/* Category Items */
.category-items {
  margin: 0;
  padding: 0.5rem 0;
  list-style: none;
  background: rgba(0, 0, 0, 0.15);
  border-radius: 8px;
  margin: 0.5rem 0.75rem 0;
  border-left: 2px solid rgba(245, 158, 11, 0.3);
}

/* Collapsed Submenu */
.collapsed-submenu {
  position: relative;
}

.submenu-popup {
  position: absolute;
  left: calc(100% + 12px);
  top: 0;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(245, 158, 11, 0.2);
  min-width: 240px;
  z-index: 1000;
  overflow: hidden;
  backdrop-filter: blur(20px);
}

.submenu-header {
  padding: 1.25rem;
  background: rgba(245, 158, 11, 0.1);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 12px;
}

.submenu-icon {
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.9rem;
  color: white;
}

.submenu-title {
  font-weight: 600;
  color: #f1f5f9;
  font-size: 0.9rem;
}

.submenu-divider {
  height: 1px;
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.1) 50%, transparent 100%);
  margin: 0;
}

.submenu-item {
  padding: 0.875rem 1.25rem;
  color: #e2e8f0;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.85rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
}

.submenu-item:hover {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  transform: translateX(4px);
}

.submenu-item-icon {
  font-size: 0.4rem;
  color: #64748b;
  flex-shrink: 0;
}

.submenu-item:hover .submenu-item-icon {
  color: #94a3b8;
}

/* Sidebar Footer */
.sidebar-footer {
  padding: 1.5rem;
  border-top: 1px solid rgba(245, 158, 11, 0.2);
  background: rgba(245, 158, 11, 0.05);
}

.footer-info {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.admin-version {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: #fbbf24;
  font-weight: 600;
}

.copyright {
  font-size: 0.7rem;
  color: #64748b;
  text-align: center;
}

/* Animations */
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.expand-enter-from,
.expand-leave-to {
  max-height: 0;
  opacity: 0;
  transform: translateY(-10px);
}

.expand-enter-to,
.expand-leave-from {
  max-height: 400px;
  opacity: 1;
  transform: translateY(0);
}

.submenu-fade-enter-active,
.submenu-fade-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.submenu-fade-enter-from,
.submenu-fade-leave-to {
  opacity: 0;
  transform: translateX(-10px) scale(0.95);
}

.submenu-fade-enter-to,
.submenu-fade-leave-from {
  opacity: 1;
  transform: translateX(0) scale(1);
}

/* Responsive Design */
@media (max-width: 1024px) {
  .admin-sidebar:not(.collapsed) {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 1000;
    height: 100vh;
  }
}

@media (max-width: 768px) {
  .admin-sidebar {
    width: 100%;
    max-width: 280px;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  
  .admin-sidebar:not(.collapsed) {
    transform: translateX(0);
  }
  
  .close-btn {
    display: flex;
  }
}
</style>