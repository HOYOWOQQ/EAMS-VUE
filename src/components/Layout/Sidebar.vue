<template>
  <nav class="modern-sidebar" :class="{ collapsed }">
    <!-- 側邊欄標題 -->
    <div class="sidebar-header">
      <div class="logo-container" :title="collapsed ? '智慧校務系統' : ''">
        <div class="logo-icon">
          <i class="fas fa-graduation-cap"></i>
        </div>
        <div v-if="!collapsed" class="logo-text">
          <span class="logo-title">功能列表</span>
          <span class="logo-subtitle">Function Menu</span>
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
        <!-- 首頁項目 -->
        <li class="nav-item home-item">
          <router-link
            to="/"
            class="nav-link"
            :title="collapsed ? '個人資訊導覽' : ''"
          >
            <div class="nav-icon">
              <i class="fas fa-home"></i>
            </div>
            <span v-if="!collapsed" class="nav-text">個人資訊導覽</span>
            <div v-if="!collapsed" class="nav-indicator"></div>
          </router-link>
        </li>

        <!-- 功能分類 -->
        <li
          v-for="(cat, idx) in filteredMenu"
          :key="cat.title"
          class="nav-category"
        >
          <div
            class="category-header"
            @click="!collapsed && toggle(idx)"
            :class="{
              'collapsed-category': collapsed,
              expanded: expanded[idx],
            }"
            :title="collapsed ? cat.title : ''"
          >
            <div class="category-content">
              <div class="category-icon">
                <i :class="cat.iconClass"></i>
              </div>
              <span v-if="!collapsed" class="category-text">{{
                cat.title
              }}</span>
            </div>
            <div v-if="!collapsed" class="category-arrow">
              <i
                class="fas fa-chevron-down"
                :class="{ rotated: expanded[idx] }"
              ></i>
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
        <div class="version-info">
          <i class="fas fa-code-branch"></i>
          <span>v2.1.0</span>
        </div>
        <div class="copyright">© 2024 Smart Campus</div>
      </div>
    </div>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, watch, onUnmounted } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();

defineProps({
  collapsed: {
    type: Boolean,
    default: false,
  },
});

defineEmits(["close"]);

// 用戶信息和權限狀態
const loading = ref(true);
const userInfo = ref(null);

// 完整的選單配置（保持原選單，移除系統管理）
const fullMenu = [
  {
    title: "會員管理",
    iconClass: "fas fa-users",
    requiredRoles: ["super_admin", "teacher"],
    items: [
      {
        label: "學生列表",
        route: "/student-management",
        requiredRoles: ["super_admin", "teacher"],
      },
      {
        label: "教師列表",
        route: "/teacher-management",
        requiredRoles: ["super_admin"],
      },
    ],
  },
  {
    title: "成績管理",
    iconClass: "fas fa-chart-line",
    items: [
      { label: "成績總覽", route: "/score/input" },
      { label: "考試總覽", route: "/score/exam" ,requiredRoles: ["super_admin", "teacher"]},
      { label: "題庫系統", route: "/question-bank" ,requiredRoles: ["super_admin", "teacher"]},
      { label: "我的考試", route: "/student/my-papers" ,requiredRoles: ["student"]},
    ],
  },
  {
    title: "出缺勤管理",
    iconClass: "fas fa-calendar-check",
    items: [
      {
        label: "今日點名",
        route: "/attendance/teacherRollCall",
        requiredRoles: ["super_admin", "teacher"],
      },
      {
        label: "我的出席紀錄",
        route: "/attendance/myAttendance",
        requiredRoles: ["student"],
      },
      {
        label: "出席記錄",
        route: "/attendance/teacherSearch",
        requiredRoles: ["super_admin", "teacher"],
      },
      {
        label: "出席數據",
        route: "/attendance/attendanceAnalyticsView",
        requiredRoles: ["super_admin", "teacher"],
      },
    ],
  },
  {
    title: "費用管理",
    iconClass: "fas fa-money-bill-wave",
    items: [
      {
        label: "系統費用概覽",
        route: "/AdminRevenueview",
        requiredRoles: ["super_admin", "admin", "teacher"],
      },
      {
        label: "繳費記錄",
        route: "/payment",
        requiredRoles: ["super_admin", "admin", "teacher"],
      },

      // { label: "前端繳費頁面", route: "/payment/frontendpayment" },
      // { label: "前端繳費結果頁面", route: "/payment/success" },
      {
        label: "繳費總覽",
        route: "/payment/StudentPayment",
        requiredRoles: ["student"],
      },
    ],
  },
  {
    title: "錢包管理",
    iconClass: "fas fa-wallet",
    items: [
      {
        label: "錢包總覽",
        route: "/wallet/student",
        requiredRoles: ["student"],
      },
      {
        label: "獎學金",
        route: "/scholarship",
        requiredRoles: ["student"],
      },
      {
        label: "系統錢包紀錄",
        route: "/wallet/backend",
        requiredRoles: ["super_admin", "admin", "teacher"],
      },
    ],
  },
  {
    title: "課程管理",
    iconClass: "fas fa-book-open",
    items: [
      {
        label: "課程主檔",
        route: "/course/manage",
        requiredRoles: ["super_admin", "teacher"],
      },
      {
        label: "排課系統",
        route: "/course/schedule",
        requiredRoles: ["super_admin", "teacher"],
      },
      {
        label: "課程報名",
        route: "/course/enroll",
        requiredRoles: [ "student"],
      },
      {
        label: "課程報名管理",
        route: "/course/enroll-manager",
        requiredRoles: ["super_admin", "teacher"],
      },
    ],
  },
  {
    title: "通知公告",
    iconClass: "fas fa-bullhorn",
    items: [{ label: "公告管理", route: "/notices" }],
  },
];

