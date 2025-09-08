<template>
  <header class="modern-header">
    <div class="header-left">
      <!-- 側邊欄切換按鈕 -->
      <button class="sidebar-toggle" @click="$emit('toggle-sidebar')">
        <svg
          class="toggle-icon"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>

      <!-- 系統品牌 -->
      <div class="system-brand">
        <div class="brand-icon">
          <i class="fas fa-graduation-cap"></i>
        </div>
        <div class="brand-info">
          <h1 class="system-title">{{ systemName }}</h1>
          <span class="system-subtitle">Smart Campus System</span>
        </div>
      </div>
    </div>

    <!-- 中間區域 - 可以添加搜尋功能 -->
    <div class="header-center">
      <div class="search-container">
        <i class="fas fa-search search-icon"></i>
        <input
          type="text"
          class="search-input"
          placeholder="搜尋功能、學生、課程..."
        />
      </div>
    </div>

    <!-- 未登入狀態 -->
    <div v-if="!isLoggedIn" class="login-section">
      <BaseButton @click="goToLogin" variant="primary" class="modern-login-btn">
        <i class="fas fa-sign-in-alt"></i>
        登入
      </BaseButton>
    </div>

    <!-- 已登入狀態 -->
    <div v-else class="user-section">
      <!-- 日期顯示 -->
      <div class="date-display">
        <i class="fas fa-calendar-alt"></i>
        <span>{{ currentDate }}</span>
      </div>

      <!-- 登入方式標記 -->
      <!-- <div v-if="authTypeText" class="auth-badge" :class="authTypeClass">
        <i class="fas fa-shield-alt"></i>
        {{ authTypeText }}
      </div> -->

      <!-- 在線狀態 -->
      <div class="status-container">
        <div class="online-status" :class="onlineStatus">
          <span class="status-dot"></span>
          <span class="status-text">{{ getStatusText() }}</span>
        </div>
      </div>

      <!-- 快捷操作區 -->
      <div v-if="isLoggedIn" class="quick-actions">
        <!-- 後台管理按鈕 - 只有 super_admin 可見 -->
        <div v-if="canAccessAdmin" class="action-item">
          <button
            class="action-btn admin-btn"
            @click="goToAdmin"
            :class="{ active: $route.path.startsWith('/admin') }"
            title="後台管理"
          >
            <i class="fas fa-cog"></i>
          </button>
        </div>

        <!-- 聊天按鈕 - 增強版本 -->
        <div class="action-item">
          <button
            class="action-btn chat-btn"
            @click="goToChat"
            :class="{ active: $route.path.startsWith('/chat') }"
            :title="`聊天${unreadCount > 0 ? ` (${unreadCount} 條未讀)` : ''}`"
          >
            <svg
              class="action-icon"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-3.582 8-8 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 3.582-8 8-8s8 3.582 8 8z"
              />
            </svg>
            <!-- 未讀消息數量徽章 -->
            <span v-if="unreadCount > 0" class="unread-badge">
              {{ unreadCount > 99 ? "99+" : unreadCount }}
            </span>
            <!-- 新消息動畫指示器 -->
            <span v-if="hasNewMessage" class="new-message-indicator"></span>
          </button>
        </div>

        <!-- 通知按鈕 - 新增完整功能 -->
        <div class="action-item notification-container">
          <button
            class="action-btn notification-btn"
            @click="toggleNotifications"
            :class="{ 'has-notifications': notificationCount > 0 }"
          >
            <i class="fas fa-bell"></i>
            <span
              v-if="notificationCount > 0"
              class="notification-badge"
              :class="{ pulse: notificationCount > 0 }"
            >
              {{ notificationCount > 99 ? "99+" : notificationCount }}
            </span>
          </button>

          <!-- 通知下拉選單 -->
          <div
            v-if="showNotificationDropdown"
            class="notification-dropdown"
            @click.stop
          >
            <!-- 下拉選單標題 -->
            <div class="notification-header">
              <div class="notification-title">
                <i class="fas fa-bell"></i>
                <span>通知中心</span>
                <span v-if="notificationCount > 0" class="count-badge">{{
                  notificationCount
                }}</span>
              </div>
              <div class="notification-actions">
                <button
                  v-if="notificationCount > 0"
                  @click="markAllAsRead"
                  class="mark-all-btn"
                  title="標記全部已讀"
                >
                  <i class="fas fa-check-double"></i>
                </button>
                <button
                  @click="goToNotices"
                  class="view-all-btn"
                  title="查看全部通知"
                >
                  <i class="fas fa-external-link-alt"></i>
                </button>
              </div>
            </div>

            <div class="notification-divider"></div>

            <!-- 載入狀態 -->
            <div v-if="loadingNotifications" class="notification-loading">
              <div class="loading-spinner"></div>
              <span>載入中...</span>
            </div>

            <!-- 通知列表 -->
            <div
              v-else-if="recentNotifications.length > 0"
              class="notification-list"
            >
              <div
                v-for="notification in recentNotifications"
                :key="notification.noticeId"
                class="notification-item"
                @click="viewNotification(notification.noticeId)"
              >
                <div class="notification-content">
                  <div class="notification-meta">
                    <span class="notification-course">{{
                      notification.courseName || "系統通知"
                    }}</span>
                    <span class="notification-time">{{
                      formatNotificationTime(notification.createdAt)
                    }}</span>
                  </div>
                  <h4 class="notification-item-title">
                    {{ notification.title }}
                  </h4>
                  <p class="notification-preview">
                    {{ notification.shortContent }}
                  </p>
                  <div class="notification-footer">
                    <span class="notification-author">{{
                      notification.teacherName || "系統"
                    }}</span>
                    <button
                      @click.stop="
                        markNotificationAsRead(notification.noticeId)
                      "
                      class="mark-read-btn"
                      title="標記已讀"
                    >
                      <i class="fas fa-check"></i>
                    </button>
                  </div>
                </div>
                <div class="notification-indicator"></div>
              </div>
            </div>

            <!-- 無通知狀態 -->
            <div v-else class="notification-empty">
              <div class="empty-icon">
                <i class="fas fa-bell-slash"></i>
              </div>
              <p class="empty-text">目前沒有未讀通知</p>
              <button @click="goToNotices" class="empty-action-btn">
                查看所有通知
              </button>
            </div>

            <!-- 底部操作 -->
            <div class="notification-footer-actions">
              <button @click="goToNotices" class="footer-btn primary">
                <i class="fas fa-list"></i>
                查看全部通知
              </button>
              <button
                @click="showNotificationDropdown = false"
                class="footer-btn secondary"
              >
                <i class="fas fa-times"></i>
                關閉
              </button>
            </div>
          </div>
        </div>

        <!-- 調試按鈕（開發環境） -->
        <!-- <div v-if="showDebugButton" class="action-item"> -->
        <!-- <button @click="debugOnlineStatus" class="action-btn debug-btn">
            <i class="fas fa-bug"></i>
          </button> -->
        <!-- </div> -->
      </div>

      <!-- 用戶信息區 -->
      <div class="user-info">
        <div class="user-details">
          <div class="user-text">
            <span class="user-name">{{ userName }}</span>
            <span
              v-if="userRoleDisplay"
              class="user-role"
              :class="userRoleClass"
            >
              {{ userRoleDisplay }}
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
          <div class="avatar-status" :class="onlineStatus"></div>

          <!-- 下拉選單 -->
          <div v-if="showDropdown" class="dropdown-menu" @click.stop>
            <div class="dropdown-header">
              <img
                class="dropdown-avatar"
                :src="userAvatar"
                :alt="userName"
                @error="handleAvatarError"
              />
              <div class="dropdown-user-info">
                <div class="dropdown-user-name">{{ userName }}</div>
                <div class="dropdown-user-role">{{ userRoleDisplay }}</div>
              </div>
            </div>

            <div class="dropdown-divider"></div>

            <div class="dropdown-item" @click="goToProfile">
              <i class="fas fa-user dropdown-icon"></i>
              個人資料
            </div>

            <div class="dropdown-item" @click="goToChangePassword">
              <i class="fas fa-key dropdown-icon"></i>
              修改密碼
            </div>

            <div class="dropdown-item" @click="goToPersonApproval">
              <i class="fas fa-file-alt dropdown-icon"></i>
              用戶操作及申請紀錄
            </div>

            <div class="dropdown-item" @click="goToWallet"   v-if="userRole?.toLowerCase() === 'student'">
              <i class="fas fa-wallet dropdown-icon"></i>
              我的錢包
            </div>
          <div
  class="dropdown-item"
  v-if="userRole?.toLowerCase() === 'student'"
  @click="goToMyEnrollments"
