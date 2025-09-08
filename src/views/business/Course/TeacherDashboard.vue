<template>
  <div class="teacher-dashboard">
    <!-- 2x2 儀表板網格 -->
    <div class="dashboard-grid">
      <!-- 出勤管理統計 -->
      <BaseSection shadow="md" padding="md">
        <h3 class="section-title">出勤管理統計</h3>
        
        <div v-if="loading.classManagement" class="loading-state">
          <Skeleton height="120px" />
          <Skeleton height="40px" />
        </div>
        
        <div v-else class="class-management-content">
          <div class="class-summary">
            <!-- 圓形進度條展示出勤率 -->
            <div class="attendance-visual-center">
              <div class="circular-progress-container">
                <svg width="120" height="120" class="progress-svg">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    stroke="#e5e7eb"
                    stroke-width="8"
                    fill="none"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    stroke="#22c55e"
                    stroke-width="8"
                    fill="none"
                    stroke-linecap="round"
                    stroke-dasharray="314"
                    :stroke-dashoffset="314 - (314 * (data.classManagement?.attendanceRate || 0) / 100)"
                    class="progress-circle"
                  />
                </svg>
                <div class="progress-text">
                  <span class="rate-value">{{ data.classManagement?.attendanceRate || 0 }}%</span>
                  <span class="rate-label">整體出勤率</span>
                </div>
              </div>
            </div>
            
            <!-- 統計資訊 -->
            <div class="class-stats">
              <div class="stat-item">
                <span class="dot present"></span>
                <span>授課課程 {{ data.classManagement?.totalClasses || 0 }}門</span>
              </div>
              <div class="stat-item">
                <span class="dot students"></span>
                <span>學生總數 {{ data.classManagement?.totalStudents || 0 }}人</span>
              </div>
              <div class="stat-item">
                <span class="dot absent"></span>
                <span>今日缺席 {{ data.classManagement?.todayLeave || 0 }}人</span>
              </div>
            </div>
          </div>
        </div>
      </BaseSection>

      <!-- 課程狀態統計 -->
      <BaseSection shadow="md" padding="md">
        <h3 class="section-title">課程狀態統計</h3>
        
        <div v-if="loading.teaching" class="loading-state">
          <Skeleton height="120px" />
        </div>
        
        <div v-else class="teaching-content">
          <!-- 課程進度圓形顯示 -->
          <div class="teaching-visual">
            <div class="progress-circle-container">
              <svg width="100" height="100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#e5e7eb"
                  stroke-width="6"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#3b82f6"
                  stroke-width="6"
                  fill="none"
                  stroke-linecap="round"
                  stroke-dasharray="251"
                  :stroke-dashoffset="251 - (251 * teachingProgress / 100)"
                  class="progress-indicator"
                />
              </svg>
              <div class="progress-text">
                <span class="progress-score">{{ teachingProgress.toFixed(1) }}%</span>
                <span class="progress-label">完成比例</span>
              </div>
            </div>
          </div>
          
          <!-- 課程統計 -->
          <div class="teaching-stats">
            <div class="stat-item">
              <span class="dot completed"></span>
              <span>已完成 {{ data.teaching?.completedCourses || 0 }}門</span>
            </div>
            <div class="stat-item">
              <span class="dot ongoing"></span>
              <span>進行中 {{ data.teaching?.ongoingCourses || 0 }}門</span>
            </div>
            <div class="stat-item">
              <span class="dot pending"></span>
              <span>待開始 {{ data.teaching?.pendingCourses || 0 }}門</span>
            </div>
          </div>
        </div>
      </BaseSection>

      <!-- 學生成績分析 -->
      <!-- <BaseSection shadow="md" padding="md">
        <h3 class="section-title">學生成績分析</h3>
        
        <div v-if="loading.grades" class="loading-state">
          <Skeleton height="120px" />
        </div>
        
        <div v-else class="grades-analysis-content"> -->
          <!-- 成績分布圓形圖 -->
          <!-- <div class="grades-visual">
            <div class="grade-chart-container">
              <svg width="100" height="100">
                <circle
                  cx="50"
                  cy="50"
                  r="35"
                  stroke="#22c55e"
                  stroke-width="8"
                  fill="none"
                  stroke-dasharray="220"
                  :stroke-dashoffset="220 - (220 * excellentPercentage / 100)"
                  transform="rotate(-90 50 50)"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="35"
                  stroke="#fbbf24"
                  stroke-width="8"
                  fill="none"
                  stroke-dasharray="220"
                  :stroke-dashoffset="220 * (excellentPercentage + goodPercentage) / 100"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div class="chart-center-text">
                <div class="average-score">{{ averageGrade.toFixed(1) }}</div>
                <div class="score-label">平均分</div>
              </div>
            </div>
          </div> -->

          <!-- 成績統計 -->
          <!-- <div class="grade-stats">
            <div class="stat-item">
              <span class="dot excellent"></span>
              <span>優秀 {{ data.grades?.excellent || 0 }}人</span>
            </div>
            <div class="stat-item">
              <span class="dot good"></span>
              <span>良好 {{ data.grades?.good || 0 }}人</span>
            </div>
            <div class="stat-item">
              <span class="dot needImprovement"></span>
              <span>待改進 {{ data.grades?.needImprovement || 0 }}人</span>
            </div>
          </div>
        </div>
      </BaseSection> -->

      <!-- 待辦事項提醒 -->
      <!-- <BaseSection shadow="md" padding="md">
        <h3 class="section-title">待辦事項提醒</h3>
        
        <div v-if="loading.tasks" class="loading-state">
          <Skeleton height="120px" />
        </div>
        
        <div v-else class="tasks-content"> -->
          <!-- 待辦事項圓餅圖 -->
          <!-- <div class="tasks-visual">
            <div class="tasks-chart">
              <svg width="100" height="100"> -->
                <!-- 已完成部分 -->
                <!-- <circle
                  cx="50"
                  cy="50"
                  r="35"
                  stroke="#22c55e"
                  stroke-width="10"
                  fill="none"
                  stroke-dasharray="220"
                  :stroke-dashoffset="220 - (220 * completedPercentage / 100)"
                  transform="rotate(-90 50 50)"
                /> -->
                <!-- 待處理部分 -->
                <!-- <circle
                  cx="50"
                  cy="50"
                  r="35"
                  stroke="#ef4444"
                  stroke-width="10"
                  fill="none"
                  stroke-dasharray="220"
                  :stroke-dashoffset="220 * completedPercentage / 100"
                  transform="rotate(-90 50 50)"
                />
              </svg>
              <div class="tasks-center-text">
                <div class="completed-count">{{ data.tasks?.completed || 0 }}</div>
                <div class="tasks-label">已完成</div>
              </div>
            </div>
          </div> -->
          
          <!-- 待辦分類 -->
          <!-- <div class="tasks-summary">
            <div class="summary-item">
              <span class="task-label">待批改</span>
              <span class="task-count urgent">{{ data.tasks?.pendingGrade || 0 }}份</span>
            </div>
            <div class="summary-item">
              <span class="task-label">待審核請假</span>
              <span class="task-count important">{{ data.tasks?.pendingApproval || 0 }}項</span>
            </div>
            <div class="summary-item">
              <span class="task-label">一般事項</span>
              <span class="task-count normal">{{ data.tasks?.general || 0 }}項</span>
            </div>
          </div>
        </div>
      </BaseSection> -->
    </div>

    <!-- 課表區域 -->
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