// 展開狀態管理
const expanded = ref([]);
const showSubmenu = ref(-1);

// 權限檢查函數 - 根據你的 userInfo 結構
const hasPermission = (permission) => {
  if (!permission) return true; // 沒有權限要求的項目所有人都可見

  if (!userInfo.value || !userInfo.value.permissions) return false;

  // 檢查用戶權限陣列是否包含指定權限
  return userInfo.value.permissions.includes(permission);
};

const hasRole = (roleToCheck) => {
  if (!roleToCheck) return true; // 沒有角色要求

  if (!userInfo.value) return false;

  // 檢查單一角色字段
  if (userInfo.value.role) {
    const userRole = userInfo.value.role.toLowerCase();
    if (userRole === roleToCheck.toLowerCase()) return true;
  }

  // 檢查角色陣列
  if (userInfo.value.roles && Array.isArray(userInfo.value.roles)) {
    return userInfo.value.roles.some((role) => {
      // 處理 'ROLE_teacher', 'ROLE_super_admin' 格式
      const cleanRole = role.replace(/^ROLE_/, "").toLowerCase();
      return cleanRole === roleToCheck.toLowerCase();
    });
  }

  return false;
};

// 檢查多個角色中是否有任一符合
const hasAnyRole = (roles) => {
  if (!roles || roles.length === 0) return true;
  return roles.some((role) => hasRole(role));
};

// 目前所有選單都顯示，你可以為每個項目添加權限要求
const filteredMenu = computed(() => {
  if (!userInfo.value) return [];

  return fullMenu
    .map((category) => {
      // 檢查分類級別的權限
      if (category.requiredRoles && !hasAnyRole(category.requiredRoles)) {
        return null;
      }

      // 過濾子項目
      const filteredItems = category.items.filter((item) => {
        if (item.requiredRoles) {
          return hasAnyRole(item.requiredRoles);
        }
        return true; // 沒有角色要求的項目所有人都能看
      });

      // 如果沒有可顯示的子項目，隱藏整個分類
      if (filteredItems.length === 0) {
        return null;
      }

      return {
        ...category,
        items: filteredItems,
      };
    })
    .filter(Boolean); // 移除 null 值
});

// 用戶角色顯示
const userRoleDisplay = computed(() => {
  if (!userInfo.value || !userInfo.value.role) return "訪客";

  switch (userInfo.value.role.toLowerCase()) {
    case "student":
      return "學生";
    case "teacher":
      return "教師";
    case "admin":
      return "管理員";
    case "super_admin":
      return "超級管理員";
    case "assistant":
      return "助教";
    default:
      return userInfo.value.role;
  }
});

// 用戶權限數量（如果有 permissions 陣列的話）
const userPermissions = computed(() => {
  return userInfo.value?.permissions || [];
});

// 是否沒有任何權限
const hasNoPermissions = computed(() => {
  return !loading.value && filteredMenu.value.length === 0;
});

// 獲取用戶信息和權限
const loadUserPermissions = () => {
  loading.value = true;

  try {
    // 只從 localStorage 的 userInfo 獲取所有信息
    const storedUserInfo = localStorage.getItem("userInfo");

    if (storedUserInfo) {
      userInfo.value = JSON.parse(storedUserInfo);
      console.log("載入用戶信息:", userInfo.value);

      // 初始化展開狀態
      setTimeout(() => {
        expanded.value = filteredMenu.value.map(() => false);
      }, 0);
    } else {
      console.warn("未找到用戶信息");
      userInfo.value = null;
    }
  } catch (error) {
    console.error("載入用戶信息失敗:", error);
    userInfo.value = null;
  } finally {
    loading.value = false;
  }
};

