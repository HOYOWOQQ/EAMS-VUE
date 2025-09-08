<template>
  <div class="student-dashboard">
   
    <!-- 課表區域 - 保持原有格式 -->
    <div class="schedule-row">
      <CourseScheduleView />
    </div>

    <!-- Toast 通知 -->
    <ToastHost :messages="toastMessages" @close="removeToast" />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue';
import axios from 'axios';
import { API_BASE_URL } from '@/config/api.js';
import { useRouter } from 'vue-router';

// 導入組件
import PageTitleBar from '@/components/base/PageTitleBar.vue';
import BaseSection from '@/components/base/BaseSection.vue';
import BaseButton from '@/components/base/BaseButton.vue';
import Skeleton from '@/components/base/Skeleton.vue';
import ToastHost from '@/components/base/ToastHost.vue';
import CourseScheduleView from '@/components/Common/CourseScheduleView.vue';

// 響應式數據
const loading = reactive({
  attendance: false,
  grades: false,
  leave: false,
  payment: false,
  notice: false
});

const data = reactive({
  attendance: null,
  grades: [],
  leave: [],
  payment: [],
  notice: []
});

const toastMessages = ref([]);
const router = useRouter();

// 計算屬性
const averageGrade = computed(() => {
  if (!data.grades.length) return 0;
  const total = data.grades.reduce((sum, item) => sum + (item.score || 0), 0);
  return total / data.grades.length;
});

const totalPaid = computed(() => {
  return data.payment
    .filter(item => item.status === '已繳')
    .reduce((sum, item) => sum + (item.amount || 0), 0);
});

const totalUnpaid = computed(() => {
  return data.payment
    .filter(item => item.status !== '已繳')
    .reduce((sum, item) => sum + (item.amount || 0), 0);
});

const paidPercentage = computed(() => {
  const total = totalPaid.value + totalUnpaid.value;
  return total > 0 ? Math.round((totalPaid.value / total) * 100) : 0;
});

// Toast 相關方法
let toastIdCounter = 0;
const showToast = (text, type = 'info') => {
  const id = ++toastIdCounter;
  toastMessages.value.push({ id, text, type });
  setTimeout(() => removeToast(id), 5000);
};

const removeToast = (id) => {
  const index = toastMessages.value.findIndex(msg => msg.id === id);
  if (index > -1) toastMessages.value.splice(index, 1);
};

// 創建API客戶端
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