// 導入組件
import PageTitleBar from '@/components/base/PageTitleBar.vue';
import BaseSection from '@/components/base/BaseSection.vue';
import Skeleton from '@/components/base/Skeleton.vue';
import ToastHost from '@/components/base/ToastHost.vue';
import CourseScheduleView from '@/components/Common/CourseScheduleView.vue';

// 響應式數據
const loading = reactive({
  classManagement: false,
  teaching: false,
  grades: false,
  tasks: false
});

const data = reactive({
  classManagement: null,
  teaching: null,
  grades: null,
  tasks: null
});

const toastMessages = ref([]);

// 計算屬性
const teachingProgress = computed(() => {
  if (!data.teaching) return 0;
  const total = (data.teaching.completedCourses || 0) + (data.teaching.ongoingCourses || 0) + (data.teaching.pendingCourses || 0);
  return total > 0 ? ((data.teaching.completedCourses || 0) / total) * 100 : 0;
});

const averageGrade = computed(() => {
  if (!data.grades) return 0;
  const total = (data.grades.excellent || 0) + (data.grades.good || 0) + (data.grades.needImprovement || 0);
  if (total === 0) return 0;
  
  // 假設優秀90分、良好75分、待改進60分
  const totalScore = (data.grades.excellent * 90) + (data.grades.good * 75) + (data.grades.needImprovement * 60);
  return totalScore / total;
});

const excellentPercentage = computed(() => {
  if (!data.grades) return 0;
  const total = (data.grades.excellent || 0) + (data.grades.good || 0) + (data.grades.needImprovement || 0);
  return total > 0 ? Math.round(((data.grades.excellent || 0) / total) * 100) : 0;
});