// 切換分類展開狀態
function toggle(idx) {
  expanded.value[idx] = !expanded.value[idx];
}

// 監聽本地存儲變化
const handleStorageChange = (event) => {
  if (event.key === "userInfo") {
    console.log("檢測到 userInfo 變化，重新載入權限");
    loadUserPermissions();
  }
};

// 監聽過濾選單變化，重新初始化展開狀態
watch(
  filteredMenu,
  (newMenu) => {
    if (newMenu && newMenu.length !== expanded.value.length) {
      expanded.value = newMenu.map(() => false);
    }
  },
  { deep: true }
);

// 監聽用戶信息變化
watch(
  () => userInfo.value,
  (newUserInfo) => {
    console.log("用戶信息變化:", newUserInfo);
  },
  { deep: true }
);

onMounted(() => {
  loadUserPermissions();

  // 監聽localStorage變化
  window.addEventListener("storage", handleStorageChange);

  // 監聽自定義事件（用於權限更新）
  window.addEventListener("user-info-updated", loadUserPermissions);
  window.addEventListener("permissions-updated", loadUserPermissions);
});

// 組件卸載時清理監聽器
onUnmounted(() => {
  window.removeEventListener("storage", handleStorageChange);
  window.removeEventListener("user-info-updated", loadUserPermissions);
  window.removeEventListener("permissions-updated", loadUserPermissions);
});

// 調試函數（可選）
const debugPermissions = () => {
  console.log("=== 權限調試信息 ===");
  console.log("用戶信息:", userInfo.value);
  console.log("用戶角色:", userInfo.value?.role);
  console.log("用戶權限:", userInfo.value?.permissions);
  console.log("過濾後選單項目數:", filteredMenu.value.length);
  console.log("完整選單項目數:", fullMenu.length);
  console.log("=== 調試結束 ===");
};

// 暴露調試函數到全域（開發時使用）
if (import.meta.env.DEV) {
  window.debugSidebarPermissions = debugPermissions;
}
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");

.modern-sidebar {
  width: 280px;
  background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%);
  color: white;
  min-height: 100vh;
  margin: 0;
  padding: 0;
  box-shadow: 4px 0 20px rgba(0, 0, 0, 0.15);
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: visible;
  display: flex;
  flex-direction: column;
}

.modern-sidebar.collapsed {
  width: 72px;
}

/* Sidebar Header */
.sidebar-header {
  padding: 1.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.05);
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
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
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
  color: #f1f5f9;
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
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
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
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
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

/* Home Item */
.home-item .nav-link {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  font-weight: 600;
}

.home-item .nav-link:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.2);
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
  background: rgba(0, 0, 0, 0.1);
  border-radius: 8px;
  margin: 0.5rem 0.75rem 0;
}

/* Collapsed Submenu */
.collapsed-submenu {
  position: relative;
}

.submenu-popup {
  position: absolute;
  left: calc(100% + 12px);
  top: 0;
  background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  min-width: 220px;
  z-index: 1000;
  overflow: hidden;
  backdrop-filter: blur(20px);
}

.submenu-header {
  padding: 1.25rem;
  background: rgba(255, 255, 255, 0.05);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  gap: 12px;
}

.submenu-icon {
  width: 24px;
  height: 24px;
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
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
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.1) 50%,
    transparent 100%
  );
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
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.03);
}

.footer-info {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.version-info {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8rem;
  color: #94a3b8;
  font-weight: 500;
}

.version-info i {
  font-size: 0.75rem;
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

/* Scrollbar Styling */
.sidebar-content::-webkit-scrollbar {
  width: 4px;
}

.sidebar-content::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
}

.sidebar-content::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
}

.sidebar-content::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* Responsive Design */
@media (max-width: 1024px) {
  .modern-sidebar:not(.collapsed) {
    position: fixed;
    left: 0;
    top: 0;
    z-index: 1000;
    height: 100vh;
  }
}

@media (max-width: 768px) {
  .modern-sidebar {
    width: 100%;
    max-width: 280px;
    transform: translateX(-100%);
    transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .modern-sidebar:not(.collapsed) {
    transform: translateX(0);
  }

  .close-btn {
    display: flex;
  }
}

/* Dark Mode Support */
@media (prefers-color-scheme: dark) {
  .modern-sidebar {
    background: linear-gradient(180deg, #0f172a 0%, #020617 100%);
  }

  .submenu-popup {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  }
}
</style>