>
  <i class="fas fa-clipboard-list dropdown-icon"></i>
  我的報名
</div>

            <!-- 顯示詳細登入資訊 -->
            <div class="dropdown-divider"></div>

            <div class="dropdown-info">
              <div class="info-section">
                <h4 class="info-title">帳戶資訊</h4>
                <!-- <div class="info-row">
                  <span class="info-label">登入方式:</span>
                  <span class="info-value">JWT Token</span>
                </div> -->
                <div class="info-row" v-if="userRole">
                  <span class="info-label">角色:</span>
                  <span class="info-value">{{ userRole }}</span>
                </div>
                <div class="info-row" v-if="userPosition">
                  <span class="info-label">職位:</span>
                  <span class="info-value">{{ userPosition }}</span>
                </div>
                <div class="info-row" v-if="permissionCount > 0">
                  <span class="info-label">權限:</span>
                  <span class="info-value">{{ permissionCount }} 項</span>
                </div>
              </div>
            </div>

            <div class="dropdown-divider"></div>

            <div class="dropdown-item logout-item" @click="handleLogout">
              <i class="fas fa-sign-out-alt dropdown-icon"></i>
              登出
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>

  <!-- 报名记录弹窗 - 放在这里，header之外 -->
  <div v-if="showEnrollmentModal" class="enrollment-modal-overlay" @click="showEnrollmentModal = false">
    <div class="enrollment-modal" @click.stop>
      <div class="modal-header">
        <h3>我的報名記錄</h3>
        <button @click="showEnrollmentModal = false" class="close-btn">
          <i class="fas fa-times"></i>
        </button>
      </div>
      
      <div class="modal-content">
        <div v-if="loadingEnrollments" class="loading-state">
          <div class="loading-spinner"></div>
          <span>載入中...</span>
        </div>
        
        <div v-else-if="myEnrollments.length > 0" class="enrollment-list">
          <div v-for="enrollment in myEnrollments" :key="enrollment.enrollId" class="enrollment-item">
            <div class="enrollment-info">
              <h4 class="course-name">{{ enrollment.courseName }}</h4>
              <p class="course-details">
                <span class="status" :class="`status-${enrollment.status}`">
                  {{ enrollment.status === 'enrolled' ? '已報名' : enrollment.status }}
                </span>
                <span class="enroll-date">
                  報名時間: {{ formatDate(enrollment.enrolledAt) }}
                </span>
              </p>
            </div>
            
            <div class="enrollment-actions">
              <button 
                v-if="enrollment.status === 'enrolled'"
                @click="cancelEnrollment(enrollment.courseId)"
                class="cancel-btn"
              >
                <i class="fas fa-times"></i>
                取消報名
              </button>
            </div>
          </div>
        </div>
        
        <div v-else class="empty-state">
          <i class="fas fa-clipboard-list empty-icon"></i>
          <p>目前沒有報名記錄</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRouter } from "vue-router";
import BaseButton from "@/components/base/BaseButton.vue";
import { API_BASE_URL } from "@/config/api.js";