// JWT Token攔截器
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('jwtToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401處理攔截器
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      showToast('登入已過期，請重新登入', 'error');
      localStorage.removeItem('jwtToken');
      localStorage.removeItem('userId');
      localStorage.removeItem('userRole');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 獲取用戶資訊
const getCurrentUser = () => {
  const userInfo = JSON.parse(localStorage.getItem('userInfo'));
  const role = userInfo.role;
  const memberId = userInfo.memberId;
  return { role, memberId };
};

// API調用方法
const api = {
  // 獲取出勤記錄
  async getAttendance() {
    try {
      const { memberId } = getCurrentUser();
      const response = await apiClient.get('/api/attendance/studentsearch', {
        params: { studentId: memberId }
      });
      return response.data;
    } catch (error) {
      console.error('獲取出勤記錄失敗:', error);
      throw error;
    }
  },

  // 獲取成績
  async getGrades() {
    try {
      const response = await apiClient.get('/api/exam-results');
      return response.data;
    } catch (error) {
      console.error('獲取成績失敗:', error);
      throw error;
    }
  },

  // 獲取請假記錄
  async getLeaveRequests() {
    try {
      const response = await apiClient.get('/api/leave/my');
      return response.data;
    } catch (error) {
      console.error('獲取請假記錄失敗:', error);
      throw error;
    }
  },

  // 獲取繳費記錄
  async getPayments() {
    try {
      const response = await apiClient.get('/apiGetAllPayment');
      return response.data;
    } catch (error) {
      console.error('獲取繳費記錄失敗:', error);
      throw error;
    }
  },

  // 獲取通知
  async getNotices() {
    try {
      const response = await apiClient.get('/api/notices');
      return response.data;
    } catch (error) {
      console.error('獲取通知失敗:', error);
      throw error;
    }
  },

  // 獲取未讀通知數量
  async getUnreadNoticeCount() {
    try {
      const response = await apiClient.get('/api/notices/unread-count');
      return response.data;
    } catch (error) {
      console.error('獲取未讀通知數量失敗:', error);
      throw error;
    }
  }
};

// 載入數據
const loadData = async () => {
  try {
    // 並行載入所有數據
    const loadTasks = [
      loadAttendance(),
      loadGrades(),
      loadLeaveRequests(),
      loadPayments(),
      loadNotices()
    ];

    await Promise.allSettled(loadTasks);
  } catch (error) {
    console.error('載入數據失敗:', error);
    showToast('載入數據失敗', 'error');
  }
};

const loadAttendance = async () => {
  loading.attendance = true;
  try {
    const result = await api.getAttendance();
    // 處理出勤數據
    if (result.data) {
      // 計算出勤率
      const totalDays = result.data.length;
      const presentDays = result.data.filter(record => record.status === 'present').length;
      const absentDays = result.data.filter(record => record.status === 'absent').length;
      const leaveDays = result.data.filter(record => record.status === 'leave').length;
      
      data.attendance = {
        rate: totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0,
        present: presentDays,
        absent: absentDays,
        leave: leaveDays
      };
    }
  } catch (error) {
    console.error('載入出勤記錄失敗:', error);
    data.attendance = { rate: 0, present: 0, absent: 0, leave: 0 };
  } finally {
    loading.attendance = false;
  }
};

const loadGrades = async () => {
  loading.grades = true;
  try {
    const result = await api.getGrades();
    // 處理成績數據
    if (result.data && Array.isArray(result.data)) {
      data.grades = result.data.map(item => ({
        subject: item.examPaperName || '未知科目',
        score: item.score || 0,
        trend: (item.score || 0) >= 80 ? 'up' : 'down'
      }));
    }
  } catch (error) {
    console.error('載入成績失敗:', error);
    data.grades = [];
  } finally {
    loading.grades = false;
  }
};

const loadLeaveRequests = async () => {
  loading.leave = true;
  try {
    const result = await api.getLeaveRequests();
    // 處理請假數據
    if (result.data && Array.isArray(result.data)) {
      data.leave = result.data;
    }
  } catch (error) {
    console.error('載入請假記錄失敗:', error);
    data.leave = [];
  } finally {
    loading.leave = false;
  }
};

const loadPayments = async () => {
  loading.payment = true;
  try {
    const result = await api.getPayments();
    // 處理繳費數據
    if (Array.isArray(result)) {
      data.payment = result;
    }
  } catch (error) {
    console.error('載入繳費記錄失敗:', error);
    data.payment = [];
  } finally {
    loading.payment = false;
  }
};

const loadNotices = async () => {
  loading.notice = true;
  try {
    const result = await api.getNotices();
    // 處理通知數據
    if (result.data && Array.isArray(result.data)) {
      data.notice = result.data;
    }
  } catch (error) {
    console.error('載入通知失敗:', error);
    data.notice = [];
  } finally {
    loading.notice = false;
  }
};

// 工具方法
const getStatusClass = (status) => {
  switch (status) {
    case '已核准':
      return 'approved';
    case '審核中':
      return 'pending';
    case '已拒絕':
      return 'rejected';
    default:
      return 'pending';
  }
};

// 事件處理方法
const applyLeave = () => {
  showToast('跳轉到請假申請頁面', 'info');
  // 實際實作中可以使用 router.push('/leave/create')
};

const viewAllNotices = () => {
  showToast('跳轉到通知列表頁面', 'info');
   router.push('/notices')
};

const readNotice = (notice) => {
  if (!notice.read) {
    notice.read = true;
    showToast('標記為已讀', 'success');
    // 實際實作中可以調用API更新已讀狀態
  }
};

// 生命週期
onMounted(() => {
  const { role } = getCurrentUser();
  if (role !== 'student') {
    showToast('此頁面僅限學生使用', 'error');
    return;
  }
  
  loadData();
});
</script>

<style scoped>
.schedule-row {
  width: 100%;
  margin-bottom: 24px;
}

.student-dashboard {
  font-family: 'Microsoft JhengHei', sans-serif;
  background: #f5f7fa;
  min-height: 100vh;
  padding: 20px;
}

/* 儀表板網格 - 2x2 佈局 */
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

/* 區段標題 */
.section-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #1e293b;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 2px solid #e2e8f0;
}