const goodPercentage = computed(() => {
  if (!data.grades) return 0;
  const total = (data.grades.excellent || 0) + (data.grades.good || 0) + (data.grades.needImprovement || 0);
  return total > 0 ? Math.round(((data.grades.good || 0) / total) * 100) : 0;
});

const completedPercentage = computed(() => {
  if (!data.tasks) return 0;
  const total = (data.tasks.completed || 0) + (data.tasks.pendingGrade || 0) + (data.tasks.pendingApproval || 0) + (data.tasks.general || 0);
  return total > 0 ? Math.round(((data.tasks.completed || 0) / total) * 100) : 0;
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
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
  return {
    role: userInfo.role,
    memberId: userInfo.memberId
  };
};

// API調用方法
const api = {
  // 獲取班級管理數據 - 基於出勤數據
  async getClassManagement() {
    try {
      const response = await apiClient.get('/api/attendance/teachersearch');
      console.log('班級管理數據:', response.data);
      return response.data;
    } catch (error) {
      console.error('獲取班級管理數據失敗:', error);
      throw error;
    }
  },

  // 獲取教學統計 - 基於課程數據
  async getTeachingStats() {
    try {
      const response = await apiClient.get('/api/course/all');
      console.log('教學統計數據:', response);
      return response.data;
    } catch (error) {
      console.error('獲取教學統計失敗:', error);
      throw error;
    }
  },

  // 獲取成績分析 - 基於考試成績數據
  async getGradesAnalysis() {
    try {
      const response = await apiClient.get('/api/exam-results');
      console.log('成績分析數據:', response);
      return response.data;
    } catch (error) {
      console.error('獲取成績分析失敗:', error);
      throw error;
    }
  },

  // 獲取待辦事項 - 基於請假審核數據
  async getTasks() {
    try {
      const response = await apiClient.get('/api/leave/pending');
      console.log('待辦事項數據:', response);
      return response.data;
    } catch (error) {
      console.error('獲取待辦事項失敗:', error);
      throw error;
    }
  }
};

// 載入數據
const loadData = async () => {
  try {
    const loadTasks = [
      loadClassManagement(),
      loadTeachingStats(),
      loadGradesAnalysis(),
      // loadTasks()
    ];

    await Promise.allSettled(loadTasks);
  } catch (error) {
    console.error('載入數據失敗:', error);
    showToast('載入數據失敗', 'error');
  }
};

const loadClassManagement = async () => {
  loading.classManagement = true;
  try {
    const attendanceResult = await api.getClassManagement();
    
    // 處理數據結構
    const attendanceRecords = Array.isArray(attendanceResult) ? attendanceResult : 
                             (attendanceResult.data ? attendanceResult.data : []);
    
    // 計算出勤率 - 包含所有記錄，UNMARKED 視為 0% 出勤
    const presentCount = attendanceRecords.filter(record => 
      record.status === 'PRESENT' || record.statusText === '出席'
    ).length;
    const totalRecords = attendanceRecords.length;
    const attendanceRate = totalRecords > 0 ? 
      Math.round((presentCount / totalRecords) * 100) : 0;
    
    // 統計唯一課程數和學生數
    const uniqueCourses = new Set(attendanceRecords
      .filter(record => record.courseName)
      .map(record => record.courseName)
    );
    const uniqueStudents = new Set(attendanceRecords
      .filter(record => record.studentName)
      .map(record => record.studentName)
    );
    
    // 統計今日缺席（包含 ABSENT 和 UNMARKED）
    const today = new Date().toISOString().split('T')[0];
    const todayAbsent = attendanceRecords.filter(record => 
      (record.status === 'ABSENT' || record.status === 'UNMARKED' || 
       record.statusText === '缺席' || record.statusText === '未點名') && 
      record.lessonDate && 
      record.lessonDate.includes(today)
    ).length;
    
    data.classManagement = {
      attendanceRate: attendanceRate,
      totalClasses: uniqueCourses.size,
      totalStudents: uniqueStudents.size,
      todayLeave: todayAbsent
    };
    
  } catch (error) {
    console.error('載入班級管理數據失敗:', error);
    data.classManagement = {
      attendanceRate: 0,
      totalClasses: 0,
      totalStudents: 0,
      todayLeave: 0
    };
  } finally {
    loading.classManagement = false;
  }
};

const loadTeachingStats = async () => {
  loading.teaching = true;
  try {
    const result = await api.getTeachingStats();
    const courses = result.data || [];
    
    // 根據課程狀態統計
    const completed = courses.filter(course => 
      course.status === 'finished' || course.status === '已完成'
    ).length;
    
    const ongoing = courses.filter(course => 
      course.status === 'active' || course.status === 'ongoing' || 
      course.status === '進行中' || course.status === '開放'
    ).length;
    
    const pending = courses.filter(course => 
      course.status === 'pending' || course.status === '待開始' ||
      course.status === 'scheduled'
    ).length;
    
    data.teaching = {
      completedCourses: completed,
      ongoingCourses: ongoing,
      pendingCourses: pending
    };
  } catch (error) {
    console.error('載入教學統計失敗:', error);
    data.teaching = {
      completedCourses: 0,
      ongoingCourses: 0,
      pendingCourses: 0
    };
  } finally {
    loading.teaching = false;
  }
};

const loadGradesAnalysis = async () => {
  loading.grades = true;
  try {
    const result = await api.getGradesAnalysis();
    const examResults = result.data || [];
    
    // 根據分數統計成績分布
    const excellent = examResults.filter(result => result.score >= 90).length;
    const good = examResults.filter(result => result.score >= 75 && result.score < 90).length;
    const needImprovement = examResults.filter(result => result.score >= 60 && result.score < 75).length;
    
    data.grades = {
      excellent: excellent,
      good: good,
      needImprovement: needImprovement
    };
  } catch (error) {
    console.error('載入成績分析失敗:', error);
    data.grades = {
      excellent: 0,
      good: 0,
      needImprovement: 0
    };
  } finally {
    loading.grades = false;
  }
};

const loadTasks = async () => {
  loading.tasks = true;
  try {
    const result = await api.getTasks();
    const leaveRequests = result.data || [];
    
    // 統計待審核請假申請
    const pendingLeaves = leaveRequests.filter(request => request.status === 'PENDING').length;
    
    // 由於其他待辦事項需要額外API，暫時只統計請假審核
    data.tasks = {
      completed: 0, // 這需要額外的已處理事項統計API
      pendingGrade: 0, // 需要額外的待批改API
      pendingApproval: pendingLeaves,
      general: 0 // 需要額外的一般事項API
    };
  } catch (error) {
    console.error('載入待辦事項失敗:', error);
    data.tasks = {
      completed: 0,
      pendingGrade: 0,
      pendingApproval: 0,
      general: 0
    };
  } finally {
    loading.tasks = false;
  }
};

// 生命週期
onMounted(() => {
  const { role } = getCurrentUser();
  if (role !== 'teacher' && role !== 'admin') {
    showToast('此頁面僅限教師使用', 'error');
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

.teacher-dashboard {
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

/* 載入狀態 */
.loading-state {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 通用圓形進度條樣式 */
.attendance-visual-center, .teaching-visual, .grades-visual, .tasks-visual {
  display: flex;
  justify-content: center;
  margin-bottom: 16px;
}

.circular-progress-container, .progress-circle-container, .grade-chart-container, .tasks-chart {
  position: relative;
  display: inline-block;
}

.progress-svg, .progress-circle, .progress-indicator {
  transform: rotate(-90deg);
  transition: stroke-dashoffset 1s ease-in-out;
}

.progress-text, .chart-center-text, .tasks-center-text {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
}

.rate-value, .progress-score, .average-score, .completed-count {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  color: #0369a1;
  line-height: 1;
}

.rate-label, .progress-label, .score-label, .tasks-label {
  font-size: 0.75rem;
  color: #64748b;
  margin-top: 2px;
}

/* 統計項目樣式 */
.class-stats, .teaching-stats, .grade-stats {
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

/* 各種狀態顏色 */
.dot.present { background: #22c55e; }
.dot.students { background: #3b82f6; }
.dot.absent { background: #ef4444; }

.dot.completed { background: #22c55e; }
.dot.ongoing { background: #fbbf24; }
.dot.pending { background: #94a3b8; }

.dot.excellent { background: #22c55e; }
.dot.good { background: #fbbf24; }
.dot.needImprovement { background: #ef4444; }

/* 待辦事項樣式 */
.tasks-summary {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 6px;
}

.task-label {
  font-size: 0.875rem;
  color: #64748b;
}

.task-count {
  font-weight: 600;
  font-size: 0.875rem;
}

.task-count.urgent { color: #ef4444; }
.task-count.important { color: #f59e0b; }
.task-count.normal { color: #6b7280; }

/* 響應式設計 */
@media (max-width: 1024px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .teacher-dashboard {
    padding: 16px;
  }

  .dashboard-grid {
    gap: 16px;
  }
}
</style>