import defaultAvatarImg from '@/assets/images/default-avatar.jpg'

// 定義 props 和 emits
defineProps<{
  sidebarCollapsed?: boolean;
}>();

defineEmits<{
  "toggle-sidebar": [];
}>();

const router = useRouter();
const currentDate = ref("");
const showDropdown = ref(false);

// 開發環境調試
const showDebugButton = ref(import.meta.env.DEV);

// 登入狀態管理 - 純JWT版本
const isLoggedIn = ref(false);
const userName = ref("");
const userRole = ref("");
const userPosition = ref("");
const userId = ref<number | null>(null);
const userAvatar = ref(defaultAvatarImg)
const permissionCount = ref(0);
const userRoles = ref([]);
const userPermissions = ref([]);

// 聊天相關狀態 - 增強版本
const unreadCount = ref(0);
const previousUnreadCount = ref(0);
const hasNewMessage = ref(false);
const onlineStatus = ref("offline"); // online, away, busy, offline

// 通知相關狀態 - 新增
const notificationCount = ref(0);
const showNotificationDropdown = ref(false);
const recentNotifications = ref([]);
const loadingNotifications = ref(false);

// 系統名稱狀態
const systemName = ref("智慧校務系統");

// 新增時間顯示
const currentTime = ref("");

// 計算屬性：登入方式顯示（固定為JWT）
const authTypeText = computed(() => "JWT");
const authTypeClass = computed(() => "auth-jwt");


const myEnrollments = ref([]);
const loadingEnrollments = ref(false);
const showEnrollmentModal = ref(false);

const goToMyEnrollments = async () => {
  showDropdown.value = false;
  
  try {
    loadingEnrollments.value = true;
    
    // 先显示弹窗
    showEnrollmentModal.value = true;
    
    // 获取当前用户的报名记录
    const result = await apiRequest(`/api/course-enroll/student/${userId.value}/all`);
    
    if (result.success) {
      myEnrollments.value = result.data || [];
    } else {
      console.error('获取报名记录失败:', result.message);
      showToast('获取报名记录失败', 'error');
      showEnrollmentModal.value = false; // 如果失败就关闭弹窗
    }
  } catch (error) {
    console.error('获取报名记录失败:', error);
    showToast('获取报名记录失败', 'error');
    showEnrollmentModal.value = false; // 如果失败就关闭弹窗
  } finally {
    loadingEnrollments.value = false;
  }
};

const cancelEnrollment = async (courseId) => {
  try {
    const result = await apiRequest(`/api/course-enroll/cancel/${courseId}/${userId.value}`, {
      method: 'DELETE'
    });
    
    if (result.success) {
      // 从本地列表中移除
      myEnrollments.value = myEnrollments.value.filter(
        enrollment => enrollment.courseId !== courseId
      );
      showToast('取消報名成功', 'success');
    } else {
      showToast(result.message || '取消報名失敗', 'error');
    }
  } catch (error) {
    console.error('取消報名失敗:', error);
    showToast('取消報名失敗', 'error');
  }
};

// 格式化日期显示
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 用戶角色顯示
const userRoleDisplay = computed(() => {
  switch (userRole.value?.toLowerCase()) {
    case "student":
      return "學生";
    case "teacher":
      return "教師";
    case "admin":
      return "管理員";
    case "assistant":
      return "助教";
    default:
      return userRole.value;
  }
});

const userRoleClass = computed(() => {
  return `role-${userRole.value?.toLowerCase() || "default"}`;
});

// 獲取狀態文字
const getStatusText = () => {
  switch (onlineStatus.value) {
    case "online":
      return "在線";
    case "away":
      return "離開";
    case "busy":
      return "忙碌";
    case "offline":
      return "離線";
    default:
      return "未知";
  }
};

// JWT工具函數
const getJwtToken = () => {
  return localStorage.getItem("jwtToken");
};

const isJwtValid = (token: string): boolean => {
  if (!token) return false;

  try {
    const parts = token.split(".");
    if (parts.length !== 3) return false;

    const decodeJWTPart = (str: string) => {
      let padded = str.replace(/-/g, "+").replace(/_/g, "/");
      while (padded.length % 4 !== 0) {
        padded += "=";
      }
      return atob(padded);
    };

    const payloadStr = decodeJWTPart(parts[1]);
    const payload = JSON.parse(payloadStr);

    if (payload.exp && Date.now() >= payload.exp * 1000) {
      console.warn("JWT Token已過期");
      return false;
    }

    return true;
  } catch (error) {
    console.error("JWT驗證失敗:", error);
    return false;
  }
};

// 統一的JWT API請求函數
const apiRequest = async (url: string, options: any = {}) => {
  try {
    const token = localStorage.getItem("jwtToken");
    const fullUrl = `${API_BASE_URL}${url}`;
    const response = await fetch(fullUrl, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
      ...options,
    });
    return await response.json();
  } catch (error) {
    console.error("API 請求失敗:", error);
    throw error;
  }
};

// 清除JWT相關數據
const clearJwtData = () => {
  localStorage.removeItem("jwtToken");
  localStorage.removeItem("userInfo");
  localStorage.removeItem("userPermissions");
  localStorage.removeItem("userRoles");

  // 重置狀態
  isLoggedIn.value = false;
  userName.value = "";
  userRole.value = "";
  userPosition.value = "";
  userId.value = null;
  permissionCount.value = 0;
  unreadCount.value = 0;
  onlineStatus.value = "offline";
  userAvatar.value = defaultAvatarImg
  notificationCount.value = 0;
  recentNotifications.value = [];
};

// 頭像載入錯誤處理
const handleAvatarError = () => {
  userAvatar.value = defaultAvatarImg
};

// 更新用戶頭像URL
const updateUserAvatar = () => {
  if (userId.value) {
    userAvatar.value = `${API_BASE_URL}/api/member/avatar?id=${
      userId.value
    }&v=${Date.now()}`;
  }
};