/* 區段底部 */
.section-footer {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
}

/* 載入狀態 */
.loading-state {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 出勤圓形進度條樣式 */
.attendance-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.attendance-visual-center {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.circular-progress-container {
  position: relative;
  display: inline-block;
}

.progress-svg {
  transform: rotate(-90deg);
}

.progress-circle {
  transition: stroke-dashoffset 1s ease-in-out;
}

.progress-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.rate-value {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: #0369a1;
  line-height: 1;
}

.rate-label {
  font-size: 0.75rem;
  color: #64748b;
  margin-top: 2px;
}

.attendance-stats {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}

.dot.present { background: #22c55e; }
.dot.absent { background: #ef4444; }
.dot.leave { background: #f59e0b; }

/* 成績圓形圖表樣式 */
.grades-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.grades-visual {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.grade-circle-container {
  position: relative;
  display: inline-block;
}

.grade-progress {
  transition: stroke-dashoffset 1s ease-in-out;
  transform-origin: 50% 50%;
  transform: rotate(-90deg);
}

.grade-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.average-score {
  display: block;
  font-size: 1.25rem;
  font-weight: 700;
  color: #3b82f6;
  line-height: 1;
}

.score-label {
  font-size: 0.75rem;
  color: #64748b;
}

.grades-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.grade-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.grade-item .subject {
  font-weight: 500;
  color: #1e293b;
}

.grade-item .score {
  font-weight: 600;
  color: #0369a1;
}

.trend {
  font-size: 1.25rem;
  font-weight: 600;
}

.trend.up { color: #22c55e; }
.trend.down { color: #ef4444; }

/* 請假樣式 */
.leave-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.leave-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.leave-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
}

.leave-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.leave-date {
  font-size: 0.875rem;
  color: #64748b;
}

.leave-type {
  font-weight: 500;
  color: #1e293b;
}

.leave-status {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 500;
}

.leave-status.approved {
  background: #dcfce7;
  color: #166534;
}

.leave-status.pending {
  background: #fef3c7;
  color: #92400e;
}

.leave-status.rejected {
  background: #fee2e2;
  color: #991b1b;
}

/* 繳費圓餅圖樣式 */
.payment-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.payment-visual {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.payment-chart {
  position: relative;
  display: inline-block;
}

.payment-center-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.paid-amount {
  font-size: 0.75rem;
  color: #64748b;
}

.paid-percentage {
  font-size: 1rem;
  font-weight: 700;
  color: #22c55e;
}

.payment-summary {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.summary-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  flex: 1;
}

.payment-label {
  font-size: 0.875rem;
  color: #64748b;
  margin-bottom: 4px;
}

.payment-amount {
  font-weight: 600;
}

.payment-amount.paid {
  color: #22c55e;
}

.payment-amount.unpaid {
  color: #ef4444;
}

/* 通知樣式 */
.notice-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.notice-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notice-item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
  background: #f8fafc;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.notice-item:hover {
  background: #f1f5f9;
}

.notice-item.unread {
  background: #fef3c7;
  border-left: 4px solid #f59e0b;
}

.notice-title {
  font-weight: 500;
  color: #1e293b;
}

.notice-date {
  font-size: 0.75rem;
  color: #64748b;
}

.unread-dot {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 8px;
  height: 8px;
  background: #f59e0b;
  border-radius: 50%;
}

/* 響應式設計 */
@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .student-dashboard {
    padding: 16px;
  }

  .dashboard-grid {
    gap: 16px;
  }
}
</style>