// 監聽頭像更新事件
const handleAvatarUpdate = () => {
  updateUserAvatar();
};

// 獲取系統名稱
const getSystemName = async () => {
  try {
    const response = await apiRequest("/api/system-config/get/system/name");

    console.log("系統名稱 API 回應:", response);

    if (response && response.value) {
      systemName.value = response.value;
    } else if (response && response.configValue) {
      systemName.value = response.configValue;
    } else if (typeof response === "string") {
      systemName.value = response;
    }

    document.title = systemName.value;
  } catch (error) {
    console.error("獲取系統名稱失敗:", error);
    console.warn("無法獲取系統名稱，使用預設值");
  }
};

// 純JWT登入狀態檢查
const checkLoginStatus = async () => {
  console.log("檢查JWT登入狀態...");

  const token = getJwtToken();
  if (!token) {
    console.log("沒有JWT Token，保持未登入狀態");
    clearJwtData();
    return;
  }

  try {
    console.log("直接向服務器驗證JWT Token...");
    const userInfo = await apiRequest("/api/auth/me");

    if (userInfo) {
      console.log("服務器驗證成功，用戶資訊:", userInfo);

      // 設置用戶狀態
      isLoggedIn.value = true;
      userName.value =
        userInfo.name?.replace(/\n/g, "").trim() || userInfo.username || "用戶";
      userRole.value = userInfo.role || "";
      userPosition.value = userInfo.position || "";
      userId.value = userInfo.id || null;
      permissionCount.value = userInfo.permissions?.length || 0;

      userRoles.value = userInfo.roles || [];
      userPermissions.value = userInfo.permissions || [];

      // 設置動態用戶頭像
      if (userInfo.id) {
        userAvatar.value = `${API_BASE_URL}/api/member/avatar?id=${
          userInfo.id
        }&v=${Date.now()}`;
      }

      // 更新 localStorage 中的用戶資訊
      const updatedUserInfo = {
        ...userInfo,
        name: userName.value,
        authType: "jwt",
        lastCheck: new Date().toISOString(),
      };
      localStorage.setItem("userInfo", JSON.stringify(updatedUserInfo));

      console.log("JWT 登入狀態已確認");

      // 異步初始化聊天和通知相關狀態（不阻塞主流程）
      if (userInfo.id) {
        console.log("初始化聊天和通知相關狀態...");
        Promise.all([
          fetchUnreadCount(),
          fetchNotificationCount(),
          setOnlineStatus("online"),
        ]).catch((error) => {
          console.warn("初始化聊天和通知狀態失敗:", error);
        });
      }

      return;
    } else {
      console.log("服務器驗證失敗");
      clearJwtData();
      return;
    }
  } catch (error) {
    console.error("檢查登入狀態失敗:", error);

    // 如果是認證相關錯誤，清除本地數據
    if (error.message.includes("JWT token") || error.message.includes("401")) {
      clearJwtData();
    }
    return;
  }
};

const canAccessAdmin = computed(() => {
  if (!isLoggedIn.value) return false;

  // 檢查用戶角色中是否包含 super_admin
  return userRoles.value.some(
    (role) => role === "ROLE_super_admin" || role === "super_admin"
  );
});

const goToAdmin = () => {
  if (canAccessAdmin.value) {
    router.push("/admin");
  } else {
    console.warn("沒有權限進入後台");
  }
};

// 獲取未讀消息數量 - JWT版本
const fetchUnreadCount = async () => {
  try {
    const result = await apiRequest("/api/chat/messages/unread-count");

    if (result.success) {
      previousUnreadCount.value = unreadCount.value;
      unreadCount.value = result.data || 0;

      // 檢測新消息
      if (unreadCount.value > previousUnreadCount.value) {
        hasNewMessage.value = true;
        // 3秒後移除新消息指示器
        setTimeout(() => {
          hasNewMessage.value = false;
        }, 3000);
      }

      console.log("未讀消息數量:", unreadCount.value);
    }
  } catch (error) {
    console.error("獲取未讀消息數量失敗:", error);
  }
};

// 新增：獲取未讀通知數量
const fetchNotificationCount = async () => {
  try {
    const result = await apiRequest("/api/notices");

    if (result.success) {
      const notices = result.data || [];
      // 計算未讀通知數量
      const unreadNotices = notices.filter((notice) => !notice.isRead);
      notificationCount.value = unreadNotices.length;

      // 保存最近的通知（最多5個）
      recentNotifications.value = unreadNotices
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map((notice) => ({
          ...notice,
          shortContent:
            notice.content.length > 50
              ? notice.content.substring(0, 50) + "..."
              : notice.content,
        }));

      console.log("未讀通知數量:", notificationCount.value);
    }
  } catch (error) {
    console.error("獲取通知數量失敗:", error);
  }
};

// 新增：切換通知下拉選單
const toggleNotifications = () => {
  showNotificationDropdown.value = !showNotificationDropdown.value;

  // 如果打開下拉選單，重新獲取最新通知
  if (showNotificationDropdown.value) {
    fetchRecentNotifications();
  }
};

// 新增：獲取最近通知詳情
const fetchRecentNotifications = async () => {
  try {
    loadingNotifications.value = true;
    const result = await apiRequest("/api/notices");

    if (result.success) {
      const notices = result.data || [];
      const unreadNotices = notices.filter((notice) => !notice.isRead);

      recentNotifications.value = unreadNotices
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5)
        .map((notice) => ({
          ...notice,
          shortContent:
            notice.content.length > 50
              ? notice.content.substring(0, 50) + "..."
              : notice.content,
        }));
    }
  } catch (error) {
    console.error("獲取最近通知失敗:", error);
  } finally {
    loadingNotifications.value = false;
  }
};

// 新增：跳轉到通知列表
const goToNotices = () => {
  showNotificationDropdown.value = false;
  router.push("/notices");
};

// 新增：查看特定通知
const viewNotification = (noticeId) => {
  showNotificationDropdown.value = false;
  router.push(`/notice/${noticeId}`);
};

// 新增：標記通知為已讀
const markNotificationAsRead = async (noticeId) => {
  try {
    await apiRequest(`/api/notices/${noticeId}/read`, {
      method: "POST",
    });

    // 更新本地狀態
    const notification = recentNotifications.value.find(
      (n) => n.noticeId === noticeId
    );
    if (notification) {
      notification.isRead = true;
    }

    // 重新計算未讀數量
    notificationCount.value = Math.max(0, notificationCount.value - 1);
  } catch (error) {
    console.error("標記通知已讀失敗:", error);
  }
};

// 新增：標記所有通知為已讀
const markAllAsRead = async () => {
  try {
    await apiRequest("/api/notices/mark-all-read", {
      method: "POST",
    });

    notificationCount.value = 0;
    recentNotifications.value.forEach((notification) => {
      notification.isRead = true;
    });

    showToast("已標記所有通知為已讀", "success");
  } catch (error) {
    console.error("標記所有通知已讀失敗:", error);
    showToast("操作失敗", "error");
  }
};

// 新增：格式化通知時間顯示
const formatNotificationTime = (dateTimeStr) => {
  const now = new Date();
  const date = new Date(dateTimeStr);
  const diffInSeconds = Math.floor((now - date) / 1000);

  if (diffInSeconds < 60) {
    return "剛剛";
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60);
    return `${minutes}分鐘前`;
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600);
    return `${hours}小時前`;
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400);
    return `${days}天前`;
  } else {
    return date.toLocaleDateString("zh-TW", {
      month: "2-digit",
      day: "2-digit",
    });
  }
};

// 簡單的 Toast 提示函數
const showToast = (message, type = "info") => {
  console.log(`${type.toUpperCase()}: ${message}`);

  // 簡單的瀏覽器通知（可選）
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("系統通知", {
      body: message,
      icon: "/favicon.ico",
    });
  }
};

// 請求瀏覽器通知權限
const requestNotificationPermission = () => {
  if ("Notification" in window && Notification.permission === "default") {
    Notification.requestPermission().then((permission) => {
      if (permission === "granted") {
        console.log("通知權限已獲得");
      }
    });
  }
};

// 設置在線狀態 - JWT版本
const setOnlineStatus = async (status: string) => {
  try {
    const token = localStorage.getItem("jwtToken");
    const result = await fetch(`${API_BASE_URL}/api/chat/online/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Bearer ${token}`,
      },
      body: `status=${status}`,
    });

    if (result) {
      onlineStatus.value = status;
      console.log(`在線狀態已更新為: ${status}`);
    } else {
      console.error("設置在線狀態失敗:", result);
    }
  } catch (error) {
    console.error("設置在線狀態失敗:", error);
  } finally {
    showDropdown.value = false;
  }
};

// 調試在線狀態
const debugOnlineStatus = async () => {
  console.log("=== 在線狀態調試 ===");
  console.log("當前狀態:", onlineStatus.value);
  console.log("是否登入:", isLoggedIn.value);
  console.log("用戶ID:", userId.value);
  console.log("JWT Token存在:", !!getJwtToken());
  console.log(
    "JWT Token有效:",
    getJwtToken() ? isJwtValid(getJwtToken()!) : false
  );

  if (isLoggedIn.value) {
    console.log("嘗試設置在線狀態...");
    await setOnlineStatus("online");
  } else {
    console.log("用戶未登入");
  }
  console.log("=== 調試結束 ===");
};

// 跳轉到聊天頁面
const goToChat = () => {
  router.push("/chat");
};

// 跳轉到聊天設定
const goToChatSettings = () => {
  showDropdown.value = false;
  router.push("/chat/settings");
};

// 更新當前日期和時間
const updateCurrentDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekdays = ["日", "一", "二", "三", "四", "五", "六"];
  const weekday = weekdays[now.getDay()];

  currentDate.value = `${year}年${month}月${day}日 週${weekday}`;

  // 更新時間
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  currentTime.value = `${hours}:${minutes}`;
};

// 導航方法
const goToLogin = () => {
  router.push("/login");
};

const goToProfile = () => {
  showDropdown.value = false;
  router.push("/profile");
};

const goToChangePassword = () => {
  showDropdown.value = false;
  router.push("/change-password");
};

const goToPersonApproval = () => {
  showDropdown.value = false;
  router.push("/person-approval");
};

const goToWallet = () => {
  showDropdown.value = false;
  router.push("/wallet/student");
};

const goToSettings = () => {
  router.push("/settings");
};

// 純JWT登出處理
const handleLogout = async () => {
  showDropdown.value = false;

  try {
    console.log("執行JWT登出");

    // 登出前設置為離線狀態
    if (isLoggedIn.value) {
      try {
        await setOnlineStatus("offline");
      } catch (error) {
        console.warn("設置離線狀態失敗:", error);
      }
    }

    // 清除JWT相關數據
    clearJwtData();

    console.log("JWT登出完成");

    // 跳轉到登入頁
    router.push("/login");
  } catch (error) {
    console.error("登出時發生錯誤:", error);
    // 即使出錯也要清除本地數據並跳轉
    clearJwtData();
    router.push("/login");
  }
};

// 切換下拉選單
const toggleDropdown = () => {
  showDropdown.value = !showDropdown.value;
};

// 切換通知面板
const toggleNotificationsOld = () => {
  // 實作通知面板切換邏輯
  console.log("切換通知面板");
};

// 點擊外部關閉下拉選單
const handleClickOutside = (event: Event) => {
  const target = event.target as HTMLElement;
  if (!target.closest(".user-menu")) {
    showDropdown.value = false;
  }
};

// 新增：點擊外部關閉通知下拉選單
const handleNotificationClickOutside = (event) => {
  const target = event.target;
  if (!target.closest(".notification-container")) {
    showNotificationDropdown.value = false;
  }
};

// 頁面可見性變化處理
const handleVisibilityChange = () => {
  if (document.hidden) {
    // 頁面隱藏時設為離開狀態
    if (onlineStatus.value === "online") {
      setOnlineStatus("away");
    }
  } else {
    // 頁面顯示時設為在線狀態
    if (isLoggedIn.value && onlineStatus.value === "away") {
      setOnlineStatus("online");
    }
    // 立即更新未讀消息和通知
    if (isLoggedIn.value && userId.value) {
      fetchUnreadCount();
      fetchNotificationCount();
    }
  }
};

let dateInterval: number;
let unreadInterval: number;

onMounted(async () => {
  updateCurrentDate();

  // 優先獲取系統名稱
  await getSystemName();

  // 檢查JWT登入狀態
  await checkLoginStatus();

  // 請求通知權限
  requestNotificationPermission();

  // 每分鐘更新一次日期和時間
  dateInterval = setInterval(updateCurrentDate, 60000);

  // 每15秒更新未讀消息數量和通知（提高頻率）
  unreadInterval = setInterval(() => {
    if (isLoggedIn.value && userId.value) {
      fetchUnreadCount();
      fetchNotificationCount();
    }
  }, 15000);

  // 監聽點擊外部事件
  document.addEventListener("click", (event) => {
    handleClickOutside(event);
    handleNotificationClickOutside(event);
  });

  // 監聽頁面可見性變化
  document.addEventListener("visibilitychange", handleVisibilityChange);

  // 監聽頭像更新事件
  window.addEventListener("avatar-updated", handleAvatarUpdate);

  // 監聽通知已讀事件（從 NoticeList 觸發）
  window.addEventListener("notification-read", fetchNotificationCount);

  // 監聽頁面關閉事件
  window.addEventListener("beforeunload", () => {
    if (isLoggedIn.value) {
      navigator.sendBeacon(
        `${API_BASE_URL}/api/chat/online/status`,
        new URLSearchParams({
          status: "offline",
        })
      );
    }
  });
});

onUnmounted(() => {
  if (dateInterval) {
    clearInterval(dateInterval);
  }
  if (unreadInterval) {
    clearInterval(unreadInterval);
  }
  document.removeEventListener("click", handleClickOutside);
  document.removeEventListener("click", handleNotificationClickOutside);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  window.removeEventListener("avatar-updated", handleAvatarUpdate);
  window.removeEventListener("notification-read", fetchNotificationCount);
});
</script>

<style scoped>
/* 引入Font Awesome圖標 */
@import url("https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css");

.modern-header {
  height: 70px;
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(226, 232, 240, 0.8);
  box-shadow: 0 4px 32px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 2rem;
  position: sticky;
  top: 0;
  z-index: 1000;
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
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border: none;
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.25);
}

.sidebar-toggle:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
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
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 1.25rem;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.25);
}

.brand-info {
  display: flex;
  flex-direction: column;
}

.system-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
  line-height: 1.2;
}

.system-subtitle {
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

/* Header Center - 搜尋區域 */
.header-center {
  flex: 1;
  display: flex;
  justify-content: center;
  max-width: 400px;
}

.search-container {
  position: relative;
  width: 100%;
  max-width: 320px;
}

.search-input {
  width: 100%;
  height: 42px;
  padding: 0 3rem 0 2.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 21px;
  background: #f8fafc;
  font-size: 0.9rem;
  transition: all 0.3s ease;
}

.search-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
}

.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #64748b;
  font-size: 0.9rem;
}

/* Login Section */
.login-section {
  display: flex;
  align-items: center;
  flex: 1;
  justify-content: flex-end;
}

.modern-login-btn {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  border: none;
  color: white;
  padding: 0.75rem 1.5rem;
  border-radius: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.25);
}

.modern-login-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(102, 126, 234, 0.4);
}

/* User Section */
.user-section {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
  justify-content: flex-end;
}

.date-display {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  background: #f1f5f9;
  border-radius: 8px;
  font-size: 0.85rem;
  color: #475569;
  font-weight: 500;
  border: 1px solid #e2e8f0;
}

.auth-badge {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.auth-jwt {
  background: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
  color: #1e40af;
  border: 1px solid #93c5fd;
}

.status-container {
  display: flex;
  align-items: center;
}

.online-status {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
  transition: all 0.3s ease;
  border: 1px solid;
}

.online-status.online {
  background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%);
  color: #065f46;
  border-color: #a7f3d0;
}

.online-status.away {
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  color: #92400e;
  border-color: #fde68a;
}

.online-status.busy {
  background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
  color: #991b1b;
  border-color: #f87171;
}

.online-status.offline {
  background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
  color: #64748b;
  border-color: #cbd5e1;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.status-dot.online {
  background: #10b981;
  box-shadow: 0 0 6px rgba(16, 185, 129, 0.5);
}

.status-dot.away {
  background: #f59e0b;
  box-shadow: 0 0 6px rgba(245, 158, 11, 0.5);
}

.status-dot.busy {
  background: #ef4444;
  box-shadow: 0 0 6px rgba(239, 68, 68, 0.5);
}

.status-dot.offline {
  background: #94a3b8;
}

/* Quick Actions */
.quick-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.action-item {
  position: relative;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  color: #64748b;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  font-size: 1.1rem;
}

.action-btn:hover {
  background: white;
  color: #475569;
  border-color: #cbd5e1;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.action-btn.active {
  background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
  color: white;
  border-color: #667eea;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
}

.action-icon {
  width: 18px;
  height: 18px;
}

.chat-btn.active {
  animation: pulse 2s infinite;
}

.unread-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  border: 2px solid white;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.4);
  animation: bounce 2s infinite;
}

.notification-badge {
  position: absolute;
  top: -6px;
  right: -6px;
  background: #f59e0b;
  color: white;
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 10px;
  min-width: 16px;
  height: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px solid white;
}

/* 通知按鈕樣式增強 */
.notification-container {
  position: relative;
}

.notification-btn.has-notifications {
  color: #f59e0b;
}

.notification-badge.pulse {
  animation: notification-pulse 2s infinite;
}

@keyframes notification-pulse {
  0%,
  100% {
    transform: scale(1);
    background: #ef4444;
  }
  50% {
    transform: scale(1.1);
    background: #dc2626;
    box-shadow: 0 0 12px rgba(239, 68, 68, 0.6);
  }
}

/* 通知下拉選單 */
.notification-dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid #e2e8f0;
  min-width: 280px;
  z-index: 1000;
  overflow: hidden;
  backdrop-filter: blur(20px);
}

/* 通知標題欄 */
.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
}

.notification-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  color: #1e293b;
  font-size: 16px;
}

.count-badge {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 12px;
  font-weight: 700;
  min-width: 20px;
  text-align: center;
}

.notification-actions {
  display: flex;
  gap: 8px;
}

.mark-all-btn,
.view-all-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: #f1f5f9;
  color: #64748b;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.mark-all-btn:hover {
  background: #10b981;
  color: white;
  transform: scale(1.05);
}

.view-all-btn:hover {
  background: #3b82f6;
  color: white;
  transform: scale(1.05);
}

.notification-divider {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    #e2e8f0 50%,
    transparent 100%
  );
}

/* 載入狀態 */
.notification-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 32px 20px;
  color: #64748b;
}

.loading-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid #e2e8f0;
  border-top: 2px solid #3b82f6;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

/* 通知列表 */
.notification-list {
  max-height: 320px;
  overflow-y: auto;
}

.notification-item {
  display: flex;
  padding: 16px 20px;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  transition: all 0.2s ease;
  position: relative;
}

.notification-item:hover {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.notification-item:last-child {
  border-bottom: none;
}

.notification-content {
  flex: 1;
  min-width: 0;
}

.notification-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  gap: 12px;
}

.notification-course {
  font-size: 12px;
  padding: 2px 8px;
  background: linear-gradient(135deg, #dbeafe, #bfdbfe);
  color: #1e40af;
  border-radius: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.notification-time {
  font-size: 12px;
  color: #9ca3af;
  flex-shrink: 0;
}

.notification-item-title {
  font-size: 14px;
  font-weight: 600;
  color: #1e293b;
  margin: 0 0 6px 0;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.notification-preview {
  font-size: 13px;
  color: #64748b;
  line-height: 1.4;
  margin: 0 0 8px 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.notification-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.notification-author {
  font-size: 12px;
  color: #9ca3af;
  font-weight: 500;
}

.mark-read-btn {
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: #f1f5f9;
  color: #64748b;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
}

.mark-read-btn:hover {
  background: #10b981;
  color: white;
  transform: scale(1.1);
}

.notification-indicator {
  width: 8px;
  height: 8px;
  background: #ef4444;
  border-radius: 50%;
  margin-left: 12px;
  margin-top: 6px;
  flex-shrink: 0;
}

/* 空狀態 */
.notification-empty {
  text-align: center;
  padding: 40px 20px;
}

.empty-icon {
  font-size: 48px;
  color: #cbd5e1;
  margin-bottom: 16px;
}

.empty-text {
  color: #64748b;
  margin: 0 0 16px 0;
  font-size: 14px;
}

.empty-action-btn {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.empty-action-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

/* 底部操作欄 */
.notification-footer-actions {
  display: flex;
  gap: 8px;
  padding: 12px 20px;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}

.footer-btn {
  flex: 1;
  padding: 8px 12px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
  font-size: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.footer-btn.primary {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
  color: white;
}

.footer-btn.primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.footer-btn.secondary {
  background: #e2e8f0;
  color: #64748b;
}

.footer-btn.secondary:hover {
  background: #cbd5e1;
  color: #475569;
}

.new-message-indicator {
  position: absolute;
  top: -4px;
  right: -4px;
  width: 12px;
  height: 12px;
  background: #10b981;
  border-radius: 50%;
  animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
  border: 2px solid white;
}

.debug-btn {
  background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
  color: white;
  border-color: #f59e0b;
}

.debug-btn:hover {
  transform: translateY(-1px) scale(1.05);
}

/* User Info */
.user-info {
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
  color: #1e293b;
  line-height: 1.2;
}

.user-role {
  font-size: 0.75rem;
  padding: 0.125rem 0.5rem;
  border-radius: 12px;
  font-weight: 500;
  text-transform: capitalize;
}

.user-role.role-student {
  background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.user-role.role-teacher {
  background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
  color: #15803d;
  border: 1px solid #bbf7d0;
}

.user-role.role-admin {
  background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
  color: #dc2626;
  border: 1px solid #f87171;
}

.user-role.role-assistant {
  background: linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%);
  color: #d97706;
  border: 1px solid #fde68a;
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
  border: 2px solid #e2e8f0;
  transition: all 0.3s ease;
  object-fit: cover;
}

.user-avatar:hover {
  border-color: #667eea;
  transform: scale(1.05);
}

.avatar-status {
  position: absolute;
  bottom: 2px;
  right: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid white;
  box-shadow: 0 0 6px rgba(0, 0, 0, 0.2);
}

.avatar-status.online {
  background: #10b981;
}

.avatar-status.away {
  background: #f59e0b;
}

.avatar-status.busy {
  background: #ef4444;
}

.avatar-status.offline {
  background: #94a3b8;
}

/* Dropdown Menu */
.dropdown-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  border: 1px solid #e2e8f0;
  min-width: 280px;
  z-index: 1000;
  overflow: hidden;
  backdrop-filter: blur(20px);
}

.dropdown-header {
  padding: 1.5rem;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.dropdown-avatar {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  border: 2px solid white;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  object-fit: cover;
}

.dropdown-user-info {
  flex: 1;
}

.dropdown-user-name {
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 0.25rem;
}

.dropdown-user-role {
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 500;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1.5rem;
  font-size: 0.9rem;
  color: #374151;
  cursor: pointer;
  transition: all 0.2s ease;
  font-weight: 500;
}

.dropdown-item:hover {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  color: #1e293b;
}

.dropdown-icon {
  width: 16px;
  height: 16px;
  color: #64748b;
  flex-shrink: 0;
}

.arrow-icon {
  width: 12px;
  height: 12px;
  margin-left: auto;
  transition: transform 0.2s ease;
}

.dropdown-divider {
  height: 1px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    #e2e8f0 50%,
    transparent 100%
  );
  margin: 0.5rem 0;
}

/* Dropdown Info Section */
.dropdown-info {
  padding: 1rem 1.5rem;
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
}

.info-section {
  margin-bottom: 0.75rem;
}

.info-title {
  font-size: 0.8rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.375rem;
  font-size: 0.8rem;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #64748b;
  font-weight: 500;
}

.info-value {
  color: #1e293b;
  font-weight: 600;
}

/* Submenu */
.dropdown-submenu {
  position: relative;
}

.submenu-trigger {
  justify-content: space-between;
}

.submenu-items {
  position: absolute;
  left: 100%;
  top: 0;
  background: white;
  border-radius: 12px;
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
  border: 1px solid #e2e8f0;
  min-width: 140px;
  z-index: 1001;
  margin-left: 8px;
  overflow: hidden;
}

.dropdown-submenu:hover .submenu-items {
  display: block;
}

.submenu-items {
  display: none;
}

.status-item {
  padding: 0.75rem 1rem;
  font-size: 0.85rem;
}

.status-item .status-dot {
  width: 10px;
  height: 10px;
}

.logout-item {
  color: #dc2626;
  font-weight: 600;
}

.logout-item:hover {
  background: linear-gradient(135deg, #fef2f2 0%, #fecaca 100%);
  color: #b91c1c;
}

.logout-item .dropdown-icon {
  color: #dc2626;
}

/* Animations */
@keyframes pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}

@keyframes bounce {
  0%,
  20%,
  53%,
  80%,
  100% {
    transform: scale(1);
  }
  40%,
  43% {
    transform: scale(1.1);
  }
  70% {
    transform: scale(1.05);
  }
  90% {
    transform: scale(1.02);
  }
}

@keyframes ping {
  75%,
  100% {
    transform: scale(2);
    opacity: 0;
  }
}

/* Responsive Design */
@media (max-width: 1024px) {
  .header-center {
    display: none;
  }

  .user-details {
    display: none;
  }

  .date-display {
    display: none;
  }
}

@media (max-width: 768px) {
  .modern-header {
    padding: 0 1rem;
    height: 60px;
  }

  .system-brand .brand-info {
    display: none;
  }

  .auth-badge {
    display: none;
  }

  .status-container {
    display: none;
  }

  .quick-actions .action-btn {
    width: 38px;
    height: 38px;
  }

  .user-avatar {
    width: 38px;
    height: 38px;
  }

  .notification-dropdown {
    width: 320px;
    right: -100px;
  }
}

@media (max-width: 480px) {
  .modern-header {
    padding: 0 0.75rem;
  }

  .header-left {
    gap: 0.75rem;
  }

  .user-section {
    gap: 0.5rem;
  }

  .notification-dropdown {
    width: 280px;
    right: -120px;
  }

  .notification-item {
    padding: 12px 16px;
  }

  .notification-header {
    padding: 12px 16px;
  }

  .notification-footer-actions {
    flex-direction: column;
  }
}

.enrollment-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000; /* 确保在最顶层 */
}

.enrollment-modal {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow: hidden;
  /* 确保弹窗居中 */
  margin: auto;
  transform: translateY(0);
}

/* 报名记录弹窗样式 */
.enrollment-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}

.enrollment-modal {
  background: white;
  border-radius: 16px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  max-width: 500px;
  width: 90%;
  max-height: 80vh;
  overflow: hidden;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h3 {
  margin: 0;
  font-size: 18px;
  color: #1e293b;
  font-weight: 600;
}

.close-btn {
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 8px;
  background: #f1f5f9;
  color: #64748b;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.close-btn:hover {
  background: #e2e8f0;
  color: #475569;
}

.modal-content {
  max-height: 60vh;
  overflow-y: auto;
}

.enrollment-list {
  padding: 20px;
}

.enrollment-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  margin-bottom: 12px;
  transition: all 0.2s ease;
}

.enrollment-item:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.enrollment-item:last-child {
  margin-bottom: 0;
}

.enrollment-info {
  flex: 1;
}

.course-name {
  margin: 0 0 8px 0;
  font-size: 16px;
  font-weight: 600;
  color: #1e293b;
}

.course-details {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 14px;
  color: #64748b;
}

.status {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}

.status-enrolled {
  background: linear-gradient(135deg, #dcfce7, #bbf7d0);
  color: #15803d;
}

.enroll-date {
  font-size: 12px;
  color: #9ca3af;
}

.enrollment-actions {
  flex-shrink: 0;
}

.cancel-btn {
  background: linear-gradient(135deg, #fef2f2, #fecaca);
  color: #dc2626;
  border: 1px solid #f87171;
  padding: 8px 12px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 500;
}

.cancel-btn:hover {
  background: linear-gradient(135deg, #fecaca, #f87171);
  color: white;
  transform: translateY(-1px);
}

.loading-state, .empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  color: #64748b;
}

.empty-icon {
  font-size: 48px;
  color: #cbd5e1;
  margin-bottom: 16px;
}
</style>
